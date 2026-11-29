// ===============================

// Desenvolvido por Nicolas De Almeida

// ===============================

import { useState } from "react";
import PrivacidadePerfil from "../components/PrivacidadePerfil";
import Modal from "../components/Modal";
import {
    Campo,
    CampoTextoLongo,
    SelectEstilizado as Select,
    SeletorMultiplo,
} from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { useEstados, useCidades } from "../hooks/useLocalidades";
import {
    mascaraCpf,
    mascaraCnpj,
    mascaraTelefone,
    somenteNumeros,
    limparNome,
    temSobrenome,
} from "../utils/formatadores";
import ExcluirConta from "../components/ExcluirConta";
import AlterarSenha from "../components/AlterarSenha";
import { atualizarUsuario, enviarFotos } from "../services/api";
import { validarImagens } from "../utils/imagens";

// Mesma lista do cadastro profissional (se mudar lá, mude aqui também)
const SERVICOS = [
    "Instalação de painéis solares",
    "Projeto e dimensionamento",
    "Homologação na distribuidora",
    "Manutenção e limpeza",
    "Monitoramento do sistema",
    "Consultoria e financiamento",
].map((servico) => ({ valor: servico, texto: servico }));

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EditarProfissionalModal({ usuario, perfil, onFechar, onSalvar }) {
    const profissional = usuario.profissional ?? {};

    const [form, setForm] = useState(() => ({
        nome: usuario.nome ?? "",
        email: usuario.email ?? "",
        nome_publico: profissional.nome_publico ?? perfil.nome,
        telefone: profissional.telefone ?? "",
        email_contato: profissional.email_contato ?? "",
        uf: perfil.uf,
        cidade: perfil.cidade,
        endereco_referencia: profissional.localizacao?.endereco_referencia ?? "",
        regioes: profissional.regioes ?? [],
        servicos: profissional.servicos ?? [],
        descricao: profissional.descricao ?? "",
        foto_perfil: null, // só preenchido se a pessoa escolher uma foto nova
        imagens_servicos: [], // só as fotos novas que ela adicionar
    }));
    const [privacidade, setPrivacidade] = useState(perfil.privacidade);
    const [erros, setErros] = useState({});
    const [salvando, setSalvando] = useState(false);

    const estados = useEstados();
    const { cidades, carregando } = useCidades(form.uf);

    // CPF tem 11 dígitos e CNPJ tem 14: é assim que sabemos se é autônomo ou empresa
    const documento = somenteNumeros(profissional.cpf_cnpj ?? "");
    const ehAutonomo = documento.length === 11;
    const documentoFormatado = ehAutonomo ? mascaraCpf(documento) : mascaraCnpj(documento);

    const emailMudou = form.email.trim().toLowerCase() !== usuario.email;
    const quantidadeFotosAtuais = profissional.imagens_servicos?.length ?? 0;

    const opcoesEstados =
        estados.length > 0
            ? estados.map((e) => ({ valor: e.sigla, texto: e.nome }))
            : form.uf
                ? [{ valor: form.uf, texto: form.uf }]
                : [];
    const opcoesRegioes =
        estados.length > 0
            ? estados.map((e) => ({ valor: e.sigla, texto: e.sigla }))
            : form.regioes.map((uf) => ({ valor: uf, texto: uf }));
    const opcoesCidades =
        cidades.length > 0
            ? cidades.map((c) => ({ valor: c.nome, texto: c.nome }))
            : form.cidade
                ? [{ valor: form.cidade, texto: form.cidade }]
                : [];

    function atualizar(campo, valor) {
        setForm((atual) => ({ ...atual, [campo]: valor }));
        setErros((atual) => ({ ...atual, [campo]: undefined }));
    }

    // Ao trocar o estado, a cidade escolhida antes deixa de valer
    function trocarEstado(uf) {
        setForm((atual) => ({ ...atual, uf, cidade: "" }));
        setErros((atual) => ({ ...atual, uf: undefined, cidade: undefined }));
    }

    // Descrição, foto de perfil e fotos de serviços são opcionais
    function validar() {
        const novosErros = {};

        if (!temSobrenome(form.nome)) {
            novosErros.nome = "Informe o nome completo do responsável.";
        }
        if (!EMAIL_VALIDO.test(form.email)) {
            novosErros.email = "E-mail inválido.";
        }
        if (!form.nome_publico.trim()) {
            novosErros.nome_publico = "Informe o nome.";
        }
        if (!EMAIL_VALIDO.test(form.email_contato)) {
            novosErros.email_contato = "E-mail inválido.";
        }
        if (somenteNumeros(form.telefone).length < 10) {
            novosErros.telefone = "Telefone inválido.";
        }
        if (!form.uf) {
            novosErros.uf = "Escolha o estado.";
        }
        if (!form.cidade) {
            novosErros.cidade = "Escolha a cidade.";
        }
        if (!form.endereco_referencia.trim()) {
            novosErros.endereco_referencia = "Informe o bairro ou endereço.";
        }
        if (form.regioes.length === 0) {
            novosErros.regioes = "Escolha pelo menos um estado de atendimento.";
        }
        if (form.servicos.length === 0) {
            novosErros.servicos = "Escolha pelo menos um serviço.";
        }
        Object.assign(novosErros, validarImagens(form.foto_perfil, form.imagens_servicos, quantidadeFotosAtuais));
        return novosErros;
    }

    async function salvar(evento) {
        evento.preventDefault();
        if (salvando) return;
        const formulario = evento.currentTarget;

        const novosErros = validar();
        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }
        const dadosAtualizados = {
            nome: limparNome(form.nome),
            email: form.email.trim().toLowerCase(),
            cidade_uf: `${form.cidade} - ${form.uf}`,
            privacidade,
            profissional: {
                nome_publico: form.nome_publico.trim(),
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

        setSalvando(true);
        try {
            let salvo = await atualizarUsuario(usuario._id, dadosAtualizados);
            if (form.foto_perfil || form.imagens_servicos.length > 0) {
                try {
                    salvo = await enviarFotos(usuario._id, {
                        fotoPerfil: form.foto_perfil,
                        imagensServicos: form.imagens_servicos,
                    });
                } catch (erro) {
                    setErros({ foto_perfil: `Seus dados foram salvos, mas as fotos não: ${erro.message}` });
                    focarPrimeiroCampoInvalido(formulario);
                    return;
                }
            }
            if (onSalvar) onSalvar(salvo);
            else onFechar();
        } catch (erro) {
            setErros({ [erro.campo ?? "nome"]: erro.message });
            focarPrimeiroCampoInvalido(formulario);
        } finally {
            setSalvando(false);
        }
    }

    return (
        <Modal titulo="Editar perfil profissional" onFechar={onFechar}>
            <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col">
                <div className="flex flex-col gap-6 overflow-y-auto px-8 py-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Campo
                            label={ehAutonomo ? "Nome completo" : "Razão social"}
                            value={form.nome_publico}
                            onChange={(e) => atualizar("nome_publico", e.target.value)}
                            erro={erros.nome_publico}/>
                        <Campo
                            label={`${ehAutonomo ? "CPF" : "CNPJ"} (não pode ser alterado)`}
                            value={documentoFormatado}
                            disabled
                            readOnly/>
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
                        <Campo
                            label="Nome completo do responsável"
                            autoComplete="name"
                            value={form.nome}
                            onChange={(e) => atualizar("nome", e.target.value)}
                            erro={erros.nome}/>
                        <div className="flex flex-col gap-1">
                            <Campo
                                label="E-mail da conta"
                                type="email"
                                autoComplete="email"
                                value={form.email}
                                onChange={(e) => atualizar("email", e.target.value)}
                                erro={erros.email}/>
                            {emailMudou && (
                                <p className="text-xs text-zinc-600">
                                    Ao trocar o e-mail, você precisará confirmá-lo de novo.
                                </p>
                            )}
                        </div>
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

                    <CampoTextoLongo
                        label="Descrição e certificações (opcional)"
                        placeholder="Apresente seu trabalho e cite suas certificações (ex: NR-10, NR-35)"
                        value={form.descricao}
                        onChange={(e) => atualizar("descricao", e.target.value)}/>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex items-end gap-3">
                            {profissional.foto_perfil_url && (
                                <img
                                    src={profissional.foto_perfil_url}
                                    alt="Foto de perfil atual"
                                    className="h-12 w-12 shrink-0 rounded-full object-cover"/>
                            )}
                            <Campo
                                className="flex-1"
                                label="Foto de perfil (opcional)"
                                type="file"
                                accept="image/png,image/jpeg,image/gif,image/webp"
                                onChange={(e) => atualizar("foto_perfil", e.target.files[0] ?? null)}
                                erro={erros.foto_perfil}/>
                        </div>
                        <Campo
                            label={`Adicionar fotos de serviços (${quantidadeFotosAtuais} atuais, máximo 10)`}
                            type="file"
                            accept="image/png,image/jpeg,image/gif,image/webp"
                            multiple
                            onChange={(e) => atualizar("imagens_servicos", Array.from(e.target.files))}
                            erro={erros.imagens_servicos}/>
                    </div>

                    <PrivacidadePerfil valor={privacidade} onChange={setPrivacidade} />
                    <AlterarSenha usuario={usuario} />
                    <ExcluirConta usuario={usuario} onFechar={onFechar} />
                </div>

                <div className="flex justify-end gap-3 border-t border-zinc-200 px-8 py-4">
                    <button
                        type="button"
                        onClick={onFechar}
                        className="rounded-lg border border-[#123C37] px-8 py-3 text-sm font-medium text-[#123C37] transition-colors hover:bg-zinc-50">
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={salvando}
                        className="rounded-lg bg-[#123C37] px-8 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0d2d29]">
                        {salvando ? "Salvando…" : "Salvar alterações"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
