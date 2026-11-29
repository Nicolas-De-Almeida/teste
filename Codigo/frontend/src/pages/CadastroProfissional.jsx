import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/GeoSolar-logo.webp";
import { useEstados, useCidades } from "../hooks/useLocalidades";
import {
    Campo,
    CampoTextoLongo,
    SelectEstilizado as Select,
    SeletorMultiplo,
} from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import {
    mascaraCpf,
    mascaraCnpj,
    mascaraTelefone,
    somenteNumeros,
    limparNome,
    temSobrenome,
} from "../utils/formatadores";
import { criarUsuario } from "../services/api";
import { validarImagens } from "../utils/imagens";

const SERVICOS = [
    "Instalação de painéis solares",
    "Projeto e dimensionamento",
    "Homologação na distribuidora",
    "Manutenção e limpeza",
    "Monitoramento do sistema",
    "Consultoria e financiamento",
].map((servico) => ({ valor: servico, texto: servico }));

const TIPOS = [
    { valor: "AUTONOMO", texto: "Profissional autônomo" },
    { valor: "EMPRESA", texto: "Empresa" },
];

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORM_INICIAL = {
    tipo: "AUTONOMO",
    // etapa 1
    nome_publico: "",
    cpf_cnpj: "",
    email_contato: "",
    telefone: "",
    uf: "",
    cidade: "",
    endereco_referencia: "",
    regioes: [],
    servicos: [],
    // etapa 2
    nome: "",
    email: "",
    senha: "",
    confirmarSenha: "",
    descricao: "",
    foto_perfil: null,
    imagens_servicos: [],
};

function validarEtapa1(form) {
    const erros = {};
    const digitosEsperados = form.tipo === "AUTONOMO" ? 11 : 14;

    if (!form.nome_publico.trim()) {
        erros.nome_publico = "Informe o nome.";
    }
    if (somenteNumeros(form.cpf_cnpj).length !== digitosEsperados) {
        erros.cpf_cnpj = form.tipo === "AUTONOMO" ? "CPF incompleto." : "CNPJ incompleto.";
    }
    if (!EMAIL_VALIDO.test(form.email_contato)) {
        erros.email_contato = "E-mail inválido.";
    }
    if (somenteNumeros(form.telefone).length < 10) {
        erros.telefone = "Telefone inválido.";
    }
    if (!form.uf) {
        erros.uf = "Escolha o estado.";
    }
    if (!form.cidade) {
        erros.cidade = "Escolha a cidade.";
    }
    if (!form.endereco_referencia.trim()) {
        erros.endereco_referencia = "Informe o bairro ou endereço.";
    }
    if (form.regioes.length === 0) {
        erros.regioes = "Escolha pelo menos um estado de atendimento.";
    }
    if (form.servicos.length === 0) {
        erros.servicos = "Escolha pelo menos um serviço.";
    }

    return erros;
}

// Descrição, foto de perfil e fotos de serviços são opcionais
function validarEtapa2(form) {
    const erros = {};

    if (!temSobrenome(form.nome)) {
        erros.nome = "Informe o nome completo do responsável.";
    }
    if (!EMAIL_VALIDO.test(form.email)) {
        erros.email = "E-mail inválido.";
    }
    if (form.senha.length < 8) {
        erros.senha = "A senha precisa ter pelo menos 8 caracteres.";
    }
    if (form.confirmarSenha !== form.senha) {
        erros.confirmarSenha = "As senhas não são iguais.";
    }
    Object.assign(erros, validarImagens(form.foto_perfil, form.imagens_servicos));
    return erros;
}

