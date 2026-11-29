import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/GeoSolar-logo.webp";
import { Campo } from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { mascaraCpfCnpj, somenteNumeros } from "../utils/formatadores";
import { solicitarRecuperacaoSenha } from "../services/api";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MODOS = [
    { valor: "CONSUMIDOR", texto: "Consumidor" },
    { valor: "EMPRESA", texto: "Empresa" },
];

export default function RecuperarSenha() {
    const [modo, setModo] = useState("CONSUMIDOR");
    const [identificador, setIdentificador] = useState(""); // e-mail (consumidor) ou CPF/CNPJ (empresa)
    const [enviando, setEnviando] = useState(false);
    const [erroCampo, setErroCampo] = useState("");
    const [erroGeral, setErroGeral] = useState("");
    const [enviado, setEnviado] = useState(false);

    const ehEmpresa = modo === "EMPRESA";

    function trocarModo(novoModo) {
        setModo(novoModo);
        setIdentificador("");
        setErroCampo("");
        setErroGeral("");
    }

    async function enviar(evento) {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        setErroCampo("");
        setErroGeral("");

        if (ehEmpresa) {
            const digitos = somenteNumeros(identificador).length;
            if (digitos !== 11 && digitos !== 14) {
                setErroCampo("Informe um CPF ou CNPJ completo.");
                focarPrimeiroCampoInvalido(formulario);
                return;
            }
        } else if (!EMAIL_VALIDO.test(identificador)) {
            setErroCampo("E-mail inválido.");
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        setEnviando(true);
        try {
            // O backend responde sempre igual, exista a conta ou não
            await solicitarRecuperacaoSenha({ modo, identificador });
            setEnviado(true);
        } catch (e) {
            setErroGeral(e.message);
        } finally {
            setEnviando(false);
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
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">
                        {enviado ? "Verifique seu e-mail" : "Recuperar senha"}
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600">
                        {enviado
                            ? ehEmpresa
                                ? "Se existir uma conta com esse CPF ou CNPJ, enviamos um link para o e-mail cadastrado nela."
                                : "Se existir uma conta com esse e-mail, enviamos um link para ele."
                            : "Informe seus dados e enviaremos um link para criar uma nova senha."}
                    </p>
                </div>

                {enviado ? (
                    <div className="mt-6 flex flex-col gap-4">
                        <p className="rounded-lg bg-[#E6F0EB] px-4 py-3 text-sm text-[#123C37]">
                            Não encontrou? Olhe também a caixa de spam. O link tem prazo de validade.
                        </p>
                        <Link to="/entrar" className="rounded-lg bg-[#123C37] py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                            Voltar ao login
                        </Link>
                        <button type="button" onClick={() => setEnviado(false)} className="text-sm text-zinc-600 hover:underline">
                            Tentar com outros dados
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Alternar entre consumidor e empresa */}
                        <div className="mt-6 grid grid-cols-2 rounded-lg bg-zinc-100 p-1">
                            {MODOS.map((opcao) => {
                                const ativo = modo === opcao.valor;
                                return (
                                    <button
                                        key={opcao.valor}
                                        type="button"
                                        aria-pressed={ativo}
                                        onClick={() => trocarModo(opcao.valor)}
                                        className={`rounded-md py-2 text-sm font-semibold transition-colors ${
                                            ativo
                                                ? "bg-[#123C37] text-white shadow-sm"
                                                : "text-zinc-600 hover:text-[#123C37]"
                                        }`}>
                                        {opcao.texto}
                                    </button>
                                );
                            })}
                        </div>

                        <form onSubmit={enviar} noValidate className="mt-6 flex flex-col gap-4">
                            <Campo
                                key={modo}
                                label={ehEmpresa ? "CPF ou CNPJ" : "E-mail"}
                                type={ehEmpresa ? "text" : "email"}
                                inputMode={ehEmpresa ? "numeric" : "email"}
                                autoComplete="username"
                                value={identificador}
                                onChange={(e) => {
                                    setIdentificador(
                                        ehEmpresa ? mascaraCpfCnpj(e.target.value) : e.target.value
                                    );
                                    setErroCampo("");
                                    setErroGeral("");
                                }}
                                erro={erroCampo}/>

                            {erroGeral && <p role="alert" className="text-sm font-medium text-red-700">{erroGeral}</p>}
                            <button type="submit" disabled={enviando} className="mt-2 rounded-lg bg-[#123C37] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29] disabled:opacity-60">
                                {enviando ? "Enviando..." : "Enviar link"}
                            </button>
                        </form>
                    </>
                )}
            </div>

            <Link to="/entrar" className="relative mt-6 text-sm text-zinc-600 transition-colors hover:text-[#123C37] hover:underline" >
                ← Voltar ao login
            </Link>
        </main>
    );
}