import { useState } from "react";
import { lerFoto, MAX_FOTOS_TRABALHOS } from "../services/imagensService";

export default function FotosPerfil({ foto = "", fotos = [], profissional = false, onChange, disabled = false, onProcessando }) {
    const [erro, setErro] = useState("");
    const [lendo, setLendo] = useState(false);
    async function selecionar(evento, galeria) {
        const arquivos = Array.from(evento.target.files || []);
        evento.target.value = "";
        if (!arquivos.length || lendo || disabled) return;
        setErro("");
        if (galeria && fotos.length + arquivos.length > MAX_FOTOS_TRABALHOS) {
            setErro("Adicione até 6 fotos de trabalhos."); return;
        }
        setLendo(true); onProcessando?.(true);
        try {
            const imagens = await Promise.all(arquivos.map(lerFoto));
            onChange(galeria ? { foto, fotos: [...fotos, ...imagens] } : { foto: imagens[0], fotos });
        } catch (e) { setErro(e.message); }
        finally { setLendo(false); onProcessando?.(false); }
    }
    return (
        <fieldset disabled={disabled || lendo} className="min-w-0 space-y-4 rounded-lg border border-[#B4C3B8] bg-white p-5">
            <legend className="px-2 text-lg font-semibold text-[#123C37]">Fotos do perfil</legend>
            <p className="text-xs text-[#425B51]">JPG, PNG ou WebP, até 300 KB por foto. As imagens são salvas ao confirmar o formulário.</p>
            <div className="flex flex-wrap items-center gap-4">
                {foto && <img src={foto} alt="Prévia da foto de perfil" className="h-20 w-20 rounded-full object-cover" />}
                <label className="min-w-0 flex-1 text-sm">Foto de perfil
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => selecionar(e, false)} className="mt-2 block w-full text-xs" />
                </label>
                {foto && <button type="button" onClick={() => onChange({ foto: "", fotos })} className="text-sm text-red-700 underline">Remover foto de perfil</button>}
            </div>
            {profissional && <>
                <label className="block text-sm">Fotos de trabalhos ({fotos.length}/{MAX_FOTOS_TRABALHOS})
                    <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => selecionar(e, true)} className="mt-2 block w-full text-xs" />
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {fotos.map((src, i) => <div key={src + i} className="min-w-0">
                        <img src={src} alt={`Prévia do trabalho ${i + 1}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                        <button type="button" onClick={() => onChange({ foto, fotos: fotos.filter((_, indice) => indice !== i) })} className="mt-1 text-xs text-red-700 underline" aria-label={`Remover foto do trabalho ${i + 1}`}>Remover</button>
                    </div>)}
                </div>
            </>}
            {lendo && <p role="status" className="text-sm">Lendo fotos…</p>}
            {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        </fieldset>
    );
}
