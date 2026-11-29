import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let dom, server, React, createRoot, MemoryRouter, Formulario, root, cache;
const fetchOriginal = globalThis.fetch;

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter } = await import('react-router-dom'));
  cache = await mkdtemp(join(tmpdir(), 'geosolar-formulario-vite-'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ default: Formulario } = await server.ssrLoadModule('/src/pages/Formulario.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
  globalThis.fetch = fetchOriginal;
});

after(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true });
  dom?.window.close();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.HTMLElement;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

async function montar(entrada = '/simular') {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await React.act(async () => root.render(React.createElement(MemoryRouter,
    { initialEntries: [entrada] }, React.createElement(Formulario))));
}

async function preencher(nome, valor) {
  await React.act(async () => {
    const campo = document.querySelector(`[name="${nome}"]`);
    const prototype = campo.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(campo, valor);
    campo.dispatchEvent(new window.Event(campo.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

async function continuar() {
  await React.act(async () => document.querySelector('form').dispatchEvent(
    new window.Event('submit', { bubbles: true, cancelable: true })));
}

async function montarEtapaImovel() {
  globalThis.fetch = async () => Response.json({
    logradouro: 'Rua de teste', bairro: 'Centro', localidade: 'Belo Horizonte', uf: 'MG',
  });
  await montar({
    pathname: '/simular',
    state: {
      entradaDemonstrativa: {
        cep: '30140-071', rua: 'Rua de teste', numero: '10', bairro: 'Centro',
        cidade: 'Belo Horizonte', uf: 'MG', valor_conta: '250',
        consumo_kwh: '200', concessionaria: 'CEMIG',
      },
    },
  });
  await continuar();
  await continuar();
}

test('CEP recebido da página inicial consulta e preenche o endereço; número continua manual', async () => {
  let resolver;
  const chamadas = [];
  globalThis.fetch = (url) => {
    chamadas.push(url);
    return new Promise(resolve => { resolver = resolve; });
  };
  await montar('/simular?localizacao=30140071');
  assert.equal(document.querySelector('#cep').value, '30140-071');
  assert.equal(document.querySelector('[type="submit"]').disabled, true);
  assert.match(document.body.textContent, /Buscando endereço/);
  assert.deepEqual(chamadas, ['https://viacep.com.br/ws/30140071/json/']);
  await React.act(async () => resolver(Response.json({ logradouro: 'Rua de teste', bairro: 'Centro', localidade: 'Belo Horizonte', uf: 'MG' })));
  assert.equal(document.querySelector('#rua').value, 'Rua de teste');
  assert.equal(document.querySelector('#cidade').value, 'Belo Horizonte');
  assert.equal(document.querySelector('#uf').value, 'MG');
  assert.equal(document.querySelector('#numero').value, '');
  assert.equal(document.querySelector('[type="submit"]').disabled, false);
  assert.match(document.body.textContent, /Endereço preenchido pelo CEP/);
});

test('erro de CEP permite preenchimento manual, valida campos e mantém dados ao voltar', async () => {
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await montar('/simular?localizacao=30140-071');
  assert.match(document.body.textContent, /Preencha o endereço manualmente/);
  await continuar();
  assert.equal(document.activeElement.name, 'rua');
  assert.equal(document.querySelector('#rua').getAttribute('aria-invalid'), 'true');
  assert.ok(document.querySelector('#erro-rua'));
  assert.match(document.querySelector('[role="alert"]').textContent, /campos destacados/);
  assert.equal(document.querySelector('[name="tipo_imovel"]'), null);
  for (const [nome, valor] of Object.entries({ rua: 'Rua manual', numero: '10', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG' })) {
    await preencher(nome, valor);
  }
  assert.equal(document.querySelector('#rua').getAttribute('aria-invalid'), 'false');
  await continuar();
  assert.match(document.querySelector('[aria-current="step"]').textContent, /Consumo/);
  assert.equal(document.activeElement.tagName, 'H2');
  await preencher('valor_conta', '250');
  await preencher('consumo_kwh', '0');
  await preencher('concessionaria', 'CEMIG');
  await continuar();
  assert.match(document.querySelector('#erro-consumo_kwh').textContent, /maior que zero/);
  await preencher('consumo_kwh', '200');
  await continuar();
  assert.match(document.querySelector('[aria-current="step"]').textContent, /Imóvel/);
  assert.ok(document.querySelector('[name="tipo_imovel"]'));
  await preencher('tipo_imovel', 'Residencial');
  await React.act(async () => [...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Voltar').click());
  assert.equal(document.querySelector('#valor_conta').value, '250');
  assert.equal(document.querySelector('#consumo_kwh').value, '200');
});

test('CEP inexistente e CEP incompleto recebem mensagens distintas', async () => {
  globalThis.fetch = async () => Response.json({ erro: true });
  await montar('/simular?localizacao=00000000');
  assert.match(document.body.textContent, /CEP não encontrado/);
  await preencher('cep', '123');
  await continuar();
  assert.equal(document.activeElement.name, 'cep');
  assert.match(document.querySelector('#erro-cep').textContent, /8 dígitos/);
  assert.match(document.querySelector('[aria-current="step"]').textContent, /Localização/);
});

test('dropdown visual seleciona por clique e teclado e fecha com Escape ou clique fora', async () => {
  await montarEtapaImovel();
  const seletor = document.querySelector('#tipo_imovel');
  assert.equal(seletor.getAttribute('role'), 'combobox');
  await React.act(async () => seletor.click());
  assert.equal(seletor.getAttribute('aria-expanded'), 'true');
  assert.equal(document.querySelectorAll('[role="option"]').length, 3);
  await React.act(async () => [...document.querySelectorAll('[role="option"]')].find(opcao => opcao.textContent === 'Comercial').click());
  assert.equal(document.querySelector('select[name="tipo_imovel"]').value, 'Comercial');
  assert.equal(seletor.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, seletor);
  for (const key of ['ArrowDown', 'End', 'Enter']) {
    await React.act(async () => seletor.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true })));
  }
  assert.equal(document.querySelector('select[name="tipo_imovel"]').value, 'Rural');
  await React.act(async () => seletor.click());
  await React.act(async () => seletor.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(seletor.getAttribute('aria-expanded'), 'false');
  await React.act(async () => seletor.click());
  await React.act(async () => document.body.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true })));
  assert.equal(seletor.getAttribute('aria-expanded'), 'false');
  assert.equal(document.querySelector('select[name="tipo_imovel"]').value, 'Rural');
});
