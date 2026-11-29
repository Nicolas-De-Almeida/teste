import dadosDemo from "../data/dadosDemonstrativos.json" with { type: "json" };
import { obterUsuariosLocais, atualizarCadastroLocal } from "./api.js";
import { validarReferenciaImagem, validarFotos } from "./imagensService.js";

// Persistência provisória da prévia. Substituir por chamadas autenticadas ao backend
// quando o grupo disponibilizar login e API. Não armazena senha ou token.
const PREFIXO = 'geosolar:perfil-preview:v1';
const TIPOS = ['consumidor', 'empresa'];

function chave(tipo, recurso, usuarioId) {
  if (!TIPOS.includes(tipo)) throw new Error('Tipo de perfil inválido.');
  return `${PREFIXO}:${tipo}:${usuarioId ? `${encodeURIComponent(usuarioId)}:` : ''}${recurso}`;
}

function ler(tipo, recurso, padrao, usuarioId) {
  try {
    const valor = localStorage.getItem(chave(tipo, recurso, usuarioId));
    return valor === null ? padrao : JSON.parse(valor);
  } catch {
    throw new Error('Não foi possível ler os dados neste navegador. Verifique se o armazenamento está disponível.');
  }
}

function gravar(tipo, recurso, dados, usuarioId) {
  try {
    localStorage.setItem(chave(tipo, recurso, usuarioId), JSON.stringify(dados));
  } catch {
    throw new Error('Não foi possível salvar. O armazenamento pode estar cheio ou bloqueado. Seus dados anteriores foram mantidos.');
  }
}

export function criarPerfil(tipo) {
  chave(tipo, 'dados');
  return {
    tipo, nome: '', cidade: '', uf: '', telefone: '', bio: '',
    razaoSocial: '', cnpj: '', fotoPerfil: '', fotosTrabalhos: [],
    privacidade: { publico: false, mostrarCidade: false, mostrarEconomia: false, mostrarAvaliacoes: false },
  };
}

export function obterPerfil(tipo, usuarioId) {
  const padrao = criarPerfil(tipo);
  const conta = usuarioId ? obterUsuariosLocais().find(u => u.id === usuarioId) : null;
  const dados = conta?.perfil ?? ler(tipo, 'dados', padrao, usuarioId);
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('Os dados do perfil estão em um formato inválido.');
  }
  const perfil = { ...padrao };
  for (const campo of ['nome', 'cidade', 'uf', 'telefone', 'bio', 'razaoSocial', 'cnpj']) {
    if (dados[campo] !== undefined && typeof dados[campo] !== 'string') {
      throw new Error('Os dados do perfil estão em um formato inválido.');
    }
    perfil[campo] = dados[campo] ?? padrao[campo];
  }
  for (const campo of Object.keys(padrao.privacidade)) {
    perfil.privacidade[campo] = dados.privacidade?.[campo] === true;
  }
  perfil.fotoPerfil = validarReferenciaImagem(conta?.profissional?.foto_perfil_url ?? dados.fotoPerfil ?? '');
  perfil.fotosTrabalhos = validarFotos(conta?.profissional?.imagens_servicos ?? dados.fotosTrabalhos ?? []);
  return perfil;
}

