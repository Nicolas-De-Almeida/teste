const baseApi = (import.meta.env?.VITE_API_URL ?? "").replace(/\/$/, "");

export function urlImagem(valor) {
    if (typeof valor !== "string") return valor;
    const antiga = valor.match(/^http:\/\/localhost:8080(\/uploads\/[0-9a-f-]{36}\.(?:jpg|png|gif|webp))$/i);
    const caminho = antiga ? antiga[1] : valor;
    return caminho.startsWith("/uploads/") ? `${baseApi}${caminho}` : caminho;
}

export function normalizarImagensProfissional(profissional) {
    if (!profissional || typeof profissional !== "object" || Array.isArray(profissional)) return profissional;
    return {
        ...profissional,
        ...(profissional.foto_perfil_url != null && { foto_perfil_url: urlImagem(profissional.foto_perfil_url) }),
        ...(Array.isArray(profissional.imagens_servicos) && {
            imagens_servicos: profissional.imagens_servicos.map(urlImagem),
        }),
    };
}

export function normalizarImagensUsuario(usuario) {
    if (!usuario || typeof usuario !== "object" || Array.isArray(usuario) || !usuario.profissional) return usuario;
    return { ...usuario, profissional: normalizarImagensProfissional(usuario.profissional) };
}
