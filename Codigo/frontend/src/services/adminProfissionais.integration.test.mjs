import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom, server, React, createRoot, MemoryRouter, Routes, Route, Outlet, AuthProvider, AdminProfissionais, PerfilPessoal, root, cache;
let usuario, decisoes, consultas, conflito;
const fetchOriginal = globalThis.fetch;

before(async () => {
  cache = await mkdtemp(join(tmpdir(), 'geosolar-admin-vite-'));
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.fetch = async (url, opcoes = {}) => {
    if (url.endsWith('/usuarios/me')) return Response.json(usuario);
    if (url.endsWith('/usuarios/csrf')) return Response.json({ headerName: 'X-CSRF-TOKEN', token: 'teste' });
    if (url.endsWith('/api/admin/profissionais') && (!opcoes.method || opcoes.method === 'GET')) {
      consultas++;
      return Response.json([{ id: 'prof-1', nome: 'Pessoa', profissional: { nome_publico: 'Solar', servicos: ['Projeto'] } }]);
    }
    if (url.endsWith('/api/admin/profissionais/prof-1') && opcoes.method === 'PATCH') {
      decisoes.push({ dados: JSON.parse(opcoes.body), csrf: opcoes.headers['X-CSRF-TOKEN'] });
      if (conflito) return Response.json({ message: 'Perfil já avaliado.' }, { status: 409 });
      return new Response(null, { status: 204 });
    }
    throw new Error(`Requisição inesperada: ${url}`);
  };
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter, Routes, Route, Outlet } = await import('react-router-dom'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx'));
  ({ default: AdminProfissionais } = await server.ssrLoadModule('/src/pages/AdminProfissionais.jsx'));
  ({ default: PerfilPessoal } = await server.ssrLoadModule('/src/pages/PerfilPessoal.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
});

after(async () => {
  await server?.close();
  dom?.window.close();
  globalThis.fetch = fetchOriginal;
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.HTMLElement;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  if (cache) await rm(cache, { recursive: true, force: true });
});

async function renderizar(tipo) {
  usuario = { id: 'usuario', nome: 'Usuário', tipo_usuario: tipo };
  decisoes = [];
  consultas = 0;
  conflito = false;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter, null,
    React.createElement(AuthProvider, null, React.createElement(AdminProfissionais)))));
}

test('usuário não administrador não consulta os perfis pendentes', async () => {
  await renderizar('PROFISSIONAL');
  assert.match(document.body.textContent, /Acesso restrito/);
  assert.equal(consultas, 0);
});

test('administrador rejeita perfil somente com motivo e token CSRF', async () => {
  await renderizar('ADMIN');
  assert.match(document.body.textContent, /Solar/);
  const botao = [...document.querySelectorAll('button')].find(item => item.textContent === 'Rejeitar');
  await React.act(async () => botao.click());
  const confirmar = [...document.querySelectorAll('button')].find(item => item.textContent === 'Confirmar decisão');
  assert.ok(confirmar.disabled);
  const campo = document.querySelector('textarea');
  await React.act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(campo, 'Dados incompletos');
    campo.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(confirmar.disabled, false);
  await React.act(async () => confirmar.click());
  assert.deepEqual(decisoes, [{ dados: { status: 'REJEITADO', motivo: 'Dados incompletos' }, csrf: 'teste' }]);
  assert.match(document.body.textContent, /Perfil rejeitado/);
  assert.match(document.body.textContent, /Nenhum perfil aguardando avaliação/);
});

test('administrador aprova perfil pendente', async () => {
  await renderizar('ADMIN');
  await React.act(async () => [...document.querySelectorAll('button')].find(item => item.textContent === 'Aprovar').click());
  const confirmar = [...document.querySelectorAll('button')].find(item => item.textContent === 'Confirmar decisão');
  await React.act(async () => confirmar.click());
  assert.deepEqual(decisoes, [{ dados: { status: 'APROVADO', motivo: '' }, csrf: 'teste' }]);
  assert.match(document.body.textContent, /Perfil aprovado/);
  assert.match(document.body.textContent, /ativado “Perfil público” em Meu perfil > Editar perfil/);
  assert.match(document.body.textContent, /Nenhum perfil aguardando avaliação/);
});

test('conflito exibe erro e permite atualizar a lista', async () => {
  await renderizar('ADMIN');
  conflito = true;
  await React.act(async () => [...document.querySelectorAll('button')].find(item => item.textContent === 'Aprovar').click());
  const confirmar = [...document.querySelectorAll('button')].find(item => item.textContent === 'Confirmar decisão');
  await React.act(async () => confirmar.click());
  assert.match(confirmar.closest('article').textContent, /Perfil já avaliado/);
  await React.act(async () => [...document.querySelectorAll('button')].find(item => item.textContent === 'Atualizar lista').click());
  assert.equal(consultas, 2);
  assert.doesNotMatch(document.body.textContent, /Perfil já avaliado/);
});

test('profissional aprovado e privado encontra acesso à opção de publicação', async () => {
  const contexto = {
    perfil: { nome: 'Solar', privacidade: { publico: false } },
    tipo: 'empresa',
    destino: caminho => `/minha-conta${caminho}`,
    usuario: { _id: 'prof-1', profissional: { status_aprovacao: 'APROVADO' } },
  };
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter, { initialEntries: ['/minha-conta'] },
    React.createElement(Routes, null,
      React.createElement(Route, { element: React.createElement(Outlet, { context: contexto }) },
        React.createElement(Route, { path: '/minha-conta', element: React.createElement(PerfilPessoal) }))))));
  const link = [...document.querySelectorAll('a')].find(item => item.textContent.includes('Ativar perfil público'));
  assert.ok(link);
  assert.equal(link.getAttribute('href'), '/minha-conta/editar');
  assert.match(document.body.textContent, /Aprovado · perfil privado/);
});