export function validarPerfil(tipo, dados) {
  const perfil = criarPerfil(tipo);
  for (const campo of ['nome', 'cidade', 'uf', 'telefone', 'bio', 'razaoSocial', 'cnpj']) {
    perfil[campo] = String(dados[campo] ?? '').trim();
  }
  if (!perfil.nome || perfil.nome.length > 100) throw new Error('Informe um nome com até 100 caracteres.');
  if (perfil.cidade.length > 100 || perfil.bio.length > 500) throw new Error('Revise o tamanho da cidade ou da biografia.');
  if (perfil.uf && !UFS.includes(perfil.uf)) throw new Error('Selecione uma UF válida.');
  const telefone = perfil.telefone.replace(/\D/g, '');
  if (perfil.telefone && !/^\d{10,11}$/.test(telefone)) throw new Error('Informe o telefone com DDD e 10 ou 11 dígitos.');
  if (tipo === 'empresa') {
    if (!perfil.razaoSocial || perfil.razaoSocial.length > 150) throw new Error('Informe a razão social com até 150 caracteres.');
    perfil.cnpj = perfil.cnpj.replace(/[.\s/-]/g, '').toUpperCase();
    if (perfil.cnpj && !/^[A-Z0-9]{12}\d{2}$/.test(perfil.cnpj)) throw new Error('Informe um CNPJ com 14 caracteres e os dois últimos dígitos numéricos.');
  } else {
    perfil.razaoSocial = '';
    perfil.cnpj = '';
  }
  for (const campo of Object.keys(perfil.privacidade)) {
    perfil.privacidade[campo] = dados.privacidade?.[campo] === true;
  }
  perfil.fotoPerfil = validarReferenciaImagem(dados.fotoPerfil ?? '');
  perfil.fotosTrabalhos = tipo === 'empresa' ? validarFotos(dados.fotosTrabalhos ?? []) : [];
  return perfil;
}

export function salvarPerfil(tipo, dados, usuarioId) {
  const perfil = validarPerfil(tipo, dados);
  const conta = usuarioId ? obterUsuariosLocais().find(u => u.id === usuarioId) : null;
  if (conta) {
    atualizarCadastroLocal(usuarioId, {
      perfil, ...(tipo === 'consumidor' ? { nome: perfil.nome } : {}),
      cidade_uf: [perfil.cidade, perfil.uf].filter(Boolean).join(' - '),
      ...(tipo === 'empresa' ? { profissional: { ...conta.profissional, nome_publico: perfil.nome,
        telefone: perfil.telefone, descricao: perfil.bio,
        localizacao: { ...conta.profissional?.localizacao, cidade: perfil.cidade, uf: perfil.uf },
        foto_perfil_url: perfil.fotoPerfil, imagens_servicos: perfil.fotosTrabalhos } } : {}),
    });
  } else gravar(tipo, 'dados', perfil, usuarioId);
  return perfil;
}

// Contrato de leitura para a equipe de simulação. Valores são resultados prontos,
// não são calculados aqui. Não são criadas simulações fictícias automaticamente.
export function obterSimulacoes(tipo, usuarioId) {
  const dados = ler(tipo, 'simulacoes', [], usuarioId);
  if (!Array.isArray(dados) || dados.some(item => !simulacaoValida(item))) {
    throw new Error('As simulações salvas estão em um formato inválido.');
  }
  return dados;
}

export function simulacaoValida(item) {
  if (!item || typeof item.id !== 'string' || !item.id.trim()) return false;
  if (typeof item.nome !== 'string' || !item.nome.trim()) return false;
  if (typeof item.localizacao !== 'string' || !item.localizacao.trim()) return false;
  if (typeof item.criadaEm !== 'string' || !Number.isFinite(Date.parse(item.criadaEm))) return false;
  return ['consumoKwh', 'geracaoKwh', 'economiaMensal', 'custoInstalacao', 'potenciaKwp', 'quantidadePlacas', 'retornoMeses']
    .every(campo => item[campo] == null || (typeof item[campo] === 'number' && Number.isFinite(item[campo]) && item[campo] >= 0));
}

export function salvarSimulacao(tipo, simulacao, usuarioId) {
  if (!simulacaoValida(simulacao)) throw new Error('Revise os dados da simulação antes de salvar.');
  const existentes = obterSimulacoes(tipo, usuarioId);
  const campos = ['id', 'nome', 'localizacao', 'criadaEm', 'consumoKwh', 'geracaoKwh', 'economiaMensal', 'custoInstalacao', 'potenciaKwp', 'quantidadePlacas', 'retornoMeses'];
  const dados = Object.fromEntries(campos.filter(campo => simulacao[campo] != null).map(campo => [campo, simulacao[campo]]));
  gravar(tipo, 'simulacoes', [...existentes.filter(item => item.id !== dados.id), dados], usuarioId);
  return dados;
}

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

