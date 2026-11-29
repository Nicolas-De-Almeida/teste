import { contasNaApi } from './api.js';
import { perfilDaConta, obterPerfilDemonstrativo, salvarPerfil, validarPerfil, obterSimulacoesDemonstrativas, simulacaoValida } from './perfilService.js';

// Rotas propostas no planejamento da Sprint 2. Ativar após o alinhamento com o backend.
export function criarServicoConta({ fonte = 'demo', url = '', requisitar = globalThis.fetch } = {}) {
  const api = fonte === 'api';
  const base = url.replace(/\/$/, '');

  async function consultar(caminho, { signal, dados } = {}) {
    let resposta;
    try {
      resposta = await requisitar(`${base}/api/usuarios/me${caminho}`, {
        method: dados ? 'PATCH' : 'GET', credentials: 'include', signal,
        headers: { Accept: 'application/json', ...(dados ? { 'Content-Type': 'application/json' } : {}) },
        ...(dados ? { body: JSON.stringify(dados) } : {}),
      });
    } catch (erro) {
      if (erro.name === 'AbortError') throw erro;
      throw new Error('Não foi possível conectar. Tente novamente.', { cause: erro });
    }
    if (!resposta.ok) {
      const mensagens = {
        401: 'Sua sessão expirou. Entre novamente.',
        403: 'Você não tem permissão para acessar estes dados.',
        404: 'Este recurso ainda não está disponível.',
        400: 'Revise os dados informados.', 422: 'Revise os dados informados.',
      };
      const erro = new Error(mensagens[resposta.status] || 'Não foi possível concluir. Tente novamente.');
      erro.status = resposta.status;
      throw erro;
    }
    try { return await resposta.json(); }
    catch { throw new Error('O servidor retornou dados inválidos.'); }
  }

  return {
    api, consultar,
    async obterPerfil(tipo, usuario, signal) {
      if (!api) return obterPerfilDemonstrativo(tipo, usuario);
      if (usuario && contasNaApi) return perfilDaConta(tipo, usuario);
      const dados = await consultar('', { signal });
      if (!dados || !['consumidor', 'empresa'].includes(dados.tipo)) {
        throw new Error('O servidor retornou um perfil inválido.');
      }
      return validarPerfil(dados.tipo, dados);
    },
    async salvarPerfil(tipo, dados, usuario) {
      const perfil = validarPerfil(tipo, dados);
      if (!api) return salvarPerfil(tipo, perfil, usuario?._id || usuario?.id);
      // O servidor identifica a conta pela sessão; nenhum ID vem da URL da tela.
      await consultar('', { dados: perfil });
      return this.obterPerfil();
    },
    async obterSimulacoes(tipo, usuario, signal) {
      const itens = api ? await consultar('/simulacoes', { signal }) : obterSimulacoesDemonstrativas(tipo, usuario);
      if (!Array.isArray(itens) || itens.some(item => !simulacaoValida(item))
        || new Set(itens.map(item => item.id)).size !== itens.length) {
        throw new Error('O servidor retornou simulações inválidas.');
      }
      return itens;
    },
    async obterSimulacao(tipo, usuario, id, signal) {
      if (!api) return (await this.obterSimulacoes(tipo, usuario)).find(item => item.id === id) || null;
      let item;
      try { item = await consultar(`/simulacoes/${encodeURIComponent(id)}`, { signal }); }
      catch (erro) { if (erro.status === 404) return null; throw erro; }
      if (!simulacaoValida(item) || item.id !== id) throw new Error('O servidor retornou uma simulação inválida.');
      return item;
    },
  };
}

export const contaService = criarServicoConta({
  fonte: contasNaApi ? 'api' : import.meta.env?.VITE_CONTA_SOURCE,
  url: import.meta.env?.VITE_API_URL,
});
