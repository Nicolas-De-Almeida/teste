import logo from "../assets/GeoSolar-logo.webp";


{/* Os links dos botões */}
const atalhos = [
    { label: "Início", href: "/" },
    { label: "Simular", href: "/simular" },
    { label: "Profissionais", href: "/profissionais" },
    { label: "Minha Conta", href: "/minha-conta" },
];

const outros = [
    { label: "Sobre nós", href: "/sobre-nos" },
    { label: "Termos De Uso", href: "/termos-de-uso" },
    { label: "Perguntas Frequentes", href: "/perguntas-frequentes" },
];

{/*Fução para mostrar os inks/botões(atalhos e outros) */}
function ColunaLinks({ titulo, links }) {
    return (
        <div className="flex flex-col gap-2">
            <h3 className="text-2xl font-semibold text-white">
                {/* Atalhos/Outros */}
                {titulo}
            </h3>
            <ul className="flex flex-wrap gap-2">
                {links.map((link) => (
                <li key={link.href}>
                    <a href={link.href} className="inline-block rounded-full bg-[var(--geosolar-yellow)] px-3 py-1 text-xs font-bold text-[#172A26] shadow-[2px_3px_4px_rgba(0,0,0,0.3)] transition-colors hover:bg-[#e6a800]">
                        {link.label}
                    </a>
                </li>
                ))}
            </ul>
        </div>
    );
}

{/* Função principal para mostrar o footer */}
export default function Footer() {
    const anoAtual = new Date().getFullYear();

    return (
        <footer className="rounded-t-[20px] bg-[#123C37] px-6 py-3 text-white sm:px-5 lg:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                {/* Logo + descrição */}
                <div className="max-w-xs">
                    <a href="/" className="flex items-center gap-2">
                        <img src={logo} alt="Logo GeoSolar" className="h-12 w-12 object-contain"/>
                        <span className="text-2xl font-bold">
                            GeoSolar
                        </span>
                    </a>
                    <p className="mt-4">
                        Energia solar de forma simples, acessível e conectada.
                    </p>
                </div>

                {/* Colunas de links */}
                <div className="flex flex-col gap-4 sm:flex-row sm:gap-12">
                    <ColunaLinks titulo="Atalhos" links={atalhos} />
                    <ColunaLinks titulo="Outros" links={outros} />
                </div>
            </div>

            {/* Direitos autorais */}
            <div className="mt-3 border-t border-white/30 pt-1 text-center text-xs">
                © {anoAtual} GeoSolar. Todos os direitos reservados.
            </div>
        </footer>
    );
}