export function sinalComPrazo(signal) {
    const prazo = AbortSignal.timeout(12000);
    return signal ? AbortSignal.any([signal, prazo]) : prazo;
}

const caminhoAvaliacoes = (id) =>
    `/api/profissionais/${encodeURIComponent(id)}/avaliacoes`;

export async function consultarSessaoAvaliacoes(apiUrl, profissionalId, signal) {
    const resposta = await fetch(`${apiUrl}${caminhoAvaliacoes(profissionalId)}/sessao`, {
        credentials: "include",
        cache: "no-store",
        signal: sinalComPrazo(signal)
    });

    if (resposta.status === 401 || resposta.status === 403) return null;
    if (!resposta.ok) {
        throw new Error("Não foi possível verificar sua sessão para avaliar.");
    }

    const sessao = await resposta.json();
    if (!sessao?.usuario?.id || sessao.usuario.tipo_usuario !== "CONSUMIDOR" ||
        sessao.csrf?.headerName !== "X-CSRF-TOKEN" || !sessao.csrf.token) {
        throw new Error("A sessão de avaliações retornou dados inválidos.");
    }
    return sessao;
}

export async function alterarAvaliacaoAPI(apiUrl, profissionalId, avaliacaoId, metodo, dados) {
    let corpo;
    if (metodo !== "DELETE") {
        if (!Number.isInteger(dados?.nota) || dados.nota < 1 || dados.nota > 5 ||
            typeof dados.comentario !== "string" || !dados.comentario.trim() ||
            dados.comentario.length > 1000) {
            throw new Error("Informe uma nota de 1 a 5 e um comentário de até 1000 caracteres.");
        }
        corpo = { nota: dados.nota, comentario: dados.comentario.trim() };
    }

    const sessao = await consultarSessaoAvaliacoes(apiUrl, profissionalId);
    if (!sessao) {
        throw new Error("Entre com uma sessão real de consumidor para avaliar.");
    }

    const caminho = caminhoAvaliacoes(profissionalId) +
        (avaliacaoId ? `/${encodeURIComponent(avaliacaoId)}` : "");
    const resposta = await fetch(`${apiUrl}${caminho}`, {
        method: metodo,
        signal: sinalComPrazo(),
        credentials: "include",
        headers: {
            [sessao.csrf.headerName]: sessao.csrf.token,
            ...(corpo ? { "Content-Type": "application/json" } : {})
        },
        body: corpo ? JSON.stringify(corpo) : undefined
    });

    if (!resposta.ok) {
        const erro = await resposta.json().catch(() => null);
        const mensagens = {
            401: "Sua sessão expirou. Entre novamente.",
            403: "Sua sessão não permite esta operação. Entre novamente.",
            404: "Profissional ou avaliação não encontrado.",
            409: "Você já avaliou este profissional.",
            503: "Avaliações temporariamente indisponíveis. Tente novamente mais tarde."
        };
        throw new Error(erro?.erro || mensagens[resposta.status] ||
            `Não foi possível concluir a operação (${resposta.status}).`);
    }

    return resposta.status === 204 ? null : resposta.json();
}
