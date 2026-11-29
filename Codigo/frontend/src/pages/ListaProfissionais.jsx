import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listarProfissionaisPublicos, obterStatusPublicacao } from "../services/publicacaoService";
import { carregarListaProfissionais, usandoDadosDemonstrativos } from "../services/profissionaisService";
import { obterPerfilDemonstrativo, perfilDaConta } from "../services/perfilService";
import { gerarLinkWhatsApp } from "../utils/whatsapp.js";
import SelectPersonalizado from "../components/SelectPersonalizado";

function consultarLista() {
    try { return { profissionais: listarProfissionaisPublicos(), erro: "" }; }
    catch (erro) { return { profissionais: [], erro: erro.message }; }
}

const ITENS_POR_PAGINA = 6;
const CATEGORIAS_SERVICO = ["Instalação", "Projeto", "Manutenção", "Consultoria", "Limpeza", "Homologação"];

function Icone({ nome, tamanho = 20, className = "", preenchido = false }) {
    const caminhos = {
        busca: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
        local: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
        estrela: <path d="m12 2 3.1 6.3 7 1-5.1 5 .9 7-5.9-3.2-5.9 3.2.9-7-5.1-5 7-1L12 2Z" />,
        filtro: <><path d="M4 6h16M7 12h10m-7 6h4" /><circle cx="8" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" /></>,
        sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
        whatsapp: <><path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20l1-4.7a8.5 8.5 0 1 1 16.5-3.6Z" /><path d="M8.3 8.2c.2-.5.5-.5.8-.5h.7l.8 1.8c.1.2.1.5-.1.7l-.6.7c.6 1.2 1.6 2.1 2.8 2.7l.7-.7c.2-.2.4-.2.7-.1l1.8.8v.8c0 .4-.3.7-.7.9-1.1.5-3.1-.3-4.8-2-1.7-1.7-2.5-3.7-2.1-4.9Z" /></>,
        anterior: <path d="m15 18-6-6 6-6" />,
        proximo: <path d="m9 18 6-6-6-6" />,
        publicado: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
        alerta: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6m0 4h.01" /></>,
    };

    return <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={preenchido ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{caminhos[nome]}</svg>;
}

function normalizar(texto) {
    return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Seletor({ id, titulo, icone, valor, aoMudar, opcoes }) {
    return (
        <div className="min-w-0">
            <label id={`${id}-rotulo`} htmlFor={id} className="mb-2 flex items-center gap-2 text-sm font-bold text-[#123C37]">
                <Icone nome={icone} tamanho={16} className="shrink-0 text-[#419b31]" />
                {titulo}
            </label>
            <SelectPersonalizado name={id} value={valor} onChange={aoMudar} options={opcoes} compacto />
        </div>
    );
}

function ImagemProfissional({ profissional }) {
    const [imagemComErro, setImagemComErro] = useState(null);
    if (!profissional.imagem || imagemComErro === profissional.imagem) {
        return (
            <div className="flex h-[112px] w-[88px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#0B3159] px-1 text-center text-[#FFC230]">
                <Icone nome="sol" tamanho={31} />
                <span className="mt-1 line-clamp-3 break-words text-xs font-bold leading-tight text-white">{profissional.nome}</span>
            </div>
        );
    }

    return <img src={profissional.imagem} alt={`Imagem de ${profissional.nome}`} loading="lazy" onError={() => setImagemComErro(profissional.imagem)} className="h-[112px] w-[88px] shrink-0 rounded-xl object-cover" />;
}

function CardProfissional({ profissional, aoVerPerfil, aoAbrirWhatsApp }) {
    const linkWhatsApp = !usandoDadosDemonstrativos && !profissional.demonstrativo
        ? gerarLinkWhatsApp(profissional.telefone) : null;
    return (
        <article className="flex min-w-0 flex-col rounded-2xl border border-[#E2EAE2] bg-white p-4 shadow-md">
            <div className="flex min-w-0 items-start gap-4">
                <ImagemProfissional profissional={profissional} />
                <div className="min-w-0 flex-1">
                    <h3 className="break-words text-base font-bold leading-5 text-[#103E36]">{profissional.nome}</h3>
                    {profissional.demonstrativo && <p className="mt-1 text-xs font-semibold text-[#225745]">Exemplo</p>}
                    <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-[#59635F]"><span className="text-[#FFBA17]"><Icone nome="estrela" tamanho={17} preenchido /></span><strong className="text-[#263631]">{profissional.avaliacao.toFixed(1).replace(".", ",")}</strong><span>({profissional.totalAvaliacoes} {profissional.totalAvaliacoes === 1 ? "avaliação" : "avaliações"})</span></p>
                    <p className="mt-2 flex items-start gap-1 text-xs leading-4 text-[#4E5652]"><Icone nome="local" tamanho={15} className="shrink-0 text-[#B23D34]" />{profissional.cidade ? `${profissional.cidade} - ${profissional.uf}` : "Localização privada"}</p>
                </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Serviços oferecidos">{profissional.servicos.slice(0, 3).map((servico) => <li key={servico} className="max-w-full break-words rounded-full bg-[#E5F0E5] px-2.5 py-1 text-xs leading-4 text-[#225745]">{servico}</li>)}</ul>
            {profissional.descricao && <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#454C48]">{profissional.descricao}</p>}
            <div className="mt-auto flex gap-2 pt-4">
                {linkWhatsApp ? (
                    <a href={linkWhatsApp} target="_blank" rel="noopener noreferrer" aria-label={`Conversar com ${profissional.nome} no WhatsApp`} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#087250] px-2 text-sm font-bold text-[#07583F] transition-colors hover:bg-[#E9F3EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087250]"><Icone nome="whatsapp" tamanho={17} />WhatsApp</a>
                ) : (
                    <button type="button" onClick={aoAbrirWhatsApp} disabled={!usandoDadosDemonstrativos && !profissional.demonstrativo} title={!usandoDadosDemonstrativos && !profissional.demonstrativo ? "Telefone de contato indisponível" : undefined} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#087250] px-2 text-sm font-bold text-[#07583F] transition-colors hover:bg-[#E9F3EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087250] disabled:cursor-not-allowed disabled:opacity-50"><Icone nome="whatsapp" tamanho={17} />{usandoDadosDemonstrativos || profissional.demonstrativo ? "WhatsApp" : "Sem WhatsApp"}</button>
                )}
                <button type="button" onClick={() => aoVerPerfil(profissional)} className="min-h-11 flex-1 rounded-xl bg-[#07543E] px-2 text-sm font-bold text-white transition-colors hover:bg-[#063D30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07543E]">Ver perfil</button>
            </div>
        </article>
    );
}

export default function ListaProfissionais() {
    const [busca, setBusca] = useState("");
    const [servico, setServico] = useState("");
    const [regiao, setRegiao] = useState("");
    const [avaliacaoMinima, setAvaliacaoMinima] = useState("");
    const [ordenacao, setOrdenacao] = useState("relevancia");
    const [pagina, setPagina] = useState(1);
    const [filtrosAbertos, setFiltrosAbertos] = useState(false);
    const [consulta, setConsulta] = useState(() => usandoDadosDemonstrativos
        ? consultarLista() : { profissionais: [], erro: "", carregando: true });
    const { profissionais, erro, carregando } = consulta;
    const navegar = useNavigate();
    const { usuario } = useAuth();
    const [avisoWhatsApp, setAvisoWhatsApp] = useState(false);
    const [tentativa, setTentativa] = useState(0);
    useEffect(() => {
        if (!usandoDadosDemonstrativos) {
            const controle = new AbortController();
            carregarListaProfissionais(controle.signal)
                .then(lista => setConsulta({ profissionais: lista, erro: "" }))
                .catch(erro => { if (erro.name !== "AbortError") setConsulta({ profissionais: [], erro: erro.message }); });
            return () => controle.abort();
        }
        const atualizar = () => setConsulta(consultarLista());
        window.addEventListener("storage", atualizar);
        return () => window.removeEventListener("storage", atualizar);
    }, [tentativa]);
    let publicacao = null;
    try {
        if (usuario?.tipo_usuario === "PROFISSIONAL") {
            const perfil = usandoDadosDemonstrativos
                ? obterPerfilDemonstrativo("empresa", usuario) : perfilDaConta("empresa", usuario);
            publicacao = obterStatusPublicacao(usuario, perfil);
        }
    } catch { /* O erro de armazenamento é apresentado pela consulta da lista. */ }

    const regioes = [...new Set(profissionais.map((item) => item.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

    const filtrados = useMemo(() => {
        const termo = normalizar(busca.trim());
        const resultado = profissionais.filter((item) => {
            const texto = normalizar([item.nome, item.cidade, item.uf, ...item.servicos].join(" "));
            return (!termo || texto.includes(termo))
                && (!servico || item.servicos.some((itemServico) => normalizar(itemServico).startsWith(normalizar(servico))))
                && (!regiao || item.cidade === regiao)
                && (!avaliacaoMinima || item.avaliacao >= Number(avaliacaoMinima));
        });

        if (ordenacao === "avaliacao") resultado.sort((a, b) => b.avaliacao - a.avaliacao);
        if (ordenacao === "nome") resultado.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        return resultado;
    }, [profissionais, busca, servico, regiao, avaliacaoMinima, ordenacao]);

    const totalPaginas = Math.ceil(filtrados.length / ITENS_POR_PAGINA);
    const paginaAtual = Math.min(pagina, totalPaginas || 1);
    const visiveis = filtrados.slice((paginaAtual - 1) * ITENS_POR_PAGINA, paginaAtual * ITENS_POR_PAGINA);
    const quantidadeFiltrosAtivos = [servico, regiao, avaliacaoMinima].filter(Boolean).length;

    function atualizarFiltro(atualizar) {
        return (evento) => { atualizar(evento.target.value); setPagina(1); };
    }

    function limparFiltros() {
        setBusca("");
        setServico("");
        setRegiao("");
        setAvaliacaoMinima("");
        setPagina(1);
    }

    function abrirPerfil(profissional) {
        navegar(`/profissionais/${encodeURIComponent(profissional.id)}`);
    }

    function tentarNovamente() {
        if (usandoDadosDemonstrativos) {
            setConsulta(consultarLista());
        } else {
            setConsulta({ profissionais: [], erro: "", carregando: true });
            setTentativa(valor => valor + 1);
        }
    }

    return (
        <section className="-m-6 min-h-[calc(100vh-12rem)] bg-[#F2ECE4] px-5 pb-12 pt-6 text-[#123C37] sm:px-8 lg:px-10" style={{ backgroundImage: "radial-gradient(ellipse at 50% 32%, #f6f1ea 0%, #eee7df 88%)" }} aria-labelledby="titulo-profissionais">
            <div className="mx-auto max-w-[1150px] rounded-2xl border border-[#DEDAD0] bg-white p-4 sm:p-7 lg:p-10">
                <div className="grid gap-6 pb-6 pt-1 md:grid-cols-[minmax(0,1fr)_350px] md:items-center">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#488D44]">Profissionais</p>
                        <h1 id="titulo-profissionais" className="mt-2 max-w-[540px] text-[34px] font-extrabold leading-[1.08] tracking-tight text-[#103E36] sm:text-[38px]">Encontre profissionais<br className="hidden sm:block" /> de energia solar</h1>
                        <p className="mt-2 max-w-[550px] text-sm leading-6 text-[#626967] sm:text-[15px]">Empresas e profissionais qualificados para instalar, projetar e manter seu sistema de energia solar.</p>
                    </div>
                    <div className="flex items-start gap-4 rounded-xl border border-[#D1E2D2] bg-[#E5ECE1] px-5 py-4 shadow-md">
                        <Icone nome="sol" tamanho={39} className="shrink-0 text-[#ECAF25]" />
                        <div>
                            <h2 className="text-sm font-bold text-[#0F4A3D]">Profissionais verificados</h2>
                            <p className="mt-1 text-xs leading-5 text-[#315549]">Os cadastros passam por verificação antes da aprovação e publicação para os usuários. {usandoDadosDemonstrativos && "Os exemplos são identificados nos cartões."}</p>
                        </div>
                    </div>
                </div>

                {carregando && <p role="status" className="mb-5">Carregando profissionais…</p>}
                {publicacao && <aside className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#B4C3B8] bg-white p-5 shadow-md sm:flex-row sm:items-center sm:justify-between" aria-label="Publicação da sua conta">
                    <div className="flex min-w-0 items-start gap-4">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${publicacao.publicado ? "bg-[#E2F2E7] text-[#164D33]" : "bg-[#F6ECD5] text-[#624817]"}`}>
                            <Icone nome={publicacao.publicado ? "publicado" : "alerta"} tamanho={24} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-[#123C37]">Publicação do seu perfil</h2>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                                <p className={`rounded-full px-3 py-1 text-sm font-semibold ${publicacao.publicado ? "bg-[#E2F2E7] text-[#164D33]" : "bg-[#F6ECD5] text-[#624817]"}`}>
                                    {publicacao.publicado ? "Perfil publicado" : publicacao.rotulo}
                                </p>
                                <p className="text-sm leading-relaxed text-[#425B51]">{publicacao.publicado ? "Seu perfil aparece na lista de profissionais." : "Seu perfil não está publicado. Confira a aprovação e suas opções de privacidade."}</p>
                            </div>
                        </div>
                    </div>
                    <button type="button" onClick={() => navegar("/minha-conta/editar")} className="w-fit shrink-0 rounded-full bg-[#10483e] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0b392f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]">Gerenciar meu perfil</button>
                </aside>}
                {erro && <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{erro}
                    <button type="button" onClick={tentarNovamente} className="ml-3 underline">Tentar novamente</button>
                </div>}
                <div className="grid gap-4" aria-label="Busca e filtros">
                    <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                        <label htmlFor="busca-profissionais" className="mb-2 flex items-center gap-2 text-sm font-bold text-[#123C37]">
                            <Icone nome="busca" tamanho={16} className="shrink-0 text-[#419b31]" />
                            Buscar profissionais
                        </label>
                        <input id="busca-profissionais" type="search" value={busca} onChange={atualizarFiltro(setBusca)} placeholder="Nome, empresa ou serviço..." className="min-h-11 w-full rounded-xl border border-[#D1DED4] bg-white px-3 py-2 text-sm text-[#123C37] shadow-sm outline-offset-2 placeholder:text-[#52635C] focus:border-[#123C37] focus:outline-2 focus:outline-[#123C37]" />
                    </div>
                    <div className="flex items-center justify-between gap-3 lg:hidden">
                        <button type="button" aria-expanded={filtrosAbertos} aria-controls="filtros-profissionais" onClick={() => setFiltrosAbertos(aberto => !aberto)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#123C37] px-4 py-2 text-sm font-bold text-[#123C37]">
                            <Icone nome="filtro" tamanho={18} />
                            Filtros{quantidadeFiltrosAtivos > 0 ? ` (${quantidadeFiltrosAtivos})` : ""}
                        </button>
                        {quantidadeFiltrosAtivos > 0 && <button type="button" onClick={limparFiltros} className="min-h-11 rounded-lg px-3 py-2 text-sm font-bold text-[#07543E] underline">Limpar filtros</button>}
                    </div>
                    <div id="filtros-profissionais" className={`${filtrosAbertos ? "grid" : "hidden"} gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-3`}>
                        <Seletor id="filtro-servico" titulo="Serviço" icone="filtro" valor={servico} aoMudar={atualizarFiltro(setServico)} opcoes={[{ value: "", label: "Todos" }, ...CATEGORIAS_SERVICO.map((item) => ({ value: item, label: item }))]} />
                        <Seletor id="filtro-regiao" titulo="Região" icone="local" valor={regiao} aoMudar={atualizarFiltro(setRegiao)} opcoes={[{ value: "", label: "Todas" }, ...regioes.map((item) => ({ value: item, label: item }))]} />
                        <Seletor id="filtro-avaliacao" titulo="Avaliação" icone="estrela" valor={avaliacaoMinima} aoMudar={atualizarFiltro(setAvaliacaoMinima)} opcoes={[{ value: "", label: "Todas" }, { value: "4.5", label: "4,5 ou mais" }, { value: "4.7", label: "4,7 ou mais" }]} />
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                    <p role="status" className="text-xs text-[#495750]">{carregando ? "Carregando profissionais..." : erro ? "Lista indisponível" : `${filtrados.length} ${filtrados.length === 1 ? "profissional encontrado" : "profissionais encontrados"}`}</p>
                    <div className="flex items-center gap-3"><label id="ordenar-profissionais-rotulo" htmlFor="ordenar-profissionais" className="shrink-0 text-sm font-semibold text-[#123C37]">Ordenar por:</label><div className="w-44"><SelectPersonalizado name="ordenar-profissionais" value={ordenacao} onChange={atualizarFiltro(setOrdenacao)} options={[{ value: "relevancia", label: "Mais relevantes" }, { value: "avaliacao", label: "Melhor avaliação" }, { value: "nome", label: "Nome (A–Z)" }]} compacto /></div></div>
                </div>

                {avisoWhatsApp && <div role="status" className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-[#E8D493] bg-[#FFF8DE] px-4 py-3 text-sm text-[#56461A]"><span>Os contatos são fictícios nesta demonstração. O WhatsApp estará disponível quando houver profissionais reais cadastrados.</span><button type="button" onClick={() => setAvisoWhatsApp(false)} aria-label="Fechar aviso" className="flex h-11 w-11 shrink-0 items-center justify-center text-xl font-bold">×</button></div>}

                {!carregando && !erro && (visiveis.length > 0 ? <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visiveis.map((item) => <CardProfissional key={item.id} profissional={item} aoVerPerfil={abrirPerfil} aoAbrirWhatsApp={() => {
                    if (item.demonstrativo || usandoDadosDemonstrativos) setAvisoWhatsApp(true);
                }} />)}</div> : <div className="mt-4 rounded-2xl bg-white px-6 py-10 text-center shadow-md"><h2 className="text-lg font-bold">Nenhum profissional encontrado</h2><p className="mt-2 text-sm text-[#65716A]">Tente outro termo ou ajuste os filtros.</p><button type="button" onClick={limparFiltros} className="mt-4 rounded-lg bg-[#07543E] px-4 py-2 text-sm font-semibold text-white">Limpar filtros</button></div>)}

                {totalPaginas > 1 && <nav className="mt-6 flex max-w-full flex-wrap items-center justify-center gap-2" aria-label="Páginas de profissionais"><button type="button" disabled={paginaAtual === 1} onClick={() => setPagina(paginaAtual - 1)} aria-label="Página anterior" className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#144437] disabled:opacity-40"><Icone nome="anterior" tamanho={18} /></button>{Array.from({ length: totalPaginas }, (_, indice) => <button key={indice} type="button" onClick={() => setPagina(indice + 1)} aria-label={`Página ${indice + 1}`} aria-current={paginaAtual === indice + 1 ? "page" : undefined} className={`h-11 w-11 rounded-lg text-sm font-bold ${paginaAtual === indice + 1 ? "bg-[#0C4738] text-white" : "text-[#123C37] hover:bg-white"}`}>{indice + 1}</button>)}<button type="button" disabled={paginaAtual === totalPaginas} onClick={() => setPagina(paginaAtual + 1)} aria-label="Próxima página" className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#144437] disabled:opacity-40"><Icone nome="proximo" tamanho={18} /></button></nav>}
                {usandoDadosDemonstrativos && <p className="mt-5 text-center text-xs text-[#68746A]">A prévia combina exemplos identificados com os cadastros salvos neste navegador.</p>}
            </div>


        </section>
    );
}
