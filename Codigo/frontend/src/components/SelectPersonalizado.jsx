import { useEffect, useId, useRef, useState } from "react";
import { estiloCampo } from "./estilosFormulario";

export default function SelectPersonalizado({ options, value, onChange, name, placeholder, required, erro, compacto = false, disabled = false, id, autoComplete, ["aria-describedby"]: ariaDescribedBy }) {
  const idGerado = useId();
  const campoId = id ?? name ?? idGerado;
  const [aberto, setAberto] = useState(false);
  const [indiceAtivo, setIndiceAtivo] = useState(0);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const selecionada = options.find(opcao => opcao.value === value);
  const indiceVisivel = Math.min(indiceAtivo, options.length - 1);
  const idErro = `erro-${campoId}`;
  const descricao = [ariaDescribedBy, erro ? idErro : ""].filter(Boolean).join(" ") || undefined;

  useEffect(() => {
    function fecharFora(evento) {
      if (!dropdownRef.current?.contains(evento.target)) setAberto(false);
    }
    document.addEventListener("mousedown", fecharFora);
    return () => document.removeEventListener("mousedown", fecharFora);
  }, []);

  useEffect(() => {
    if (aberto && indiceVisivel >= 0) {
      dropdownRef.current?.querySelector(`[id="${campoId}-opcao-${indiceVisivel}"]`)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [aberto, indiceVisivel, campoId]);

  function abrir() {
    if (triggerRef.current?.matches(":disabled")) return;
    setIndiceAtivo(Math.max(0, options.findIndex(opcao => opcao.value === value)));
    setAberto(true);
  }

  function selecionar(opcao) {
    if (!opcao || triggerRef.current?.matches(":disabled")) return;
    onChange({ target: { name, value: opcao.value } });
    setAberto(false);
    triggerRef.current?.focus();
  }

  function teclado(evento) {
    if (triggerRef.current?.matches(":disabled")) return;
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " ", "Escape"].includes(evento.key)) evento.preventDefault();
    if (evento.key === "Escape") { setAberto(false); return; }
    if (!aberto && ["ArrowDown", "ArrowUp", "Enter", " "].includes(evento.key)) { abrir(); return; }
    if (!aberto || !options.length) return;
    if (["Enter", " "].includes(evento.key)) selecionar(options[indiceVisivel]);
    if (evento.key === "ArrowDown") setIndiceAtivo((indiceVisivel + 1) % options.length);
    if (evento.key === "ArrowUp") setIndiceAtivo((indiceVisivel - 1 + options.length) % options.length);
    if (evento.key === "Home") setIndiceAtivo(0);
    if (evento.key === "End") setIndiceAtivo(options.length - 1);
  }

  return <div className={`relative w-full ${compacto ? "" : "max-w-xs"}`} ref={dropdownRef}
    onBlur={evento => { if (!evento.currentTarget.contains(evento.relatedTarget)) setAberto(false); }}>
    <button ref={triggerRef} id={campoId} disabled={disabled} type="button" role="combobox" aria-expanded={aberto}
      aria-haspopup="listbox" aria-controls={`${campoId}-opcoes`} aria-required={required}
      aria-labelledby={`${campoId}-rotulo`} aria-invalid={Boolean(erro)}
      aria-describedby={descricao}
      aria-activedescendant={aberto && indiceVisivel >= 0 ? `${campoId}-opcao-${indiceVisivel}` : undefined}
      onClick={() => aberto ? setAberto(false) : abrir()} onKeyDown={teclado}
      className={`${estiloCampo} ${compacto ? "min-h-11 px-3 py-2 text-sm" : "px-4 py-3"} group flex cursor-pointer disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400 disabled:shadow-none items-center justify-between gap-3 text-left ${aberto ? "border-[#BE8700] ring-1 ring-[#BE8700]" : ""}`}>
      <span className={`min-w-0 break-words ${selecionada?.value ? "" : "text-[#52635C]"} group-disabled:text-zinc-400`}>{selecionada?.label ?? placeholder}</span>
      <svg aria-hidden="true" className={`h-4 w-4 shrink-0 transition-transform ${aberto ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {aberto && !disabled && <ul id={`${campoId}-opcoes`} role="listbox" aria-labelledby={`${campoId}-rotulo`}
      className="absolute top-full z-50 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl border border-[#D1DED4] bg-white p-2 shadow-xl">
      {options.map((opcao, indice) => <li key={opcao.value} id={`${campoId}-opcao-${indice}`} role="option"
        aria-selected={value === opcao.value} onMouseDown={evento => evento.preventDefault()}
        onMouseEnter={() => setIndiceAtivo(indice)} onClick={() => selecionar(opcao)}
        className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm text-[#123C37] hover:bg-[#E8F5EB] ${indiceVisivel === indice ? "bg-[#E8F5EB]" : ""} ${value === opcao.value ? "font-bold" : ""}`}>
        <span className="min-w-0 break-words">{opcao.label}</span>{value === opcao.value && <span aria-hidden="true" className="shrink-0">✓</span>}
      </li>)}
    </ul>}
    <select tabIndex={-1} aria-hidden="true" required={required} disabled={disabled} autoComplete={autoComplete} name={name} value={value} onChange={onChange} className="sr-only" onInvalid={() => triggerRef.current?.focus()}>
      {!options.some(opcao => opcao.value === "") && <option value="" disabled>{placeholder}</option>}
      {options.map(opcao => <option key={opcao.value} value={opcao.value}>{opcao.label}</option>)}
    </select>
    {erro && <p id={idErro} className="mt-2 text-left text-sm font-medium text-red-800">{erro}</p>}
  </div>;
}
