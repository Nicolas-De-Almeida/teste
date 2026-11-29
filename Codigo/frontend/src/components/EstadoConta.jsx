import { Link } from 'react-router-dom';

export default function EstadoConta({ erro, repetir }) {
  if (!erro) return <p role="status" className="py-8">Carregando seus dados…</p>;
  return <div role="alert" className="my-6 rounded-lg border border-[#B4C3B8] bg-white p-5">
    <p>{erro.message}</p>
    {erro.status === 401 ? <Link className="mt-4 inline-block underline" to="/entrar">Entrar novamente</Link>
      : <button type="button" className="mt-4 underline" onClick={repetir}>Tentar novamente</button>}
  </div>;
}
