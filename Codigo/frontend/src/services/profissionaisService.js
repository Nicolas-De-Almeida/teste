import { contasNaApi } from "./api.js";
import { listarProfissionaisPublicos, listarAvaliacoesPublicas } from "./publicacaoService.js";
import { consultarSessaoAvaliacoes, alterarAvaliacaoAPI, sinalComPrazo } from "./avaliacoesApi.js";
import { normalizarImagensProfissional } from "./urlImagens.js";

const API_URL = (
    import.meta.env?.VITE_API_URL || ""
).replace(/\/$/, "");

async function consultarAPI(caminho, signal) {
    const resposta = await fetch(`${API_URL}${caminho}`, {
        signal: sinalComPrazo(signal),
    });

    if (resposta.status === 404) return null;
    if (!resposta.ok) {
        throw new Error(`Não foi possível consultar os dados (HTTP ${resposta.status}).`);
    }

    return resposta.json();
}

export const usandoDadosDemonstrativos = Boolean(import.meta.env) && !contasNaApi;

function buscarNaDemonstracao(id) {
    return listarProfissionaisPublicos().find(p => p.id === id || p.slug === id) ?? null;
}

export async function carregarListaProfissionais(signal) {
    if (usandoDadosDemonstrativos) return listarProfissionaisPublicos();
    const lista = await consultarAPI("/api/profissionais", signal);
    return lista.map(item => {
        const profissional = normalizarImagensProfissional(item);
        return {
            ...profissional, nome: profissional.nome_publico, imagem: profissional.foto_perfil_url,
            servicos: profissional.servicos ?? [],
        };
    });
}

export async function buscarProfissional(id, signal) {
    if (usandoDadosDemonstrativos) return buscarNaDemonstracao(id);
    return normalizarImagensProfissional(await consultarAPI(`/api/profissionais/${encodeURIComponent(id)}`, signal));
}

export async function buscarAvaliacoes(id, signal) {
    if (usandoDadosDemonstrativos) return listarAvaliacoesPublicas(buscarNaDemonstracao(id)?.id);
    const resultado = await consultarAPI(
        `/api/profissionais/${encodeURIComponent(id)}/avaliacoes`,
        signal
    );

    const avaliacoes = Array.isArray(resultado) ? resultado : resultado?.avaliacoes;
    if (!Array.isArray(avaliacoes)) {
        throw new Error("A API retornou uma lista de avaliações inválida.");
    }
    return avaliacoes;
}

export async function buscarSessaoAvaliacoes(profissionalId, signal) {
    if (usandoDadosDemonstrativos) return null;
    return consultarSessaoAvaliacoes(API_URL, profissionalId, signal);
}

export function salvarAvaliacao(profissionalId, dadosAvaliacao, avaliacaoId) {
    return alterarAvaliacaoAPI(
        API_URL, profissionalId, avaliacaoId,
        avaliacaoId ? "PUT" : "POST", dadosAvaliacao
    );
}

export function excluirAvaliacao(profissionalId, avaliacaoId) {
    return alterarAvaliacaoAPI(API_URL, profissionalId, avaliacaoId, "DELETE");
}
