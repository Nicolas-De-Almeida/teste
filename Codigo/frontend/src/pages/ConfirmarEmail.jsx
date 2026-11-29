import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import logo from "../assets/GeoSolar-logo.webp";
import { confirmarEmail } from "../services/api";

// Esta página abre pelo link do e-mail: /confirmar-email?token=CODIGO
export default function ConfirmarEmail() {
    const [parametros] = useSearchParams();
    const token = parametros.get("token");

    const [enviando, setEnviando] = useState(false);
    const [confirmado, setConfirmado] = useState(false);
    const [erro, setErro] = useState("");

    async function confirmar() {
        setEnviando(true);
        setErro("");
        try {
            await confirmarEmail(token);
            setConfirmado(true);
        } catch (e) {
            setErro(e.message);
        } finally {
            setEnviando(false);
        }
    }

    let titulo = "Confirmar e-mail";
    let subtitulo = "Clique no botão abaixo para confirmar o seu e-mail.";
    if (!token) {
        titulo = "Link inválido";
        subtitulo = "Esse link não é válido. Abra o link que enviamos para o seu e-mail.";
    } else if (confirmado) {
        titulo = "E-mail confirmado";
        subtitulo = "Pronto! O seu e-mail foi confirmado.";
    }

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#E6F0EB] px-4 py-12">
            {/* Decorativos */}
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5BD41]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#3F7A3C]/15 blur-3xl" />

            <div className="relative w-full max-w-md rounded-2xl border border-white/80 bg-white p-8 shadow-xl shadow-[#123C37]/10">
                <div className="flex flex-col items-center text-center">
                    <Link to="/">
                        <img src={logo} alt="Logo GeoSolar" className="h-16 w-16 object-contain" />
                    </Link>
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">{titulo}</h1>
                    <p className="mt-1 text-sm text-zinc-600">{subtitulo}</p>
                </div>

                {token && !confirmado && (
                    <div className="mt-6 flex flex-col gap-4">
                        {erro && <p className="text-sm text-red-600">{erro}</p>}
                        <button
                            type="button"
                            onClick={confirmar}
                            disabled={enviando}
                            className="rounded-lg bg-[#123C37] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29] disabled:opacity-60">
                            {enviando ? "Confirmando..." : "Confirmar e-mail"}
                        </button>
                    </div>
                )}

                {confirmado && (
                    <Link to="/entrar" className="mt-6 block rounded-lg bg-[#123C37] py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                        Ir para o login
                    </Link>
                )}
            </div>

            <Link to="/" className="relative mt-6 text-sm text-zinc-600 transition-colors hover:text-[#123C37] hover:underline">
                ← Voltar ao início
            </Link>
        </main>
    );
}