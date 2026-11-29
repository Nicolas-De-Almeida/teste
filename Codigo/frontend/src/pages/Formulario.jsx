import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { calcularSimulacao } from "../services/simulacoes";
import SelectPersonalizado from "../components/SelectPersonalizado";
import { estiloCampo } from "../components/estilosFormulario";
import faturaCemig from '../assets/fatura-cemig.jpeg';
import faturaCoelba from '../assets/fatura-coelba.jpeg';
import faturaCopel from '../assets/fatura-copel.jpeg';
import faturaCpfl from '../assets/fatura-cpfl.jpeg';
import faturaElektro from '../assets/fatura-elektro.jpeg';
import faturaEnel from '../assets/fatura-enel.jpeg';
import faturaEqGoias from '../assets/fatura-eq-goias.jpeg';
import faturaEqPara from '../assets/fatura-eq-para.jpeg';
import faturaLight from '../assets/fatura-ligth.jpeg'; // Nota: o seu ficheiro está escrito "ligth"
import faturaRge from '../assets/fatura-rge.jpeg';
import imagemTelhados from '../assets/exemplo-telhado.webp';

// --- COMPONENTES AUXILIARES ---

function ModalAjuda({ isOpen, onClose, titulo, children }) {
  const dialogoRef = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const anterior = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogoRef.current?.querySelector("button")?.focus();
    function teclado(evento) {
      if (evento.key === "Escape") { evento.preventDefault(); onClose(); }
      if (evento.key === "Tab") {
        const botoes = [...(dialogoRef.current?.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]') || [])];
        const primeiro = botoes[0], ultimo = botoes.at(-1);
        if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo?.focus(); }
        else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro?.focus(); }
      }
    }
    document.addEventListener("keydown", teclado);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", teclado); anterior?.focus(); };
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      {/* Adicionado max-h-[95vh] e flex-col para garantir que o modal caiba na tela */}
      <div ref={dialogoRef} role="dialog" aria-modal="true" aria-label={titulo} className="relative flex w-full max-w-2xl max-h-[95vh] flex-col rounded-2xl bg-[#EEE7E0] p-6 shadow-2xl">
        <button
          type="button" aria-label="Fechar ajuda" onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-2xl font-bold text-[#123C37] shadow-sm backdrop-blur-sm hover:bg-[#D1DED4] hover:text-[#BE8700]"
        >
          &times;
        </button>
        <h3 className="mb-4 pr-8 text-xl font-bold text-[#123C37] shrink-0">{titulo}</h3>
        {/* overflow-y-auto permite rolar o conteúdo caso a tela seja muito pequena */}
        <div className="flex flex-col items-center overflow-y-auto rounded-lg">
          {children}
        </div>
      </div>
    </div>
  );
}

function CampoFormulario({ erro, className = "", ...props }) {
  return <>
    <input {...props} aria-invalid={Boolean(erro)} aria-describedby={[props["aria-describedby"], erro && `erro-${props.name}`].filter(Boolean).join(" ") || undefined} className={`${estiloCampo} px-4 py-3 ${className}`} />
    {erro && <p id={`erro-${props.name}`} className="mt-2 text-left text-sm text-red-800">{erro}</p>}
  </>;
}

const etapas = ["Localização", "Consumo", "Imóvel"];
const CHAVE_RASCUNHO = "geosolar.simulacao.v1";
function erroDoCampo(campo) {
  if (campo.validity.valueMissing || !campo.value.trim()) return "Preencha este campo para continuar.";
  if (campo.validity.patternMismatch) return campo.name === "cep" ? "Informe um CEP com 8 dígitos." : "Informe a sigla do estado com 2 letras, como MG.";
  if (campo.validity.rangeUnderflow) return campo.name === "valor_conta" ? "Informe um valor igual ou maior que zero." : "Informe um valor maior que zero.";
  if (campo.validity.badInput || campo.validity.stepMismatch) return "Informe um número válido.";
  return "";
}

