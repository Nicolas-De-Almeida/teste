const MENSAGEM_CONTATO =
    "Olá! Encontrei seu perfil no GeoSolar e gostaria de conhecer seus serviços de energia solar.";

/**
 * O cadastro do GeoSolar solicita telefone brasileiro com DDD.
 * Aceita (31) 99999-9999, 31999999999 e +55 31 99999-9999.
 * Não abre links com números incompletos ou formatos desconhecidos.
 */
export function gerarLinkWhatsApp(telefone) {
    if (typeof telefone !== "string") return null;

    const texto = telefone.trim();
    if (texto.startsWith("+") && !texto.startsWith("+55")) return null;

    let digitos = texto.replace(/\D/g, "");
    if (digitos.length === 10 || digitos.length === 11) {
        digitos = `55${digitos}`;
    }

    // DDI 55 + DDD válido + telefone local com 8 ou 9 dígitos.
    if (!/^55[1-9]\d[2-9]\d{7,8}$/.test(digitos)) {
        return null;
    }

    return `https://wa.me/${digitos}?text=${encodeURIComponent(MENSAGEM_CONTATO)}`;
}
