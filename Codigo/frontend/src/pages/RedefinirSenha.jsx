import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import logo from "../assets/GeoSolar-logo.webp";
import { Campo } from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { redefinirSenha } from "../services/api";

// Esta página abre pelo link do e-mail: /redefinir-senha?token=CODIGO
// Para testar sem backend, abra: /redefinir-senha?token=teste
export default function RedefinirSenha() {
    const [parametros] = useSearchParams();
    const token = parametros.get("token");

    const [senha, setSenha] = useState("");
    const [confirmarSenha, setConfirmarSenha] = useState("");
    const [erros, setErros] = useState({});
    const [concluido, setConcluido] = useState(false);

    async function enviar(evento) {
        evento.preventDefault();
        const formulario = evento.currentTarget;

        const novosErros = {};
        if (senha.length < 8) novosErros.senha = "A senha precisa ter pelo menos 8 caracteres.";
        if (confirmarSenha !== senha) novosErros.confirmarSenha = "As senhas não são iguais.";

        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        try {
            await redefinirSenha({ token, senha });
            setConcluido(true);
        } catch (e) {
            setErros({ geral: e.message });
        }
    }

    let titulo = "Criar nova senha";
    let subtitulo = "Escolha uma senha nova para a sua conta.";
    if (!token) {
        titulo = "Link inválido";
        subtitulo = "Esse link não é válido ou já expirou.";
    } else if (concluido) {
        titulo = "Senha alterada";
        subtitulo = "Pronto! Agora você já pode entrar com a senha nova.";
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
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">{titulo}</h1>
                    <p className="mt-1 text-sm text-zinc-600">{subtitulo}</p>
                </div>

                {!token && (
                    <Link to="/recuperar-senha" className="mt-6 block rounded-lg bg-[#123C37] py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                        Pedir um novo link
                    </Link>
                )}

                {token && concluido && (
                    <Link to="/entrar" className="mt-6 block rounded-lg bg-[#123C37] py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                        Ir para o login
                    </Link>
                )}

                {token && !concluido && (
                    <form onSubmit={enviar} noValidate className="mt-6 flex flex-col gap-4">
                        <Campo
                            label="Nova senha"
                            type="password"
                            autoComplete="new-password"
                            value={senha}
                            onChange={(e) => {
                                setSenha(e.target.value);
                                setErros((atual) => ({ ...atual, senha: undefined, geral: undefined }));
                            }}
                            erro={erros.senha}/>
                        <Campo
                            label="Confirmar nova senha"
                            type="password"
                            autoComplete="new-password"
                            value={confirmarSenha}
                            onChange={(e) => {
                                setConfirmarSenha(e.target.value);
                                setErros((atual) => ({ ...atual, confirmarSenha: undefined, geral: undefined }));
                            }}
                            erro={erros.confirmarSenha}/>

                        {erros.geral && (
                            <p role="alert" className="text-sm font-medium text-red-700">
                                {erros.geral}{" "}
                                <Link to="/recuperar-senha" className="font-medium underline">
                                    Pedir um novo link
                                </Link>
                            </p>
                        )}
                        <button type="submit" className="mt-2 rounded-lg bg-[#123C37] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                            Salvar nova senha
                        </button>
                    </form>
                )}
            </div>

            <Link to="/entrar" className="relative mt-6 text-sm text-zinc-600 transition-colors hover:text-[#123C37] hover:underline">
                ← Voltar ao login
            </Link>
        </main>
    );
}