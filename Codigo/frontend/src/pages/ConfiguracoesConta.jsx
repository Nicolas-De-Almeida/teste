import { Link, useOutletContext } from "react-router-dom";
import { botaoPerfil, cartaoPerfil } from "../components/PerfilLayout";

export default function ConfiguracoesConta() {
    const { destino } = useOutletContext();

    return (
        <section className={`${cartaoPerfil} rounded-2xl`}>
            <h1 className="text-2xl font-bold text-[#123C37]">Configurações</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#425B51]">Esta área ainda não está disponível e será implementada futuramente.</p>
            <Link className={`${botaoPerfil} mt-5`} to={destino("")}>Voltar ao perfil</Link>
        </section>
    );
}
