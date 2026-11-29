import { contasNaApi } from "../services/api";

const opcoes = [
    ["publico", "Perfil público"],
    ["mostrarCidade", "Mostrar cidade no perfil público"],
    ["mostrarEconomia", "Permitir compartilhar minha economia"],
    ["mostrarAvaliacoes", "Permitir identificar minhas avaliações"],
];

export default function PrivacidadePerfil({ valor, onChange }) {
    return (
        <fieldset className="space-y-2 rounded-lg border border-zinc-200 p-4">
            <legend className="px-2 font-semibold text-[#123C37]">Privacidade</legend>
            {opcoes.filter(([campo]) => !contasNaApi || campo !== "mostrarEconomia").map(([campo, rotulo]) => (
                <label key={campo} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-[#123C37]"
                        checked={valor[campo] === true}
                        onChange={evento => onChange({ ...valor, [campo]: evento.target.checked })} />
                    {rotulo}
                </label>
            ))}
        </fieldset>
    );
}
