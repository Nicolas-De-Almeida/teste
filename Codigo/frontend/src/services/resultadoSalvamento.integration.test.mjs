import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom, server, React, createRoot, MemoryRouter, Routes, Route, AuthProvider, Resultado, Login, root, cache;
const fetchOriginal = globalThis.fetch;
const resultadoId = '12345678-1234-1234-1234-123456789abc';
const simulacaoId = 'abcdefgh-1234-1234-1234-123456789abc';
const chamadas = [];
let sessaoAtiva = false;
let sessaoExpirada = false;

before(async () => {
  cache = await mkdtemp(join(tmpdir(), 'geosolar-teste-vite-'));
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.fetch = async (url, opcoes = {}) => {
    chamadas.push([url, opcoes.method || 'GET']);
    if (url.endsWith('/usuarios/me')) return sessaoAtiva
      ? Response.json({ id: 'alice', tipo_usuario: 'CONSUMIDOR' }) : new Response('', { status: 401 });
    if (url.endsWith('/usuarios/csrf')) return Response.json({ headerName: 'X-CSRF-TOKEN', token: 'teste' });
    if (url.endsWith('/usuarios/login/consumidor')) return Response.json({ id: 'alice', tipo_usuario: 'CONSUMIDOR' });
    if (url.endsWith(`/resultados/${resultadoId}`)) return Response.json({
      id: resultadoId, simulacaoId, tarifaAplicada: { concessionaria: 'CEMIG', valorKwh: 1, dataReferencia: '2026-01-01' },
      resultadoFinal: { potenciaKwp: 2.2, quantidadePaineis: 4, orientacao: 'NORTE', inclinacao: 15,
        geracaoMensalEstimada: Array(12).fill(100), geracaoAnualEstimada: 1200, economiaMensalEstimada: 100,
        economiaAnualEstimada: 1200, investimentoEstimado: 9000, paybackMeses: 90 },
    });
    if (url.endsWith(`/simulacoes/${simulacaoId}/salvar`)) return sessaoExpirada
      ? new Response('', { status: 401 }) : Response.json({ id: simulacaoId, resultadoId });
    if (url.endsWith(`/simulacoes/${simulacaoId}`)) return Response.json({
      cidade: 'Belo Horizonte', uf: 'MG', tipo_telhado: 'Laje', sombras: 'Nenhuma sombra', consumo_kwh: 200,
    });
    throw new Error(`Requisição inesperada: ${url}`);
  };
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter, Routes, Route } = await import('react-router-dom'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx'));
  ({ default: Resultado } = await server.ssrLoadModule('/src/pages/ResultadoSimulacao.jsx'));
  ({ default: Login } = await server.ssrLoadModule('/src/pages/Login.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
  chamadas.length = 0;
  sessaoAtiva = false;
  sessaoExpirada = false;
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

test('login retorna à prévia e apenas o clique explícito salva', async () => {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter,
    { initialEntries: [`/resultado-simulacao?id=${resultadoId}`] },
    React.createElement(AuthProvider, null, React.createElement(Routes, null,
      React.createElement(Route, { path: '/resultado-simulacao', element: React.createElement(Resultado) }),
      React.createElement(Route, { path: '/entrar', element: React.createElement(Login) }))))));
  assert.match(document.body.textContent, /Entrar ou criar conta/);
  assert.equal(chamadas.some(([url]) => url.endsWith('/salvar')), false);
  await React.act(async () => [...document.querySelectorAll('a')].find(a => a.textContent.includes('Entrar ou criar conta')).click());
  const preencher = (tipo, valor) => {
    const campo = document.querySelector(`input[type="${tipo}"]`);
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(campo, valor);
    campo.dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  await React.act(async () => { preencher('email', 'alice@example.com'); preencher('password', '12345678'); });
  await React.act(async () => document.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
  assert.match(document.body.textContent, /Salvar simulação/);
  assert.equal(chamadas.some(([url]) => url.endsWith('/salvar')), false);
  await React.act(async () => [...document.querySelectorAll('button')].find(b => b.textContent === 'Salvar simulação').click());
  assert.match(document.body.textContent, /Simulação salva/);
  assert.equal(chamadas.filter(([url, metodo]) => url.endsWith('/salvar') && metodo === 'POST').length, 1);
});

test('sessão expirada ao salvar apresenta erro e opção de entrar novamente', async () => {
  sessaoAtiva = true;
  sessaoExpirada = true;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(MemoryRouter,
    { initialEntries: [`/resultado-simulacao?id=${resultadoId}`] },
    React.createElement(AuthProvider, null, React.createElement(Resultado)))));
  await React.act(async () => [...document.querySelectorAll('button')].find(b => b.textContent === 'Salvar simulação').click());
  assert.match(document.querySelector('[role="alert"]').textContent, /sessão expirou/i);
  assert.match(document.body.textContent, /Entrar ou criar conta/);
});
