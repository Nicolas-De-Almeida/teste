// Mesmas regras do backend: JPG, PNG, GIF ou WEBP, até 5 MB, até 10 fotos de serviços
export const MAX_FOTOS_SERVICOS = 10;
const LIMITE_BYTES = 5 * 1024 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/gif", "image/webp"];

function validarArquivo(arquivo) {
    if (!TIPOS.includes(arquivo.type)) {
        return `"${arquivo.name}" não é uma imagem válida (use JPG, PNG, GIF ou WEBP).`;
    }
    if (arquivo.size > LIMITE_BYTES) {
        return `"${arquivo.name}" passa de 5 MB.`;
    }
    return null;
}

// Devolve os erros por campo: { foto_perfil, imagens_servicos } (vazio se estiver tudo certo)
export function validarImagens(fotoPerfil, imagensServicos, quantidadeAtual = 0) {
    const erros = {};

    if (fotoPerfil) {
        const erro = validarArquivo(fotoPerfil);
        if (erro) erros.foto_perfil = erro;
    }

    for (const arquivo of imagensServicos) {
        const erro = validarArquivo(arquivo);
        if (erro) {
            erros.imagens_servicos = erro;
            break;
        }
    }

    if (!erros.imagens_servicos && quantidadeAtual + imagensServicos.length > MAX_FOTOS_SERVICOS) {
        erros.imagens_servicos = `No máximo ${MAX_FOTOS_SERVICOS} fotos de serviços (você já tem ${quantidadeAtual}).`;
    }

    return erros;
}