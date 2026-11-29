import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { contasNaApi, requisitarApi } from "../services/api";

const botao = "inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C37] disabled:cursor-not-allowed disabled:opacity-50";

function Campo({ titulo, valor }) {
    return <div><dt className="font-semibold text-[#123C37]">{titulo}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-[#425B51]">{valor || "Não informado"}</dd></div>;
}

function PerfilPendente({ perfil, ocupado, aoDecidir, erro, limparErro, atualizarLista }) {
    const [decisao, setDecisao] = useState("");
    const [motivo, setMotivo] = useState("");
    const profissional = perfil.profissional;
    const local = profissional.localizacao;
    const cidade = [local?.cidade, local?.uf].filter(Boolean).join(" - ") || perfil.cidadeUf;

    async function confirmar(evento) {
        evento.preventDefault();
        await aoDecidir(perfil.id, decisao, motivo.trim());
    }

    return <article className="rounded-2xl border border-[#D9E7DC] bg-white p-5 shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
                <span className="inline-flex rounded-full bg-[#F6ECD5] px-3 py-1 text-xs font-semibold text-[#624817]">Aguardando avaliação</span>
                <h2 className="mt-3 break-words text-xl font-bold text-[#103E36]">{profissional.nome_publico || perfil.nome || "Nome não informado"}</h2>
                <p className="mt-1 text-sm text-[#425B51]">{cidade || "Localização não informada"}</p>
            </div>
            {profissional.foto_perfil_url && <img src={profissional.foto_perfil_url} alt={`Foto de ${profissional.nome_publico || perfil.nome || "profissional"}`} className="h-20 w-20 rounded-xl object-cover" />}
        </div>
        <details className="mt-5 rounded-xl border border-[#E1EAE2] bg-[#F8FAF7]">
            <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-bold text-[#1F694E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C37]">Ver dados do perfil</summary>
            <div className="border-t border-[#E1EAE2] p-4">
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    <Campo titulo="Responsável" valor={perfil.nome} />
                    <Campo titulo="CPF/CNPJ" valor={profissional.cpf_cnpj} />
                    <Campo titulo="E-mail de cadastro" valor={perfil.email} />
                    <Campo titulo="E-mail de contato" valor={profissional.email_contato} />
                    <Campo titulo="Telefone" valor={profissional.telefone} />
                    <Campo titulo="Localização" valor={cidade} />
                    <Campo titulo="Endereço de referência" valor={local?.endereco_referencia} />
                    <Campo titulo="Regiões atendidas" valor={profissional.regioes?.join(", ")} />
                    <Campo titulo="Serviços" valor={profissional.servicos?.join(", ")} />
                    <Campo titulo="Visibilidade escolhida" valor={perfil.perfilPublico ? "Público após aprovação" : "Privado"} />
                    <div className="sm:col-span-2"><Campo titulo="Apresentação" valor={profissional.descricao} /></div>
                </dl>
                {profissional.imagens_servicos?.length > 0 && <div className="mt-5">
                    <h3 className="text-sm font-semibold">Fotos dos serviços</h3>
                    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {profissional.imagens_servicos.map((imagem, indice) => <li key={`${imagem}-${indice}`}><img src={imagem} alt={`Foto de serviço ${indice + 1}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" /></li>)}
                    </ul>
                </div>}
            </div>
        </details>
        {!decisao ? <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={ocupado} onClick={() => setDecisao("APROVADO")} className={`${botao} bg-[#10483E] text-white hover:bg-[#0B392F]`}>Aprovar</button>
            <button type="button" disabled={ocupado} onClick={() => setDecisao("REJEITADO")} className={`${botao} border border-[#A44A3D] text-[#913E34] hover:bg-[#FFF3F0]`}>Rejeitar</button>
        </div> : <form onSubmit={confirmar} className="mt-5 rounded-xl border border-[#D9E7DC] bg-[#F8FAF7] p-4">
            <p className="text-sm font-semibold text-[#123C37]">{decisao === "APROVADO" ? "Confirmar aprovação?" : "Informe o motivo da rejeição"}</p>
            <p className="mt-1 text-sm text-[#425B51]">Esta decisão não poderá ser alterada pelo painel.</p>
            {decisao === "REJEITADO" && <div className="mt-3">
                <label htmlFor={`motivo-${perfil.id}`} className="text-sm font-semibold">Motivo da rejeição</label>
                <textarea id={`motivo-${perfil.id}`} required maxLength={500} value={motivo} onChange={evento => setMotivo(evento.target.value)} className="mt-2 min-h-24 w-full rounded-xl border border-[#B4C3B8] bg-white p-3 text-sm focus:outline-2 focus:outline-[#123C37]" />
            </div>}
            {erro && <div role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">{erro} <button type="button" onClick={atualizarLista} className="ml-2 underline">Atualizar lista</button></div>}
            <div className="mt-4 flex flex-wrap gap-3">
                <button type="submit" disabled={ocupado || (decisao === "REJEITADO" && !motivo.trim())} className={`${botao} bg-[#10483E] text-white hover:bg-[#0B392F]`}>{ocupado ? "Enviando..." : "Confirmar decisão"}</button>
                <button type="button" disabled={ocupado} onClick={() => { setDecisao(""); setMotivo(""); limparErro(); }} className={`${botao} border border-[#B4C3B8] text-[#123C37] hover:bg-[#EAF2EB]`}>Cancelar</button>
            </div>
        </form>}
    </article>;
}

export default function AdminProfissionais() {
    const { usuario, carregandoSessao, erroSessao } = useAuth();
    const [consulta, setConsulta] = useState({ carregando: true, perfis: [], erro: "" });
    const [tentativa, setTentativa] = useState(0);
    const [ocupado, setOcupado] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [erroDecisao, setErroDecisao] = useState(null);

    useEffect(() => {
        if (usuario?.tipo_usuario !== "ADMIN" || !contasNaApi) return;
        const controle = new AbortController();
        requisitarApi("/api/admin/profissionais", { signal: controle.signal }).then(perfis => {
            if (!Array.isArray(perfis) || perfis.some(perfil => !perfil?.id || !perfil.profissional)) {
                throw new Error("O servidor retornou uma lista de profissionais inválida.");
            }
            setConsulta({ carregando: false, perfis, erro: "" });
        }).catch(erro => {
            if (erro.name !== "AbortError") setConsulta({ carregando: false, perfis: [], erro: erro.message });
        });
        return () => controle.abort();
    }, [usuario, tentativa]);

    async function decidir(id, status, motivo) {
        setOcupado(true);
        setErroDecisao(null);
        setMensagem("");
        try {
            await requisitarApi(`/api/admin/profissionais/${encodeURIComponent(id)}`, { method: "PATCH", dados: { status, motivo } });
            setConsulta(atual => ({ ...atual, perfis: atual.perfis.filter(perfil => perfil.id !== id) }));
            setMensagem(status === "APROVADO"
                ? "Perfil aprovado. Ele aparecerá na lista se o profissional tiver ativado “Perfil público” em Meu perfil > Editar perfil."
                : "Perfil rejeitado.");
        } catch (erro) {
            setErroDecisao({ id, mensagem: erro.message || "Não foi possível registrar a decisão." });
        } finally {
            setOcupado(false);
        }
    }

    function atualizarLista() {
        setErroDecisao(null);
        setMensagem("");
        setConsulta(atual => ({ ...atual, carregando: true, erro: "" }));
        setTentativa(atual => atual + 1);
    }

    if (carregandoSessao) return <p role="status" className="p-6">Verificando sessão...</p>;
    if (erroSessao) return <p role="alert" className="p-6">{erroSessao}</p>;
    if (!usuario) return <Navigate to="/entrar" replace />;
    if (usuario.tipo_usuario !== "ADMIN") return <section className="mx-auto max-w-xl rounded-2xl bg-white p-6"><h1 className="text-xl font-bold text-[#123C37]">Acesso restrito</h1><p className="mt-3">Esta área é exclusiva para administradores.</p><Link to="/" className="mt-4 inline-block underline">Voltar ao início</Link></section>;
    if (!contasNaApi) return <p role="alert" className="p-6">A administração exige uma conta conectada ao servidor.</p>;

    return <section className="mx-auto max-w-5xl rounded-2xl border border-[#DEDAD0] bg-white p-5 text-[#123C37] sm:p-8 lg:p-10">
        <div className="rounded-2xl bg-[#E5ECE1] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#488D44]">Administração</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#103E36]">Aprovação de profissionais</h1>
            <p className="mt-3 text-sm leading-6 text-[#425B51]">Analise os perfis pendentes antes de aprová-los ou rejeitá-los. Perfis aprovados aparecem na lista pública somente se estiverem configurados como públicos.</p>
        </div>
        {mensagem && <p role="status" className="mt-5 rounded-xl bg-[#E2F2E7] p-4 text-sm text-[#164D33]">{mensagem}</p>}
        {consulta.carregando ? <p role="status" className="mt-6">Carregando perfis pendentes...</p>
            : consulta.erro ? <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{consulta.erro} <button type="button" onClick={atualizarLista} className="ml-2 underline">Tentar novamente</button></div>
                : consulta.perfis.length === 0 ? <p className="mt-6 rounded-xl border border-[#D9E7DC] p-5 text-sm">Nenhum perfil aguardando avaliação.</p>
                    : <div className="mt-6 grid gap-4">{consulta.perfis.map(perfil => <PerfilPendente key={perfil.id} perfil={perfil} ocupado={ocupado} aoDecidir={decidir} erro={erroDecisao?.id === perfil.id ? erroDecisao.mensagem : ""} limparErro={() => setErroDecisao(null)} atualizarLista={atualizarLista} />)}</div>}
    </section>;
}
