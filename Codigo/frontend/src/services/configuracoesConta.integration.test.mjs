import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom, server, React, createRoot, MemoryRouter, Routes, Route, AuthProvider, PerfilLayout, ConfiguracoesConta, root, cache;
const fetchOriginal = globalThis.fetch;

before(async () => {
  cache = await mkdtemp(join(tmpdir(), 'geosolar-configuracoes-vite-'));
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.fetch = async url => {
    if (url.endsWith('/usuarios/me')) return Response.json({ id: 'teste', nome: 'Usuário', tipo_usuario: 'CONSUMIDOR' });
    throw new Error(`Requisição inesperada: ${url}`);
  };
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter, Routes, Route } = await import('react-router-dom'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx'));
  ({ default: PerfilLayout } = await server.ssrLoadModule('/src/components/PerfilLayout.jsx'));
  ({ default: ConfiguracoesConta } = await server.ssrLoadModule('/src/pages/ConfiguracoesConta.jsx'));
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

async function renderizar(rota) {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter, { initialEntries: [rota] },
    React.createElement(AuthProvider, null, React.createElement(Routes, null,
      React.createElement(Route, { path: '/minha-conta', element: React.createElement(PerfilLayout) },
        React.createElement(Route, { index: true, element: React.createElement('h1', null, 'Meu perfil') }),
        React.createElement(Route, { path: 'configuracoes', element: React.createElement(ConfiguracoesConta) })))))));
}

test('a navegação abre o aviso somente ao acessar configurações', async () => {
  await renderizar('/minha-conta');
  assert.equal(document.querySelector('h1').textContent, 'Meu perfil');
  assert.doesNotMatch(document.body.textContent, /implementada futuramente/);
  const link = document.querySelector('nav a[href="/minha-conta/configuracoes"]');
  assert.ok(link);
  await React.act(async () => link.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
  assert.equal(document.querySelector('h1').textContent, 'Configurações');
  assert.match(document.body.textContent, /será implementada futuramente/);
});

test('acesso direto a configurações mostra aviso e retorno ao perfil', async () => {
  await renderizar('/minha-conta/configuracoes');
  assert.match(document.querySelector('h1').textContent, /Configurações/);
  assert.match(document.querySelector('main')?.textContent ?? document.body.textContent, /ainda não está disponível e será implementada futuramente/);
  assert.equal(document.querySelector('a[href="/minha-conta"]').textContent, 'Meu perfil');
  assert.ok([...document.querySelectorAll('a[href="/minha-conta"]')].some(link => link.textContent === 'Voltar ao perfil'));
});
