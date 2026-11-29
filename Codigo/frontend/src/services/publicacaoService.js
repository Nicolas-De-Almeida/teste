import dados from "../data/dadosDemonstrativos.json" with { type: "json" };
import { obterUsuariosLocais } from "./api.js";
import { obterPerfilDemonstrativo, obterSimulacoesDemonstrativas } from "./perfilService.js";

export function obterStatusPublicacao(conta, perfil) {
    const status = conta?.profissional?.status_aprovacao ?? "PENDENTE";
    if (status === "REJEITADO") return { codigo: status, rotulo: "Publicação não aprovada", publicado: false };
    if (status !== "APROVADO") return { codigo: "PENDENTE", rotulo: "Aguardando aprovação", publicado: false };
    if (!perfil.privacidade.publico) return { codigo: "PRIVADO", rotulo: "Aprovado · perfil privado", publicado: false };
    return { codigo: "PUBLICADO", rotulo: "Publicação liberada", publicado: true };
}

export function obterPerfilPublicoUsuario(id) {
    const conta = obterUsuariosLocais().find(u => u.id === id);
    if (!conta) return null;
    const tipo = conta.tipo_usuario === "PROFISSIONAL" ? "empresa" : "consumidor";
    const perfil = obterPerfilDemonstrativo(tipo, conta);
    if (!perfil.privacidade.publico) return null;
    if (tipo === "empresa" && !obterStatusPublicacao(conta, perfil).publicado) return null;
    const economia = perfil.privacidade.mostrarEconomia
        ? obterSimulacoesDemonstrativas(tipo, conta).reduce((total, s) => total + (s.economiaMensal ?? 0), 0) : null;
    return { id: conta.id, nome: perfil.nome, bio: perfil.bio, fotoPerfil: perfil.fotoPerfil,
        cidade: perfil.privacidade.mostrarCidade ? [perfil.cidade, perfil.uf].filter(Boolean).join(" - ") : "",
        economiaMensal: economia,
        avaliacoes: perfil.privacidade.mostrarAvaliacoes ? dados.avaliacoes.filter(a => a.usuario_id === id).map(a => ({
            id: a.id, nota: a.nota, comentario: a.comentario, profissionalId: a.profissional_id,
        })) : [],
    };
}

export function listarProfissionaisPublicos() {
    return obterUsuariosLocais().filter(u => u.tipo_usuario === "PROFISSIONAL").flatMap(conta => {
        const perfil = obterPerfilDemonstrativo("empresa", conta);
        const status = obterStatusPublicacao(conta, perfil);
        if (!status.publicado) return [];
        const base = dados.profissionais.find(p => p.id === conta.id);
        const cidade = perfil.privacidade.mostrarCidade ? perfil.cidade : "";
        const uf = perfil.privacidade.mostrarCidade ? perfil.uf : "";
        // Projeção explícita: campos privados do cadastro nunca entram na lista.
        return [{ id: conta.id, slug: base?.slug, nome: perfil.nome, nome_publico: perfil.nome,
            cidade, uf, cidade_uf: [cidade, uf].filter(Boolean).join(" - "),
            regiao: perfil.privacidade.mostrarCidade ? (base?.regiao || cidade) : "",
            regiao_atendimento: perfil.privacidade.mostrarCidade ? (conta.profissional.regioes || []).join(", ") : "",
            descricao: perfil.bio, telefone: perfil.telefone,
            email_contato: conta.profissional.email_contato || "",
            servicos: conta.profissional.servicos || [], foto_perfil_url: perfil.fotoPerfil,
            imagem: perfil.fotoPerfil || base?.imagem || "", imagens_servicos: perfil.fotosTrabalhos,
            avaliacao: base?.avaliacao ?? 0, totalAvaliacoes: base?.totalAvaliacoes ?? 0,
            demonstrativo: conta.demonstrativo === true, status_publicacao: status.rotulo,
            economiaMensal: perfil.privacidade.mostrarEconomia ? obterPerfilPublicoUsuario(conta.id).economiaMensal : null,
        }];
    });
}

export function listarAvaliacoesPublicas(profissionalId) {
    return dados.avaliacoes.filter(a => a.profissional_id === profissionalId).map(a => {
        const autor = obterPerfilPublicoUsuario(a.usuario_id);
        const identificavel = autor && autor.avaliacoes.some(item => item.id === a.id);
        return { id: a.id, nota: a.nota, comentario: a.comentario, data_criacao: a.data_criacao,
            nome_usuario: identificavel ? autor.nome : "Usuário anônimo",
            foto_usuario_url: identificavel ? autor.fotoPerfil : "",
            usuario_id: identificavel ? autor.id : null,
        };
    });
}
