import { useRef, useState } from "react";
import logo from "../assets/GeoSolar-logo.webp";
import { Campo } from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { mascaraCpfCnpj, somenteNumeros } from "../utils/formatadores";


import { Link, useLocation, useNavigate } from "react-router-dom";
import { entrar } from "../services/api";
import { useAuth } from "../context/AuthContext";
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MODOS = [
    { valor: "CONSUMIDOR", texto: "Consumidor" },
    { valor: "EMPRESA", texto: "Empresa" },
];

export default function Login() {
    const { state } = useLocation();
    const [modo, setModo] = useState(state?.cadastroConcluido === "PROFISSIONAL" ? "EMPRESA" : "CONSUMIDOR");
    const [identificador, setIdentificador] = useState(""); // e-mail (consumidor) ou CPF/CNPJ (empresa)
    const [senha, setSenha] = useState("");
    const [erros, setErros] = useState({});
    const [entrando, setEntrando] = useState(false);
    const entradaEmAndamento = useRef(false);
    const navigate = useNavigate();//teste
    const { iniciarSessao } = useAuth();

    const ehEmpresa = modo === "EMPRESA";

    function trocarModo(novoModo) {
        setModo(novoModo);
        setIdentificador("");
        setErros({});
    }

    async function enviar(evento) {//function enviar(evento) {
        evento.preventDefault();
        if (entradaEmAndamento.current) return;
        const formulario = evento.currentTarget;

        const novosErros = {};

        if (ehEmpresa) {
            const digitos = somenteNumeros(identificador).length;
            if (digitos !== 11 && digitos !== 14) {
                novosErros.identificador = "Informe um CPF ou CNPJ completo.";
            }
        } else if (!EMAIL_VALIDO.test(identificador)) {
            novosErros.identificador = "E-mail inválido.";
        }

        if (!senha) {
            novosErros.senha = "Informe a senha.";
        }

        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        entradaEmAndamento.current = true;
        setEntrando(true);
        try {
            const usuario = await entrar({ modo, identificador, senha });
            iniciarSessao(usuario);
            const id = state?.retornoResultado;
            navigate(typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)
                ? `/resultado-simulacao?id=${encodeURIComponent(id)}` : "/");
        } catch (erro) {
            setErros({ geral: erro.message });
        } finally {
            entradaEmAndamento.current = false;
            setEntrando(false);
        }
    }

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#E6F0EB] px-4 py-12">
            {/* Decorativos */}
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5BD41]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#3F7A3C]/15 blur-3xl" />

            <div className="relative w-full max-w-md rounded-2xl border border-white/80 bg-white p-8 shadow-xl shadow-[#123C37]/10">
                <div className="flex flex-col items-center text-center">
                    <Link to="/">
                        <img src={logo} alt="Logo GeoSolar" className="h-16 w-16 object-contain" />
                    </Link>
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">Bem-vindo de volta</h1>
                    <p className="mt-1 text-sm text-zinc-600">
                        {ehEmpresa ? "Acesse o perfil da sua empresa." : "Entre para ver suas simulações."}
                    </p>
                </div>

                {state?.cadastroConcluido && (
                    <p role="status" className="mt-6 rounded-lg bg-[#E6F0EB] px-4 py-3 text-sm text-[#123C37]">
                        Conta criada com sucesso! Entre com seus dados para continuar.
                    </p>
                )}

                {/* Alternar entre consumidor e empresa */}
                <div className="mt-6 grid grid-cols-2 rounded-lg bg-zinc-100 p-1">
                    {MODOS.map((opcao) => {
                        const ativo = modo === opcao.valor;
                        return (
                            <button
                                key={opcao.valor}
                                type="button"
                                disabled={entrando}
                                aria-pressed={ativo}
                                onClick={() => trocarModo(opcao.valor)}
                                className={`rounded-md py-2 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                                    ativo
                                        ? "bg-[#123C37] text-white shadow-sm"
                                        : "text-zinc-600 hover:text-[#123C37]"
                                }`}>
                                {opcao.texto}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={enviar} noValidate aria-busy={entrando} className="mt-6 flex flex-col gap-4">
                    <Campo
                        key={modo}
                        label={ehEmpresa ? "CPF ou CNPJ" : "E-mail"}
                        type={ehEmpresa ? "text" : "email"}
                        inputMode={ehEmpresa ? "numeric" : "email"}
                        autoComplete="username"
                        disabled={entrando}
                        value={identificador}
                        onChange={(e) => {
                            setIdentificador(ehEmpresa ? mascaraCpfCnpj(e.target.value) : e.target.value);
                            setErros(atual => ({ ...atual, identificador: undefined, geral: undefined }));
                        }}
                        erro={erros.identificador}/>
                    <Campo
                        label="Senha"
                        type="password"
                        autoComplete="current-password"
                        disabled={entrando}
                        value={senha}
                        onChange={(e) => {
                            setSenha(e.target.value);
                            setErros(atual => ({ ...atual, senha: undefined, geral: undefined }));
                        }}
                        erro={erros.senha}/>

                    {erros.geral && <p role="alert" className="text-sm font-medium text-red-700">{erros.geral}</p>}

                    <button type="submit" disabled={entrando} className="mt-2 rounded-lg bg-[#123C37] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29] disabled:cursor-wait disabled:opacity-60">
                        {entrando ? "Entrando..." : "Entrar"}
                    </button>
                    {entrando && <p role="status" className="text-center text-sm text-[#123C37]">Entrando na sua conta. Isso pode levar alguns instantes.</p>}
                </form>

                {/* As telas (/cadastro e /recuperar-senha) ainda não existem */}
                <div className="mt-6 flex items-center justify-between text-sm">
                    <Link to={ehEmpresa ? "/cadastro-profissional" : "/cadastro-consumidor"} state={state} className="font-medium text-[#123C37] hover:underline">
                        {ehEmpresa ? "Cadastrar empresa" : "Criar conta"}
                    </Link>
                    <Link to="/recuperar-senha" className="text-zinc-600 hover:underline">
                        Esqueceu a senha?
                    </Link>
                </div>
            </div>

            {/* Como esta página não tem Header, precisa de um jeito de voltar */}
            <Link to="/" className="relative mt-6 text-sm text-zinc-600 transition-colors hover:text-[#123C37] hover:underline">
                ← Voltar ao início
            </Link>
        </main>
    );
}