// --- COMPONENTE PRINCIPAL ---

export default function Formulario() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [parametros] = useSearchParams();
  const cepDaUrl = parametros.get("cep")?.trim() || parametros.get("localizacao")?.trim() || "";
  const localizacaoInicial = cepDaUrl.replace(/\D/g, "").length === 8
    ? `${cepDaUrl.replace(/\D/g, "").slice(0, 5)}-${cepDaUrl.replace(/\D/g, "").slice(5)}`
    : "";
  const [step, setStep] = useState(1);
  const [modalAberto, setModalAberto] = useState(null); // 'consumo', 'telhado' ou null
  const [statusCep, setStatusCep] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [errosCampos, setErrosCampos] = useState({});
  const [tentouContinuar, setTentouContinuar] = useState(false);
  const [rascunhoPendente, setRascunhoPendente] = useState(false);
  const [progressoSalvo, setProgressoSalvo] = useState(false);
  const [erroArmazenamento, setErroArmazenamento] = useState("");
  const tituloRef = useRef(null);
  const etapaAnteriorRef = useRef(step);
  useEffect(() => {
    if (etapaAnteriorRef.current !== step) tituloRef.current?.focus();
    etapaAnteriorRef.current = step;
  }, [step]);

  const [formData, setFormData] = useState(() => {
    const { cep = localizacaoInicial, estado, uf = estado ?? "", ...entrada } =
      state?.entradaDemonstrativa ?? {};
    const cepFormatado = cep.replace(/^(\d{5})-?(\d{3})$/, "$1-$2");
    const cepValido = /^\d{5}-\d{3}$/.test(cepFormatado);

    return {
      cep: cepValido ? cepFormatado : "",
      rua: cepValido ? "" : localizacaoInicial,
      numero: "", bairro: "", cidade: "", uf, tipo_imovel: "",
      valor_conta: "", consumo_kwh: "", concessionaria: "",
      area: "", sombras: "Muitas sombras", tipo_telhado: "Cobertura Plana (Laje)", orientacao: "",
      ...entrada,
    };
  });

  useEffect(() => {
    try {
      const bruto = window.localStorage.getItem(CHAVE_RASCUNHO);
      if (!bruto) return;
      const rascunho = JSON.parse(bruto);
      if (
        rascunho?.versao !== 1 ||
        typeof rascunho.dados !== "object" ||
        ![1, 2, 3].includes(rascunho.etapa)
      ) {
        window.localStorage.removeItem(CHAVE_RASCUNHO);
        return;
      }
      queueMicrotask(() => setRascunhoPendente(true));
    } catch {
      queueMicrotask(() => setErroArmazenamento("Não foi possível acessar o progresso salvo neste dispositivo."));
    }
  }, []);

  useEffect(() => {
    if (rascunhoPendente) return;
    const temDados = Object.values(formData).some(valor => String(valor ?? "").trim() !== "");
    if (!temDados) return;
    const temporizador = window.setTimeout(() => {
      try {
        window.localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({
          versao: 1,
          etapa: step,
          dados: formData,
          atualizadoEm: new Date().toISOString(),
        }));
        setProgressoSalvo(true);
        setErroArmazenamento("");
      } catch {
        setErroArmazenamento("O progresso não pôde ser salvo neste dispositivo.");
      }
    }, 400);
    return () => window.clearTimeout(temporizador);
  }, [formData, step, rascunhoPendente]);

  function continuarRascunho() {
    try {
      const rascunho = JSON.parse(window.localStorage.getItem(CHAVE_RASCUNHO) || "null");
      if (!rascunho || rascunho.versao !== 1 || typeof rascunho.dados !== "object") {
        window.localStorage.removeItem(CHAVE_RASCUNHO);
        setRascunhoPendente(false);
        return;
      }
      setFormData(rascunho.dados);
      setStep([1, 2, 3].includes(rascunho.etapa) ? rascunho.etapa : 1);
      setRascunhoPendente(false);
      setProgressoSalvo(true);
    } catch {
      window.localStorage.removeItem(CHAVE_RASCUNHO);
      setRascunhoPendente(false);
      setErroArmazenamento("O rascunho estava corrompido e foi descartado.");
    }
  }

  function iniciarNovaSimulacao() {
    if (!window.confirm("Descartar a simulação não concluída? Esta ação não pode ser desfeita.")) return;
    try {
      window.localStorage.removeItem(CHAVE_RASCUNHO);
    } catch {
      setErroArmazenamento("Não foi possível remover o rascunho deste dispositivo.");
    }
    setStep(1);
    setTentouContinuar(false);
    setErrosCampos({});
    setFormData({
      cep: localizacaoInicial,
      rua: "", numero: "", bairro: "", cidade: "", uf: "",
      tipo_imovel: "", valor_conta: "", consumo_kwh: "", concessionaria: "",
      area: "", sombras: "Muitas sombras", tipo_telhado: "Cobertura Plana (Laje)", orientacao: "",
    });
    setRascunhoPendente(false);
    setProgressoSalvo(false);
  }

  function atualizarFeedback(campo) {
    setErrosCampos(atual => ({ ...atual, [campo.name]: erroDoCampo(campo) }));
  }

  function validarEtapa(formulario) {
    const campos = [...formulario.elements].filter(campo => campo.required);
    const erros = Object.fromEntries(campos.map(campo => [campo.name, erroDoCampo(campo)]));
    setErrosCampos(erros);
    setTentouContinuar(true);
    const primeiro = campos.find(campo => erros[campo.name]);
    if (primeiro) (document.getElementById(primeiro.name) ?? primeiro).focus();
    return !primeiro;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((dados) => ({ ...dados, [name]: value }));
    if (errosCampos[name]) {
      const erro = e.target.validity ? erroDoCampo(e.target) : value ? "" : "Preencha este campo para continuar.";
      setErrosCampos(atual => ({ ...atual, [name]: erro }));
    }
  };

  const handleCepChange = (e) => {
    const digitos = e.target.value.replace(/\D/g, "").slice(0, 8);
    const cep = digitos.length === 8 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos;
    if (cep === formData.cep) return;

    setStatusCep(digitos.length === 8 ? "buscando" : "");
    setFormData((dados) => {
      const enderecoAnterior = dados.cep.replace(/\D/g, "").length === 8
        ? { rua: "", bairro: "", cidade: "", uf: "" }
        : {};
      return { ...dados, ...enderecoAnterior, cep };
    });
  };

  const digitosCep = formData.cep.replace(/\D/g, "");
  useEffect(() => {
    if (digitosCep.length !== 8) return;

    const consulta = new AbortController();

    async function consultarEndereco() {
      setStatusCep("buscando");
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${digitosCep}/json/`, {
          signal: AbortSignal.any([consulta.signal, AbortSignal.timeout(8000)]),
        });
        if (!resposta.ok) throw new Error("Falha na consulta de CEP");
        const endereco = await resposta.json();
        if (consulta.signal.aborted) return;

        if (endereco.erro) {
          setStatusCep("inexistente");
          return;
        }

        setFormData((dados) => ({
          ...dados,
          rua: dados.rua || endereco.logradouro || "",
          bairro: dados.bairro || endereco.bairro || "",
          cidade: dados.cidade || endereco.localidade || "",
          uf: dados.uf || endereco.uf || "",
        }));
        setErrosCampos(atual => {
          const atualizado = { ...atual };
          for (const campo of ["cep", "rua", "bairro", "cidade", "uf"]) delete atualizado[campo];
          return atualizado;
        });
        setStatusCep("encontrado");
      } catch {
        if (!consulta.signal.aborted) setStatusCep("falha");
      }
    }

    consultarEndereco();
    return () => consulta.abort();
  }, [digitosCep]);

  const nextStep = (e) => {
    e.preventDefault();
    if (step === 1 && statusCep === "buscando") return;
    if (!validarEtapa(e.currentTarget)) return;
    setTentouContinuar(false);
    setStep(step + 1);
  };

  const prevStep = () => {
    setTentouContinuar(false);
    setErrosCampos({});
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (salvando || !validarEtapa(e.currentTarget)) return;

    setSalvando(true);
    setErroEnvio("");
    try {
      const { resultadoId } = await calcularSimulacao({
        ...formData,
        uf: formData.uf.trim().toUpperCase(),
        orientacao: formData.orientacao || null,
      });
      try {
        window.localStorage.removeItem(CHAVE_RASCUNHO);
      } catch {
        setErroArmazenamento("A simulação foi concluída, mas o rascunho não pôde ser removido.");
      }
      navigate(`/resultado-simulacao?id=${encodeURIComponent(resultadoId)}`);
    } catch (erro) {
      setErroEnvio(erro instanceof TypeError ? "Não foi possível conectar ao servidor." : erro.message);
    } finally {
      setSalvando(false);
    }
  };

  // Opções para os nossos selects personalizados
  const optionsTiposImovel = ["Residencial", "Comercial", "Rural"]
    .map((tipo) => ({ value: tipo, label: tipo }));

  const optionsConcessionaria = [
    { value: "CEMIG", label: "CEMIG" },
    { value: "ELETROPAULO", label: "ENEL São Paulo" },
    { value: "ENEL RJ", label: "ENEL Rio de Janeiro" },
    { value: "ENEL CE", label: "ENEL Ceará" },
    { value: "CPFL-PAULISTA", label: "CPFL Paulista" },
    { value: "CPFL-PIRATINING", label: "CPFL Piratininga" },
    { value: "COELBA", label: "NEOENERGIA COELBA" },
    { value: "LIGHT SESA", label: "LIGHT" },
    { value: "COPEL", label: "COPEL" },
    { value: "RGE", label: "RGE SUL" },
    { value: "EQUATORIAL PA", label: "EQUATORIAL PARÁ" },
    { value: "EQUATORIAL GO", label: "EQUATORIAL GOIÁS" },
    { value: "ELEKTRO", label: "NEOENERGIA ELEKTRO" }
  ];

  const optionsSombras = [
    { value: "Muitas sombras", label: "Muitas sombras" },
    { value: "Poucas sombras", label: "Poucas sombras" },
    { value: "Nenhuma sombra", label: "Nenhuma sombra" },
  ];

  const optionsTelhados = [
    { value: "Cobertura Plana (Laje)", label: "Cobertura Plana (Laje)" },
    { value: "Telhado de Uma Água", label: "Telhado de Uma Água" },
    { value: "Telhado de Duas Águas", label: "Telhado de Duas Águas" },
    { value: "Telhado de Múltiplas Águas", label: "Telhado de Múltiplas Águas" },
    { value: "Telhado Embutido (Platibanda)", label: "Telhado Embutido (Platibanda)" }
  ];

  const optionsOrientacao = [
    { value: "", label: "Não sei — estimar para o norte" },
    ...[
      ["NORTE", "Norte"], ["NORDESTE", "Nordeste"], ["LESTE", "Leste"],
      ["SUDESTE", "Sudeste"], ["SUL", "Sul"], ["SUDOESTE", "Sudoeste"],
      ["OESTE", "Oeste"], ["NOROESTE", "Noroeste"],
    ].map(([value, label]) => ({ value, label })),
  ];

  const imagensFatura = {
    "CEMIG": faturaCemig,
    "ELETROPAULO": faturaEnel,
    "ENEL RJ": faturaEnel,
    "ENEL CE": faturaEnel,
    "CPFL-PAULISTA": faturaCpfl,
    "CPFL-PIRATINING": faturaCpfl,
    "COELBA": faturaCoelba,
    "LIGHT SESA": faturaLight,
    "COPEL": faturaCopel,
    "RGE": faturaRge,
    "EQUATORIAL PA": faturaEqPara,
    "EQUATORIAL GO": faturaEqGoias,
    "ELEKTRO": faturaElektro
  };

  if (salvando) {
    return (
      <div className="grid min-h-[calc(100vh-15rem)] place-items-center px-4 py-10">
        <section
          role="status"
          aria-live="polite"
          className="flex min-h-64 w-full max-w-2xl flex-col items-center justify-center rounded-2xl border border-[#D1DED4] bg-white p-8 text-center shadow-sm"
        >
          <span aria-hidden="true" className="h-14 w-14 animate-spin rounded-full border-4 border-[#D1DED4] border-t-[#123C37] motion-reduce:animate-none" />
          <h1 className="mt-6 text-2xl font-bold text-[#123C37]">Calculando a viabilidade solar</h1>
          <p className="mt-3 max-w-md text-[#52635C]">
            Estamos consultando os dados necessários e preparando o resultado da sua simulação. Isso pode levar alguns instantes.
          </p>
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-[80vh] bg-[#EEE7E0] py-10 px-4">
        <div className="mx-auto max-w-3xl">

          <header className="mb-8">
            <p className="text-sm font-semibold text-[#3F7A3C]">SIMULAÇÃO SOLAR</p>
            <h1 className="mt-2 text-2xl font-bold text-[#123C37] sm:text-3xl">Planeje sua economia de energia</h1>
            <p className="mt-3 text-sm leading-6 text-[#52635C]">Preencha as três etapas para calcular a viabilidade solar do seu imóvel.</p>
          </header>
          {rascunhoPendente && (
            <aside role="region" aria-label="Simulação não concluída" className="mb-6 rounded-2xl border border-[#D8C58E] bg-[#FFF8DE] p-4 text-[#56461A]">
              <p className="font-bold">Você possui uma simulação não concluída.</p>
              <p className="mt-1 text-sm">Os dados continuam neste dispositivo. O rascunho não é sincronizado entre aparelhos.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={continuarRascunho} className="min-h-11 rounded-lg bg-[#123C37] px-5 py-2 text-sm font-bold text-white">Continuar simulação</button>
                <button type="button" onClick={iniciarNovaSimulacao} className="min-h-11 rounded-lg border border-[#123C37] px-5 py-2 text-sm font-bold text-[#123C37]">Iniciar nova simulação</button>
              </div>
            </aside>
          )}
          {progressoSalvo && !rascunhoPendente && (
            <p role="status" className="mb-4 text-sm font-medium text-[#164D33]">Seu progresso foi salvo neste dispositivo.</p>
          )}
          {erroArmazenamento && (
            <p role="status" className="mb-4 text-sm text-[#624817]">{erroArmazenamento}</p>
          )}
          <nav aria-label="Etapas da simulação" className="mb-8 rounded-2xl border border-[#D1DED4] bg-white p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3 text-sm">
              <p aria-live="polite" className="font-bold text-[#123C37]">Etapa {step} de 3 · {etapas[step - 1]}</p>
            </div>
            <ol className="grid grid-cols-3">
              {etapas.map((nome, index) => {
                const num = index + 1;
                return <li key={nome} aria-current={step === num ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
                  {num < 3 && <span aria-hidden="true" className={`absolute left-1/2 top-5 h-0.5 w-full ${step > num ? "bg-[#3F7A3C]" : "bg-[#D1DED4]"}`} />}
                  <span aria-hidden="true" className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold ${step > num ? "border-[#3F7A3C] bg-[#3F7A3C] text-white" : step === num ? "border-[var(--geosolar-yellow)] bg-[var(--geosolar-yellow)] text-[#172A26] ring-4 ring-[#EEE7E0]" : "border-[#D1DED4] bg-white text-[#52635C]"}`}>
                    {step > num ? "✓" : num}
                  </span>
                  <span className={`text-xs sm:text-sm ${step === num ? "font-bold text-[#123C37]" : "text-[#52635C]"}`}>{nome}<span className="sr-only">{step > num ? ": concluída" : step === num ? ": atual" : ": pendente"}</span></span>
                </li>;
              })}
            </ol>
          </nav>

          <form noValidate onSubmit={step === 3 ? handleSubmit : nextStep}
            onBlur={evento => { if (evento.target.required) atualizarFeedback(evento.target); }}
            onChange={evento => { if (evento.target.required && (tentouContinuar || errosCampos[evento.target.name])) atualizarFeedback(evento.target); }}
            className="flex flex-col items-center rounded-2xl border border-[#D1DED4] bg-white px-4 py-6 text-center sm:p-8">
            {/* ETAPA 1: LOCALIZAÇÃO */}
            {step === 1 && (
              <div className="w-full max-w-lg animate-fade-in">
                <h2 ref={tituloRef} tabIndex={-1} className="mb-3 outline-none text-3xl font-bold text-[#123C37]">Onde fica o imóvel?</h2>
                <p className="mb-4 text-sm leading-6 text-[#52635C]">Informe o CEP para localizar o endereço. O sistema preencherá o que encontrar automaticamente.</p>
                <div className="flex flex-col gap-4 text-left">
                  <label htmlFor="cep" className="font-bold text-[#123C37]">CEP</label>
                  <CampoFormulario erro={errosCampos.cep} required id="cep" name="cep" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5}-[0-9]{3}" title="Informe os 8 dígitos do CEP" placeholder="00000-000" aria-describedby="status-cep" value={formData.cep} onChange={handleCepChange} />
                  <p id="status-cep" role="status" className="empty:hidden text-sm text-[#123C37]">
                    {statusCep === "buscando" && "Buscando endereço…"}
                    {statusCep === "encontrado" && "Endereço preenchido pelo CEP. Confira os dados e informe o número."}
                    {statusCep === "inexistente" && "CEP não encontrado. Confira o CEP ou preencha o endereço manualmente."}
                    {statusCep === "falha" && "Não foi possível consultar o CEP. Preencha o endereço manualmente."}
                  </p>

                  <label htmlFor="rua" className="font-bold text-[#123C37]">Rua</label>
                  <CampoFormulario erro={errosCampos.rua} required id="rua" name="rua" value={formData.rua} onChange={handleChange} />

                  <label htmlFor="numero" className="font-bold text-[#123C37]">Número</label>
                  <CampoFormulario erro={errosCampos.numero} required id="numero" name="numero" value={formData.numero} onChange={handleChange} />

                  <label htmlFor="bairro" className="font-bold text-[#123C37]">Bairro</label>
                  <CampoFormulario erro={errosCampos.bairro} required id="bairro" name="bairro" value={formData.bairro} onChange={handleChange} />

                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label htmlFor="cidade" className="font-bold text-[#123C37]">Cidade</label>
                      <CampoFormulario erro={errosCampos.cidade} required id="cidade" name="cidade" value={formData.cidade} onChange={handleChange} />
                    </div>
                    <div className="w-32">
                      <label htmlFor="uf" className="font-bold text-[#123C37]">UF</label>
                      <CampoFormulario erro={errosCampos.uf} required id="uf" name="uf" maxLength="2" pattern="[A-Za-z]{2}" title="Informe a sigla do estado, como MG" value={formData.uf} onChange={handleChange} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ETAPA 2: CONSUMO */}
            {step === 2 && (
              <div className="w-full max-w-lg animate-fade-in">
                <h2 ref={tituloRef} tabIndex={-1} className="mb-3 outline-none text-3xl font-bold text-[#123C37]">Quanto você gasta com energia?</h2>
                <p className="mb-4 text-sm leading-6 text-[#52635C]">Use os dados médios da sua conta para estimar o consumo mensal.</p>
                <div className="flex flex-col gap-6 text-left">
                  <div className="flex flex-col items-center">
                    <label htmlFor="valor_conta" className="mb-2 font-bold text-[#123C37]">Valor médio mensal da conta (R$)</label>
                    <CampoFormulario erro={errosCampos.valor_conta} required type="number" min="0" step="0.01" id="valor_conta" name="valor_conta" value={formData.valor_conta} onChange={handleChange} />
                  </div>

                  <div className="flex flex-col items-center">
                    <label htmlFor="consumo_kwh" className="mb-2 font-bold text-[#123C37]">Consumo médio mensal em (kWh)</label>
                    <CampoFormulario erro={errosCampos.consumo_kwh} required type="number" min="0.000001" step="0.000001" id="consumo_kwh" name="consumo_kwh" value={formData.consumo_kwh} onChange={handleChange} />
                  </div>

                  <div className="flex flex-col items-start">
                    <label id="concessionaria-rotulo" htmlFor="concessionaria" className="mb-2 font-bold text-[#123C37]">Qual sua concessionária de energia?</label>
                    {/* Aqui chamamos o novo componente customizado */}
                    <SelectPersonalizado
                      required
                      name="concessionaria"
                      erro={errosCampos.concessionaria}
                      value={formData.concessionaria}
                      onChange={handleChange}
                      placeholder="Ex: CEMIG"
                      options={optionsConcessionaria}
                    />
                  </div>

                  <button type="button" onClick={() => setModalAberto('consumo')} className="mt-4 flex items-center justify-between rounded-full bg-[#E8F5EB] px-6 py-3 font-bold text-[#123C37] shadow-md transition-colors hover:bg-[#D1DED4]">
                    Onde encontrar seu consumo mensal em (kWh)?
                    <span className="ml-4 flex h-6 w-6 items-center justify-center rounded-full bg-[#3F7A3C] text-white">+</span>
                  </button>
                </div>
              </div>
            )}

            {/* ETAPA 3: IMÓVEL */}
            {step === 3 && (
              <div className="w-full max-w-lg animate-fade-in">
                <h2 ref={tituloRef} tabIndex={-1} className="mb-3 outline-none text-3xl font-bold text-[#123C37]">Conte um pouco sobre o imóvel</h2>
                <p className="mb-4 text-sm leading-6 text-[#52635C]">Essas informações ajudam a estimar a área útil e a geração do sistema.</p>
                <div className="flex flex-col gap-6 text-left">

                  <div className="flex flex-col items-start">
                    <label htmlFor="area" className="mb-2 font-bold text-[#123C37]">Área disponível para os painéis (m²)</label>
                    <CampoFormulario erro={errosCampos.area} required type="number" min="0.000001" step="0.000001" id="area" name="area" value={formData.area} onChange={handleChange} />
                  </div>

                  <div className="flex flex-col items-start">
                    <label id="sombras-rotulo" htmlFor="sombras" className="mb-2 font-bold text-[#123C37]">Existem árvores ou prédios altos que fazem sombra?</label>
                    {/* Substituído pelo customizado */}
                    <SelectPersonalizado
                      required
                      name="sombras"
                      erro={errosCampos.sombras}
                      value={formData.sombras}
                      onChange={handleChange}
                      placeholder="Selecione as sombras"
                      options={optionsSombras}
                    />
                  </div>

                  <div className="flex flex-col items-start">
                    <label id="tipo_telhado-rotulo" htmlFor="tipo_telhado" className="mb-2 font-bold text-[#123C37]">Qual seu tipo de telhado?</label>
                    {/* Substituído pelo customizado */}
                    <SelectPersonalizado
                      required
                      name="tipo_telhado"
                      erro={errosCampos.tipo_telhado}
                      value={formData.tipo_telhado}
                      onChange={handleChange}
                      placeholder="Selecione o telhado"
                      options={optionsTelhados}
                    />
                  </div>

                  {formData.tipo_telhado !== "Cobertura Plana (Laje)" && (
                    <div className="flex flex-col items-start">
                      <label id="orientacao-rotulo" htmlFor="orientacao" className="mb-2 font-bold text-[#123C37]">Orientação do telhado (opcional)</label>
                      <SelectPersonalizado
                        name="orientacao"
                      erro={errosCampos.orientacao}
                        value={formData.orientacao}
                        onChange={handleChange}
                        placeholder="Selecione a orientação"
                        options={optionsOrientacao}
                      />
                      <p className="mt-2 text-sm">Se não souber, o cálculo usará norte como estimativa.</p>
                    </div>
                  )}
                  <div className="flex flex-col items-start">
                    <label id="tipo_imovel-rotulo" htmlFor="tipo_imovel" className="mb-2 block w-full max-w-xs text-left font-bold text-[#123C37]">Tipo de imóvel</label>
                    <SelectPersonalizado
                      required
                      name="tipo_imovel"
                      erro={errosCampos.tipo_imovel}
                      value={formData.tipo_imovel}
                      onChange={handleChange}
                      placeholder="Selecione o tipo de imóvel"
                      options={optionsTiposImovel}
                    />
                  </div>
                  <button type="button" onClick={() => setModalAberto('telhado')} className="mt-2 flex items-center justify-between rounded-full bg-[#E8F5EB] px-6 py-3 font-bold text-[#123C37] shadow-md transition-colors hover:bg-[#D1DED4]">
                    Qual é meu tipo de telhado?
                    <span className="ml-4 flex h-6 w-6 items-center justify-center rounded-full bg-[#3F7A3C] text-white">+</span>
                  </button>
                </div>
              </div>
            )}

            {tentouContinuar && Object.values(errosCampos).some(Boolean) && <p role="alert" className="mt-6 w-full rounded-xl border border-red-200 bg-red-50 p-4 text-left text-sm text-red-800">Confira os campos destacados para continuar. Seus dados foram mantidos.</p>}
            {/* BOTÕES DE NAVEGAÇÃO */}
            <div className={`mt-12 flex w-full max-w-3xl justify-between gap-3 border-t border-[#D1DED4] pt-8 ${step === 3 ? "flex-col sm:flex-row" : ""}`}>
              {step > 1 ? (
                <button type="button" onClick={prevStep} disabled={salvando} aria-label="Voltar à etapa anterior" title="Voltar à etapa anterior" className="min-h-12 rounded-full bg-[#123C37] px-8 py-3 font-bold text-white transition-opacity hover:opacity-80 disabled:opacity-50">
                  Voltar
                </button>
              ) : <div></div>}

              <button type="submit" disabled={salvando || (step === 1 && statusCep === "buscando")} className="min-h-12 rounded-full bg-[var(--geosolar-yellow)] px-6 py-3 text-lg font-bold text-[var(--geosolar-yellow-text)] shadow-sm transition-colors hover:bg-[var(--geosolar-yellow-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123C37] disabled:cursor-wait disabled:bg-[#D1DED4] disabled:text-[#52635C]">
                {salvando ? "Calculando..." : step === 1 && statusCep === "buscando" ? "Buscando CEP…" : step === 3 ? "Calcular minha economia" : "Continuar para a próxima etapa"}
              </button>
            </div>
            {erroEnvio && <p role="alert" className="mt-4 text-red-800">{erroEnvio}</p>}
          </form>

        </div>
      </div>

      {/* MODAIS (Telas de Ajuda) */}
      <ModalAjuda isOpen={modalAberto === 'consumo'} onClose={() => setModalAberto(null)} titulo="Onde encontrar o consumo na conta?">
        <img
          src={imagensFatura[formData.concessionaria] || faturaCemig}
          alt={`Exemplo Fatura ${formData.concessionaria}`}
          /* max-h-[75vh] e object-contain garantem que a imagem diminua para caber na tela sem perder proporção */
          className="max-h-[75vh] w-auto object-contain rounded-lg shadow-md transition-all duration-300"
        />
      </ModalAjuda>

      <ModalAjuda isOpen={modalAberto === 'telhado'} onClose={() => setModalAberto(null)} titulo="Tipos de Telhado">
        <img src={imagemTelhados} alt="Tipos de Telhados" className="max-h-[75vh] w-auto object-contain rounded-lg shadow-md" />
      </ModalAjuda>
    </>
  );
}
