import { useCallback, useState } from "react";
import Modal from "../components/Modal";

const integrantes = [
    {
        nome: "Gustavo Ryan Gomes Guedes",
        foto: "/images/sobre-nos/Foto Gustavo Ryan.webp",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas e desenvolvedor full stack, com interesse em Java, Spring Boot e desenvolvimento de APIs. Também tenho conhecimentos em Python e tecnologias de front-end.",
        github: "https://github.com/gustavoryandev",
        portfolio: "https://www.gustavoryan.me/",
    },
    {
        nome: "Lucas Gomes Esteves da Silva",
        foto: "/images/sobre-nos/Foto Lucas Gomes.jpeg",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas e técnico em Eletrônica pelo CEFET-MG. Atuo como estagiário TechOps e tenho experiência no ensino de robótica e programação, com interesse em desenvolvimento web e soluções de tecnologia.",
        github: "https://github.com/LukasGom3s",
        portfolio: "https://www.lukasgomes.dev",
    },
    {
        nome: "Luiz Gustavo Moura",
        foto: "/images/sobre-nos/Foto Luiz Moura.webp",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas e tenho interesse em desenvolvimento web, suporte técnico e testes. Estudo Java, algoritmos e arquitetura de software.",
        github: "https://github.com/LuizMoura06",
        portfolio: "https://portfolio-eta-lyart-an0rd3myb7.vercel.app/",
    },
    {
        nome: "Mateus Andrade Motta",
        foto: "/images/sobre-nos/Foto Mateus Andrade.jpeg",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas e estou aprendendo Python e desenvolvimento web. Também tenho conhecimentos em JavaScript.",
        github: "https://github.com/MateusAndrade-1809",
        portfolio: "https://mateusandrade-1809.github.io/MateusAndrade-1809/",
    },
    {
        nome: "Nicolas Rodrigues Bessa de Almeida",
        foto: "/images/sobre-nos/Foto Nicolas Rodrigues.jpeg",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas. Tenho conhecimentos em Python, Java, HTML e CSS, e estudo JavaScript, React e outras tecnologias web.",
        github: "https://github.com/Nicolas-De-Almeida",
        portfolio: "https://www.nicolasdealmeida.dev/",
    },
    {
        nome: "Warlley Silva Baião Braga",
        foto: "/images/sobre-nos/Foto Warlley Silva.jpg",
        descricao: "Sou estudante de Engenharia de Software na PUC Minas e tenho interesse em desenvolvimento de software, automação, dados e inteligência artificial. Estudo tecnologias como Java, Python, JavaScript e Spring Boot.",
        github: "https://github.com/warlleyz",
    },
];

export default function SobreNos() {
    const [integranteSelecionado, setIntegranteSelecionado] = useState(null);
    const fecharDetalhes = useCallback(() => setIntegranteSelecionado(null), []);

    return (
        <section className="mx-auto max-w-[1150px] rounded-2xl border border-[#DEDAD0] bg-white p-5 text-[#123C37] sm:p-8 lg:p-10" aria-labelledby="titulo-sobre-nos">
            <div className="grid items-center gap-8 rounded-2xl bg-[#E5ECE1] p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_220px]">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#488D44]">Sobre nós</p>
                    <h1 id="titulo-sobre-nos" className="mt-2 text-3xl font-extrabold tracking-tight text-[#103E36] sm:text-4xl">Conheça a equipe Mentalist</h1>
                    <p className="mt-4 max-w-2xl text-sm leading-6 text-[#425B51] sm:text-base">
                        Somos a equipe por trás do GeoSolar, um projeto desenvolvido na disciplina de Trabalho Interdisciplinar: Desenvolvimento Centrado no Usuário.
                    </p>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-[#425B51] sm:text-base">
                        Nossa plataforma ajuda a analisar a viabilidade da energia solar, com estimativas de geração, economia e investimento, além de aproximar usuários de profissionais da área.
                    </p>
                </div>
                <div className="mx-auto w-40 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md sm:w-48 md:w-full">
                    <img src="/images/sobre-nos/Logo Equipe.jpeg" alt="Logo da equipe Mentalist" className="aspect-square w-full object-cover" />
                </div>
            </div>

            <div className="mt-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#488D44]">Mentalist</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#103E36]">Nossa equipe</h2>
                <p className="mt-2 text-sm leading-6 text-[#626967]">Conheça os integrantes que desenvolveram o GeoSolar.</p>
                <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {integrantes.map((integrante) => (
                        <li key={integrante.nome} className="flex items-center gap-4 rounded-2xl border border-[#E2EAE2] bg-white p-4 shadow-md">
                            {integrante.foto ? (
                                <img src={integrante.foto} alt={`Foto de ${integrante.nome}`} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover object-top" />
                            ) : (
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#E5ECE1] text-2xl font-bold text-[#48745A]" aria-hidden="true">LM</div>
                            )}
                            <div className="min-w-0">
                                <h3 className="break-words text-base font-bold leading-5 text-[#103E36]">{integrante.nome}</h3>
                                {!integrante.foto && <p className="mt-1 text-xs text-[#626967]">Foto não disponível</p>}
                                <button type="button" onClick={() => setIntegranteSelecionado(integrante)} aria-label={`Sobre ${integrante.nome}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F694E] hover:text-[#123C37] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]">
                                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                                    </svg>
                                    Sobre mim
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            {integranteSelecionado && (
                <Modal titulo={integranteSelecionado.nome} onFechar={fecharDetalhes}>
                    <div className="overflow-y-auto p-6 sm:p-8">
                        <div className="flex items-center gap-4">
                            {integranteSelecionado.foto ? (
                                <img src={integranteSelecionado.foto} alt={`Foto de ${integranteSelecionado.nome}`} className="h-20 w-20 shrink-0 rounded-xl object-cover object-top" />
                            ) : (
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#E5ECE1] text-2xl font-bold text-[#48745A]" aria-hidden="true">LM</div>
                            )}
                            <p className="text-sm leading-6 text-[#425B51]">{integranteSelecionado.descricao || "Faço parte da equipe Mentalist, responsável pelo desenvolvimento do GeoSolar."}</p>
                        </div>
                        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                            {[["GitHub", integranteSelecionado.github], ["Portfólio", integranteSelecionado.portfolio]].map(([titulo, link]) => (
                                <div key={titulo} className="rounded-xl border border-[#D9E7DC] bg-[#F5F9F5] p-4">
                                    <dt className="flex items-center gap-2 text-sm font-bold text-[#123C37]">
                                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                            {titulo === "GitHub" ? (
                                                <><circle cx="6" cy="4" r="2" /><circle cx="6" cy="20" r="2" /><circle cx="18" cy="6" r="2" /><path d="M6 6v12m12-10c0 4-3 5-6 5H6" /></>
                                            ) : (
                                                <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>
                                            )}
                                        </svg>
                                        {titulo}
                                    </dt>
                                    <dd className="mt-2 text-sm text-[#526B5B]">
                                        {link ? <a href={link} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1F694E] underline underline-offset-4 hover:text-[#123C37] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]">Acessar {titulo} <span className="sr-only">(abre em nova aba)</span></a> : "Ainda não informado"}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </Modal>
            )}
        </section>
    );
}
