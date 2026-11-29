import { useCallback, useEffect, useReducer } from "react";
import { Link, useParams } from "react-router-dom";
import { obterPerfilPublicoUsuario } from "../services/publicacaoService";

import { contasNaApi, requisitarApi } from "../services/api";
import useConsultaConta from "../hooks/useConsultaConta";

export default function PerfilPublicoUsuario() {
    return contasNaApi ? <PerfilDaApi /> : <PerfilLocal />;
}

function PerfilDaApi() {
    const { id } = useParams();
    const consultar = useCallback(async signal => {
        try { return await requisitarApi("/api/usuarios/publico/" + encodeURIComponent(id), { signal }); }
        catch (erro) { if (erro.status === 404) return null; throw erro; }
    }, [id]);
    const { dados, erro, carregando } = useConsultaConta(consultar);
    if (carregando) return <p className="p-8" role="status">Carregando perfil…</p>;
    return <PerfilPublico perfil={dados} erro={erro?.message ?? erro} />;
}

function PerfilLocal() {
    const { id } = useParams();
    const [, atualizar] = useReducer(valor => valor + 1, 0);
    useEffect(() => {
        window.addEventListener("storage", atualizar);
        return () => window.removeEventListener("storage", atualizar);
    }, []);
    let perfil, erro;
    try { perfil = obterPerfilPublicoUsuario(id); } catch (e) { erro = e.message; }
    return <PerfilPublico perfil={perfil} erro={erro} />;
}

function PerfilPublico({ perfil, erro }) {
    if (erro) return <p role="alert" className="p-8">{erro}</p>;
    if (!perfil) return <section className="p-8"><h1 className="text-2xl font-bold">Perfil indisponível</h1><p className="mt-3">Este perfil é privado ou não está disponível para publicação.</p></section>;
    return (
        <section className="mx-auto max-w-3xl space-y-6 rounded-xl border border-[#B4C3B8] bg-white p-6 text-[#123C37]">
            <div className="flex flex-wrap items-center gap-4">
                {perfil.fotoPerfil && <img src={perfil.fotoPerfil} alt="" className="h-24 w-24 rounded-full object-cover" />}
                <div><p className="text-xs font-semibold">Perfil público</p><h1 className="text-3xl font-bold">{perfil.nome}</h1>
                    {perfil.cidade && <p className="mt-2">{perfil.cidade}</p>}
                </div>
            </div>
            {perfil.bio && <p className="whitespace-pre-wrap break-words">{perfil.bio}</p>}
            {perfil.economiaMensal != null && <p>Economia mensal estimada compartilhada: <strong>{perfil.economiaMensal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong></p>}
            {perfil.avaliacoes.length > 0 && <section><h2 className="text-lg font-semibold">Avaliações realizadas</h2>
                <ul className="mt-3 space-y-4">{perfil.avaliacoes.map(a => <li key={a.id} className="rounded-lg border p-4">
                    <p>{a.nota}/5 — {a.comentario}</p>
                    <Link className="mt-2 inline-block underline" to={`/profissionais/${a.profissionalId}`}>Ver profissional avaliado</Link>
                </li>)}</ul>
            </section>}
        </section>
    );
}
