import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import dados from "../data/dadosDemonstrativos.json" with { type: "json" };
import { obterUsuariosLocais, criarUsuario, atualizarUsuario, buscarUsuario, excluirUsuario } from "./api.js";
import { obterPerfilDemonstrativo, salvarPerfil } from "./perfilService.js";
import { listarProfissionaisPublicos, obterStatusPublicacao, obterPerfilPublicoUsuario, listarAvaliacoesPublicas } from "./publicacaoService.js";
import { validarReferenciaImagem, validarFotos, prepararFotos } from "./imagensService.js";

let valores;
beforeEach(() => {
    valores = new Map();
    globalThis.localStorage = { getItem: k => valores.get(k) ?? null, setItem: (k, v) => valores.set(k, v), removeItem: k => valores.delete(k) };
});
const foto = "data:image/png;base64,aGVsbG8=";

test("privacidade profissional altera lista e leitura pública por id", () => {
    const conta = obterUsuariosLocais().find(u => u.tipo_usuario === "PROFISSIONAL");
    const perfil = obterPerfilDemonstrativo("empresa", conta);
    assert.ok(listarProfissionaisPublicos().some(p => p.id === conta.id));
    salvarPerfil("empresa", { ...perfil, privacidade: { ...perfil.privacidade, publico: false } }, conta.id);
    assert.equal(listarProfissionaisPublicos().some(p => p.id === conta.id), false);
    assert.equal(obterPerfilPublicoUsuario(conta.id), null);
    salvarPerfil("empresa", { ...perfil, fotoPerfil: foto, fotosTrabalhos: [foto],
        privacidade: { ...perfil.privacidade, publico: true, mostrarCidade: false } }, conta.id);
    const publico = listarProfissionaisPublicos().find(p => p.id === conta.id);
    assert.equal(publico.cidade, "");
    assert.equal(publico.regiao_atendimento, "");
    assert.equal(publico.foto_perfil_url, foto);
    assert.deepEqual(publico.imagens_servicos, [foto]);
    assert.equal(publico.perfil, undefined);
    assert.equal(publico.cnpj, undefined);
    assert.equal(publico.email, undefined);
});

test("economia e avaliações de consumidor exigem consentimento e perfil público", () => {
    const avaliacao = dados.avaliacoes[0];
    const conta = obterUsuariosLocais().find(u => u.id === avaliacao.usuario_id);
    const perfil = obterPerfilDemonstrativo("consumidor", conta);
    salvarPerfil("consumidor", { ...perfil, privacidade: { publico: true } }, conta.id);
    assert.equal(obterPerfilPublicoUsuario(conta.id).economiaMensal, null);
    assert.deepEqual(obterPerfilPublicoUsuario(conta.id).avaliacoes, []);
    assert.equal(listarAvaliacoesPublicas(avaliacao.profissional_id)[0].nome_usuario, "Usuário anônimo");
    salvarPerfil("consumidor", { ...perfil, privacidade: { publico: true, mostrarEconomia: true, mostrarAvaliacoes: true } }, conta.id);
    assert.equal(typeof obterPerfilPublicoUsuario(conta.id).economiaMensal, "number");
    assert.equal(listarAvaliacoesPublicas(avaliacao.profissional_id)[0].nome_usuario, perfil.nome);
    salvarPerfil("consumidor", { ...perfil, privacidade: { publico: false, mostrarAvaliacoes: true } }, conta.id);
    assert.equal(obterPerfilPublicoUsuario(conta.id), null);
    assert.equal(listarAvaliacoesPublicas(avaliacao.profissional_id)[0].usuario_id, null);
});

