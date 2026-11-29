import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { contasNaApi, excluirUsuario } from "../services/api";

/*
  Área "Excluir conta" para ficar no final dos modais de edição:
*/
export default function ExcluirConta({ usuario, onFechar }) {
    const navigate = useNavigate();
    const { encerrarSessao } = useAuth();

    const [confirmando, setConfirmando] = useState(false);
    const [excluindo, setExcluindo] = useState(false);
    const [erro, setErro] = useState("");

    // O admin não apaga a própria conta por aqui (o sistema ficaria sem nenhum admin)
    if (usuario.tipo_usuario === "ADMIN") {
        return null;
    }

    async function excluir() {
        setExcluindo(true);
        setErro("");

        try {
            // ============================================================
            // BACKEND: é AQUI que a exclusão de verdade vai entrar
            // ============================================================
            await excluirUsuario(usuario._id);

            await encerrarSessao({ excluida: true });
            onFechar();
            navigate("/");
        } catch (e) {
            setErro(e.message);
            setExcluindo(false);
        }
    }

    return (
        <section className="rounded-lg border border-red-200 bg-red-50 p-4">
            <h3 className="text-sm font-semibold text-red-700">Excluir conta</h3>

            {!confirmando ? (
                <>
                    <p className="mt-1 text-sm text-red-700/80">
                        {contasNaApi ? "Exclui permanentemente os dados do cadastro." : "Remove o cadastro e suas edições salvas deste navegador."}
                    </p>
                    <button type="button" onClick={() => setConfirmando(true)} className="mt-3 rounded-lg border border-red-600 px-5 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100">
                        Excluir minha conta
                    </button>
                </>
            ) : (
                <>
                    <p className="mt-1 text-sm font-medium text-red-700">
                        Excluir este cadastro?
                    </p>
                    {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
                    <div className="mt-3 flex gap-3">
                        <button type="button" onClick={() => setConfirmando(false)} disabled={excluindo} className="rounded-lg border border-zinc-300 bg-white px-5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50">
                            Cancelar
                        </button>
                        <button type="button" onClick={excluir} disabled={excluindo} className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50">
                            {excluindo ? "Excluindo..." : "Sim, excluir conta"}
                        </button>
                    </div>
                </>
            )}
        </section>
    );
}