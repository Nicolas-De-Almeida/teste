import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PerfilPublicoUsuario from "./pages/PerfilPublicoUsuario";
import Layout from "./components/Layout";
import Homepage from "./pages/Homepage";
import Formulario from "./pages/Formulario";
import ResultadoSimulacao from "./pages/ResultadoSimulacao";
import PerfilProfissional from "./pages/PerfilProfissional";
import PerfilLayout from "./components/PerfilLayout";
import PerfilPessoal from "./pages/PerfilPessoal";
import EditarPerfil from "./pages/EditarPerfil";
import MinhasSimulacoes, { DetalheSimulacao } from "./pages/MinhasSimulacoes";
import ConfiguracoesConta from "./pages/ConfiguracoesConta";
import AvisoDemonstracao from "./components/AvisoDemonstracao";
import ListaProfissionais from "./pages/ListaProfissionais";
import SobreNos from "./pages/SobreNos";
import PerguntasFrequentes from "./pages/PerguntasFrequentes";
import AdminProfissionais from "./pages/AdminProfissionais";

import Login from "./pages/Login";
import CadastroConsumidor from "./pages/CadastroConsumidor";
import CadastroProfissional from "./pages/CadastroProfissional";
import RecuperarSenha from "./pages/RecuperarSenha";
import RedefinirSenha from "./pages/RedefinirSenha";
import ConfirmarEmail from "./pages/ConfirmarEmail";

import { AuthProvider } from "./context/AuthContext";

function ConteudoEmPreparacao({ titulo }) {
  return (
    <section className="mx-auto max-w-3xl p-4">
      <h1 className="mb-4 text-2xl font-bold text-[#123C37]">{titulo}</h1>
      <p className="mb-4">Este conteúdo ainda não foi disponibilizado pela equipe nesta demonstração.</p>
      <AvisoDemonstracao />
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/entrar" element={<Login />} />
          <Route path="/cadastro-consumidor" element={<CadastroConsumidor />} />
          <Route path="/cadastro-profissional" element={<CadastroProfissional />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/confirmar-email" element={<ConfirmarEmail />} />
          <Route element={<Layout />}>
            <Route index element={<Homepage />} />
            <Route path="simular" element={<Formulario />} />
            <Route path="resultado-simulacao" element={<ResultadoSimulacao />} />
            <Route path="resultado/:id" element={<ResultadoSimulacao />} />
            <Route path="resultado" element={<ResultadoSimulacao />} />
            <Route path="usuarios/:id" element={<PerfilPublicoUsuario />} />
            <Route path="profissionais/:id" element={<PerfilProfissional />} />
            <Route path="profissionais" element={<Navigate to="/lista-profissionais" replace />} />
            <Route path="sobre-nos" element={<SobreNos />} />
            <Route path="termos-de-uso" element={<ConteudoEmPreparacao titulo="Termos de uso" />} />
            <Route path="perguntas-frequentes" element={<PerguntasFrequentes />} />
            <Route path="lista-profissionais" element={<ListaProfissionais />} />
            <Route path="admin/profissionais" element={<AdminProfissionais />} />
            <Route path="minha-conta" element={<PerfilLayout />}>
              <Route index element={<PerfilPessoal />} />
              <Route path="configuracoes" element={<ConfiguracoesConta />} />
              <Route path="editar" element={<EditarPerfil />} />
              <Route path="simulacoes" element={<MinhasSimulacoes />} />
              <Route path="simulacoes/:simulacaoId" element={<DetalheSimulacao />} />
            </Route>
            <Route path="*" element={<section className="mx-auto max-w-xl p-8"><h1 className="text-2xl font-bold">Página não encontrada</h1><a href="/" className="mt-4 inline-block underline">Voltar ao início</a></section>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}