import { useState } from "react";
import { contasNaApi, solicitarRecuperacaoSenha } from "../services/api";

export default function AlterarSenha({ usuario }) {
    const [enviando, setEnviando] = useState(false);
    const [enviado, setEnviado] = useState(false);
    const [erro, setErro] = useState("");

    const ehProfissional = usuario.tipo_usuario === "PROFISSIONAL";

    async function enviarLink() {
        setEnviando(true);
        setErro("");

        // BACKEND: mesmo pedido do "Esqueceu a senha?". O link vai para o e-mail da conta.
        // Profissional é identificado por CPF/CNPJ; consumidor e admin, por e-mail.
        try {
            await solicitarRecuperacaoSenha(
                ehProfissional
                    ? { modo: "EMPRESA", identificador: usuario.profissional.cpf_cnpj }
                    : { modo: "CONSUMIDOR", identificador: usuario.email }
            );
            setEnviado(true);
        } catch (e) {
            setErro(e.message);
        }

        setEnviando(false);
    }

    if (!contasNaApi) return null;

    return (
        <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <h3 className="text-sm font-semibold text-[#123C37]">Senha</h3>

            {enviado ? (
                <p className="mt-1 text-sm text-[#123C37]">
                    Enviamos um link para {usuario.email}. Abra o e-mail e clique no link para
                    criar uma nova senha.
                </p>
            ) : (
                <>
                    <p className="mt-1 text-sm text-zinc-600">
                        Para trocar a senha, enviaremos um link para o e-mail da conta.
                    </p>
                    {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
                    <button
                        type="button"
                        onClick={enviarLink}
                        disabled={enviando}
                        className="mt-3 rounded-lg border border-[#123C37] px-5 py-2 text-sm font-medium text-[#123C37] transition-colors hover:bg-white disabled:opacity-50">
                        {enviando ? "Enviando..." : "Enviar link para alterar senha"}
                    </button>
                </>
            )}
        </section>
    );
}