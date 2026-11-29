
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
    buscarProfissional,
    buscarAvaliacoes,
    buscarSessaoAvaliacoes,
    salvarAvaliacao,
    excluirAvaliacao
} from "../services/profissionaisService";

const CARD_CLASS =
    "min-w-0 rounded-2xl border border-[#DCE8E0] bg-white p-5 shadow-[0_4px_24px_rgba(18,60,55,0.05)] sm:p-6";

const TITULO_CLASS =
    "text-xl font-bold tracking-tight text-[#173D32] sm:text-[22px]";


function ImagemComFallback({
    src,
    alt,
    className = "",
    fallback,
    loading = "lazy",
}) {
    const [imagemComErro, setImagemComErro] = useState(null);

    if (!src || imagemComErro === src) {
        return fallback ?? null;
    }

    return (
        <img
            src={src}
            alt={alt}
            loading={loading}
            className={className}
            onError={() => setImagemComErro(src)}
        />
    );
}


function Avatar({ nome, imagem, pequeno = false }) {
    const inicial = nome?.trim().charAt(0).toUpperCase() || "P";

    const tamanho = pequeno
        ? "h-11 w-11 text-base"
        : "h-24 w-24 text-4xl sm:h-28 sm:w-28";

    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE8E0] bg-[#E8F3EB] font-bold text-[#17633F] ${tamanho}`}
        >
            <ImagemComFallback
                src={imagem}
                alt={`Foto de ${nome}`}
                className="h-full w-full object-cover"
                loading={pequeno ? "lazy" : "eager"}
                fallback={<span aria-label={nome}>{inicial}</span>}
            />
        </div>
    );
}

function Icone({ tipo, tamanho = 20 }) {
    const propriedades = {
        width: tamanho,
        height: tamanho,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
    };

    const caminhos = {
        telefone: (
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.35 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.56 2.81.68A2 2 0 0 1 22 16.92z" />
        ),
        email: (
            <>
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a2 2 0 0 1-2.06 0L2 7" />
            </>
        ),
        localizacao: (
            <>
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
            </>
        ),
        imagem: (
            <>
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
            </>
        ),
        ferramenta: (
            <path d="M14.7 6.3a1 1 0 0 0-1.4 1.4l3 3a1 1 0 0 0 1.4-1.4l-3-3ZM6.5 12.5l-3 3a2.12 2.12 0 0 0 3 3l3-3m2-9a6 6 0 0 0 7.5 7.5L13 20a2.12 2.12 0 0 1-3-3l6.5-6.5A6 6 0 0 0 9 3a6 6 0 0 0-2 3" />
        ),
        estrela: (
            <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L7 14.2l-5-4.9 6.9-1L12 2Z" />
        ),
        seta: <path d="m9 18 6-6-6-6" />,
        fechar: (
            <>
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
            </>
        ),
    };

    return <svg {...propriedades}>{caminhos[tipo] || null}</svg>;
}

function CabecalhoCard({ id, titulo, icone, complemento }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4ED] text-[#17633F]">
                    <Icone tipo={icone} />
                </span>

                <h2 id={id} className={TITULO_CLASS}>
                    {titulo}
                </h2>
            </div>

            {complemento && (
                <span className="rounded-full bg-[#F1F6F2] px-3 py-1 text-xs font-semibold text-[#547162]">
                    {complemento}
                </span>
            )}
        </div>
    );
}

function LinhaContato({ icone, titulo, children }) {
    return (
        <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#17633F]">
                <Icone tipo={icone} tamanho={18} />
            </span>

            <div className="min-w-0 pt-0.5">
                <p className="text-xs font-medium text-[#738579]">{titulo}</p>
                <div className="mt-0.5 break-words text-sm font-semibold text-[#173D32]">
                    {children}
                </div>
            </div>
        </div>
    );
}

