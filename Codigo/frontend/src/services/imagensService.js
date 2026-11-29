export const MAX_FOTOS_TRABALHOS = 6;
export const MAX_BYTES_FOTO = 300 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

export function validarReferenciaImagem(valor) {
    if (typeof valor !== "string") throw new Error("Imagem inválida.");
    if (!valor) return valor;
    if (valor.startsWith("/") && !valor.startsWith("//") && !/[\\\\\r\n]/.test(valor)) return valor;
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(valor) && valor.length <= Math.ceil(MAX_BYTES_FOTO * 4 / 3) + 100) return valor;
    throw new Error("Use uma foto JPG, PNG ou WebP de até 300 KB.");
}
export function validarFotos(fotos = []) {
    if (!Array.isArray(fotos) || fotos.length > MAX_FOTOS_TRABALHOS) throw new Error("Adicione até 6 fotos de trabalhos.");
    return fotos.map(validarReferenciaImagem).filter(Boolean);
}
export async function lerFoto(arquivo) {
    if (!arquivo) return "";
    if (!TIPOS.includes(arquivo.type) || arquivo.size <= 0 || arquivo.size > MAX_BYTES_FOTO) throw new Error("Use uma foto JPG, PNG ou WebP de até 300 KB.");
    const valor = await new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(leitor.result);
        leitor.onerror = () => reject(new Error("Não foi possível ler a foto. Selecione-a novamente."));
        leitor.onabort = () => reject(new Error("Leitura da foto cancelada."));
        leitor.readAsDataURL(arquivo);
    });
    return validarReferenciaImagem(valor);
}
export async function prepararFotos({ foto, arquivos = [], atuais = [], atual = "" }) {
    if (atuais.length + arquivos.length > MAX_FOTOS_TRABALHOS) throw new Error("Adicione até 6 fotos de trabalhos.");
    const [fotoPerfil, novas] = await Promise.all([foto ? lerFoto(foto) : Promise.resolve(atual), Promise.all(arquivos.map(lerFoto))]);
    return { foto_perfil_url: validarReferenciaImagem(fotoPerfil), imagens_servicos: validarFotos([...atuais, ...novas]) };
}
