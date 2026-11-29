import test from 'node:test';
import assert from 'node:assert/strict';
import dados from '../data/dadosDemonstrativos.json' with { type: 'json' };
import { listarUsuarios, criarUsuario, buscarUsuario, entrar, atualizarUsuario } from './api.js';
import { obterSimulacoesDemonstrativas } from './perfilService.js';

test('JSON central possui IDs únicos e todos os relacionamentos válidos', () => {
  for (const lista of Object.values(dados)) assert.equal(new Set(lista.map(x => x.id)).size, lista.length);
  const usuarios=new Set(dados.usuarios.map(u=>u.id)), profissionais=new Set(dados.profissionais.map(p=>p.id)), simulacoes=new Set(dados.simulacoes.map(s=>s.id));
  for (const u of dados.usuarios.filter(u => u.tipo_usuario === 'PROFISSIONAL')) {
    assert.ok(
      profissionais.has(u.id),
      `Profissional não encontrado para o usuário ${u.id}`
    );
  }
  for(const a of dados.avaliacoes) { assert.ok(usuarios.has(a.usuario_id)); assert.ok(profissionais.has(a.profissional_id)); }
  for(const s of dados.simulacoes) assert.ok(usuarios.has(s.usuario_id));
  for(const r of dados.resultados) { assert.ok(simulacoes.has(r.simulacao_id)); assert.equal(dados.simulacoes.find(s=>s.id===r.simulacao_id).usuario_id,r.usuario_id); }
  assert.doesNotMatch(JSON.stringify(dados), /"(?:senha|senha_hash|token|cpf_cnpj)"/);
});

test('serviços demonstrativos não acessam rede nem retêm senhas ou documentos', async () => {
  const anterior=globalThis.fetch; globalThis.fetch=()=>{throw new Error('Acesso à rede proibido');};
  try {
    assert.ok((await listarUsuarios()).length);
    assert.equal((await entrar({modo:'EMPRESA'})).tipo_usuario,'PROFISSIONAL');
    const conta=await criarUsuario({nome:'Pessoa de teste',email:'teste@exemplo.com',tipo_usuario:'CONSUMIDOR',senha:'nao-guardar',profissional:{cpf_cnpj:'nao-guardar'}});
    const editada=await atualizarUsuario(conta._id,{nome:'Nome atualizado',tipo_usuario:'ADMIN',senha:'nao-guardar'});
    assert.equal(editada.tipo_usuario,'CONSUMIDOR');
    assert.equal((await buscarUsuario(conta._id)).nome,'Nome atualizado');
    assert.doesNotMatch(JSON.stringify(await listarUsuarios()),/nao-guardar/);
  } finally {globalThis.fetch=anterior;}
});

test('Minha Conta exibe apenas exemplos relacionados ao usuário selecionado', () => {
  globalThis.localStorage={getItem:()=>null};
  const usuario=dados.usuarios.find(u=>u.tipo_usuario==='CONSUMIDOR');
  const lista=obterSimulacoesDemonstrativas('consumidor',usuario);
  assert.ok(lista.length);
  for(const item of lista){const s=dados.simulacoes.find(s=>s.id===item.id);assert.equal(s.usuario_id,usuario.id);assert.ok(dados.resultados.some(r=>r.id===item.resultadoId));}
  assert.deepEqual(obterSimulacoesDemonstrativas('empresa'),[]);
});
