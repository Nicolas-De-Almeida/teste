import { useCallback, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { botaoPerfil, cartaoPerfil } from '../components/PerfilLayout';
import { contaService } from '../services/contaService';
import useConsultaConta from '../hooks/useConsultaConta';
import EstadoConta from '../components/EstadoConta';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const data = valor => new Date(valor).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const medida = (valor, unidade) => valor == null ? 'Não informado' : `${numero.format(valor)} ${unidade}`;
const normalizarBusca = valor => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

function IconeImovel() {
  return (
    <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c7e2bd] text-[#419b31] shadow-[0_2px_3px_rgba(0,0,0,0.25)]">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-7 w-7">
        <path d="m3 11 9-7 9 7M5 10v9h14v-9M9 19v-5h6v5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function MinhasSimulacoes() {
  const { tipo, destino, usuario } = useOutletContext();
  const consultar = useCallback(signal => contaService.obterSimulacoes(tipo, usuario, signal), [tipo, usuario]);
  const { dados, erro, carregando, repetir } = useConsultaConta(consultar);
  const itens = dados || [];
  const [busca, setBusca] = useState('');
  const termo = normalizarBusca(busca.trim());
  const filtrados = itens.filter(item => normalizarBusca(`${item.nome} ${item.localizacao}`).includes(termo));
  if (erro?.status === 404) {
    return (
      <>
        <h1 className="text-3xl font-bold">Minhas simulações</h1>
        <div className={`${cartaoPerfil} mt-8 py-12 text-center`}>
          <h2 className="text-xl font-semibold">Histórico indisponível</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6">O histórico de simulações ainda não está disponível para contas reais.</p>
          <Link className={`${botaoPerfil} mt-6`} to={destino('')}>Voltar ao perfil</Link>
        </div>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-[#143f38] sm:text-3xl">Minhas simulações</h1>
      <p className="mt-2 text-sm text-[#425B51]">{contaService.api ? 'Consulte suas simulações salvas.' : 'Simulações demonstrativas desta conta.'}</p>
      {erro || carregando ? <EstadoConta erro={erro} repetir={repetir} /> : itens.length === 0 ? (
        <div className={`${cartaoPerfil} mt-8 py-12 text-center`}>
          <h2 className="text-xl font-semibold">Nenhuma simulação salva</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6">Suas simulações aparecerão aqui depois de salvas.</p>
          <Link className={`${botaoPerfil} mt-6`} to={destino('')}>Voltar ao perfil</Link>
        </div>
      ) : <>
        <div className="mt-8 rounded-2xl bg-[#f2f7f1] p-4 sm:p-5">
          <label htmlFor="busca-simulacoes" className="block text-base font-bold text-[#16483f]">Buscar simulações</label>
          <div className="relative mt-2">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#419b31]">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
            <input id="busca-simulacoes" type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Nome ou localização do imóvel" className="w-full rounded-xl border border-[#B4C3B8] bg-white py-3 pl-11 pr-4 text-sm outline-offset-2 focus:outline-2 focus:outline-[#123C37]" aria-describedby="total-simulacoes" />
          </div>
          <p id="total-simulacoes" role="status" className="mt-2 text-sm text-[#425B51]">{filtrados.length} de {itens.length} simulações</p>
        </div>
        {filtrados.length === 0 ? <div className={`${cartaoPerfil} mt-6 text-center`}>
          <h2 className="text-xl font-semibold">Nenhuma simulação encontrada</h2>
          <p className="mt-3 text-sm">Tente outro nome ou localização para encontrar uma simulação salva.</p>
          <button type="button" className={`${botaoPerfil} mt-5`} onClick={() => { setBusca(''); document.getElementById('busca-simulacoes')?.focus(); }}>Limpar busca</button>
        </div> : <ul className="mt-6 space-y-4">{[...filtrados].sort((a, b) => Date.parse(b.criadaEm) - Date.parse(a.criadaEm)).map(item => (
        <li key={item.id} className="rounded-2xl bg-white p-5 shadow-[0_3px_2px_rgba(0,0,0,0.25)] ring-1 ring-[#e3ece5] sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <IconeImovel />
              <div className="min-w-0">
                <h2 className="break-words text-xl font-bold text-[#16483f]">{item.nome}</h2>
                <p className="mt-1 break-words text-sm text-[#425B51]">{item.localizacao}</p>
                <p className="mt-2 text-xs text-[#425B51]">Salva em {data(item.criadaEm)}</p>
              </div>
            </div>
            {item.economiaMensal != null && <div className="border-t border-[#dce8dd] pt-4 sm:border-l sm:border-t-0 sm:py-1 sm:pl-5">
              <p className="text-sm font-bold text-[#16483f]">Economia mensal estimada</p>
              <p className="mt-1 text-xl font-bold text-black">{moeda.format(item.economiaMensal)}</p>
            </div>}
            <Link className="w-fit rounded-full bg-[#10483e] px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-[#0b392f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]" to={destino(`/simulacoes/${encodeURIComponent(item.id)}`)} aria-label={`Abrir simulação ${item.nome}`}>Abrir simulação</Link>
          </div>
        </li>
      ))}</ul>}
      </>}
    </>
  );
}

export function DetalheSimulacao() {
  const { simulacaoId } = useParams();
  return <ConsultaDetalhe key={simulacaoId} id={simulacaoId} />;
}

function ConsultaDetalhe({ id }) {
  const { tipo, destino, usuario } = useOutletContext();
  const consultar = useCallback(signal => contaService.obterSimulacao(tipo, usuario, id, signal), [tipo, usuario, id]);
  const { dados: item, erro, carregando, repetir } = useConsultaConta(consultar);
  if (erro || carregando) return <><h1 className="text-3xl font-bold">Detalhe da simulação</h1><EstadoConta erro={erro} repetir={repetir} /></>;
  if (!item) return <div className={cartaoPerfil}><h1 className="text-2xl font-bold">Simulação não encontrada</h1><p className="mt-3">Esta simulação não está salva neste perfil.</p><Link className={`${botaoPerfil} mt-6`} to={destino('/simulacoes')}>Voltar às simulações</Link></div>;
  const valores = [
    ['Localização', item.localizacao],
    ['Consumo mensal', medida(item.consumoKwh, 'kWh/mês')],
    ['Geração estimada', medida(item.geracaoKwh, 'kWh/mês')],
    ['Potência do sistema', medida(item.potenciaKwp, 'kWp')],
    ['Quantidade de placas', medida(item.quantidadePlacas, 'placas')],
    ['Economia mensal', item.economiaMensal == null ? 'Não informada' : moeda.format(item.economiaMensal)],
    ['Custo de instalação', item.custoInstalacao == null ? 'Não informado' : moeda.format(item.custoInstalacao)],
    ['Retorno estimado', medida(item.retornoMeses, 'meses')],
  ];
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-[#143f38] sm:text-3xl">Detalhe da simulação</h1>
      <div className="mt-6 flex items-start gap-4 rounded-2xl bg-[#f2f7f1] p-4 sm:p-5">
        <IconeImovel />
        <div className="min-w-0">
          <p className="break-words text-xl font-bold text-[#16483f]">{item.nome}</p>
          <p className="mt-1 text-sm text-[#425B51]">Salva em {data(item.criadaEm)}</p>
        </div>
      </div>
      <dl aria-label="Dados da simulação" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {valores.map(([rotulo, valor]) => (
          <div key={rotulo} className="min-w-0 rounded-2xl bg-white px-4 py-4 shadow-[0_3px_2px_rgba(0,0,0,0.25)] ring-1 ring-[#e3ece5]">
            <dt className="text-base font-bold leading-tight text-[#16483f]">{rotulo}</dt>
            <dd className="mt-2 break-words text-xl font-bold leading-tight text-black">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-[#425B51]">{contaService.api ? 'Resultados salvos pelo simulador, sem novos cálculos nesta tela.' : 'Valores demonstrativos fixos, sem cálculo real para o seu imóvel.'}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {item.resultadoId && <Link className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#10483e] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0b392f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]" to={`/resultado-simulacao?id=${encodeURIComponent(item.resultadoId)}`}>{contaService.api ? 'Ver relatório' : 'Ver relatório demonstrativo'}</Link>}
        <Link className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#ffb900] px-5 py-2 text-sm font-bold text-black shadow-sm transition hover:bg-[#e6a800] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]" to={destino('/simulacoes')}>Voltar às simulações</Link>
      </div>
    </>
  );
}
