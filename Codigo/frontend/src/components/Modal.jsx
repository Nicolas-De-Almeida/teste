import { useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";

// Janela por cima da página. Fecha com a tecla Esc ou pelos botões.
// Não fecha ao clicar fora, para ninguém perder o que digitou sem querer.
export default function Modal({ titulo, onFechar, children }) {
    const dialogoRef = useRef(null);
    const tituloId = useId();
    useEffect(() => {
        const anterior = document.activeElement;
        dialogoRef.current?.querySelector("button")?.focus();
        function aoApertarTecla(evento) {
            if (evento.key === "Tab") {
                const elementos = [...(dialogoRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])') || [])];
                const primeiro = elementos[0], ultimo = elementos.at(-1);
                if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo?.focus(); }
                else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro?.focus(); }
            }
            if (evento.key === "Escape") {
                onFechar();
            }
        }

        document.addEventListener("keydown", aoApertarTecla);
        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden"; // trava a rolagem da página de trás

        return () => {
            document.removeEventListener("keydown", aoApertarTecla);
            document.body.style.overflow = overflowAnterior;
            anterior?.focus();
        };
    }, [onFechar]);

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div ref={dialogoRef} role="dialog" aria-modal="true" aria-labelledby={tituloId} className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-zinc-200 px-8 py-5">
                    <h2 id={tituloId} className="text-xl font-bold text-[#123C37]">
                        {titulo}
                    </h2>
                    <button type="button" onClick={onFechar} aria-label="Fechar" className="text-2xl leading-none text-zinc-400 transition-colors hover:text-zinc-700">
                        X
                    </button>
                </div>

                {children}
            </div>
        </div>,
        document.body
    );
}