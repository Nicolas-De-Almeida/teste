import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/GeoSolar-logo.webp";


{/* Os links dos botões */}
const links = [
    { label: "Início", href: "/" }, // A barrinha significa homepage
    { label: "Simular", href: "/Simular" },
    { label: "Profissionais", href: "/Profissionais" },
];

export default function Header() {
    const [menuAberto, setMenuAberto] = useState(false);
    const [erroAoSair, setErroAoSair] = useState("");
    const { usuario, carregando, encerrarSessao } = useAuth();
    const navigate = useNavigate();

    // Primeiro nome de quem está logado (o nome completo fica em usuario.nome)
    const primeiroNome = usuario?.nome?.trim().split(/\s+/)[0] ?? "";

    async function sair() {
        setErroAoSair("");
        try {
            await encerrarSessao();
            setMenuAberto(false);
            navigate("/");
        } catch (erro) {
            setErroAoSair(erro.message);
        }
    }
    return (
        <header className="sticky top-0 z-50">
            {erroAoSair && <p role="alert" className="bg-white px-6 py-2 text-red-700">{erroAoSair}</p>}
            {/* Bloco principal */}
            <div className="rounded-b-[20px] bg-[#123C37] px-4 py-3 shadow-[0_6px_12px_rgba(0,0,0,0.25)] sm:px-6">
                <div className="flex flex-wrap items-center justify-between md:gap-x-2">
                    {/* Botão hambúrguer (só aparece no celular) */}
                    <button
                        type="button"
                        onClick={() => setMenuAberto((aberto) => !aberto)}
                        aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                        aria-expanded={menuAberto}
                        aria-controls="menu-principal"
                        className="flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden">
                        <span className="h-0.5 w-6 bg-white" />
                        <span className="h-0.5 w-6 bg-white" />
                        <span className="h-0.5 w-6 bg-white" />
                    </button>

                    {/* Logo + nome */}
                    <a href="/" className="mx-auto flex min-w-0 items-center gap-2 max-[359px]:gap-1 sm:gap-3 md:mx-0">
                        <img src={logo} alt="Logo GeoSolar" className="h-10 object-contain max-[359px]:h-7 sm:h-18 md:h-14 lg:h-18"/>
                        <div className="flex flex-col leading-none">
                            <span className="text-[24px] font-bold tracking-tight max-[359px]:text-[17px] sm:text-[40px] md:text-[32px] lg:text-[40px]">
                                <span className="text-[#3F7A3C]">GEO</span>
                                <span className="text-[#C4912B]">SOLAR</span>
                            </span>
                            <span className="-mt-1 hidden text-xs font-medium uppercase tracking-wide text-[#3F7A3C] md:block">
                                Mapeamento de potencial solar
                            </span>
                        </div>
                    </a>

                    <span aria-hidden="true" className="w-10 shrink-0 md:hidden" />

                    <div className={`grid w-full transition-[grid-template-rows,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none md:visible md:block md:w-auto md:opacity-100 ${menuAberto ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}>
                        <nav id="menu-principal" aria-label="Menu principal" className="min-h-0 overflow-hidden md:overflow-visible">
                            <div className="mt-4 flex flex-col gap-4 border-t border-white/20 pt-4 md:mt-0 md:flex-row md:items-center md:gap-4 md:border-0 md:pt-0 lg:gap-12">
                                {links.map((link) => (
                                    <a key={link.href} href={link.href} className="text-lg font-medium text-white transition-opacity hover:opacity-80">
                                        {link.label}
                                    </a>
                                ))}
                                {carregando ? null : usuario ? (
                                    <>
                                        <Link to={usuario.tipo_usuario === "ADMIN" ? "/admin/profissionais" : "/minha-conta"} onClick={() => setMenuAberto(false)} title={usuario.tipo_usuario === "ADMIN" ? "Ir para a administração" : "Ir para a minha conta"} className="w-fit max-w-[12rem] truncate rounded-full border-2 border-white/70 px-4 py-[10px] text-lg font-bold text-white transition-colors hover:bg-white/10">
                                            {primeiroNome}
                                        </Link>
                                        <button type="button" onClick={sair} className="w-fit min-h-11 rounded-full bg-[var(--geosolar-yellow)] px-9 py-3 text-lg font-bold text-[var(--geosolar-yellow-text)] transition-colors hover:bg-[var(--geosolar-yellow-hover)]">
                                            Sair
                                        </button>
                                    </>
                                ) : (
                                    <a href="/entrar" className="w-fit min-h-11 rounded-full bg-[var(--geosolar-yellow)] px-9 py-3 text-lg font-bold text-[var(--geosolar-yellow-text)] transition-colors hover:bg-[var(--geosolar-yellow-hover)]">
                                        <span>Entrar</span>
                                    </a>
                                )}
                            </div>
                        </nav>
                    </div>
                </div>
            </div>
        </header>
    );
}
