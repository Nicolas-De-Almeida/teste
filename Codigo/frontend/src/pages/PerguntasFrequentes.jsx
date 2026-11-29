import { Link } from "react-router-dom";

const categorias = [
    {
        titulo: "Sobre o GeoSolar",
        perguntas: [
            {
                pergunta: "O que é o GeoSolar?",
                resposta: "O GeoSolar é uma plataforma que ajuda a analisar a viabilidade da energia solar para um imóvel e a encontrar profissionais da área.",
            },
            {
                pergunta: "Os resultados substituem uma avaliação profissional?",
                resposta: "Não. Os resultados são estimativas baseadas nas informações fornecidas e nas premissas do cálculo. Uma avaliação profissional é importante para verificar as condições do imóvel e elaborar um projeto.",
            },
        ],
    },
    {
        titulo: "Simulação",
        perguntas: [
            {
                pergunta: "Quais informações preciso para fazer uma simulação?",
                resposta: "Você precisará informar a localização, o valor e o consumo médio da conta de energia, a concessionária e características do imóvel, como área disponível, sombreamento e tipo de telhado.",
            },
            {
                pergunta: "Preciso estar logado para simular?",
                resposta: "Não. Você pode fazer uma simulação sem entrar na conta. Para salvá-la na sua conta, faça login e selecione “Salvar simulação” na tela de resultados.",
            },
            {
                pergunta: "Onde encontro minhas simulações salvas?",
                resposta: "Após entrar na sua conta, acesse “Minha conta” e depois “Minhas simulações” para consultar os resultados salvos.",
            },
            {
                pergunta: "Posso baixar o resultado?",
                resposta: "Sim. Na tela de resultados, selecione “Salvar PDF” para baixar o relatório da simulação.",
            },
        ],
    },
    {
        titulo: "Profissionais e conta",
        perguntas: [
            {
                pergunta: "Como encontro profissionais de energia solar?",
                resposta: "Na página de profissionais, você pode pesquisar por nome, empresa ou serviço e usar os filtros de serviço, região e avaliação. Abra o perfil para conhecer mais sobre o profissional.",
            },
            {
                pergunta: "Como meu perfil profissional aparece na lista?",
                resposta: "O cadastro profissional precisa estar aprovado e o perfil deve estar público nas opções de privacidade. Você pode conferir o estado da publicação na sua área de perfil.",
            },
            {
                pergunta: "Como altero meus dados ou a privacidade do perfil?",
                resposta: "Entre na sua conta e acesse “Editar perfil”. Nessa área você pode atualizar suas informações e opções de privacidade.",
            },
        ],
    },
];

export default function PerguntasFrequentes() {
    return (
        <section className="mx-auto max-w-[1150px] rounded-2xl border border-[#DEDAD0] bg-white p-5 text-[#123C37] sm:p-8 lg:p-10" aria-labelledby="titulo-perguntas">
            <div className="rounded-2xl bg-[#E5ECE1] p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#488D44]">Central de ajuda</p>
                <h1 id="titulo-perguntas" className="mt-2 text-3xl font-extrabold tracking-tight text-[#103E36] sm:text-4xl">Perguntas frequentes</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#425B51] sm:text-base">Encontre respostas sobre simulações, profissionais e sua conta no GeoSolar.</p>
            </div>

            <div className="mt-8 space-y-8">
                {categorias.map(({ titulo, perguntas }) => (
                    <section key={titulo} aria-labelledby={`categoria-${titulo.replaceAll(" ", "-")}`}>
                        <h2 id={`categoria-${titulo.replaceAll(" ", "-")}`} className="text-xl font-bold text-[#103E36]">{titulo}</h2>
                        <div className="mt-4 space-y-3">
                            {perguntas.map(({ pergunta, resposta }) => (
                                <details key={pergunta} className="group rounded-xl border border-[#D9E7DC] bg-white shadow-md">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-sm font-bold text-[#123C37] marker:content-none hover:bg-[#F5F9F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C37] sm:text-base">
                                        {pergunta}
                                        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5F0E5] text-[#1F694E]">
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
                                        </span>
                                    </summary>
                                    <p className="border-t border-[#E6EEE7] px-5 py-4 text-sm leading-6 text-[#425B51]">{resposta}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F5F9F5] p-5 sm:p-6">
                <div>
                    <h2 className="text-lg font-bold text-[#103E36]">Pronto para começar?</h2>
                    <p className="mt-1 text-sm leading-6 text-[#425B51]">Faça uma simulação ou conheça profissionais da área.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link to="/simular" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#10483E] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0B392F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]">Simular</Link>
                    <Link to="/profissionais" className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#10483E] px-5 py-2 text-sm font-bold text-[#10483E] transition hover:bg-[#E5F0E5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]">Ver profissionais</Link>
                </div>
            </div>
        </section>
    );
}
