import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { criarServicoConta } from './contaService.js';

beforeEach(() => {
  const valores = new Map();
  globalThis.localStorage = { getItem: chave => valores.get(chave) ?? null, setItem: (chave, valor) => valores.set(chave, valor) };
});

test('edições locais não passam de uma conta para outra nem para a prévia', async () => {
  const servico = criarServicoConta();
  const ana = { id: 'ana', tipo_usuario: 'CONSUMIDOR', nome: 'Ana' };
  const bia = { id: 'bia', tipo_usuario: 'CONSUMIDOR', nome: 'Bia' };
  await servico.salvarPerfil('consumidor', { nome: 'Ana editada' }, ana);
  assert.equal((await servico.obterPerfil('consumidor', ana)).nome, 'Ana editada');
  assert.equal((await servico.obterPerfil('consumidor', bia)).nome, 'Bia');
  assert.notEqual((await servico.obterPerfil('consumidor')).nome, 'Ana editada');
});

test('salva pela sessão e confirma os dados com uma nova leitura da API', async () => {
  const chamadas = [];
  let salvo;
  const servico = criarServicoConta({ fonte: 'api', requisitar: async (url, opcoes) => {
    chamadas.push({ url, ...opcoes });
    if (opcoes.method === 'PATCH') salvo = JSON.parse(opcoes.body);
    return Response.json(salvo);
  } });
  const perfil = await servico.salvarPerfil('consumidor', { nome: ' Ana ', senha: 'ignorar', privacidade: { publico: true } });
  assert.equal(perfil.nome, 'Ana');
  assert.equal(perfil.privacidade.publico, true);
  assert.deepEqual(chamadas.map(c => [c.url, c.method, c.credentials]), [
    ['/api/usuarios/me', 'PATCH', 'include'], ['/api/usuarios/me', 'GET', 'include'],
  ]);
  assert.doesNotMatch(chamadas[0].body, /ignorar/);
});

test('falhas da API não viram sucesso nem dados de demonstração', async () => {
  for (const status of [401, 403, 404, 422, 500]) {
    const servico = criarServicoConta({ fonte: 'api', requisitar: async () => new Response(null, { status }) });
    await assert.rejects(servico.obterPerfil(), erro => erro.status === status);
    await assert.rejects(servico.salvarPerfil('consumidor', { nome: 'Ana' }));
  }
  const invalido = criarServicoConta({ fonte: 'api', requisitar: async () => Response.json({ nome: 'Ana' }) });
  await assert.rejects(invalido.obterPerfil(), /perfil inválido/);
  const offline = criarServicoConta({ fonte: 'api', requisitar: async () => { throw new TypeError('offline'); } });
  await assert.rejects(offline.obterPerfil(), /conectar/);
});