export default function CadastroProfissional() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const [etapa, setEtapa] = useState(1);
    const [form, setForm] = useState(FORM_INICIAL);
    const [erros, setErros] = useState({});
    const [enviando, setEnviando] = useState(false);
    const envioEmAndamento = useRef(false);

    const estados = useEstados();
    const { cidades, carregando } = useCidades(form.uf);

    const ehAutonomo = form.tipo === "AUTONOMO";
    const mascaraDocumento = ehAutonomo ? mascaraCpf : mascaraCnpj;

    const opcoesEstados = estados.map((e) => ({ valor: e.sigla, texto: e.nome }));
    const opcoesRegioes = estados.map((e) => ({ valor: e.sigla, texto: e.sigla }));
    const opcoesCidades = cidades.map((c) => ({ valor: c.nome, texto: c.nome }));

    function atualizar(campo, valor) {
        setForm((atual) => ({ ...atual, [campo]: valor }));
        setErros((atual) => ({ ...atual, [campo]: undefined }));
    }

    // CPF e CNPJ têm tamanhos diferentes, então o documento digitado é limpo
    function trocarTipo(tipo) {
        setForm((atual) => ({ ...atual, tipo, cpf_cnpj: "" }));
        setErros((atual) => ({ ...atual, cpf_cnpj: undefined }));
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

        const errosEncontrados = etapa === 1 ? validarEtapa1(form) : validarEtapa2(form);
        setErros(errosEncontrados);
        if (Object.keys(errosEncontrados).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        if (etapa === 1) {
            setEtapa(2);
            window.scrollTo({ top: 0 });
            return;
        }

        // BACKEND: enviar (POST /usuarios).
        // O backend define _id, senha_hash, email_verificado, criado_em, coordenadas,
        // profissional.status_aprovacao ("PENDENTE") e profissional.criado_em.
        // BACKEND: fazer o upload das imagens
        const dadosParaEnviar = {
            tipo_usuario: "PROFISSIONAL",
            nome: limparNome(form.nome),
            email: form.email.trim().toLowerCase(),
            senha: form.senha,
            cidade_uf: `${form.cidade} - ${form.uf}`,
            profissional: {
                nome_publico: form.nome_publico.trim(),
                cpf_cnpj: somenteNumeros(form.cpf_cnpj),
                telefone: form.telefone,
                email_contato: form.email_contato.trim().toLowerCase(),
                localizacao: {
                    cidade: form.cidade,
                    uf: form.uf,
                    endereco_referencia: form.endereco_referencia.trim(),
                },
                regioes: form.regioes,
                servicos: form.servicos,
                descricao: form.descricao.trim(),
            },
        };

        envioEmAndamento.current = true;
        setEnviando(true);
        try {
            await criarUsuario(dadosParaEnviar, {
                fotoPerfil: form.foto_perfil,
                imagensServicos: form.imagens_servicos,
            });
            navigate("/entrar", { replace: true, state: { ...state, cadastroConcluido: "PROFISSIONAL" } });
        } catch (erro) {
            if (erro.campo === "cpf_cnpj") {
                setEtapa(1);
            }
            // Erros de imagem aparecem no campo de foto; os demais, como antes
            const campo = /foto|imagem/i.test(erro.message) ? "foto_perfil" : (erro.campo ?? "email");
            setErros({ [campo]: erro.message });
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

            <div className="relative w-full max-w-3xl rounded-2xl border border-white/80 bg-white p-8 shadow-xl shadow-[#123C37]/10">
                <div className="flex flex-col items-center text-center">
                    <Link to="/">
                        <img src={logo} alt="Logo GeoSolar" className="h-16 w-16 object-contain" />
                    </Link>
                    <h1 className="mt-3 text-2xl font-bold text-[#123C37]">Cadastro profissional</h1>
                    <p className="mt-1 text-sm text-zinc-600">
                        Etapa {etapa} de 2 — {etapa === 1 ? "dados do profissional" : "acesso e perfil público"}
                    </p>
                </div>

                {/* Barra de progresso das etapas */}
                <div className="mt-5 flex gap-2" aria-hidden="true">
                    {[1, 2].map((numero) => (
                        <div
                            key={numero}
                            className={`h-1.5 flex-1 rounded-full ${
                                numero <= etapa ? "bg-[#123C37]" : "bg-zinc-200"
                            }`}/>
                    ))}
                </div>

                <form onSubmit={enviar} noValidate aria-busy={enviando} className="mt-6">
                    <fieldset disabled={enviando} className="flex flex-col gap-6">
                    {etapa === 1 && (
                        <>
                            <fieldset>
                                <legend className="mb-2 text-sm text-zinc-700">Como deseja se cadastrar?</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {TIPOS.map((tipo) => {
                                        const ativo = form.tipo === tipo.valor;
                                        return (
                                            <button
                                                key={tipo.valor}
                                                type="button"
                                                aria-pressed={ativo}
                                                onClick={() => trocarTipo(tipo.valor)}
                                                className={`rounded-xl border bg-white px-4 py-4 text-left text-sm font-semibold transition-colors ${
                                                    ativo
                                                        ? "border-[#123C37] text-[#123C37] ring-1 ring-[#123C37]"
                                                        : "border-zinc-300 text-zinc-600 hover:border-[#123C37]"
                                                }`}>
                                                {tipo.texto}
                                            </button>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Campo
                                    label={ehAutonomo ? "Nome completo" : "Razão social"}
                                    value={form.nome_publico}
                                    onChange={(e) => atualizar("nome_publico", e.target.value)}
                                    erro={erros.nome_publico}/>
                                <Campo
                                    label={ehAutonomo ? "CPF" : "CNPJ"}
                                    inputMode="numeric"
                                    value={form.cpf_cnpj}
                                    onChange={(e) => atualizar("cpf_cnpj", mascaraDocumento(e.target.value))}
                                    erro={erros.cpf_cnpj}/>
                                <Campo
                                    label="E-mail de contato"
                                    type="email"
                                    value={form.email_contato}
                                    onChange={(e) => atualizar("email_contato", e.target.value)}
                                    erro={erros.email_contato}/>
                                <Campo
                                    label="Telefone"
                                    type="tel"
                                    value={form.telefone}
                                    onChange={(e) => atualizar("telefone", mascaraTelefone(e.target.value))}
                                    erro={erros.telefone}/>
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
                                <Campo
                                    className="sm:col-span-2"
                                    label="Bairro / endereço de referência"
                                    value={form.endereco_referencia}
                                    onChange={(e) => atualizar("endereco_referencia", e.target.value)}
                                    erro={erros.endereco_referencia}/>
                            </div>

                            <SeletorMultiplo
                                label="Estados de atendimento"
                                opcoes={opcoesRegioes}
                                selecionados={form.regioes}
                                onChange={(valor) => atualizar("regioes", valor)}
                                erro={erros.regioes}/>

                            <SeletorMultiplo
                                label="Serviços oferecidos"
                                opcoes={SERVICOS}
                                selecionados={form.servicos}
                                onChange={(valor) => atualizar("servicos", valor)}
                                erro={erros.servicos}/>
                        </>
                    )}

                    {etapa === 2 && (
                        <>
                            <p className="rounded-lg bg-[#E6F0EB] px-4 py-3 text-sm text-[#123C37]">
                                Você vai entrar na plataforma com o seu {ehAutonomo ? "CPF" : "CNPJ"} e a
                                senha criada nesta etapa. O e-mail da conta é usado para confirmar o
                                cadastro e recuperar a senha.
                            </p>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Campo
                                    label="Nome completo do responsável"
                                    autoComplete="name"
                                    value={form.nome}
                                    onChange={(e) => atualizar("nome", e.target.value)}
                                    erro={erros.nome}/>
                                <Campo
                                    label="E-mail da conta"
                                    type="email"
                                    autoComplete="email"
                                    value={form.email}
                                    onChange={(e) => atualizar("email", e.target.value)}
                                    erro={erros.email}/>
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

                            <CampoTextoLongo
                                label="Descrição e certificações (opcional)"
                                placeholder="Apresente seu trabalho e cite suas certificações (ex: NR-10, NR-35)"
                                value={form.descricao}
                                onChange={(e) => atualizar("descricao", e.target.value)}/>
                                
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Campo
                                    label="Foto de perfil (opcional)"
                                    type="file"
                                    accept="image/png,image/jpeg,image/gif,image/webp"
                                    onChange={(e) => atualizar("foto_perfil", e.target.files[0] ?? null)}
                                    erro={erros.foto_perfil}/>
                                <Campo
                                    label="Fotos de serviços realizados (opcional, até 10)"
                                    type="file"
                                    accept="image/png,image/jpeg,image/gif,image/webp"
                                    multiple
                                    onChange={(e) => atualizar("imagens_servicos", Array.from(e.target.files))}
                                    erro={erros.imagens_servicos}/>
                            </div>
                        </>
                    )}

                    <div className="flex justify-end gap-3">
                        {etapa === 2 && (
                            <button
                                type="button"
                                onClick={() => setEtapa(1)}
                                className="rounded-lg border border-[#123C37] px-8 py-3 text-sm font-medium text-[#123C37] transition-colors hover:bg-zinc-50">
                                Voltar
                            </button>
                        )}
                        <button
                            type="submit"
                            className="rounded-lg bg-[#123C37] px-8 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29] disabled:cursor-wait disabled:opacity-60">
                            {enviando ? "Criando conta..." : etapa === 1 ? "Continuar cadastro" : "Finalizar cadastro"}
                        </button>
                    </div>
                    </fieldset>
                    {enviando && <p role="status" className="mt-3 text-right text-sm text-[#123C37]">Criando sua conta. Isso pode levar alguns instantes.</p>}
                </form>

                <div className="mt-6 flex items-center justify-between text-sm">
                    <Link to="/entrar" state={state} className="font-medium text-[#123C37] hover:underline">
                        Já tenho conta
                    </Link>
                    <Link to="/cadastro-consumidor" state={state} className="text-zinc-600 hover:underline">
                        Sou consumidor
                    </Link>
                </div>
            </div>

            <Link
                to="/"
                className="relative mt-6 text-sm text-zinc-600 transition-colors hover:text-[#123C37] hover:underline">
                ← Voltar ao início
            </Link>
        </main>
    );
}