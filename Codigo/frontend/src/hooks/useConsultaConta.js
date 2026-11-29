import { useEffect, useState } from 'react';

export default function useConsultaConta(consultar) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true });
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    consultar(controle.signal).then(
      dados => { if (!controle.signal.aborted) setEstado({ dados, erro: null, carregando: false }); },
      erro => { if (!controle.signal.aborted) setEstado({ dados: null, erro, carregando: false }); },
    );
    return () => controle.abort();
  }, [consultar, tentativa]);
  function repetir() {
    setEstado({ dados: null, erro: null, carregando: true });
    setTentativa(atual => atual + 1);
  }
  return { ...estado, repetir, definirDados: dados => setEstado({ dados, erro: null, carregando: false }) };
}
