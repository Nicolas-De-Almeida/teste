import dados from "../data/dadosDemonstrativos.json" with { type: "json" };

let avaliacoes = structuredClone(dados.avaliacoes);

function validar(dadosAvaliacao) {
    const nota = Number(dadosAvaliacao?.nota);
    const comentario = dadosAvaliacao?.comentario?.trim();

    if (
        !Number.isInteger(nota) ||
        nota < 1 ||
        nota > 5 ||
        !comentario ||
        comentario.length > 1000
    ) {
        throw new Error(
            "Informe uma nota de 1 a 5 e um comentário de até 1000 caracteres."
        );
    }

    return { nota, comentario };
}

export function listarAvaliacoesDemonstrativas(profissionalId) {
    return structuredClone(
        avaliacoes.filter(a => a.profissional_id === profissionalId)
    );
}

export function salvarAvaliacaoDemonstrativa(
    profissionalId,
    usuario,
    dadosAvaliacao,
    avaliacaoId = null
) {
    if (!usuario?.id || usuario.tipo_usuario !== "CONSUMIDOR") {
        throw new Error("Entre com uma conta de consumidor para avaliar.");
    }

    const campos = validar(dadosAvaliacao);

    const existente = avaliacoes.find(
        a => a.profissional_id === profissionalId &&
            a.usuario_id === usuario.id
    );

    if (avaliacaoId) {
        const atual = avaliacoes.find(
            a => a.id === avaliacaoId &&
                a.profissional_id === profissionalId
        );

        if (!atual) {
            throw new Error("Avaliação não encontrada.");
        }

        if (atual.usuario_id !== usuario.id) {
            throw new Error("Você só pode editar sua própria avaliação.");
        }

        Object.assign(atual, campos, {
            data_atualizacao: new Date().toISOString()
        });

        return structuredClone(atual);
    }

    if (existente) {
        throw new Error("Você já avaliou este profissional.");
    }

    const nova = {
        id: crypto.randomUUID(),
        profissional_id: profissionalId,
        usuario_id: usuario.id,
        nome_usuario: usuario.nome || "Consumidor",
        ...campos,
        data_criacao: new Date().toISOString()
    };

    avaliacoes = [nova, ...avaliacoes];

    return structuredClone(nova);
}

export function excluirAvaliacaoDemonstrativa(
    profissionalId,
    usuario,
    avaliacaoId
) {
    const indice = avaliacoes.findIndex(
        a => a.id === avaliacaoId &&
            a.profissional_id === profissionalId
    );

    if (indice < 0) {
        throw new Error("Avaliação não encontrada.");
    }

    if (
        !usuario?.id ||
        avaliacoes[indice].usuario_id !== usuario.id
    ) {
        throw new Error("Você só pode excluir sua própria avaliação.");
    }

    avaliacoes.splice(indice, 1);
}