import { useCallback } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import EditarConsumidorModal from "../modals/EditarConsumidorModal";
import EditarProfissionalModal from "../modals/EditarProfissionalModal";
import PerfilPessoal from "./PerfilPessoal";

export default function EditarPerfil() {
    const { usuario, tipo, perfil } = useOutletContext();
    const { atualizarSessao } = useAuth();
    const navegar = useNavigate();
    const fechar = useCallback(() => navegar("/minha-conta", { replace: true }), [navegar]);

    if (!usuario) {
        return <p className="p-5">Para editar um perfil, <Link className="underline" to="/entrar">acesse a conta</Link>.</p>;
    }

    const Editor = tipo === "empresa" ? EditarProfissionalModal : EditarConsumidorModal;
    return <>
        <PerfilPessoal />
        <Editor usuario={usuario} perfil={perfil} onFechar={fechar} onSalvar={salvo => {
            atualizarSessao(salvo);
            navegar("/minha-conta", { replace: true, state: { perfilSalvo: true } });
        }} />
    </>;
}
