import { obterStatusPublicacao } from "../services/publicacaoService";
import { Link, useLocation, useOutletContext } from "react-router-dom";
import { botaoPerfil, cartaoPerfil } from "../components/PerfilLayout";

export default function PerfilPessoal() {
    const { perfil, tipo, destino, usuario } = useOutletContext();
    const { state } = useLocation();
    const profissional = tipo === "empresa";
    const publicacao = profissional ? obterStatusPublicacao(usuario, perfil) : null;
    const nome = perfil.nome || (profissional ? "Nome profissional" : "Seu nome");
    const iniciais = nome.trim().split(/\s+/).slice(0, 2).map(parte => parte[0]).join("").toUpperCase();
    const local = [perfil.cidade, perfil.uf].filter(Boolean).join(" · ");
    const id = usuario?._id || usuario?.id;
    const publico = perfil.privacidade.publico && (!publicacao || publicacao.publicado);
    const servicos = usuario?.profissional?.servicos ?? [];
    const galeria = perfil.fotosTrabalhos ?? [];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-[#123C37]">Meu perfil</h1>
            {state?.perfilSalvo && <p role="status" className="rounded-xl border border-[#94B9A3] bg-[#EDF6EE] px-4 py-3 text-sm font-medium text-[#123C37]">Alterações salvas.</p>}

            <section aria-label="Identificação do perfil" className="overflow-hidden rounded-2xl border border-[#31564E] bg-[#123C37] text-white shadow-md">
                <div className="h-2 bg-[var(--geosolar-yellow)]" />
                <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
                    <div aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#EAE5D6] text-2xl font-bold text-[#123C37] sm:h-24 sm:w-24">
                        {perfil.fotoPerfil ? <img src={perfil.fotoPerfil} alt="" className="h-full w-full rounded-full object-cover" /> : iniciais}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#C7DED3]">{profissional ? "Conta profissional" : "Conta de consumidor"}</p>
                        <p className="mt-1 break-words text-3xl font-semibold tracking-tight sm:text-4xl">{nome}</p>
                        {local && <p className="mt-2 break-words text-sm text-[#E1EDE6]">{local}</p>}
                    </div>
                    <Link className="inline-flex min-h-11 shrink-0 items-center justify-center self-start rounded-lg bg-[var(--geosolar-yellow)] px-5 py-2.5 text-sm font-bold text-[#123C37] transition hover:bg-[#F7CC50] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDB913] sm:self-center" to={destino("/editar")}>Editar perfil</Link>
                </div>
            </section>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <section className={`${cartaoPerfil} rounded-2xl`} aria-labelledby="dados-perfil">
                    <h2 id="dados-perfil" className="text-xl font-semibold text-[#123C37]">{profissional ? "Sobre o profissional" : "Sobre mim"}</h2>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#425B51]">
                        {perfil.bio || "Adicione uma apresentação ao editar seu perfil."}
                    </p>
                    {(perfil.telefone || (profissional && usuario?.profissional?.email_contato)) && <dl className="mt-5 grid gap-4 border-t border-[#DFE8E0] pt-5 text-sm sm:grid-cols-2">
                        {perfil.telefone && <div><dt className="font-semibold">Telefone</dt><dd className="mt-1">{perfil.telefone}</dd></div>}
                        {profissional && usuario.profissional?.email_contato && <div><dt className="font-semibold">E-mail de contato</dt><dd className="mt-1 break-words">{usuario.profissional.email_contato}</dd></div>}
                    </dl>}
                    {servicos.length > 0 && <div className="mt-5 border-t border-[#DFE8E0] pt-5">
                        <h3 className="text-sm font-semibold">Serviços oferecidos</h3>
                        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                            {servicos.map(servico => <li key={servico} className="rounded-full bg-[#EAF2EB] px-3 py-1 text-[#1F5144]">{servico}</li>)}
                        </ul>
                    </div>}
                </section>

                <div className="grid gap-6">
                    <section className={`${cartaoPerfil} rounded-2xl`} aria-labelledby="visibilidade-perfil">
                        <h2 id="visibilidade-perfil" className="text-xl font-semibold text-[#123C37]">{profissional ? "Publicação" : "Visibilidade"}</h2>
                        <p className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${publico ? "bg-[#E2F2E7] text-[#164D33]" : "bg-[#F6ECD5] text-[#624817]"}`}>
                            {publicacao?.rotulo ?? (publico ? "Perfil público" : "Perfil privado")}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-[#425B51]">
                            {profissional
                                ? publico ? "Seu perfil aparece na lista de profissionais." : "Para aparecer na lista, seu cadastro precisa de aprovação e o perfil deve estar público."
                                : publico ? "Seu perfil está visível para quem acessa o link público." : "Você pode publicar seu perfil nas opções de privacidade."}
                        </p>
                        {publicacao?.codigo === "REJEITADO" && usuario?.profissional?.motivo_rejeicao && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[#70402E]"><strong>Motivo da rejeição:</strong> {usuario.profissional.motivo_rejeicao}</p>}
                        {publicacao?.codigo === "PRIVADO" && <Link to={destino("/editar")} className="mt-4 inline-block text-sm font-semibold text-[#1F5144] underline underline-offset-4">Ativar perfil público em Editar perfil</Link>}
                        {id && publico && <Link to={profissional ? `/profissionais/${id}` : `/usuarios/${id}`} className="mt-4 inline-block text-sm font-semibold text-[#1F5144] underline underline-offset-4">Ver perfil público</Link>}
                    </section>
                    <section className={`${cartaoPerfil} rounded-2xl`} aria-labelledby="resumo-solar">
                        <h2 id="resumo-solar" className="text-xl font-semibold text-[#123C37]">Minhas simulações</h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#425B51]">Consulte suas estimativas salvas de geração e economia mensal.</p>
                        <Link className={`${botaoPerfil} mt-4`} to={destino("/simulacoes")}>Ver simulações</Link>
                    </section>
                </div>
            </div>

            {profissional && galeria.length > 0 && <section className={`${cartaoPerfil} rounded-2xl`} aria-labelledby="trabalhos-perfil">
                <h2 id="trabalhos-perfil" className="text-xl font-semibold text-[#123C37]">Fotos dos trabalhos</h2>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {galeria.map((foto, indice) => <li key={indice} className="overflow-hidden rounded-xl bg-[#EAF2EB]">
                        <img src={foto} alt={`Foto do trabalho ${indice + 1}`} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                    </li>)}
                </ul>
            </section>}
        </div>
    );
}