function CardPrincipal({ profissional }) {
    const {
        nome_publico,
        foto_perfil_url,
        cidade_uf,
        regiao_atendimento,
        telefone,
        email_contato,
        descricao,
    } = profissional;

    const telefoneNumeros = String(telefone || "").replace(/\D/g, "");

    const telefoneInternacional = /^\+/.test(String(telefone).trim())
        ? `+${telefoneNumeros}`
        : /^(?:55)(?:\d{10}|\d{11})$/.test(telefoneNumeros)
            ? `+${telefoneNumeros}`
            : `+55${telefoneNumeros}`;
    const telefoneValido = /^\+[1-9]\d{9,14}$/.test(telefoneInternacional) &&
        (telefoneInternacional !== `+55${telefoneNumeros}` || [10, 11].includes(telefoneNumeros.length));

    const emailExibido = email_contato?.trim() || null;

    const emailValido =
        typeof emailExibido === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailExibido);

    const enderecoExibido = profissional.endereco_referencia ||
        profissional.localizacao?.endereco_referencia;

    return (
        <section
            aria-labelledby="nome-profissional"
            className={`${CARD_CLASS} relative overflow-hidden`}
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#145540] via-[#379367] to-[#98C5A4]"
            />

            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.48fr)]">
                <div className="flex min-w-0 flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
                    <Avatar nome={nome_publico} imagem={foto_perfil_url} />

                    <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center rounded-full border border-[#D7E9DB] bg-[#EEF7F0] px-3 py-1 text-xs font-semibold text-[#17633F]">
                            Profissional de energia solar
                        </span>

                        <h1
                            id="nome-profissional"
                            className="mt-3 break-words text-3xl font-extrabold tracking-tight text-[#173D32] sm:text-4xl"
                        >
                            {nome_publico || "Profissional"}
                        </h1>

                        {cidade_uf && (
                            <p className="mt-3 flex items-center justify-center gap-2 text-sm font-medium text-[#547162] sm:justify-start">
                                <Icone tipo="localizacao" tamanho={17} />
                                {cidade_uf}
                            </p>
                        )}

                        {regiao_atendimento && (
                            <p className="mt-3 text-sm leading-relaxed text-[#607568]">
                                <span className="font-semibold text-[#173D32]">
                                    Região de atendimento:
                                </span>{" "}
                                {regiao_atendimento}
                            </p>
                        )}

                        {descricao && (
                            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#64776B]">
                                {descricao}
                            </p>
                        )}
                    </div>
                </div>

                <div className="min-w-0 rounded-2xl border border-[#E0EDE3] bg-[#F2F8F3] p-5">
                    <h2 className="mb-5 text-sm font-bold text-[#173D32]">
                        Informações de contato
                    </h2>

                    <div className="space-y-5">
                        {telefoneValido && (
                            <LinhaContato icone="telefone" titulo="Telefone">
                                <a
                                    href={`tel:${telefoneInternacional}`}
                                    className="hover:text-[#17633F] hover:underline"
                                >
                                    {telefone}
                                </a>
                            </LinhaContato>
                        )}

                        {emailValido && (
                            <LinhaContato icone="email" titulo="E-mail">
                                <a
                                    href={`mailto:${emailExibido}`}
                                    className="break-all hover:text-[#17633F] hover:underline"
                                >
                                    {emailExibido}
                                </a>
                            </LinhaContato>
                        )}

                        {cidade_uf && (
                            <LinhaContato icone="localizacao" titulo="Cidade">
                                {cidade_uf}
                            </LinhaContato>
                        )}

                        {enderecoExibido && (
                            <LinhaContato icone="localizacao" titulo="Endereço de referência">
                                {enderecoExibido}
                            </LinhaContato>
                        )}

                        {!telefoneValido && !emailValido && !cidade_uf && !enderecoExibido && (
                            <p className="text-sm text-[#64776B]">
                                Informações de contato não disponíveis.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

function CardTrabalhos({ imagens = [] }) {
    const fotos = Array.isArray(imagens) ? imagens.filter(Boolean) : [];

    const [indiceAtivo, setIndiceAtivo] = useState(null);
    const aberta = indiceAtivo !== null && fotos.length > 0;

    const modalRef = useRef(null);
    const fecharRef = useRef(null);
    const focoAnteriorRef = useRef(null);

    useEffect(() => {
        if (!aberta) return;

        focoAnteriorRef.current = document.activeElement;

        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        fecharRef.current?.focus();

        return () => {
            document.body.style.overflow = overflowAnterior;
            focoAnteriorRef.current?.focus();
        };
    }, [aberta]);

    useEffect(() => {
        if (!aberta) return;

        function aoPressionarTecla(evento) {
            if (evento.key === "Escape") {
                evento.preventDefault();
                setIndiceAtivo(null);
            }

            if (evento.key === "ArrowRight") {
                evento.preventDefault();
                setIndiceAtivo((indice) => (indice + 1) % fotos.length);
            }

            if (evento.key === "ArrowLeft") {
                evento.preventDefault();
                setIndiceAtivo(
                    (indice) => (indice - 1 + fotos.length) % fotos.length
                );
            }
        }

        window.addEventListener("keydown", aoPressionarTecla);

        return () => {
            window.removeEventListener("keydown", aoPressionarTecla);
        };
    }, [aberta, fotos.length]);

    function controlarFoco(evento) {
        if (evento.key !== "Tab") return;

        const elementos = Array.from(
            modalRef.current?.querySelectorAll(
                'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
            ) || []
        );

        if (!elementos.length) return;

        const primeiro = elementos[0];
        const ultimo = elementos[elementos.length - 1];

        if (evento.shiftKey && document.activeElement === primeiro) {
            evento.preventDefault();
            ultimo.focus();
        } else if (
            !evento.shiftKey &&
            document.activeElement === ultimo
        ) {
            evento.preventDefault();
            primeiro.focus();
        }
    }

    function fechar() {
        setIndiceAtivo(null);
    }

    function avancar() {
        setIndiceAtivo((indice) => (indice + 1) % fotos.length);
    }

    function voltar() {
        setIndiceAtivo(
            (indice) => (indice - 1 + fotos.length) % fotos.length
        );
    }

    return (
        <section
            aria-labelledby="trabalhos-titulo"
            className={`${CARD_CLASS} h-full`}
        >
            <CabecalhoCard
                id="trabalhos-titulo"
                titulo="Trabalhos realizados"
                icone="imagem"
                complemento={
                    fotos.length > 0
                        ? `${fotos.length} ${fotos.length === 1 ? "foto" : "fotos"}`
                        : null
                }
            />

            {fotos.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {fotos.map((imagem, indice) => (
                        <button
                            key={`${imagem}-${indice}`}
                            type="button"
                            onClick={() => setIndiceAtivo(indice)}
                            aria-label={`Ampliar trabalho ${indice + 1}`}
                            className="group relative aspect-[4/3] min-w-0 overflow-hidden rounded-xl bg-[#E6EEE7] shadow-sm ring-1 ring-[#DCE8E0] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#145540]"
                        >
                            <ImagemComFallback
                                src={imagem}
                                alt={`Trabalho realizado ${indice + 1}`}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                fallback={
                                    <span className="flex h-full flex-col items-center justify-center gap-2 text-[#607568]">
                                        <Icone tipo="imagem" tamanho={28} />
                                        <span className="text-xs">Imagem indisponível</span>
                                    </span>
                                }
                            />

                            <span className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/50 via-transparent to-transparent p-3 text-left opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                                <span className="text-xs font-semibold text-white">
                                    Trabalho {indice + 1}
                                </span>

                                <span className="rounded-full bg-white/20 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                                    Ampliar
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="mt-5 flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#CBDDD0] bg-[#F8FAF8] px-6 py-8 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4ED] text-[#6B9678]">
                        <Icone tipo="imagem" tamanho={25} />
                    </span>

                    <p className="max-w-xs text-sm leading-6 text-[#64776B]">
                        Este profissional ainda não adicionou fotos de trabalhos.
                    </p>
                </div>
            )}

            {aberta && (
                <div
                    role="presentation"
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07120D]/95 p-3 backdrop-blur-md sm:p-6"
                    onClick={fechar}
                >
                    <div
                        ref={modalRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Visualizador de trabalhos realizados"
                        onClick={(evento) => evento.stopPropagation()}
                        onKeyDown={controlarFoco}
                        className="flex w-full max-w-6xl flex-col gap-4"
                    >
                        <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-white">
                                    Trabalhos realizados
                                </p>
                                <p className="mt-1 text-xs text-white/60">
                                    Foto {indiceAtivo + 1} de {fotos.length}
                                </p>
                            </div>

                            <button
                                ref={fecharRef}
                                type="button"
                                aria-label="Fechar visualizador"
                                onClick={fechar}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                                <Icone tipo="fechar" />
                            </button>
                        </div>

                        <div className="flex min-w-0 items-center justify-center gap-2 sm:gap-4">
                            <button
                                type="button"
                                onClick={voltar}
                                aria-label="Foto anterior"
                                disabled={fotos.length < 2}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-12 sm:w-12"
                            >
                                ‹
                            </button>

                            <div className="flex min-w-0 flex-1 items-center justify-center">
                                <ImagemComFallback
                                    src={fotos[indiceAtivo]}
                                    loading="eager"
                                    fallback={<p role="status" className="text-sm text-white">Imagem indisponível.</p>}
                                    alt={`Trabalho realizado ${indiceAtivo + 1}`}
                                    className="max-h-[75vh] min-w-0 max-w-full rounded-xl object-contain shadow-2xl"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={avancar}
                                aria-label="Próxima foto"
                                disabled={fotos.length < 2}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-12 sm:w-12"
                            >
                                ›
                            </button>
                        </div>

                        {fotos.length > 1 && (
                            <div className="flex items-center justify-center gap-2">
                                {fotos.map((imagem, indice) => (
                                    <button
                                        key={`${imagem}-indicador-${indice}`}
                                        type="button"
                                        onClick={() => setIndiceAtivo(indice)}
                                        aria-label={`Ir para a foto ${indice + 1}`}
                                        aria-current={indiceAtivo === indice ? "true" : undefined}
                                        className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`h-2 rounded-full transition-all ${indiceAtivo === indice
                                                ? "w-7 bg-white"
                                                : "w-2 bg-white/30"
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}

function CardLocalizacao({ profissional }) {
    const cidade = profissional.cidade_uf ||
        [profissional.localizacao?.cidade, profissional.localizacao?.uf]
            .filter(Boolean)
            .join(" - ");

    const regiao = profissional.regiao_atendimento ||
        (Array.isArray(profissional.regioes)
            ? profissional.regioes.join(", ")
            : "");

    const endereco = profissional.endereco_referencia ||
        profissional.localizacao?.endereco_referencia;

    const localizacaoMapa = [endereco, cidade]
        .filter(Boolean)
        .join(", ");

    const mapaUrl = localizacaoMapa
        ? `https://www.google.com/maps?q=${encodeURIComponent(localizacaoMapa)}&output=embed`
        : null;

    const linkMapa = localizacaoMapa
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(localizacaoMapa)}`
        : null;

    return (
        <section
            aria-labelledby="localizacao-titulo"
            className={`${CARD_CLASS} h-full`}
        >
            <CabecalhoCard
                id="localizacao-titulo"
                titulo="Localização"
                icone="localizacao"
            />

            {cidade ? (
                <>
                    <div className="mt-5">
                        <p className="text-base font-bold text-[#173D32]">
                            {cidade}
                        </p>

                        {regiao && (
                            <p className="mt-1 text-sm leading-6 text-[#64776B]">
                                Área de atendimento: {regiao}
                            </p>
                        )}
                    </div>

                    <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE8E0] bg-[#E6EEE7]">
                        <iframe
                            title={`Mapa da região de ${cidade}`}
                            src={mapaUrl}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="h-52 w-full border-0 sm:h-60"
                        />
                    </div>

                    <a
                        href={linkMapa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#17633F] transition-colors hover:text-[#123C37] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#145540]"
                    >
                        Visualizar região no Google Maps
                        <span aria-hidden="true">↗</span>
                    </a>
                </>
            ) : (
                <div className="mt-5 flex min-h-48 items-center justify-center rounded-xl border border-dashed border-[#CBDDD0] bg-[#F8FAF8] p-6">
                    <p className="text-center text-sm text-[#64776B]">
                        Localização não informada.
                    </p>
                </div>
            )}
        </section>
    );
}

function Estrelas({ nota, tamanho = "text-lg" }) {
    const valor = Math.min(5, Math.max(0, Number(nota) || 0));
    const quantidade = Math.round(valor);

    return (
        <span
            role="img"
            aria-label={`${valor.toFixed(1).replace(".", ",")} de 5 estrelas`}
            className={`inline-flex whitespace-nowrap tracking-wide ${tamanho}`}
        >
            <span className="text-[#E6AA2F]">
                {"★".repeat(quantidade)}
            </span>
            <span className="text-[#DDE3DF]">
                {"★".repeat(5 - quantidade)}
            </span>
        </span>
    );
}


function CardAvaliacoes({
    avaliacoes = [],
    erro = "",
    usuario,
    carregandoSessao = false,
    carregandoLista = false,
    onRecarregar,
    erroSessao = "",
    onSalvar,
    onExcluir
}) {
    const [nota, setNota] = useState(5);
    const [notaHover, setNotaHover] = useState(0);
    const [comentario, setComentario] = useState("");
    const [editando, setEditando] = useState(null);
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [ocupado, setOcupado] = useState(false);
    const [erroFormulario, setErroFormulario] = useState("");
    const [sucesso, setSucesso] = useState("");

    const consumidor =
        usuario?.tipo_usuario === "CONSUMIDOR";

    const avaliacaoPropria = consumidor && avaliacoes.find(
        a => a.usuario_id === usuario?.id
    );

    function iniciarEdicao(avaliacao) {
        setFormularioAberto(true);
        setEditando(avaliacao.id || avaliacao._id);
        setNota(avaliacao.nota);
        setComentario(avaliacao.comentario || "");
        setErroFormulario("");
    }

    async function enviar(evento) {
        evento.preventDefault();
        setSucesso("");
        setOcupado(true);
        setErroFormulario("");

        try {
            if (!Number.isInteger(nota) || nota < 1 || nota > 5 ||
                !comentario.trim() || comentario.length > 1000) {
                throw new Error("Informe uma nota de 1 a 5 e um comentário de até 1000 caracteres.");
            }
            await onSalvar({ nota, comentario }, editando);

            setSucesso(editando ? "Avaliação atualizada." : "Avaliação publicada.");
            setFormularioAberto(false);
            setEditando(null);
            setNota(5);
            setComentario("");
        } catch (e) {
            setErroFormulario(
                e.message || "Não foi possível salvar sua avaliação."
            );
        } finally {
            setOcupado(false);
        }
    }

    async function remover(avaliacao) {
        if (!window.confirm("Excluir sua avaliação?")) return;

        setSucesso("");
        setOcupado(true);
        setErroFormulario("");

        try {
            await onExcluir(avaliacao.id || avaliacao._id);
            setSucesso("Avaliação excluída.");
            setFormularioAberto(false);

            setEditando(null);
            setComentario("");
        } catch (e) {
            setErroFormulario(
                e.message || "Não foi possível excluir sua avaliação."
            );
        } finally {
            setOcupado(false);
        }
    }

    const lista = Array.isArray(avaliacoes) ? avaliacoes : [];

    const avaliacoesValidas = lista.filter(
        (item) =>
            typeof item.nota === "number" &&
            Number.isInteger(item.nota) &&
            item.nota >= 1 &&
            item.nota <= 5
    );

    const media = avaliacoesValidas.length
        ? avaliacoesValidas.reduce(
            (total, item) => total + item.nota,
            0
        ) / avaliacoesValidas.length
        : null;

    return (
        <section
            aria-labelledby="avaliacoes-titulo"
            className={`${CARD_CLASS} h-full`}
        >
            <CabecalhoCard
                id="avaliacoes-titulo"
                titulo="Avaliações"
                icone="estrela"
                complemento={erro || carregandoLista ? null : `${lista.length} ${lista.length === 1 ? "avaliação" : "avaliações"
                    }`}
            />

            {carregandoSessao && <p role="status" className="mt-4 text-sm text-[#547162]">Verificando sessão...</p>}
            {erroSessao && <p role="alert" className="mt-4 text-sm text-red-700">{erroSessao}</p>}

            {!erro && !carregandoLista && !carregandoSessao && !erroSessao && !formularioAberto && !avaliacaoPropria && (
                <div className="mt-5">
                    {consumidor ? (
                        <button
                            type="button"
                            onClick={() => {
                                setFormularioAberto(true);
                                setErroFormulario("");
                                setSucesso("");
                            }}
                            className="rounded-lg bg-[#17633F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#145540]"
                        >
                            Avaliar
                        </button>
                    ) : !usuario ? (
                        <Link to="/entrar" className="inline-flex rounded-lg bg-[#17633F] px-5 py-2.5 text-sm font-semibold text-white">
                            Entrar para avaliar
                        </Link>
                    ) : (
                        <p className="text-sm text-[#547162]">Somente consumidores podem avaliar.</p>
                    )}
                </div>
            )}

            {!erro && consumidor && formularioAberto && (!avaliacaoPropria || editando) && (
                <form
                    id="formulario-avaliacao"
                    onSubmit={enviar}
                    className="mt-5 space-y-3 rounded-xl border border-[#DBE9DF] bg-[#F7FAF7] p-4"
                >
                    <h3 className="font-semibold text-[#173D32]">
                        {editando ? "Editar avaliação" : "Avaliar profissional"}
                    </h3>

                    <div>
                        <p className="mb-2 text-sm font-medium text-[#173D32]">
                            Sua nota
                        </p>

                        <div
                            className="flex items-center gap-2"
                            role="group"
                            aria-label="Selecione uma nota de 1 a 5 estrelas"
                        >
                            {[1, 2, 3, 4, 5].map((estrela) => (
                                <button
                                    key={estrela}
                                    type="button"
                                    disabled={ocupado}
                                    onClick={() => setNota(estrela)}
                                    onMouseEnter={() => setNotaHover(estrela)}
                                    onMouseLeave={() => setNotaHover(0)}
                                    onFocus={() => setNotaHover(estrela)}
                                    onBlur={() => setNotaHover(0)}
                                    aria-label={`${estrela} estrela${estrela > 1 ? "s" : ""}`}
                                    aria-pressed={nota === estrela}
                                    className={`text-3xl transition-all duration-150
                    hover:scale-110 focus-visible:outline-2
                    focus-visible:outline-[#17633F]
                    disabled:cursor-not-allowed
                    ${(notaHover || nota) >= estrela
                                            ? "text-[#E6AA2F]"
                                            : "text-[#DDE3DF]"
                                        }`}
                                >
                                    ★
                                </button>
                            ))}
                        </div>

                        <p className="mt-2 text-xs text-[#64776B]">
                            {nota} de 5 estrelas selecionadas
                        </p>
                    </div>

                    <label htmlFor="comentario-avaliacao" className="block text-sm">
                        Comentário
                    </label>

                    <textarea
                        id="comentario-avaliacao"
                        required
                        disabled={ocupado}
                        maxLength={1000}
                        value={comentario}
                        onChange={e => setComentario(e.target.value)}
                        rows={3}
                        className="w-full rounded-lg border border-[#CBDDD0] bg-white p-2"
                    />

                    <div className="flex justify-end">
                        <span className="text-xs text-[#64776B]">
                            {comentario.length}/1000 caracteres
                        </span>
                    </div>

                    <div className="flex gap-2">
                        <button
                            disabled={ocupado}
                            type="submit"
                            className="rounded-lg bg-[#17633F] px-4 py-2 text-white disabled:opacity-50"
                        >
                            {ocupado
                                ? "Salvando..."
                                : editando
                                    ? "Salvar alterações"
                                    : "Publicar avaliação"
                            }
                        </button>

                        {formularioAberto && (
                            <button
                                type="button"
                                disabled={ocupado}
                                onClick={() => {
                                    setFormularioAberto(false);
                                    setErroFormulario("");
                                    setNota(5);
                                    setEditando(null);
                                    setComentario("");
                                }}
                                className="rounded-lg border px-4 py-2"
                            >
                                Cancelar
                            </button>
                        )}
                    </div>
                </form>
            )}

            {consumidor && avaliacaoPropria && !editando && (
                <p className="mt-4 text-sm text-[#547162]">
                    Você já avaliou este profissional.
                    Pode editar ou excluir sua avaliação abaixo.
                </p>
            )}

            {sucesso && <p role="status" className="mt-3 text-sm text-[#17633F]">{sucesso}</p>}

            {erroFormulario && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                    {erroFormulario}
                </p>
            )}

            {!usuario && !carregandoSessao && (
                <p className="mt-4 text-sm text-[#547162]">
                    Entre com uma conta de consumidor para avaliar este profissional.
                </p>
            )}

            {media !== null && (
                <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-[#E7EEE8] bg-[#F7FAF7] p-4">
                    <span className="text-4xl font-extrabold tracking-tight text-[#173D32]">
                        {media.toFixed(1).replace(".", ",")}
                    </span>

                    <div>
                        <Estrelas nota={media} tamanho="text-xl" />

                        <p className="mt-1 text-xs font-medium text-[#738579]">
                            Média das avaliações
                        </p>
                    </div>
                </div>
            )}

            {carregandoLista ? (
                <p role="status" className="mt-5 text-sm text-[#547162]">Carregando avaliações...</p>
            ) : erro ? (
                <div className="mt-5 text-sm text-[#5B6D62]">
                    <p role="alert">{erro}</p>
                    <button type="button" onClick={onRecarregar} className="mt-2 font-semibold text-[#17633F] underline">
                        Recarregar avaliações
                    </button>
                </div>
            ) : lista.length > 0 ? (
                <div className="mt-5 space-y-3">
                    {lista.map((avaliacao, indice) => (
                        <article
                            key={avaliacao._id || avaliacao.id || indice}
                            className="rounded-xl border border-[#E5ECE6] bg-[#FCFDFC] p-4 sm:p-5"
                        >
                            <div className="flex items-start gap-3">
                                <Avatar
                                    nome={avaliacao.nome_usuario || "Usuário"}
                                    imagem={avaliacao.foto_usuario_url}
                                    pequeno
                                />

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <p className="min-w-0 break-words text-sm font-bold text-[#173D32]">
                                            {avaliacao.nome_usuario || "Usuário"}
                                        </p>

                                        {typeof avaliacao.nota === "number" && (
                                            <Estrelas
                                                nota={avaliacao.nota}
                                                tamanho="text-base"
                                            />
                                        )}
                                    </div>

                                    {consumidor && avaliacao.usuario_id === usuario.id && (
                                        <div className="mt-2 flex gap-3 text-sm">
                                            <button
                                                disabled={ocupado}
                                                type="button"
                                                onClick={() => iniciarEdicao(avaliacao)}
                                                className="text-[#17633F] underline"
                                            >
                                                Editar
                                            </button>

                                            <button
                                                disabled={ocupado}
                                                type="button"
                                                onClick={() => remover(avaliacao)}
                                                className="text-red-700 underline"
                                            >
                                                Excluir
                                            </button>
                                        </div>
                                    )}

                                    {avaliacao.data_criacao && !Number.isNaN(Date.parse(avaliacao.data_criacao)) && (
                                        <time dateTime={avaliacao.data_criacao} className="mt-2 block text-xs text-[#64776B]">
                                            {new Date(avaliacao.data_criacao).toLocaleDateString("pt-BR")}
                                        </time>
                                    )}

                                    {avaliacao.comentario && (
                                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#5B6D62]">
                                            {avaliacao.comentario}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="mt-5 flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#CBDDD0] bg-[#F8FAF8] p-6 text-center">
                    <span className="text-2xl text-[#D6A746]">
                        ☆
                    </span>

                    <p className="text-sm text-[#64776B]">
                        Este profissional ainda não recebeu avaliações.
                    </p>
                </div>
            )}
        </section>
    );
}

function CardServicos({ servicos = [] }) {
    const lista = Array.isArray(servicos) ? servicos : [];

    return (
        <section
            aria-labelledby="servicos-titulo"
            className={`${CARD_CLASS} h-full`}
        >
            <CabecalhoCard
                id="servicos-titulo"
                titulo="Serviços oferecidos"
                icone="ferramenta"
                complemento={
                    lista.length > 0
                        ? `${lista.length} ${lista.length === 1 ? "serviço" : "serviços"}`
                        : null
                }
            />

            {lista.length > 0 ? (
                <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {lista.map((servico, indice) => (
                        <li
                            key={`${servico}-${indice}`}
                            className="flex min-w-0 items-center gap-3 rounded-xl border border-[#DBE9DF] bg-[#F2F8F3] px-4 py-3.5 text-sm font-medium text-[#275E42]"
                        >
                            <span
                                aria-hidden="true"
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#DDEDE1] text-xs font-bold text-[#17633F]"
                            >
                                ✓
                            </span>

                            <span className="min-w-0 break-words">{servico}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="mt-5 flex min-h-40 items-center justify-center rounded-xl border border-dashed border-[#CBDDD0] bg-[#F8FAF8] p-6">
                    <p className="text-center text-sm text-[#64776B]">
                        Nenhum serviço informado.
                    </p>
                </div>
            )}
        </section>
    );
}

const ACAO_ESTADO = "inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17633F]";

function EstadoPagina({ titulo, descricao, carregando = false, tentarNovamente }) {
    return (
        <div className="flex min-h-[60vh] w-full flex-1 items-center justify-center px-4 py-12">
            <div className="w-full max-w-lg rounded-2xl border border-[#DCE8E0] border-t-4 border-t-[var(--geosolar-yellow)] bg-white p-6 text-center shadow-sm sm:p-10">
                <div aria-hidden="true" className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-xl bg-[#E8F3EB] text-[#17633F]">
                    {carregando ? (
                        <span className="h-6 w-6 rounded-full border-2 border-[#C4DEC9] border-t-[#17633F] motion-safe:animate-spin" />
                    ) : <Icone tipo="localizacao" tamanho={24} />}
                </div>
                <div role={carregando ? "status" : tentarNovamente ? "alert" : undefined}>
                    <h1 className="text-2xl font-bold text-[#173D32]">{titulo}</h1>
                    <p className="mt-3 text-sm leading-7 text-[#547162]">{descricao}</p>
                </div>
                {!carregando && (
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        {tentarNovamente && (
                            <button type="button" onClick={tentarNovamente} className={`${ACAO_ESTADO} bg-[var(--geosolar-yellow)] text-[#263321]`}>
                                Tentar novamente
                            </button>
                        )}
                        <Link to="/lista-profissionais" className={`${ACAO_ESTADO} border border-[#C4DEC9] text-[#17633F]`}>
                            Ver lista de profissionais
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function PerfilProfissional() {
    const { id } = useParams();
    return <PerfilPorId key={id} id={id} />;
}

function PerfilPorId({ id }) {
    const [tentativa, setTentativa] = useState(0);
    const [perfil, setPerfil] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        buscarProfissional(id, controller.signal)
            .then(profissional => {
                if (!controller.signal.aborted) setPerfil({ profissional });
            })
            .catch(() => {
                if (!controller.signal.aborted) setPerfil({ erro: true });
            });
        return () => controller.abort();
    }, [id, tentativa]);

    if (!perfil) {
        return <EstadoPagina titulo="Carregando perfil" descricao="Buscando informações do profissional." carregando />;
    }
    if (perfil.erro) {
        return (
            <EstadoPagina
                titulo="Não foi possível carregar o perfil"
                descricao="O serviço está temporariamente indisponível. Tente novamente em instantes."
                tentarNovamente={() => {
                    setPerfil(null);
                    setTentativa(valor => valor + 1);
                }}
            />
        );
    }
    if (!perfil.profissional) {
        return <EstadoPagina titulo="Profissional não encontrado" descricao="O perfil solicitado não está disponível." />;
    }

    return <PerfilCarregado id={id} profissional={perfil.profissional} />;
}

function PerfilCarregado({ id, profissional }) {
    const { usuario } = useAuth();
    const usuarioId = usuario?.id ?? null;
    const [sessao, setSessao] = useState(null);
    const [lista, setLista] = useState(null);
    const [tentativa, setTentativa] = useState(0);
    const sessaoAtual = sessao?.usuarioId === usuarioId ? sessao : null;
    const usuarioAvaliador = sessaoAtual?.usuario;

    useEffect(() => {
        const controller = new AbortController();
        buscarSessaoAvaliacoes(id, controller.signal)
            .then(resultado => {
                if (!controller.signal.aborted) setSessao({ usuarioId, usuario: resultado?.usuario });
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setSessao({ usuarioId, erro: "Não foi possível verificar a sessão. Atualize a página para tentar novamente." });
                }
            });
        return () => controller.abort();
    }, [id, usuarioId]);

    useEffect(() => {
        const controller = new AbortController();
        buscarAvaliacoes(id, controller.signal)
            .then(avaliacoes => {
                if (!controller.signal.aborted) setLista({ avaliacoes });
            })
            .catch(() => {
                if (!controller.signal.aborted) setLista({ erro: "Não foi possível carregar as avaliações." });
            });
        return () => controller.abort();
    }, [id, tentativa]);

    function recarregarAvaliacoes() {
        setLista(null);
        setTentativa(valor => valor + 1);
    }

    async function salvar(dados, avaliacaoId) {
        const avaliacao = await salvarAvaliacao(id, dados, avaliacaoId);
        setLista(({ avaliacoes }) => ({
            avaliacoes: avaliacaoId
                ? avaliacoes.map(item => (item.id || item._id) === avaliacaoId ? avaliacao : item)
                : [avaliacao, ...avaliacoes]
        }));
    }

    async function excluir(avaliacaoId) {
        await excluirAvaliacao(id, avaliacaoId);
        setLista(({ avaliacoes }) => ({
            avaliacoes: avaliacoes.filter(item => (item.id || item._id) !== avaliacaoId)
        }));
    }

    return (
        <div className="w-full flex-1 bg-transparent px-4 py-8 sm:px-6 lg:py-12">
            <div className="mx-auto w-full max-w-7xl">
                <div className="flex flex-col gap-6 lg:gap-7">
                    <CardPrincipal profissional={profissional} />

                    <div className="grid items-stretch gap-6 lg:grid-cols-5 lg:gap-7">
                        <div className="min-w-0 lg:col-span-3">
                            <CardTrabalhos
                                imagens={profissional.imagens_servicos}
                            />
                        </div>

                        <div className="min-w-0 lg:col-span-2">
                            <CardLocalizacao profissional={profissional} />
                        </div>
                    </div>

                    <div className="grid items-stretch gap-6 lg:grid-cols-5 lg:gap-7">
                        <div className="min-w-0 lg:col-span-3">
                            <CardAvaliacoes
                                key={`${id}-${usuarioAvaliador?.id || "visitante"}`}
                                avaliacoes={lista?.avaliacoes}
                                erro={lista?.erro}
                                carregandoLista={!lista}
                                onRecarregar={recarregarAvaliacoes}
                                usuario={usuarioAvaliador}
                                carregandoSessao={!sessaoAtual}
                                erroSessao={sessaoAtual?.erro || ""}
                                onSalvar={salvar}
                                onExcluir={excluir}
                            />
                        </div>

                        <div className="min-w-0 lg:col-span-2">
                            <CardServicos servicos={profissional.servicos} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
