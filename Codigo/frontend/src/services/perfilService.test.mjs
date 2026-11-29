import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { obterPerfil, salvarPerfil, obterSimulacoes, salvarSimulacao } from './perfilService.js';

let valores;
beforeEach(() => {
  valores = new Map();
  globalThis.localStorage = {
    getItem: chave => valores.get(chave) ?? null,
    setItem: (chave, valor) => valores.set(chave, valor),
  };
});

test('perfil começa privado e sem simulações inventadas', () => {
  assert.equal(obterPerfil('consumidor').privacidade.publico, false);
  assert.deepEqual(obterSimulacoes('consumidor'), []);
});

test('salva dados e privacidade sem guardar credenciais ou campos extras', () => {
  salvarPerfil('consumidor', { nome: ' Ana ', cidade: ' Belo Horizonte ', telefone: '(31) 99999-9999', privacidade: { publico: true }, senha: 'nao-persistir' });
  assert.equal(obterPerfil('consumidor').nome, 'Ana');
  assert.equal(obterPerfil('consumidor').cidade, 'Belo Horizonte');
  assert.equal(obterPerfil('consumidor').privacidade.publico, true);
  assert.equal([...valores.values()].some(valor => valor.includes('nao-persistir')), false);
});

test('valida dados e mantém perfil anterior quando a edição falha', () => {
  salvarPerfil('consumidor', { nome: 'Ana' });
  assert.throws(() => salvarPerfil('consumidor', { nome: ' ' }), /nome/);
  assert.throws(() => salvarPerfil('consumidor', { nome: 'Ana', telefone: '123' }), /telefone/);
  assert.equal(obterPerfil('consumidor').nome, 'Ana');
});

test('empresa exige dados próprios e não sobrescreve o consumidor', () => {
  salvarPerfil('consumidor', { nome: 'Ana' });
  assert.throws(() => salvarPerfil('empresa', { nome: 'Solar' }), /razão social/);
  salvarPerfil('empresa', { nome: 'Solar', razaoSocial: 'Solar Exemplo', cnpj: '12.345.678/0001-90' });
  assert.equal(obterPerfil('empresa').cnpj, '12345678000190');
  assert.equal(obterPerfil('consumidor').nome, 'Ana');
});

test('dados corrompidos e armazenamento indisponível geram falhas explícitas', () => {
  valores.set('geosolar:perfil-preview:v1:consumidor:dados', '{invalido');
  assert.throws(() => obterPerfil('consumidor'), /ler os dados/);
  localStorage.setItem = () => { throw new Error('quota'); };
  assert.throws(() => salvarPerfil('empresa', { nome: 'Solar', razaoSocial: 'Solar', cnpj: '12345678000190' }), /Não foi possível salvar/);
});

test('simulações são isoladas por tipo e atualizadas pelo id', () => {
  const item = { id: 'sim-1', nome: 'Casa', localizacao: 'Belo Horizonte - MG', criadaEm: '2026-10-19T12:00:00Z', economiaMensal: 0 };
  salvarSimulacao('consumidor', item);
  salvarSimulacao('consumidor', { ...item, economiaMensal: 250, token: 'nao-persistir' });
  assert.equal(obterSimulacoes('consumidor').length, 1);
  assert.equal(obterSimulacoes('consumidor')[0].economiaMensal, 250);
  assert.equal(obterSimulacoes('consumidor')[0].token, undefined);
  assert.deepEqual(obterSimulacoes('empresa'), []);
});

test('rejeita resultados negativos, datas inválidas e formatos de dados incorretos', () => {
  assert.throws(() => salvarSimulacao('consumidor', { id: '1', nome: 'Casa', localizacao: 'MG', criadaEm: 'invalida' }), /Revise/);
  assert.throws(() => salvarSimulacao('consumidor', { id: '1', nome: 'Casa', localizacao: 'MG', criadaEm: '2026-10-19', economiaMensal: -1 }), /Revise/);
  valores.set('geosolar:perfil-preview:v1:consumidor:simulacoes', '{}');
  assert.throws(() => obterSimulacoes('consumidor'), /formato inválido/);
  assert.throws(() => obterPerfil('administrador'), /Tipo de perfil/);
});
