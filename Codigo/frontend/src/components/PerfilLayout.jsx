import { useAuth } from "../context/AuthContext";
import { useCallback } from 'react';
import { Link, Navigate, NavLink, Outlet, useSearchParams } from 'react-router-dom';
import { contaService } from '../services/contaService';
import useConsultaConta from '../hooks/useConsultaConta';
import EstadoConta from './EstadoConta';

export const botaoPerfil = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-[#123C37] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1F5144] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37]';
export const cartaoPerfil = 'rounded-lg border border-[#B4C3B8] bg-white p-5 shadow-md sm:p-6';

export default function PerfilLayout() {
  const [parametros] = useSearchParams();
  const { usuario, carregandoSessao, erroSessao } = useAuth();
  if (carregandoSessao) return <EstadoConta />;
  if (erroSessao) return <p role="alert" className="p-6">{erroSessao}</p>;
  if (contaService.api && !usuario) return <Navigate to="/entrar" replace />;
  const tipo = usuario ? (usuario.tipo_usuario === 'PROFISSIONAL' ? 'empresa' : 'consumidor')
    : parametros.get('tipo') === 'empresa' ? 'empresa' : 'consumidor';
  return <AreaPerfil key={`${tipo}-${usuario?._id || usuario?.id || "previa"}-${usuario?.nome}-${usuario?.cidade_uf}-${usuario?.profissional?.nome_publico}`} tipoInicial={tipo} usuario={usuario} />;
}

function AreaPerfil({ tipoInicial, usuario }) {
  const consultar = useCallback(signal => contaService.obterPerfil(tipoInicial, usuario, signal), [tipoInicial, usuario]);
  const { dados: perfil, erro, carregando, repetir, definirDados } = useConsultaConta(consultar);
  const tipo = perfil?.tipo || tipoInicial;
  const busca = !contaService.api && !usuario && tipo === 'empresa' ? '?tipo=empresa' : '';
  const destino = caminho => `/minha-conta${caminho}${busca}`;
  return (
    <section aria-label="Área do perfil" className="mx-auto max-w-6xl rounded-2xl border border-[#DEDAD0] bg-white p-4 text-[#172A26] sm:p-7 lg:p-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#DEDAD0] pb-4">
        <nav aria-label="Navegação do perfil" className="flex flex-wrap gap-2">
          {[['', 'Meu perfil'], ['/editar', 'Editar perfil'], ['/configuracoes', 'Configurações'], ['/simulacoes', 'Minhas simulações']].map(([caminho, titulo]) => (
            <NavLink key={titulo} to={destino(caminho)} end={caminho === ''} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${isActive ? 'bg-[#123C37] text-white' : 'hover:bg-[#EAF2EB]'}`}>{titulo}</NavLink>
          ))}
        </nav>
        {!contaService.api && !usuario && <div className="flex items-center gap-2 text-sm" aria-label="Tipo de perfil na prévia">
          <span>Prévia:</span>
          <Link to="/minha-conta?tipo=consumidor" aria-current={tipo === 'consumidor' ? 'true' : undefined} className={`rounded-lg border px-3 py-2 ${tipo === 'consumidor' ? 'border-[#123C37] bg-white font-semibold' : 'border-transparent hover:bg-[#EAF2EB]'}`}>Consumidor</Link>
          <Link to="/minha-conta?tipo=empresa" aria-current={tipo === 'empresa' ? 'true' : undefined} className={`rounded-lg border px-3 py-2 ${tipo === 'empresa' ? 'border-[#123C37] bg-white font-semibold' : 'border-transparent hover:bg-[#EAF2EB]'}`}>Empresa</Link>
        </div>}
      </div>
      {erro || carregando ? <EstadoConta erro={erro} repetir={repetir} />
        : <Outlet context={{ perfil, atualizarPerfil: definirDados, tipo, destino, usuario }} />}
      {!contaService.api && <p className="mt-8 border-t border-[#B4C3B8] pt-4 text-sm text-[#425B51]">Demonstração: alterações do perfil ficam neste navegador. O login não autentica uma conta real.</p>}
    </section>
  );
}
