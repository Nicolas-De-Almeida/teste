import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { criarServicoConta } from './contaService.js';
import { salvarSimulacao } from './perfilService.js';
import dados from '../data/dadosDemonstrativos.json' with { type: 'json' };

const exemplo = { id: 'casa/1', nome: 'Casa', localizacao: 'Contagem - MG', criadaEm: '2026-11-08T12:00:00Z', economiaMensal: 0 };
beforeEach(() => {
  const valores = new Map();
  globalThis.localStorage = { getItem: chave => valores.get(chave) ?? null, setItem: (chave, valor) => valores.set(chave, valor) };
});

test('histórico e detalhe usam a mesma conta demonstrativa e isolam registros locais', async () => {
  const servico = criarServicoConta();
  const [ana, bia] = dados.usuarios.filter(u => u.tipo_usuario === 'CONSUMIDOR');
  const lista = await servico.obterSimulacoes('consumidor', bia);
  assert.ok(lista.length);
  assert.deepEqual(await servico.obterSimulacao('consumidor', bia, lista[0].id), lista[0]);
  assert.equal(await servico.obterSimulacao('consumidor', ana, lista[0].id), null);
  salvarSimulacao('consumidor', exemplo, ana.id);
  assert.equal((await servico.obterSimulacao('consumidor', ana, exemplo.id)).economiaMensal, 0);
  assert.equal(await servico.obterSimulacao('consumidor', bia, exemplo.id), null);
  assert.equal(await servico.obterSimulacao('consumidor', null, exemplo.id), null);
});

test('consulta histórico e detalhe pela sessão sem recalcular valores', async () => {
  const chamadas = [];
  const controle = new AbortController();
  const servico = criarServicoConta({ fonte: 'api', url: 'http://localhost:8080/', requisitar: async (url, opcoes) => {
    chamadas.push({ url, ...opcoes });
    return Response.json(url.endsWith('/simulacoes') ? [exemplo] : exemplo);
  } });
  assert.deepEqual(await servico.obterSimulacoes('consumidor', null, controle.signal), [exemplo]);
  assert.deepEqual(await servico.obterSimulacao('consumidor', null, exemplo.id, controle.signal), exemplo);
  assert.equal(chamadas[0].url, 'http://localhost:8080/api/usuarios/me/simulacoes');
  assert.equal(chamadas[1].url, 'http://localhost:8080/api/usuarios/me/simulacoes/casa%2F1');
  assert.ok(chamadas.every(c => c.credentials === 'include' && c.signal === controle.signal));
});

test('distingue vazio, detalhe inexistente e sessão expirada', async () => {
  const vazio = criarServicoConta({ fonte: 'api', requisitar: async () => Response.json([]) });
  assert.deepEqual(await vazio.obterSimulacoes(), []);
  const ausente = criarServicoConta({ fonte: 'api', requisitar: async () => new Response(null, { status: 404 }) });
  assert.equal(await ausente.obterSimulacao(null, null, 'ausente'), null);
  await assert.rejects(ausente.obterSimulacoes(), erro => erro.status === 404);
  const expirado = criarServicoConta({ fonte: 'api', requisitar: async () => new Response(null, { status: 401 }) });
  await assert.rejects(expirado.obterSimulacao(null, null, 'ausente'), erro => erro.status === 401);
});

test('rejeita resultados inválidos, duplicados e detalhe de outro ID', async () => {
  for (const resposta of [{}, [null], [exemplo, exemplo], [{ ...exemplo, economiaMensal: -1 }]]) {
    const servico = criarServicoConta({ fonte: 'api', requisitar: async () => Response.json(resposta) });
    await assert.rejects(servico.obterSimulacoes(), /inválidas/);
  }
  const servico = criarServicoConta({ fonte: 'api', requisitar: async () => Response.json(exemplo) });
  await assert.rejects(servico.obterSimulacao(null, null, 'outro'), /inválida/);
});
