import { validarReferenciaImagem, validarFotos, prepararFotos } from "./imagensService.js";
import { normalizarImagensUsuario } from "./urlImagens.js";
// Cadastro local da prévia: não autentica e não guarda senhas ou documentos.
// A integração autenticada continua sob responsabilidade do backend.
import dados from "../data/dadosDemonstrativos.json" with { type: "json" };

export const contasNaApi = Boolean(import.meta.env && import.meta.env.VITE_CONTA_SOURCE !== "demo");
const baseApi = (import.meta.env?.VITE_API_URL ?? "").replace(/\/$/, "");

export function requisitarApi(caminho, { method = "GET", dados, signal } = {}) {
    return requisicao(caminho, { method, signal, body: dados === undefined ? undefined : JSON.stringify(dados) });
}

async function requisicao(caminho, { method = "GET", body, signal } = {}) {
    const headers = { Accept: "application/json" };
    if (body != null && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
    if (method !== "GET") {
        const { headerName, token } = await requisicao("/usuarios/csrf", { signal });
        headers[headerName] = token;
    }
    const rota = caminho.startsWith("/api/") ? caminho : "/api" + caminho;
    const resposta = await fetch(baseApi + rota, { method, credentials: "include", headers, body, signal });
    const texto = await resposta.text();
    let valor = texto || null;
    if (texto) {
        try { valor = JSON.parse(texto); } catch { /* Algumas rotas retornam texto. */ }
    }
    if (!resposta.ok) {
        const mensagem = typeof valor === "string" ? valor : valor?.erro ?? valor?.message;
        throw Object.assign(new Error(mensagem || "O servidor recusou o pedido."), { status: resposta.status });
    }
    return Array.isArray(valor) ? valor.map(normalizarImagensUsuario) : normalizarImagensUsuario(valor);
}

const CHAVE = "geosolar:cadastros:v1";
let memoria = null;

function semSegredos(valor) {
    if (Array.isArray(valor)) return valor.map(semSegredos);
    if (valor && typeof valor === "object") return Object.fromEntries(Object.entries(valor)
        .filter(([chave]) => !["senha", "confirmarSenha", "senha_hash", "token", "cpf_cnpj", "_id"].includes(chave))
        .map(([chave, item]) => [chave, semSegredos(item)]));
    return valor;
}

export function obterUsuariosLocais() {
    // A leitura é repetida para refletir alterações de outra aba.
    try {
        const salvo = typeof localStorage === "undefined" ? null : localStorage.getItem(CHAVE);
        const lista = typeof localStorage === "undefined" ? (memoria ?? dados.usuarios) : salvo === null ? dados.usuarios : JSON.parse(salvo);
        if (!Array.isArray(lista) || lista.some(u => !u || typeof u.id !== "string")) throw new Error("formato");
        return structuredClone(lista);
    } catch {
        throw new Error("Não foi possível ler os cadastros salvos neste navegador.");
    }
}

function gravarUsuarios(lista) {
    const limpa = semSegredos(lista);
    try {
        if (typeof localStorage !== "undefined") localStorage.setItem(CHAVE, JSON.stringify(limpa));
        memoria = limpa;
    } catch {
        throw new Error("Não foi possível salvar o cadastro. O armazenamento está cheio ou bloqueado.");
    }
}

function publico(usuario) {
    if (!usuario) throw new Error("Cadastro local não encontrado.");
    return { ...structuredClone(usuario), _id: usuario.id };
}

export function atualizarCadastroLocal(id, entrada) {
    const usuarios = obterUsuariosLocais();
    const indice = usuarios.findIndex(u => u.id === id);
    if (indice < 0) throw new Error("Cadastro local não encontrado.");
    const atual = usuarios[indice];
    const novo = semSegredos(entrada);
    const email = (novo.email ?? atual.email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        const erro = new Error("E-mail inválido."); erro.campo = "email"; throw erro;
    }
    if (usuarios.some(u => u.id !== id && u.email === email)) {
        const erro = new Error("Este e-mail já foi cadastrado."); erro.campo = "email"; throw erro;
    }
    const profissional = atual.profissional ? { ...atual.profissional, ...novo.profissional,
        // O titular não pode aprovar a própria publicação.
        status_aprovacao: atual.profissional.status_aprovacao ?? "PENDENTE",
    } : undefined;
    const perfil = novo.perfil ?? (novo.privacidade
        ? { ...atual.perfil, privacidade: novo.privacidade,
            bio: novo.bio ?? atual.perfil?.bio, telefone: novo.telefone ?? atual.perfil?.telefone }
        : atual.perfil);
    usuarios[indice] = { ...atual, ...novo, email, id: atual.id, tipo_usuario: atual.tipo_usuario,
        demonstrativo: atual.demonstrativo === true, profissional,
        email_verificado: email === atual.email ? atual.email_verificado : false,
        ...(perfil ? { perfil: { ...perfil,
            nome: profissional?.nome_publico || novo.nome || perfil.nome,
            ...(novo.cidade_uf ? { cidade: novo.cidade_uf.split(" - ")[0], uf: novo.cidade_uf.split(" - ").at(-1) } : {}),
            ...(novo.profissional ? { telefone: profissional.telefone ?? perfil.telefone,
                bio: profissional.descricao ?? perfil.bio, fotoPerfil: profissional.foto_perfil_url ?? "",
                fotosTrabalhos: profissional.imagens_servicos ?? [] } : {}),
        } } : {}),
    };
    if (profissional) {
        profissional.foto_perfil_url = validarReferenciaImagem(profissional.foto_perfil_url ?? "");
        profissional.imagens_servicos = validarFotos(profissional.imagens_servicos ?? []);
        if (usuarios[indice].perfil) {
            delete usuarios[indice].perfil.fotoPerfil;
            delete usuarios[indice].perfil.fotosTrabalhos;
        }
    }
    gravarUsuarios(usuarios);
    return publico(usuarios[indice]);
}

export async function listarUsuarios() { return obterUsuariosLocais().map(publico); }
export async function buscarUsuario(id) { return publico(obterUsuariosLocais().find(u => u.id === id)); }

export async function entrar({ modo, identificador = "", senha }) {
    if (contasNaApi) return entrarNaApi({ modo, identificador, senha });
    const tipo = modo === "EMPRESA" ? "PROFISSIONAL" : "CONSUMIDOR";
    const lista = obterUsuariosLocais().filter(u => u.tipo_usuario === tipo);
    // O atalho abre somente exemplos identificados como demonstração.
    // Cadastros criados pelo usuário são abertos explicitamente na tela de login.
    const usuario = !identificador || modo === "EMPRESA"
        ? lista.find(u => u.demonstrativo === true)
        : lista.find(u => u.email === identificador.trim().toLowerCase());
    return publico(usuario);
}

export async function criarUsuario(entrada, fotos = {}) {
    if (contasNaApi) return criarNaApi(entrada, fotos);
    if (fotos.fotoPerfil || fotos.imagensServicos?.length) {
        const imagens = await prepararFotos({ foto: fotos.fotoPerfil, arquivos: fotos.imagensServicos });
        entrada = { ...entrada, profissional: { ...entrada.profissional, ...imagens } };
    }
    const usuarios = obterUsuariosLocais();
    const novo = semSegredos(entrada);
    const email = String(novo.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        const erro = new Error("E-mail inválido."); erro.campo = "email"; throw erro;
    }
    if (!String(novo.nome ?? "").trim() || !["CONSUMIDOR", "PROFISSIONAL"].includes(novo.tipo_usuario)) {
        throw new Error("Revise o nome e o tipo do cadastro.");
    }
    if (usuarios.some(u => u.email === email)) {
        const erro = new Error("Este e-mail já foi cadastrado."); erro.campo = "email"; throw erro;
    }
    const usuario = { ...novo, email, id: crypto.randomUUID(), demonstrativo: false,
        email_verificado: false, criado_em: new Date().toISOString(),
        ...(novo.tipo_usuario === "PROFISSIONAL" ? { profissional: { ...novo.profissional,
            status_aprovacao: "PENDENTE", foto_perfil_url: novo.profissional?.foto_perfil_url ?? "",
            imagens_servicos: novo.profissional?.imagens_servicos ?? [],
        } } : {}),
    };
    if (usuario.tipo_usuario !== "PROFISSIONAL") delete usuario.profissional;
    if (usuario.profissional) {
        usuario.profissional.foto_perfil_url = validarReferenciaImagem(usuario.profissional.foto_perfil_url);
        usuario.profissional.imagens_servicos = validarFotos(usuario.profissional.imagens_servicos);
    }
    usuarios.push(usuario);
    gravarUsuarios(usuarios);
    return publico(usuario);
}

export async function atualizarUsuario(id, entrada) {
    if (contasNaApi) return atualizarNaApi(id, entrada);
    return atualizarCadastroLocal(id, entrada);
}
export async function excluirUsuario(id) {
    if (contasNaApi) return excluirNaApi(id);
    gravarUsuarios(obterUsuariosLocais().filter(u => u.id !== id));
    // Remove também a edição legada para não restaurar dados de uma conta excluída.
    for (const tipo of ["consumidor", "empresa"]) {
        localStorage.removeItem(`geosolar:perfil-preview:v1:${tipo}:${encodeURIComponent(id)}:dados`);
        localStorage.removeItem(`geosolar:perfil-preview:v1:${tipo}:${encodeURIComponent(id)}:simulacoes`);
    }
}
// Cadastro (com fotos opcionais, só para profissional)
async function criarNaApi(dados, fotos = {}) {
    const { fotoPerfil = null, imagensServicos = [] } = fotos;

    // O formulário usa senha
    const dadosFormatados = {
        ...dados,
        senha_hash: dados.senha,
    };
    delete dadosFormatados.senha;

    if (!fotoPerfil && imagensServicos.length === 0) {
        return await requisicao("/usuarios/cadastrar", {
            method: "POST",
            body: JSON.stringify(dadosFormatados),
        });
    }

    // Com fotos: os dados vão como JSON dentro de uma parte e as imagens como arquivos
    const corpo = new FormData();
    corpo.append("dados", new Blob([JSON.stringify(dadosFormatados)], { type: "application/json" }));
    if (fotoPerfil) corpo.append("foto_perfil", fotoPerfil);
    imagensServicos.forEach((arquivo) => corpo.append("imagens_servicos", arquivo));

    return await requisicao("/usuarios/cadastrar", { method: "POST", body: corpo });
}

// Login
async function entrarNaApi({ modo, identificador, senha }) {
    if (modo === "EMPRESA") {
        const cpfCnpjLimpo = identificador.replace(/\D/g, "");
        return await requisicao("/usuarios/login/profissional", {
            method: "POST",
            body: JSON.stringify({
                profissional: { cpf_cnpj: cpfCnpjLimpo },
                senha_hash: senha,
            }),
        });
    } else {
        return await requisicao("/usuarios/login/consumidor", {
            method: "POST",
            body: JSON.stringify({
                email: identificador.trim().toLowerCase(),
                senha_hash: senha,
            }),
        });
    }
}

// Atualizar Perfil
async function atualizarNaApi(idUsuario, dados) {
    return await requisicao(`/usuarios/${idUsuario}`, {
        method: "PUT",
        body: JSON.stringify(dados),
    });
}

// Excluir Conta
async function excluirNaApi(idUsuario) {
    return await requisicao(`/usuarios/${idUsuario}`, {
        method: "DELETE",
    });
}

// Enviar fotos novas de um profissional já cadastrado
export async function enviarFotos(idUsuario, { fotoPerfil = null, imagensServicos = [] }) {
    if (!contasNaApi) {
        const conta = await buscarUsuario(idUsuario);
        const imagens = await prepararFotos({ foto: fotoPerfil, arquivos: imagensServicos,
            atual: conta.profissional?.foto_perfil_url ?? "", atuais: conta.profissional?.imagens_servicos ?? [] });
        return atualizarCadastroLocal(idUsuario, { profissional: imagens });
    }
    const corpo = new FormData();
    if (fotoPerfil) corpo.append("foto_perfil", fotoPerfil);
    imagensServicos.forEach((arquivo) => corpo.append("imagens_servicos", arquivo));

    return await requisicao(`/usuarios/${idUsuario}/fotos`, { method: "POST", body: corpo });
}

// Sair (apaga a sessão no backend)
export async function sairDaConta() {
    return await requisicao("/usuarios/logout", { method: "POST" });
}

// Pergunta ao backend quem está logado (dá erro 401 se a sessão acabou)
export async function consultarSessao() {
    return await requisicao("/usuarios/me");
}

// Confirmar e-mail (o token vem do link enviado por e-mail)
export async function confirmarEmail(token) {
    return await requisicao("/usuarios/confirmar-email", {
        method: "POST",
        body: JSON.stringify({ token }),
    });
}

// Pedir um novo e-mail de confirmação
export async function reenviarConfirmacaoEmail() {
    return await requisicao("/usuarios/reenviar-confirmacao", { method: "POST" });
}

// Recuperar senha: pede o link por e-mail (consumidor) ou CPF/CNPJ (empresa)
export async function solicitarRecuperacaoSenha({ modo, identificador }) {
    if (!contasNaApi) return { demonstrativo: true };
    return await requisicao("/usuarios/recuperar-senha", {
        method: "POST",
        body: JSON.stringify({ modo, identificador }),
    });
}

// Define a senha nova usando o token que veio no link do e-mail
export async function redefinirSenha({ token, senha }) {
    if (!contasNaApi) return { demonstrativo: true };
    return await requisicao("/usuarios/redefinir-senha", {
        method: "POST",
        body: JSON.stringify({ token, senha }),
    });
}