export function perfilDaConta(tipo, conta) {
  const padrao = criarPerfil(tipo);
  const profissional = conta.profissional;
  const [cidade = '', uf = ''] = (conta.cidade_uf ?? '').split(' - ');
  return {
    ...padrao, nome: profissional?.nome_publico ?? conta.nome ?? '',
    cidade: profissional?.localizacao?.cidade ?? cidade, uf: profissional?.localizacao?.uf ?? uf,
    telefone: profissional?.telefone ?? conta.telefone ?? '',
    bio: profissional?.descricao ?? conta.bio ?? '',
    razaoSocial: profissional?.nome_publico ?? '', cnpj: profissional?.cpf_cnpj ?? '',
    fotoPerfil: profissional?.foto_perfil_url ?? '',
    fotosTrabalhos: profissional?.imagens_servicos ?? [],
    privacidade: { ...padrao.privacidade, ...conta.privacidade },
  };
}

// Adapta os registros centrais ao contrato de apresentação de Minha Conta.
export function obterPerfilDemonstrativo(tipo, usuario) {
  const tipoUsuario = tipo === 'empresa' ? 'PROFISSIONAL' : 'CONSUMIDOR';
  const usuarioId = usuario?._id || usuario?.id;
  const contas = obterUsuariosLocais();
  const conta = usuario ? (contas.find(u => u.id === usuarioId) ?? usuario)
    : contas.find(u => u.tipo_usuario === tipoUsuario && u.demonstrativo === true);
  if (!conta || conta.tipo_usuario !== tipoUsuario) return criarPerfil(tipo);
  const id = usuario ? (conta.id || conta._id) : undefined;
  const salvo = obterPerfil(tipo, id);
  if ((usuario && conta.perfil) || ler(tipo, 'dados', null, id) !== null) return salvo;
  const [cidade = '', uf = ''] = (conta.cidade_uf || '').split(' - ');
  return { ...salvo, nome: conta.profissional?.nome_publico || conta.nome, cidade, uf,
    razaoSocial: conta.profissional?.nome_publico || '',
    telefone: conta.profissional?.telefone || '', bio: conta.profissional?.descricao || '',
    fotoPerfil: conta.profissional?.foto_perfil_url || '',
    fotosTrabalhos: conta.profissional?.imagens_servicos || [],
    privacidade: { ...salvo.privacidade, publico: conta.demonstrativo === true,
      mostrarCidade: conta.demonstrativo === true, mostrarAvaliacoes: conta.demonstrativo === true },
  };
}

export function obterSimulacoesDemonstrativas(tipo, usuario) {
  const locais = obterSimulacoes(tipo, usuario?._id || usuario?.id);
  const tipoUsuario = tipo === 'empresa' ? 'PROFISSIONAL' : 'CONSUMIDOR';
  const conta = usuario ? (usuario.tipo_usuario === tipoUsuario ? usuario : null) : dadosDemo.usuarios.find(u => u.tipo_usuario === tipoUsuario);
  const exemplos = dadosDemo.simulacoes.filter(s => s.usuario_id === (conta?._id || conta?.id)).map(s => {
    const resultado = dadosDemo.resultados.find(r => r.simulacao_id === s.id);
    const valor = resultado?.resultado_final;
    return { id: s.id, nome: s.titulo, localizacao: s.localizacao.cidade + ' - ' + s.localizacao.uf,
      criadaEm: s.criado_em, consumoKwh: s.consumo.kwh_mensal,
      geracaoKwh: valor ? valor.geracao_anual_kwh / 12 : null,
      economiaMensal: valor?.economia_mensal_estimada, custoInstalacao: valor?.investimento_estimado,
      potenciaKwp: valor?.potencia_kwp, quantidadePlacas: valor?.quantidade_paineis,
      retornoMeses: valor?.payback_meses, resultadoId: resultado?.id };
  });
  return [...exemplos.filter(e => !locais.some(l => l.id === e.id)), ...locais];
}
