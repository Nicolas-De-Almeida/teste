
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const ETAPAS = [
    {
        numero: "01",
        titulo: "Sua localização",
        descricao:
            "Informe o CEP do imóvel onde deseja instalar os painéis solares.",
        icone: "localizacao",
    },
    {
        numero: "02",
        titulo: "Seu consumo",
        descricao:
            "Informe seu consumo de energia e algumas características do imóvel.",
        icone: "energia",
    },
    {
        numero: "03",
        titulo: "Sua economia",
        descricao:
            "Confira uma estimativa de geração de energia e economia para seu imóvel.",
        icone: "grafico",
    },
];

function Icone({ nome, tamanho = 22, className = "" }) {
    const props = {
        width: tamanho,
        height: tamanho,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
        className,
    };

    const desenhos = {
        localizacao: (
            <>
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
            </>
        ),
        energia: (
            <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />
        ),
        grafico: (
            <>
                <path d="M4 19V5M4 19h16" />
                <path d="m7 15 4-4 3 2 5-6" />
                <path d="M15 7h4v4" />
            </>
        ),
        seta: (
            <>
                <path d="M4 12h16" />
                <path d="m14 6 6 6-6 6" />
            </>
        ),
        sol: (
            <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </>
        ),
        check: (
            <path d="m5 12 4 4L19 6" />
        ),
    };

    return <svg {...props}>{desenhos[nome] || null}</svg>;
}

function Etapa({ etapa }) {
    return (
        <li className="group relative flex min-w-0 items-start gap-4 rounded-2xl border border-[#D9E7DC] bg-white/95 p-5 shadow-[0_8px_28px_rgba(20,85,64,0.045)] transition-all duration-200 hover:-translate-y-1 hover:border-[#C4DEC9] hover:shadow-[0_14px_36px_rgba(20,85,64,0.09)] sm:p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E6F3E8] text-[#176443] transition-colors duration-200 group-hover:bg-[#D9EDDF]">
                <Icone nome={etapa.icone} tamanho={25} />
            </div>

            <div className="min-w-0">
                <span className="text-xs font-extrabold tracking-[0.16em] text-[#527A60]">
                    ETAPA {etapa.numero}
                </span>

                <h3 className="mt-1 text-lg font-bold tracking-tight text-[#173D32]">
                    {etapa.titulo}
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#526B5B]">
                    {etapa.descricao}
                </p>
            </div>
        </li>
    );
}

function validarCep(valor) {
    const digitos = valor.replace(/\D/g, "");
    if (!digitos) {
        return {
            valido: false,
            mensagem: "Informe o CEP do imóvel para continuar.",
        };
    }
    if (digitos.length !== 8) {
        return {
            valido: false,
            mensagem: "Informe um CEP válido com 8 números.",
        };
    }
    return {
        valido: true,
        valor: `${digitos.slice(0, 5)}-${digitos.slice(5)}`,
    };
}

