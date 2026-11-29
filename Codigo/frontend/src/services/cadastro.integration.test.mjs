import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let dom, server, React, createRoot, MemoryRouter, Routes, Route, useLocation;
let CadastroConsumidor, CadastroProfissional, Login, Campo, SelectEstilizado, AuthProvider, root, cache;
const fetchOriginal = globalThis.fetch;

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  dom.window.scrollTo = () => {};
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  ({ MemoryRouter, Routes, Route, useLocation } = await import('react-router-dom'));
  cache = await mkdtemp(join(tmpdir(), 'geosolar-cadastro-vite-'));
  server = await createServer({
    cacheDir: cache, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false }, appType: 'custom',
  });
  ({ default: CadastroConsumidor } = await server.ssrLoadModule('/src/pages/CadastroConsumidor.jsx'));
  ({ default: CadastroProfissional } = await server.ssrLoadModule('/src/pages/CadastroProfissional.jsx'));
  ({ default: Login } = await server.ssrLoadModule('/src/pages/Login.jsx'));
  ({ Campo, SelectEstilizado } = await server.ssrLoadModule('/src/components/CamposFormulario.jsx'));
  ({ AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
  globalThis.fetch = fetchOriginal;
});

after(async () => {
  await server?.close();
  if (cache) await rm(cache, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dom?.window.close();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.HTMLElement;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

async function montar(path, state = { retornoResultado: 'retorno-teste' }) {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  function EstadoRota() {
    const { state } = useLocation();
    return React.createElement('output', { id: 'estado-rota' }, state?.retornoResultado);
  }
  await React.act(async () => root.render(React.createElement(AuthProvider, null,
    React.createElement(MemoryRouter, { initialEntries: [{ pathname: path, state }] },
      React.createElement(Routes, null,
        React.createElement(Route, { path: '/cadastro-consumidor', element: React.createElement(CadastroConsumidor) }),
        React.createElement(Route, { path: '/cadastro-profissional', element: React.createElement(CadastroProfissional) }),
        React.createElement(Route, { path: '/resultado-simulacao', element: React.createElement('p', null, 'Resultado da simulação') }),
        React.createElement(Route, { path: '/entrar', element: React.createElement(React.Fragment, null,
          React.createElement(Login), React.createElement(EstadoRota)) }))))));
}

async function preencher(label, valor) {
  const rotulo = [...document.querySelectorAll('label')]
    .find(elemento => elemento.textContent.trim().startsWith(label));
  const campo = (rotulo?.htmlFor ? rotulo.parentElement : rotulo)?.querySelector('input, select, textarea');
  assert.ok(campo, `Campo não encontrado: ${label}`);
  const prototype = campo.tagName === 'SELECT' ? window.HTMLSelectElement.prototype
    : campo.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await React.act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(campo, valor);
    campo.dispatchEvent(new window.Event(campo.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
}

async function clicar(texto) {
  const botao = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === texto);
  assert.ok(botao, `Botão não encontrado: ${texto}`);
  await React.act(async () => botao.click());
}

async function enviar() {
  await React.act(async () => document.querySelector('form').dispatchEvent(
    new window.Event('submit', { bubbles: true, cancelable: true })));
}

function prepararFetch() {
  let resolver;
  let pedidos = 0;
  globalThis.fetch = async (url) => {
    if (url.includes('/municipios')) return Response.json([{ nome: 'Belo Horizonte' }]);
    if (url.includes('servicodados.ibge.gov.br')) return Response.json([{ nome: 'Minas Gerais', sigla: 'MG' }]);
    if (url.includes('/usuarios/csrf')) return Response.json({ headerName: 'X-CSRF-TOKEN', token: 'teste' });
    if (url.includes('/usuarios/cadastrar')) {
      pedidos++;
      return new Promise(resolve => { resolver = resolve; });
    }
    return Response.json({}, { status: 401 });
  };
  return {
    pedidos: () => pedidos,
    responder: async (status, corpo = {}) => React.act(async () => resolver(Response.json(corpo, { status }))),
  };
}

async function preencherLocalidade() {
  await preencher('Estado', 'MG');
  await preencher('Cidade', 'Belo Horizonte');
}

test('campos associam erros e preservam ajuda quando o erro é corrigido', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const props = { label: 'E-mail', id: 'campo-email', 'aria-describedby': 'ajuda-email' };
  await React.act(async () => root.render(React.createElement(React.Fragment, null,
    React.createElement('p', { id: 'ajuda-email' }, 'Use o e-mail da conta.'),
    React.createElement(Campo, { ...props, erro: 'E-mail inválido.' }),
    React.createElement('p', { id: 'ajuda-estado' }, 'Escolha o estado do imóvel.'),
    React.createElement(SelectEstilizado, {
      label: 'Estado',
      id: 'campo-estado',
      opcoes: [{ valor: 'MG', texto: 'Minas Gerais' }],
      value: '',
      onChange: () => {},
      'aria-describedby': 'ajuda-estado',
      erro: 'Escolha um estado.',
    }))));

  const campo = document.getElementById('campo-email');
  assert.equal(campo.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(campo.getAttribute('aria-describedby').split(' '), ['ajuda-email', 'erro-campo-email']);
  assert.equal(document.getElementById('erro-campo-email').textContent, 'E-mail inválido.');
  const estado = document.getElementById('campo-estado');
  assert.equal(estado.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(estado.getAttribute('aria-describedby').split(' '), ['ajuda-estado', 'erro-campo-estado']);
  assert.equal(document.getElementById('erro-campo-estado').textContent, 'Escolha um estado.');

  await React.act(async () => root.render(React.createElement(React.Fragment, null,
    React.createElement('p', { id: 'ajuda-email' }, 'Use o e-mail da conta.'),
    React.createElement(Campo, props),
    React.createElement('p', { id: 'ajuda-estado' }, 'Escolha o estado do imóvel.'),
    React.createElement(SelectEstilizado, {
      label: 'Estado',
      id: 'campo-estado',
      opcoes: [{ valor: 'MG', texto: 'Minas Gerais' }],
      value: '',
      onChange: () => {},
      'aria-describedby': 'ajuda-estado',
    }))));
  assert.equal(campo.getAttribute('aria-invalid'), 'false');
  assert.equal(campo.getAttribute('aria-describedby'), 'ajuda-email');
  assert.equal(document.getElementById('erro-campo-email'), null);
  assert.equal(estado.getAttribute('aria-invalid'), 'false');
  assert.equal(estado.getAttribute('aria-describedby'), 'ajuda-estado');
  assert.equal(document.getElementById('erro-campo-estado'), null);
});

test('login vazio associa mensagens aos campos e foca o primeiro inválido', async () => {
  await montar('/entrar');
  await enviar();
  const [email, senha] = document.querySelectorAll('input');
  assert.equal(document.activeElement, email);
  for (const [campo, mensagem] of [[email, 'E-mail inválido.'], [senha, 'Informe a senha.']]) {
    assert.equal(campo.getAttribute('aria-invalid'), 'true');
    const idsDescricao = campo.getAttribute('aria-describedby').split(' ');
    assert.equal(idsDescricao.length, 1);
    assert.match(document.getElementById(idsDescricao[0]).textContent, new RegExp(mensagem));
  }
  await preencher('E-mail', 'conta@example.com');
  assert.equal(email.getAttribute('aria-invalid'), 'false');
  assert.equal(email.hasAttribute('aria-describedby'), false);
  assert.equal(senha.getAttribute('aria-invalid'), 'true');
});

test('seletores dos cadastros respeitam bloqueio de cidade e selecionam por clique e teclado', async () => {
  for (const rota of ['/cadastro-consumidor', '/cadastro-profissional']) {
    await montar(rota);
    const [estado, cidade] = document.querySelectorAll('[role="combobox"]');
    assert.equal(cidade.disabled, true);
    await React.act(async () => cidade.click());
    assert.equal(document.querySelector('[role="listbox"]'), null);
    await React.act(async () => estado.click());
    const minas = [...document.querySelectorAll('[role="option"]')]
      .find(opcao => opcao.textContent.includes('Minas Gerais'));
    await React.act(async () => minas.click());
    assert.match(estado.textContent, /Minas Gerais/);
    assert.equal(estado.getAttribute('aria-expanded'), 'false');
    assert.equal(cidade.disabled, false);
    await React.act(async () => cidade.click());
    for (const key of ['ArrowDown', 'Enter']) {
      await React.act(async () => cidade.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true })));
    }
    assert.notEqual(cidade.textContent.trim(), 'Selecione');
    assert.equal(cidade.getAttribute('aria-expanded'), 'false');
    await preencher('Estado', 'SP');
    assert.equal(cidade.textContent.trim(), 'Selecione');
    await React.act(async () => root.unmount());
    root = null;
    document.body.replaceChildren();
  }
});

test('cadastro oferece estados e municípios mesmo sem acesso ao IBGE', async () => {
  const chamadas = [];
  globalThis.fetch = async (url) => {
    chamadas.push(url);
    throw new TypeError('Sem conexão');
  };
  await montar('/cadastro-consumidor');
  const estado = [...document.querySelectorAll('label')]
    .find(elemento => elemento.textContent.trim().startsWith('Estado')).parentElement.querySelector('select');
  assert.ok([...estado.options].some(opcao => opcao.value === 'MG'));
  assert.ok([...estado.options].some(opcao => opcao.value === 'MT'));
  await preencher('Estado', 'MG');
  await preencher('Cidade', 'Belo Horizonte');
  await preencher('Estado', 'MT');
  const cidade = [...document.querySelectorAll('label')]
    .find(elemento => elemento.textContent.trim().startsWith('Cidade')).parentElement.querySelector('select');
  assert.equal(cidade.value, '');
  assert.ok([...cidade.options].some(opcao => opcao.value === 'Boa Esperança do Norte'));
  assert.ok(![...cidade.options].some(opcao => opcao.value === 'Belo Horizonte'));
  assert.ok(chamadas.every(url => !url.includes('ibge.gov.br')));
});

test('cadastro profissional oferece estados de atendimento sem consultar o IBGE', async () => {
  globalThis.fetch = async () => { throw new TypeError('Sem conexão'); };
  await montar('/cadastro-profissional');
  assert.ok([...document.querySelectorAll('button')].some(botao => botao.textContent.trim() === 'MG'));
  assert.ok([...document.querySelectorAll('button')].some(botao => botao.textContent.trim() === 'MT'));
});

test('cadastro consumidor mostra progresso, bloqueia reenvio e volta ao login com sucesso', async () => {
  const api = prepararFetch();
  await montar('/cadastro-consumidor');
  await preencher('Nome completo', 'Nome Teste');
  await preencher('E-mail', 'teste@example.com');
  await preencherLocalidade();
  await preencher('Senha', '12345678');
  await preencher('Confirmar senha', '12345678');
  await enviar();
  assert.match(document.querySelector('[role="status"]').textContent, /Criando sua conta/);
  assert.equal(document.querySelector('fieldset').disabled, true);
  await enviar();
  assert.equal(api.pedidos(), 1);
  await api.responder(201);
  assert.match(document.querySelector('[role="status"]').textContent, /Conta criada com sucesso/);
  assert.ok(document.querySelector('input[type="email"]'));
  assert.equal(document.querySelector('#estado-rota').textContent, 'retorno-teste');
});

test('erro de cadastro consumidor libera nova tentativa e não mostra sucesso', async () => {
  const api = prepararFetch();
  await montar('/cadastro-consumidor');
  await preencher('Nome completo', 'Nome Teste');
  await preencher('E-mail', 'teste@example.com');
  await preencherLocalidade();
  await preencher('Senha', '12345678');
  await preencher('Confirmar senha', '12345678');
  await enviar();
  await api.responder(400, { erro: 'E-mail já cadastrado.' });
  assert.match(document.body.textContent, /E-mail já cadastrado/);
  assert.equal(document.querySelector('fieldset').disabled, false);
  assert.doesNotMatch(document.body.textContent, /Conta criada com sucesso/);
});

test('cadastro profissional mostra progresso e retorna ao login no modo empresa', async () => {
  const api = prepararFetch();
  await montar('/cadastro-profissional');
  await preencher('Nome completo', 'Nome Público');
  await preencher('CPF', '12345678901');
  await preencher('E-mail de contato', 'contato@example.com');
  await preencher('Telefone', '31999999999');
  await preencherLocalidade();
  await preencher('Bairro', 'Centro');
  await clicar('MG');
  await clicar('Instalação de painéis solares');
  await enviar();
  await preencher('Nome completo do responsável', 'Nome Responsável');
  await preencher('E-mail da conta', 'teste@example.com');
  await preencher('Senha', '12345678');
  await preencher('Confirmar senha', '12345678');
  await enviar();
  assert.match(document.querySelector('[role="status"]').textContent, /Criando sua conta/);
  assert.equal(document.querySelector('fieldset').disabled, true);
  await enviar();
  assert.equal(api.pedidos(), 1);
  await api.responder(201);
  assert.match(document.querySelector('[role="status"]').textContent, /Conta criada com sucesso/);
  assert.match(document.body.textContent, /CPF ou CNPJ/);
  assert.equal(document.querySelector('#estado-rota').textContent, 'retorno-teste');
});

test('login exibe progresso, impede envio duplicado e preserva retorno ao resultado', async () => {
  let resolver;
  let pedidos = 0;
  globalThis.fetch = async (url) => {
    if (url.includes('/usuarios/csrf')) return Response.json({ headerName: 'X-CSRF-TOKEN', token: 'teste' });
    if (url.includes('/usuarios/login/consumidor')) {
      pedidos++;
      return new Promise(resolve => { resolver = resolve; });
    }
    return Response.json({}, { status: 401 });
  };
  await montar('/entrar', { retornoResultado: '12345678-1234-1234-1234-123456789012' });
  await preencher('E-mail', 'teste@example.com');
  await preencher('Senha', '12345678');
  await enviar();
  assert.match(document.querySelector('[role="status"]').textContent, /Entrando na sua conta/);
  assert.equal(document.querySelector('[type="submit"]').disabled, true);
  assert.equal(document.querySelector('input[type="email"]').disabled, true);
  assert.equal([...document.querySelectorAll('button')].find(botao => botao.textContent.trim() === 'Empresa').disabled, true);
  await enviar();
  assert.equal(pedidos, 1);
  await React.act(async () => resolver(Response.json({ id: 'teste' })));
  assert.match(document.body.textContent, /Resultado da simulação/);
});

test('login com erro informa o problema e permite tentar novamente', async () => {
  let resolver;
  globalThis.fetch = async (url) => {
    if (url.includes('/usuarios/csrf')) return Response.json({ headerName: 'X-CSRF-TOKEN', token: 'teste' });
    if (url.includes('/usuarios/login/consumidor')) return new Promise(resolve => { resolver = resolve; });
    return Response.json({}, { status: 401 });
  };
  await montar('/entrar');
  await preencher('E-mail', 'teste@example.com');
  await preencher('Senha', '12345678');
  await enviar();
  await React.act(async () => resolver(Response.json({ erro: 'Credenciais inválidas.' }, { status: 401 })));
  assert.match(document.body.textContent, /Credenciais inválidas/);
  assert.equal(document.querySelector('[type="submit"]').disabled, false);
  assert.equal(document.querySelector('[type="submit"]').textContent.trim(), 'Entrar');
  assert.equal(document.querySelector('input[type="email"]').disabled, false);
  assert.equal(document.querySelector('[role="status"]'), null);
});
