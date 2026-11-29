import { useRef, useState } from "react";

import logo from "../assets/GeoSolar-logo.webp";
import { Campo, SelectEstilizado as Select } from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { useEstados, useCidades } from "../hooks/useLocalidades";
import { limparNome, temSobrenome } from "../utils/formatadores";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { criarUsuario } from "../services/api";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORM_INICIAL = {
    nome: "",
    email: "",
    uf: "",
    cidade: "",
    senha: "",
    confirmarSenha: "",
};
function validar(form) {
    const erros = {};

    if (!temSobrenome(form.nome)) {
        erros.nome = "Informe nome e sobrenome.";
    }
    if (!EMAIL_VALIDO.test(form.email)) {
        erros.email = "E-mail inválido.";
    }
    if (!form.uf) {
        erros.uf = "Escolha o estado.";
    }
    if (!form.cidade) {
        erros.cidade = "Escolha a cidade.";
    }
    if (form.senha.length < 8) {
        erros.senha = "A senha precisa ter pelo menos 8 caracteres.";
    }
    if (form.confirmarSenha !== form.senha) {
        erros.confirmarSenha = "As senhas não são iguais.";
    }
    return erros;
}

export default function CadastroConsumidor() {
    const [form, setForm] = useState(FORM_INICIAL);
    const [erros, setErros] = useState({});
    const [enviando, setEnviando] = useState(false);
    const envioEmAndamento = useRef(false);
    const navigate = useNavigate(); //teste
    const { state } = useLocation();

    const estados = useEstados();
    const { cidades, carregando } = useCidades(form.uf);

    const opcoesEstados = estados.map((e) => ({ valor: e.sigla, texto: e.nome }));
    const opcoesCidades = cidades.map((c) => ({ valor: c.nome, texto: c.nome }));

    function atualizar(campo, valor) {
        setForm((atual) => ({ ...atual, [campo]: valor }));
        setErros((atual) => ({ ...atual, [campo]: undefined }));
    }

    // Ao trocar o estado, a cidade escolhida antes deixa de valer
    function trocarEstado(uf) {
        setForm((atual) => ({ ...atual, uf, cidade: "" }));
        setErros((atual) => ({ ...atual, uf: undefined, cidade: undefined }));
    }

    async function enviar(evento) {
        evento.preventDefault();
        if (envioEmAndamento.current) return;
        const formulario = evento.currentTarget;

        const errosEncontrados = validar(form);

        setErros(errosEncontrados);
        if (Object.keys(errosEncontrados).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        const dadosParaEnviar = {
            tipo_usuario: "CONSUMIDOR",
            nome: limparNome(form.nome),
            email: form.email.trim().toLowerCase(),
            senha: form.senha,
            cidade_uf: `${form.cidade} - ${form.uf}`,
        };

        envioEmAndamento.current = true;
        setEnviando(true);
        try {
            await criarUsuario(dadosParaEnviar);
            navigate("/entrar", { replace: true, state: { ...state, cadastroConcluido: "CONSUMIDOR" } });
        } catch (erro) {
            setErros({ [erro.campo ?? "email"]: erro.message });
            focarPrimeiroCampoInvalido(formulario);
        } finally {
            envioEmAndamento.current = false;
            setEnviando(false);
        }
    }

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#E6F0EB] px-4 py-12">
            {/* Decorativos */}
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5BD41]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#3F7A3C]/15 blur-3xl" />

            <div className="relative w-full max-w-lg rounded-2xl border border-white/80 bg-white p-8 shadow-xl shadow-[#123C37]/10">
                <div className="flex flex-col items-center text-center">
                    <Link to="/">
                        <img src={logo} alt="Logo GeoSolar" className="h-16 w-16 object-contain" />
                    </Link>
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">Criar conta</h1>
                    <p className="mt-1 text-sm text-zinc-600">
                        Salve suas simulações e descubra quanto a energia solar pode render.
                    </p>
                </div>

                <form onSubmit={enviar} noValidate aria-busy={enviando} className="mt-6">
                    <fieldset disabled={enviando} className="flex flex-col gap-4">
                    <Campo
                        label="Nome completo"
                        autoComplete="name"
                        value={form.nome}
                        onChange={(e) => atualizar("nome", e.target.value)}
                        erro={erros.nome}/>
                    <Campo
                        label="E-mail"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => atualizar("email", e.target.value)}
                        erro={erros.email}/>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                            label="Estado"
                            opcoes={opcoesEstados}
                            value={form.uf}
                            onChange={(e) => trocarEstado(e.target.value)}
                            erro={erros.uf}/>
                        <Select
                            label="Cidade"
                            opcoes={opcoesCidades}
                            placeholder={
                                carregando
                                    ? "Carregando cidades..."
                                    : form.uf
                                        ? "Selecione"
                                        : "Escolha o estado primeiro"
                            }
                            disabled={!form.uf || carregando}
                            value={form.cidade}
                            onChange={(e) => atualizar("cidade", e.target.value)}
                            erro={erros.cidade}/>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo
                            label="Senha"
                            type="password"
                            autoComplete="new-password"
                            value={form.senha}
                            onChange={(e) => atualizar("senha", e.target.value)}
                            erro={erros.senha}/>
                        <Campo
                            label="Confirmar senha"
                            type="password"
                            autoComplete="new-password"
                            value={form.confirmarSenha}
                            onChange={(e) => atualizar("confirmarSenha", e.target.value)}
                            erro={erros.confirmarSenha}/>
                    </div>

                    <button type="submit" className="mt-2 rounded-lg bg-[#123C37] py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29] disabled:cursor-wait disabled:opacity-60">
                        {enviando ? "Criando conta..." : "Criar conta"}
                    </button>
                    </fieldset>
                    {enviando && <p role="status" className="mt-3 text-center text-sm text-[#123C37]">Criando sua conta. Isso pode levar alguns instantes.</p>}
                </form>

                <div className="mt-6 flex items-center justify-between text-sm">
                    <Link to="/entrar" state={state} className="font-medium text-[#123C37] hover:underline">
                        Já tenho conta
                    </Link>
                    <Link to="/cadastro-profissional" state={state} className="text-zinc-600 hover:underline">
                        Sou empresa ou profissional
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