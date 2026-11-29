import { contasNaApi, consultarSessao, obterUsuariosLocais, sairDaConta } from "../services/api";
import { createContext, useContext, useEffect, useRef, useState } from "react";

/*
  Guarda QUEM está logado e deixa qualquer tela perguntar isso:
*/

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(() => {
        if (contasNaApi) return null;
        try {
            const id = sessionStorage.getItem("geosolar:conta-selecionada:v1");
            const conta = obterUsuariosLocais().find(u => u.id === id);
            return conta ? { ...conta, _id: conta.id } : null;
        } catch { return null; }
    });

    const [carregandoSessao, setCarregandoSessao] = useState(contasNaApi);
    const [erroSessao, setErroSessao] = useState("");
    const versao = useRef(0);

    useEffect(() => {
        if (!contasNaApi) return;
        const atual = versao.current;
        let ativa = true;
        consultarSessao()
            .then(conta => { if (ativa && versao.current === atual) setUsuario(conta); })
            .catch(erro => {
                if (ativa && versao.current === atual && ![401, 404].includes(erro.status)) {
                    setErroSessao("Não foi possível consultar a sessão. Recarregue a página para tentar de novo.");
                }
            })
            .finally(() => { if (ativa) setCarregandoSessao(false); });
        return () => { ativa = false; };
    }, []);

    // Chamar depois de um login com sucesso
    function iniciarSessao(dadosDoUsuario) {
        versao.current += 1;
        setErroSessao("");
        if (!contasNaApi) try { sessionStorage.setItem("geosolar:conta-selecionada:v1", dadosDoUsuario._id || dadosDoUsuario.id); } catch { /* A seleção pode continuar apenas nesta página. */ }
        setUsuario(dadosDoUsuario);
    }

    // Botão "Sair"
    async function encerrarSessao({ excluida = false } = {}) {
        if (contasNaApi && !excluida) await sairDaConta();
        versao.current += 1;
        if (!contasNaApi) try { sessionStorage.removeItem("geosolar:conta-selecionada:v1"); } catch { /* Sessão somente em memória. */ }
        setUsuario(null);
    }

    // Chamar depois de editar o perfil, com o usuário completo e atualizado
    function atualizarSessao(dadosDoUsuario) {
        iniciarSessao(dadosDoUsuario);
    }

    return (
        <AuthContext.Provider value={{ usuario, carregando: carregandoSessao, carregandoSessao, erroSessao, iniciarSessao, encerrarSessao, atualizarSessao }}>
            {children}
        </AuthContext.Provider>
    );
}

// O arquivo exporta um componente e um hook; o aviso abaixo do eslint não atrapalha.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const contexto = useContext(AuthContext);
    if (!contexto) {
        throw new Error("useAuth precisa ser usado dentro do AuthProvider (veja o App.jsx).");
    }
    return contexto;
}