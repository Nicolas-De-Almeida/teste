import { useId } from "react";
import SelectPersonalizado from "./SelectPersonalizado";

const estiloCampo = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 outline-none focus:border-[#123C37] focus:ring-1 focus:ring-[#123C37] disabled:bg-zinc-100 disabled:text-zinc-400";

function MensagemErro({ erro }) {
    if (!erro) return null;
    return <p className="text-sm font-medium text-red-700">{erro}</p>;
}

// Campo de texto simples (também serve para e-mail, senha, arquivo...)
export function Campo({ label, erro, className = "", ...props }) {
    const idGerado = useId();
    const id = props.id ?? idGerado;
    const idErro = `erro-${id}`;
    const ariaDescribedBy = [props["aria-describedby"], erro ? idErro : ""].filter(Boolean).join(" ") || undefined;
    return (
        <div className={`flex flex-col gap-1 text-xs text-zinc-600 ${className}`}>
            <label htmlFor={id}>{label}</label>
            <input {...props} id={id} aria-invalid={Boolean(erro)} aria-describedby={ariaDescribedBy} className={estiloCampo} />
            {erro && <div id={idErro}><MensagemErro erro={erro} /></div>}
        </div>
    );
}

// Campo de texto grande (descrição)
export function CampoTextoLongo({ label, erro, className = "", ...props }) {
    const idGerado = useId();
    const id = props.id ?? idGerado;
    const idErro = `erro-${id}`;
    const ariaDescribedBy = [props["aria-describedby"], erro ? idErro : ""].filter(Boolean).join(" ") || undefined;
    return (
        <div className={`flex flex-col gap-1 text-xs text-zinc-600 ${className}`}>
            <label htmlFor={id}>{label}</label>
            <textarea {...props} id={id} aria-invalid={Boolean(erro)} aria-describedby={ariaDescribedBy} rows={4} className={estiloCampo} />
            {erro && <div id={idErro}><MensagemErro erro={erro} /></div>}
        </div>
    );
}

// Dropdown. opcoes = ( valor: "MG", texto: "Minas Gerais" )
export function SelectEstilizado({
    label,
    erro,
    opcoes,
    placeholder = "Selecione",
    className = "",
    ["aria-describedby"]: ariaDescribedBy,
    ...props
})  {
    const idGerado = useId();
    const id = props.id ?? idGerado;
    return (
        <div className={`flex min-w-0 flex-col gap-1 text-xs text-zinc-600 ${className}`}>
            <label htmlFor={id} id={`${id}-rotulo`}>{label}</label>
            <SelectPersonalizado
                {...props}
                id={id}
                compacto
                placeholder={placeholder}
                erro={erro}
                aria-describedby={ariaDescribedBy}
                options={[
                    { value: "", label: placeholder },
                    ...opcoes.map(opcao => ({ value: opcao.valor, label: opcao.texto })),
                ]}
            />
        </div>
    );
}

// Escolha múltipla com botões clicáveis
export function SeletorMultiplo({ label, opcoes, selecionados, onChange, erro }) {
    const idErro = `erro-${useId()}`;
    function alternar(valor) {
        onChange(
        selecionados.includes(valor)
            ? selecionados.filter((item) => item !== valor)
            : [...selecionados, valor]
        );
    }

    return (
        <fieldset aria-describedby={erro ? idErro : undefined} className="flex flex-col gap-2 text-xs">
            <legend className="mb-1 text-zinc-600">{label}</legend>
            <div className="flex flex-wrap gap-2">
                {opcoes.map((opcao) => {
                const ativo = selecionados.includes(opcao.valor);
                return (
                    <button
                    key={opcao.valor}
                    type="button"
                    aria-pressed={ativo}
                    aria-invalid={Boolean(erro)}
                    aria-describedby={erro ? idErro : undefined}
                    onClick={() => alternar(opcao.valor)}
                    className={`min-h-11 rounded-full border px-3 py-2 font-medium transition-colors ${
                        ativo
                        ? "border-[#123C37] bg-[#123C37] text-white"
                        : "border-zinc-300 bg-white text-zinc-700 hover:border-[#123C37]"
                    }`}>
                        {opcao.texto}
                    </button>
                );
                })}
            </div>
            {erro && <div id={idErro}><MensagemErro erro={erro} /></div>}
        </fieldset>
    );
}