export default function Homepage() {
    const navigate = useNavigate();

    const [endereco, setEndereco] = useState("");
    const [erroLocalizacao, setErroLocalizacao] = useState("");
    const [imagemIndisponivel, setImagemIndisponivel] = useState(false);

    function iniciarSimulacao(evento) {
        evento.preventDefault();

        const resultado = validarCep(endereco);

        if (!resultado.valido) {
            setErroLocalizacao(resultado.mensagem);
            evento.currentTarget.elements.localizacao.focus();
            return;
        }

        setErroLocalizacao("");

        navigate(
            `/simular?cep=${encodeURIComponent(resultado.valor)}&localizacao=${encodeURIComponent(resultado.valor)}`
        );
    }

    function alterarEndereco(evento) {
        const digitos = evento.target.value.replace(/\D/g, "").slice(0, 8);
        const valor = digitos.length > 5
            ? `${digitos.slice(0, 5)}-${digitos.slice(5)}`
            : digitos;
        setEndereco(valor);

        if (erroLocalizacao) {
            setErroLocalizacao("");
        }
    }

    return (
        <div className="min-w-0 w-full flex-1 bg-transparent text-[#173D32]">
            <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">

                {/* APRESENTAÇÃO PRINCIPAL */}
                <section
                    aria-labelledby="homepage-titulo"
                    className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12 xl:gap-14"
                >
                    <div className="min-w-0">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#CFDFD1] bg-[#EAF5EC]/80 px-4 py-2 text-xs font-bold tracking-wide text-[#226347]">
                            <Icone nome="sol" tamanho={16} />
                            Energia solar ao seu alcance
                        </div>

                        <h1
                            id="homepage-titulo"
                            className="max-w-[620px] text-[clamp(2.3rem,4vw,3.6rem)] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#162E25]"
                        >
                            Descubra quanto você pode
                            <span className="block text-[#197247]">
                                {" "}economizar com o sol.
                            </span>
                        </h1>

                        <p className="mt-6 max-w-[520px] text-base leading-8 text-[#52675A] sm:text-lg">
                            Descubra o potencial de energia solar do seu imóvel,
                            estime sua economia e dê o primeiro passo para
                            produzir sua própria energia.
                        </p>

                        {/* FORMULÁRIO DE LOCALIZAÇÃO */}
                        <form
                            onSubmit={iniciarSimulacao}
                            noValidate
                            className="mt-8 max-w-[540px] sm:mt-9"
                        >
                            <label
                                htmlFor="homepage-localizacao"
                                className="mb-3 block text-sm font-bold text-[#234B38]"
                            >
                                CEP do imóvel
                            </label>

                            <div
                                className={`flex min-w-0 items-center gap-3 rounded-2xl border bg-white px-4 shadow-[0_5px_20px_rgba(18,60,55,0.05)] transition-all duration-200 focus-within:ring-4 sm:px-5 ${erroLocalizacao
                                        ? "border-red-500 focus-within:ring-red-500/10"
                                        : "border-[#C9D9CF] focus-within:border-[#288452] focus-within:ring-[#288452]/10"
                                    }`}
                            >
                                <span className="shrink-0 text-[#248052]">
                                    <Icone
                                        nome="localizacao"
                                        tamanho={21}
                                    />
                                </span>

                                <input
                                    id="homepage-localizacao"
                                    name="localizacao"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                    pattern="[0-9]{5}-[0-9]{3}"
                                    maxLength={9}
                                    value={endereco}
                                    onChange={alterarEndereco}
                                    placeholder="00000-000"
                                    required
                                    aria-invalid={Boolean(erroLocalizacao)}
                                    aria-describedby={
                                        erroLocalizacao
                                            ? "homepage-erro-localizacao"
                                            : "homepage-ajuda-localizacao"
                                    }
                                    className="h-14 min-w-0 w-full flex-1 bg-transparent text-sm text-[#173D32] outline-none placeholder:text-[#64776B] sm:text-base"
                                />
                            </div>

                            {erroLocalizacao ? (
                                <p
                                    id="homepage-erro-localizacao"
                                    role="alert"
                                    className="mt-2 text-sm font-medium text-red-700"
                                >
                                    {erroLocalizacao}
                                </p>
                            ) : (
                                <p
                                    id="homepage-ajuda-localizacao"
                                    className="mt-2 text-xs leading-5 text-[#657C6D]"
                                >
                                    Informe o CEP válido do imóvel para iniciar sua simulação.
                                </p>
                            )}

                            <button
                                type="submit"
                                className="group mt-4 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[var(--geosolar-yellow)] px-7 py-4 text-base font-extrabold text-[var(--geosolar-yellow-text)] shadow-[0_8px_20px_rgba(186,130,13,0.15)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--geosolar-yellow-hover)] hover:shadow-[0_12px_28px_rgba(186,130,13,0.22)] active:translate-y-0 active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#176443] motion-reduce:transform-none sm:w-auto"
                            >
                                Calcular minha economia

                                <Icone
                                    nome="seta"
                                    tamanho={20}
                                    className="transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
                                />
                            </button>

                            <p className="mt-4 flex items-center gap-2 text-xs leading-5 text-[#657C6D]">
                                <span className="shrink-0 text-[#23804F]">
                                    <Icone nome="check" tamanho={16} />
                                </span>

                                Simulação gratuita, sem necessidade de cadastro.
                            </p>
                        </form>
                    </div>

                    {/* IMAGEM PRINCIPAL */}
                    <div className="relative min-w-0 lg:pl-2">
                        <div
                            aria-hidden="true"
                            className="absolute -bottom-3 -right-2 h-[65%] w-[73%] rounded-[32px] bg-[#DCEBDD] sm:-bottom-5 sm:-right-5"
                        />

                        <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-[#D6E3D8] bg-[#DFEBE2] shadow-[0_18px_44px_rgba(17,65,42,0.13)] lg:aspect-[1.45/1]">
                            {imagemIndisponivel ? (
                                <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center text-[#397A56]">
                                    <Icone nome="sol" tamanho={58} />

                                    <p className="max-w-xs text-sm leading-6">
                                        Energia solar para um futuro mais sustentável.
                                    </p>
                                </div>
                            ) : (
                                <img
                                    src="/images/home/paineis-solares.webp"
                                    alt="Painéis solares instalados em uma estrutura, captando energia do sol"
                                    loading="eager"
                                    fetchPriority="high"
                                    className="h-full w-full object-cover"
                                    onError={() => setImagemIndisponivel(true)}
                                />
                            )}

                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#08251A]/40 to-transparent" />

                            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl border border-white/30 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-sm sm:bottom-6 sm:left-6 sm:right-auto sm:px-5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E1F1E5] text-[#197247]">
                                    <Icone nome="sol" tamanho={23} />
                                </span>

                                <div>
                                    <p className="text-sm font-bold text-[#173D32]">
                                        Energia limpa
                                    </p>

                                    <p className="text-xs text-[#5C7563]">
                                        Economia para o seu futuro
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* COMO FUNCIONA */}
                <section
                    aria-labelledby="como-funciona-titulo"
                    className="mt-14 sm:mt-16 lg:mt-20"
                >
                    <div className="mb-8 max-w-2xl">
                        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#248052]">
                            Simples, do início ao fim
                        </p>

                        <h2
                            id="como-funciona-titulo"
                            className="mt-2 text-3xl font-extrabold tracking-tight text-[#173D32] sm:text-4xl"
                        >
                            Como funciona?
                        </h2>

                        <p className="mt-3 text-sm leading-7 text-[#526B5B] sm:text-base">
                            Em apenas três etapas, descubra o potencial
                            da energia solar para o seu imóvel.
                        </p>
                    </div>

                    <ol className="grid gap-4 md:grid-cols-3 md:gap-5 lg:gap-6">
                        {ETAPAS.map((etapa) => (
                            <Etapa
                                key={etapa.numero}
                                etapa={etapa}
                            />
                        ))}
                    </ol>
                </section>
            </div>
        </div>
    );
}