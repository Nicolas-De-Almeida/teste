// ===============================

// Desenvolvido por Nicolas De Almeida

// ===============================

import { useState } from "react";
import PrivacidadePerfil from "../components/PrivacidadePerfil";
import Modal from "../components/Modal";
import { Campo, CampoTextoLongo, SelectEstilizado as Select } from "../components/CamposFormulario";
import { focarPrimeiroCampoInvalido } from "../utils/focoFormulario";
import { useEstados, useCidades } from "../hooks/useLocalidades";
import { limparNome, temSobrenome } from "../utils/formatadores";
import ExcluirConta from "../components/ExcluirConta";
import AlterarSenha from "../components/AlterarSenha";
import { atualizarUsuario } from "../services/api";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// "Belo Horizonte - MG" vira { cidade: "Belo Horizonte", uf: "MG" }
function separarCidadeUf(cidadeUf = "") {
    const posicao = cidadeUf.lastIndexOf(" - ");
    if (posicao === -1){
        return { cidade: "", uf: "" }
    };
    return {
        cidade: cidadeUf.slice(0, posicao),
        uf: cidadeUf.slice(posicao + 3),
    };
}

export default function EditarConsumidorModal({ usuario, perfil, onFechar, onSalvar }) {
    const [form, setForm] = useState(() => {
        const { cidade, uf } = separarCidadeUf(usuario.cidade_uf ?? "");
        return { nome: usuario.nome ?? "", email: usuario.email ?? "", uf, cidade };
    });
    const [erros, setErros] = useState({});
    const [privacidade, setPrivacidade] = useState(perfil.privacidade);

    const [bio, setBio] = useState(perfil.bio);
    const [telefone, setTelefone] = useState(perfil.telefone);
    const [salvando, setSalvando] = useState(false);
    const estados = useEstados();
    const { cidades, carregando } = useCidades(form.uf);

    const emailMudou = form.email.trim().toLowerCase() !== usuario.email;

    const opcoesEstados =
        estados.length > 0
            ? estados.map((e) => ({ valor: e.sigla, texto: e.nome }))
            : form.uf
                ? [{ valor: form.uf, texto: form.uf }]
                : [];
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

    async function salvar(evento) {
        evento.preventDefault();
        if (salvando) return;
        const formulario = evento.currentTarget;

        const novosErros = {};
        if (!temSobrenome(form.nome)) {
            novosErros.nome = "Informe nome e sobrenome.";
        }
        if (!EMAIL_VALIDO.test(form.email)) {
            novosErros.email = "E-mail inválido.";
        }
        if (!form.uf) {
            novosErros.uf = "Escolha o estado.";
        }
        if (!form.cidade) {
            novosErros.cidade = "Escolha a cidade.";
        }

        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) {
            focarPrimeiroCampoInvalido(formulario);
            return;
        }

        // BACKEND: enviar dadosAtualizados ( /usuarios/me). O usuário é identificado pelo login.
        // BACKEND: se o e-mail mudou, marcar email_verificado como false e pedir nova confirmação.
        const dadosAtualizados = {
            nome: limparNome(form.nome),
            email: form.email.trim().toLowerCase(),
            privacidade, bio: bio.trim(), telefone: telefone.trim(),
            cidade_uf: `${form.cidade} - ${form.uf}`,
        };

        try {
            setSalvando(true);
            const salvo = await atualizarUsuario(usuario._id, dadosAtualizados);
            if (onSalvar) onSalvar(salvo);
            else onFechar();
        } catch (erro) {
            setErros({ [erro.campo ?? "nome"]: erro.message });
            focarPrimeiroCampoInvalido(formulario);
        } finally { setSalvando(false); }
    }

    return (
        <Modal titulo="Editar perfil" onFechar={onFechar}>
            <form onSubmit={salvar} noValidate className="flex min-h-0 flex-1 flex-col">
                <div className="flex flex-col gap-4 overflow-y-auto px-8 py-6">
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
                    {emailMudou && (
                        <p className="-mt-2 text-xs text-zinc-600">
                            Ao trocar o e-mail, você precisará confirmá-lo de novo.
                        </p>
                    )}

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

                    <Campo label="Telefone (opcional)" type="tel" value={telefone} onChange={e => setTelefone(e.target.value)} />
                    <CampoTextoLongo label="Apresentação (opcional)" value={bio} onChange={e => setBio(e.target.value.slice(0, 500))} />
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