test("cadastro novo preserva dados e fotos e não libera a própria publicação", async () => {
    const conta = await criarUsuario({ tipo_usuario: "PROFISSIONAL", nome: "Responsável Teste", email: "nova@exemplo.com", senha: "nao-guardar",
        cidade_uf: "Contagem - MG", profissional: { nome_publico: "Minha Solar", status_aprovacao: "APROVADO", foto_perfil_url: foto, imagens_servicos: [foto], cpf_cnpj: "nao-guardar" } });
    assert.equal(conta.profissional.status_aprovacao, "PENDENTE");
    assert.equal((await buscarUsuario(conta.id)).profissional.foto_perfil_url, foto);
    const perfil = obterPerfilDemonstrativo("empresa", conta);
    assert.equal(perfil.nome, "Minha Solar");
    assert.equal(perfil.privacidade.publico, false);
    salvarPerfil("empresa", { ...perfil, privacidade: { publico: true } }, conta.id);
    const editada = await atualizarUsuario(conta.id, { profissional: { status_aprovacao: "APROVADO", nome_publico: "Minha Solar editada" } });
    assert.equal(editada.profissional.status_aprovacao, "PENDENTE");
    assert.equal(obterPerfilDemonstrativo("empresa", editada).nome, "Minha Solar editada");
    assert.equal(obterStatusPublicacao(editada, perfil).codigo, "PENDENTE");
    assert.equal(listarProfissionaisPublicos().some(p => p.id === conta.id), false);
    assert.doesNotMatch(JSON.stringify([...valores.values()]), /nao-guardar/);
    await excluirUsuario(conta.id);
    await assert.rejects(buscarUsuario(conta.id), /não encontrado/);
});

test("edição do cadastro e do perfil usa os mesmos dados após nova leitura", async () => {
    const conta = await criarUsuario({ tipo_usuario: "CONSUMIDOR", nome: "Pessoa Teste", email: "pessoa@exemplo.com", cidade_uf: "Contagem - MG" });
    salvarPerfil("consumidor", { ...obterPerfilDemonstrativo("consumidor", conta), nome: "Novo Nome", bio: "Minha bio", fotoPerfil: foto }, conta.id);
    await atualizarUsuario(conta.id, { nome: "Nome do cadastro", cidade_uf: "Belo Horizonte - MG" });
    const perfil = obterPerfilDemonstrativo("consumidor", conta);
    assert.equal(perfil.nome, "Nome do cadastro");
    assert.equal(perfil.cidade, "Belo Horizonte");
    assert.equal(perfil.bio, "Minha bio");
    assert.equal(perfil.fotoPerfil, foto);
    assert.equal((await buscarUsuario(conta.id)).nome, "Nome do cadastro");
});

test("status distingue publicação, privacidade, pendência e rejeição", () => {
    const perfil = { privacidade: { publico: true } };
    assert.equal(obterStatusPublicacao({ profissional: { status_aprovacao: "APROVADO" } }, perfil).codigo, "PUBLICADO");
    assert.equal(obterStatusPublicacao({ profissional: { status_aprovacao: "APROVADO" } }, { privacidade: { publico: false } }).codigo, "PRIVADO");
    assert.equal(obterStatusPublicacao({ profissional: { status_aprovacao: "REJEITADO" } }, perfil).codigo, "REJEITADO");
    assert.equal(obterStatusPublicacao({}, perfil).codigo, "PENDENTE");
});

test("fotos inválidas e quota não substituem os dados salvos", async () => {
    assert.throws(() => validarReferenciaImagem("javascript:alert(1)"), /foto/);
    assert.throws(() => validarReferenciaImagem("data:image/svg+xml;base64,aGVsbG8="), /foto/);
    assert.throws(() => validarFotos(Array(7).fill(foto)), /até 6/);
    await assert.rejects(prepararFotos({ foto: { type: "image/png", size: 400 * 1024 } }), /300 KB/);
    await assert.rejects(prepararFotos({ foto: { type: "text/plain", size: 10 } }), /300 KB/);
    const conta = obterUsuariosLocais().find(u => u.tipo_usuario === "PROFISSIONAL");
    const anterior = JSON.stringify(await buscarUsuario(conta.id));
    localStorage.setItem = () => { throw new Error("quota"); };
    await assert.rejects(atualizarUsuario(conta.id, { nome: "Não salvar" }), /Não foi possível salvar/);
    assert.equal(JSON.stringify(await buscarUsuario(conta.id)), anterior);
});

test("perfil anônimo de prévia mantém sua própria edição", () => {
    salvarPerfil("consumidor", { nome: "Minha prévia" });
    assert.equal(obterPerfilDemonstrativo("consumidor").nome, "Minha prévia");
});
