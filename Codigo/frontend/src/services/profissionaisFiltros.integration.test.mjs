import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom, server, React, createRoot, MemoryRouter, AuthProvider, ListaProfissionais, root, cache;
const fetchOriginal = globalThis.fetch;
let usuarioAtual = null;

before(async () => {
  cache = await mkdtemp(join(tmpdir(), 'geosolar-filtros-vite-'));
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.fetch = async url => {
    if (url.endsWith('/usuarios/me')) return usuarioAtual ? Response.json(usuarioAtual) : new Response('', { status: 401 });
    if (url.endsWith('/api/profissionais')) return Response.json([
      { id: 'a', nome_publico: 'Solar A', cidade: 'Belo Horizonte', uf: 'MG', servicos: ['Instalação'], avaliacao: 4.8, totalAvaliacoes: 2, status_publicacao: 'Publicação liberada' },
      { id: 'b', nome_publico: 'Solar B', cidade: 'Contagem', uf: 'MG', servicos: ['Projeto'], avaliacao: 4.3, totalAvaliacoes: 1, demonstrativo: true, status_publicacao: 'Publicação liberada' },
    ]);
    throw new Error(`Requisição inesperada: ${url}`);
  };
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter } = await import('react-router-dom'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx'));
  ({ default: ListaProfissionais } = await server.ssrLoadModule('/src/pages/ListaProfissionais.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
  usuarioAtual = null;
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

test('filtros personalizados selecionam por clique e teclado e mantêm a filtragem', async () => {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter, null,
    React.createElement(AuthProvider, null, React.createElement(ListaProfissionais)))));
  const servico = document.getElementById('filtro-servico');
  assert.equal(servico.getAttribute('role'), 'combobox');
  await React.act(async () => servico.click());
  assert.equal(servico.getAttribute('aria-expanded'), 'true');
  const projeto = [...document.querySelectorAll('#filtro-servico-opcoes [role="option"]')]
    .find(opcao => opcao.textContent === 'Projeto');
  await React.act(async () => projeto.click());
  assert.equal(servico.textContent, 'Projeto');
  assert.match(document.body.textContent, /Solar B/);
  assert.doesNotMatch(document.body.textContent, /Solar A/);

  const regiao = document.getElementById('filtro-regiao');
  for (const key of ['ArrowDown', 'End', 'Enter']) {
    await React.act(async () => regiao.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true })));
  }
  assert.equal(regiao.textContent, 'Contagem');
  assert.match(document.body.textContent, /Solar B/);
  const ordenacao = document.getElementById('ordenar-profissionais');
  await React.act(async () => ordenacao.click());
  assert.equal(ordenacao.getAttribute('aria-expanded'), 'true');
  await React.act(async () => ordenacao.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(ordenacao.getAttribute('aria-expanded'), 'false');
});

test('cards identificam exemplos sem exibir o status de publicação', async () => {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter, null,
    React.createElement(AuthProvider, null, React.createElement(ListaProfissionais)))));
  const cards = [...document.querySelectorAll('article')];
  assert.equal(cards.length, 2);
  assert.doesNotMatch(cards[0].textContent, /Publicação liberada|Exemplo/);
  assert.match(cards[1].textContent, /Exemplo/);
  assert.doesNotMatch(cards[1].textContent, /Publicação liberada/);
  assert.match(cards[1].textContent, /1 avaliação\)/);
});

test('indica publicação apenas para perfil aprovado e público', async () => {
  usuarioAtual = {
    id: 'profissional', nome: 'Profissional', tipo_usuario: 'PROFISSIONAL',
    profissional: { status_aprovacao: 'APROVADO' }, privacidade: { publico: true },
  };
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const pagina = React.createElement(MemoryRouter, null,
    React.createElement(AuthProvider, null, React.createElement(ListaProfissionais)));
  await React.act(async () => root.render(pagina));
  assert.match(document.querySelector('aside[aria-label="Publicação da sua conta"]').textContent, /Perfil publicado/);
  assert.match(document.body.textContent, /Seu perfil aparece na lista de profissionais/);

  await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
  usuarioAtual = { ...usuarioAtual, privacidade: { publico: false } };
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(pagina));
  const aviso = document.querySelector('aside[aria-label="Publicação da sua conta"]').textContent;
  assert.match(aviso, /Aprovado · perfil privado/);
  assert.match(aviso, /Seu perfil não está publicado/);
  assert.doesNotMatch(aviso, /Perfil publicado/);
});
