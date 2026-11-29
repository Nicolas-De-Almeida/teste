import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import geoSolarLogo from "../assets/GeoSolar-logo.webp";
import bancoDados from "../data/dadosDemonstrativos.json" with { type: "json" };
import { buscarResultado, normalizarResultadoBackend } from "../services/resultadosService";
import { buscarSimulacao, salvarSimulacao } from "../services/simulacoes";
import { contasNaApi } from "../services/api";
import { useAuth } from "../context/AuthContext";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const caminhosIcones = {
  casaDinheiro: (
    <path d="M13.5 9a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 13.5v-3A1.5 1.5 0 0 1 7.5 9zM7.313 1.262a1 1 0 0 1 1.375 0L13.53 5.84c.3.283.47.677.47 1.09v1.12a2.5 2.5 0 0 0-.5-.05h-6A2.5 2.5 0 0 0 5 10.5v3q0 .257.05.5H3.5A1.5 1.5 0 0 1 2 12.5V6.93c0-.412.17-.806.47-1.09zM7 13.5a.5.5 0 0 1 .5.5h1A1.5 1.5 0 0 0 7 12.5zm7-1a1.5 1.5 0 0 0-1.5 1.5h1a.5.5 0 0 1 .5-.5zm-3.5-2a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3m-3-.5a.5.5 0 0 1-.5.5v1A1.5 1.5 0 0 0 8.5 10zm5 0a1.5 1.5 0 0 0 1.5 1.5v-1a.5.5 0 0 1-.5-.5z" />
  ),
  investimento: (
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path strokeLinejoin="round" d="M6.338 3.7a1 1 0 0 0-.943-.668H4.62a.893.893 0 0 0-.19 1.765l1.178.258a1 1 0 0 1-.214 1.977h-.667a1 1 0 0 1-.943-.666m1.278-3.334v-1m0 6v-1m1.907 6.467v-5.25a1.25 1.25 0 0 1 1.25-1.25v0a1.25 1.25 0 0 1 1.25 1.25v2.75h2a2 2 0 0 1 2 2v.5" />
      <path d="M5.063 9.564a4.531 4.531 0 1 1 4.489-3.911" />
    </g>
  ),
  payback: (
    <path d="M8 11.75V7.5q0-.625.438-1.062T9.5 6t1.063.438T11 7.5v4.25q0 .625-.437 1.063T9.5 13.25t-1.062-.437T8 11.75m5-.225V3.5q0-.625.438-1.062T14.5 2t1.063.438T16 3.5v8.025q0 .75-.462 1.125t-1.038.375t-1.037-.375T13 11.525m-10 3.45V11.5q0-.625.438-1.062T4.5 10t1.063.438T6 11.5v3.475q0 .75-.462 1.125T4.5 16.475t-1.037-.375T3 14.975m2.4 6.075q-.65 0-.913-.612T4.7 19.35l4.1-4.1q.275-.275.663-.3t.687.25L13 17.65l5.6-5.6H18q-.425 0-.712-.288T17 11.05t.288-.712t.712-.288h3q.425 0 .713.288t.287.712v3q0 .425-.288.713T21 15.05t-.712-.288T20 14.05v-.6l-6.25 6.25q-.275.275-.663.3t-.687-.25L9.55 17.3L6.1 20.75q-.125.125-.312.213t-.388.087" />
  ),
  energia: (
    <>
      <path d="M9.328 2.324a7.7 7.7 0 0 1 7.346 3.822l-.541.312l-.541.312a6.45 6.45 0 0 0-6.155-3.2a6.45 6.45 0 0 0-5.505 4.224a.625.625 0 1 1-1.173-.427a7.7 7.7 0 0 1 6.569-5.042" />
      <path d="M16.534 4.202c.34.06.567.385.506.725l-.292 1.641a.626.626 0 0 1-.829.478l-1.566-.57A.625.625 0 0 1 14.78 5.3l.867.315l.162-.908a.626.626 0 0 1 .725-.506m-.464 8.006a.625.625 0 0 1 1.174.427a7.72 7.72 0 0 1-6.573 5.046a7.71 7.71 0 0 1-7.345-3.826l1.082-.625a6.46 6.46 0 0 0 6.154 3.206l.233-.025a6.47 6.47 0 0 0 5.276-4.203" />
      <path d="M3.554 13a.63.63 0 0 1 .526-.045l1.566.57a.626.626 0 0 1-.427 1.174l-.868-.316l-.161.91a.625.625 0 0 1-1.23-.22l.291-1.64A.63.63 0 0 1 3.554 13m7.624-7.557a.626.626 0 0 1 .977.78L9.633 9.376h2.034a.625.625 0 0 1 .488 1.016L8.82 14.558a.625.625 0 0 1-.977-.781l2.522-3.152H8.333a.625.625 0 0 1-.489-1.015z" />
    </>
  ),
  potencia: (
    <path d="M12 3c-4.8 0-9 3.86-9 9c0 2.12.74 4.07 1.97 5.61l-1.68 1.68A.996.996 0 1 0 4.7 20.7l1.68-1.68A8.96 8.96 0 0 0 12 21c2.3 0 4.61-.88 6.36-2.64A8.95 8.95 0 0 0 21 12V5c0-1.1-.9-2-2-2zm3.83 9.26l-5.16 4.63c-.16.15-.41.14-.56-.01a.4.4 0 0 1-.04-.52l2.44-3.33l-4.05-.4a.514.514 0 0 1-.3-.89l5.16-4.63c.16-.15.41-.14.56.01c.14.14.16.36.04.52l-2.44 3.33l4.05.4c.45.04.63.59.3.89" />
  ),
  paineis: (
    <path d="m431.98 448.01l-47.97.05V416h-128v32.21l-47.98.05c-8.82.01-15.97 7.16-15.98 15.99l-.05 31.73c-.01 8.85 7.17 16.03 16.02 16.02l223.96-.26c8.82-.01 15.97-7.16 15.98-15.98l.04-31.73c.01-8.85-7.17-16.03-16.02-16.02M585.2 26.74C582.58 11.31 568.99 0 553.06 0H86.93C71 0 57.41 11.31 54.79 26.74C-3.32 369.16.04 348.08.03 352c-.03 17.32 14.29 32 32.6 32h574.74c18.23 0 32.51-14.56 32.59-31.79c.02-4.08 3.35 16.95-54.76-325.47M259.83 64h120.33l9.77 96H250.06zm-75.17 256H71.09L90.1 208h105.97zm16.29-160H98.24l16.29-96h96.19zm32.82 160l11.4-112h149.65l11.4 112zm195.5-256h96.19l16.29 96H439.04zm26.06 256l-11.4-112H549.9l19.01 112z" />
  ),
  orientacao: (
    <path d="M225.38 233.37c-12.5 12.5-12.5 32.76 0 45.25c12.49 12.5 32.76 12.5 45.25 0c12.5-12.5 12.5-32.76 0-45.25s-32.76-12.49-45.25 0M248 8C111.03 8 0 119.03 0 256s111.03 248 248 248s248-111.03 248-248S384.97 8 248 8m126.14 148.05L308.17 300.4a31.94 31.94 0 0 1-15.77 15.77l-144.34 65.97c-16.65 7.61-33.81-9.55-26.2-26.2l65.98-144.35a31.94 31.94 0 0 1 15.77-15.77l144.34-65.97c16.65-7.6 33.8 9.55 26.19 26.2" />
  ),
  inclinacao: (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
      <path d="M22 19H3.41a.6.6 0 0 1-.431-1.016L16.444 4" />
      <path d="M20 16c-.5-3.5-1-5-3-8" />
    </g>
  ),
};

function Icone({ nome, className = "" }) {
  const viewBoxes = {
    casaDinheiro: "0 0 16 16",
    investimento: "0 0 14 14",
    payback: "0 0 24 24",
    energia: "0 0 20 20",
    paineis: "0 0 640 512",
    orientacao: "0 0 496 512",
    potencia: "0 0 24 24",
    inclinacao: "0 0 24 24",
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox={viewBoxes[nome]}
      fill={nome === "inclinacao" || nome === "investimento" ? "none" : "currentColor"}
      xmlns="http://www.w3.org/2000/svg"
    >
      {caminhosIcones[nome]}
    </svg>
  );
}

function formatarNumero(valor, casasDecimais = 0) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: casasDecimais,
    minimumFractionDigits: casasDecimais,
  }).format(valor);
}

function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

function formatarData(valor) {
  if (!valor) return "Data indisponível";
  const data = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? `${valor}T00:00:00Z` : valor;
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(data));
}

function converterOklchParaRgb(valor) {
  return valor.replace(/oklch\(([^)]*)\)/g, (_, componentes) => {
    const partes = componentes.match(
      /^\s*([-+.\d]+%?)\s+([-+.\d]+%?)\s+(none|[-+.\d]+)(deg|rad|turn|grad)?(?:\s*\/\s*([-+.\d]+%?))?\s*$/,
    );
    if (!partes) throw new Error("O PDF contém uma cor oklch em formato não reconhecido.");

    const luz = partes[1].endsWith("%")
      ? Number.parseFloat(partes[1]) / 100
      : Number.parseFloat(partes[1]);
    const croma = partes[2].endsWith("%")
      ? Number.parseFloat(partes[2]) * 0.004
      : Number.parseFloat(partes[2]);
    const unidade = partes[4] || "deg";
    const angulo = (partes[3] === "none" ? 0 : Number.parseFloat(partes[3])) * (
      unidade === "rad" ? 1 : unidade === "turn" ? 2 * Math.PI : unidade === "grad" ? Math.PI / 200 : Math.PI / 180
    );
    const a = croma * Math.cos(angulo);
    const b = croma * Math.sin(angulo);
    const l1 = luz + 0.3963377774 * a + 0.2158037573 * b;
    const m1 = luz - 0.1055613458 * a - 0.0638541728 * b;
    const s1 = luz - 0.0894841775 * a - 1.291485548 * b;
    const l = l1 ** 3;
    const m = m1 ** 3;
    const s = s1 ** 3;
    const canal = (linear) => {
      const srgb = linear <= 0.0031308
        ? 12.92 * linear
        : 1.055 * (linear ** (1 / 2.4)) - 0.055;
      return Math.round(Math.max(0, Math.min(1, srgb)) * 255);
    };
    const vermelho = canal(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    const verde = canal(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    const azul = canal(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
    const alpha = partes[5]
      ? (partes[5].endsWith("%") ? Number.parseFloat(partes[5]) / 100 : Number.parseFloat(partes[5]))
      : 1;
    return `rgba(${vermelho}, ${verde}, ${azul}, ${alpha})`;
  });
}

function CartaoIndicador({ titulo, valor, icone }) {
  return (
    <article className="flex min-h-[70px] items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3 shadow-[0_3px_2px_rgba(0,0,0,0.25)]">
      <div className="min-w-0">
        <h2 className="text-base font-bold leading-tight text-[#16483f]">{titulo}</h2>
        <p className="mt-1 text-xl font-bold leading-tight text-black sm:text-2xl">{valor}</p>
      </div>
      <span className="flex h-[53px] w-[53px] shrink-0 items-center justify-center rounded-full bg-[#c7e2bd] text-[#419b31] shadow-[0_2px_3px_rgba(0,0,0,0.3)]">
        <Icone nome={icone} className="h-[40.32px] w-[40.32px]" />
      </span>
    </article>
  );
}

function DadoSistema({ titulo, valor, icone, className = "" }) {
  return (
    <div className={`flex min-h-[74px] items-center justify-between gap-4 px-2 py-3 sm:px-4 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-bold leading-tight text-[#16483f]">{titulo}</h3>
        <p className="mt-1 text-xl font-bold leading-tight text-black sm:text-2xl">{valor}</p>
      </div>
      <span className="flex h-[53px] w-[53px] shrink-0 items-center justify-center rounded-full bg-[#c7e2bd] text-[#419b31] shadow-[0_2px_3px_rgba(0,0,0,0.25)]">
        <Icone
          nome={icone}
          className={icone === "paineis" ? "h-[34.56px] w-[40.32px]" : "h-[40.32px] w-[40.32px]"}
        />
      </span>
    </div>
  );
}

function GraficoGeracao({ valores, altura = 330 }) {
  const largura = 720;
  const margem = { topo: altura < 300 ? 32 : 43, direita: 15, baixo: altura < 300 ? 28 : 38, esquerda: 45 };
  const larguraGrafico = largura - margem.esquerda - margem.direita;
  const alturaGrafico = altura - margem.topo - margem.baixo;
  const maximo = Math.max(...valores, 1);
  const maximoEscala = Math.ceil(maximo / 5 / 50) * 50 * 5 || 50;
  const larguraBarra = larguraGrafico / valores.length;

  return (
    <svg
      className="h-auto w-full"
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label={`Geração estimada de energia por mês. Total anual: ${formatarNumero(valores.reduce((total, valor) => total + valor, 0))} quilowatts-hora.`}
    >
      <text x={largura / 2} y="17" textAnchor="middle" fill="#57534e" fontSize="12">
        Geração Estimada de Energia (kWh / Mês)
      </text>
      {[0, 1, 2, 3, 4, 5].map((indice) => {
        const y = margem.topo + alturaGrafico - (alturaGrafico * indice) / 5;
        const valor = (maximoEscala * indice) / 5;
        return (
          <g key={indice}>
            <line
              x1={margem.esquerda}
              x2={largura - margem.direita}
              y1={y}
              y2={y}
              stroke="#e5e7eb"
            />
            <text x={margem.esquerda - 7} y={y + 4} textAnchor="end" fill="#57534e" fontSize="10">
              {formatarNumero(valor)}
            </text>
          </g>
        );
      })}
      {valores.map((valor, indice) => {
        const alturaBarra = (valor / maximoEscala) * alturaGrafico;
        const x = margem.esquerda + indice * larguraBarra + larguraBarra * 0.16;
        const y = margem.topo + alturaGrafico - alturaBarra;
        return (
          <g key={MESES[indice]}>
            <title>{`${MESES[indice]}: ${formatarNumero(valor)} kWh`}</title>
            <rect
              x={x}
              y={y}
              width={larguraBarra * 0.68}
              height={alturaBarra}
              rx="2"
              fill="#56b45c"
            />
            <text x={x + larguraBarra * 0.34} y={y - 5} textAnchor="middle" fill="#334155" fontSize="9">
              {formatarNumero(valor)}
            </text>
            <text
              x={x + larguraBarra * 0.34}
              y={altura - 15}
              textAnchor="middle"
              fill="#57534e"
              fontSize="10"
            >
              {MESES[indice]}
            </text>
          </g>
        );
      })}
      <text
        x="12"
        y={margem.topo + alturaGrafico / 2}
        transform={`rotate(-90 12 ${margem.topo + alturaGrafico / 2})`}
        textAnchor="middle"
        fill="#57534e"
        fontSize="10"
      >
        Energia (kWh)
      </text>
    </svg>
  );
}

function EstadoMensagem({ titulo, texto }) {
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-[#16483f]">{titulo}</h1>
      <p className="mt-3 text-stone-600">{texto}</p>
    </section>
  );
}

export default function ResultadoSimulacao() {
  const [searchParams] = useSearchParams();
  const { state } = useLocation();
  const relatorioRef = useRef(null);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState("");
  const { usuario, carregandoSessao, erroSessao } = useAuth();
  const [salvando, setSalvando] = useState(false);
  const [salvoId, setSalvoId] = useState(null);
  const [erroSalvar, setErroSalvar] = useState("");
  const [sessaoExpirada, setSessaoExpirada] = useState(false);
  const idSolicitado = searchParams.get("id");
  const resultados = bancoDados.resultados;
  const resultadoDemonstrativo = useMemo(() => {
    if (idSolicitado) return resultados.find((item) => item.id === idSolicitado);
    return [...resultados].sort(
      (a, b) => new Date(b.calculado_em).getTime() - new Date(a.calculado_em).getTime(),
    )[0];
  }, [idSolicitado, resultados]);
  const [estadoBackend, setEstadoBackend] = useState(null);

  useEffect(() => {
    if (!idSolicitado || resultadoDemonstrativo) {
      return undefined;
    }

    const controller = new AbortController();
    buscarResultado(idSolicitado, { signal: controller.signal })
      .then((resultado) => setEstadoBackend({ id: idSolicitado, resultado }))
      .catch((erro) => {
        if (erro.name !== "AbortError") setEstadoBackend({ id: idSolicitado, erro });
      });

    return () => controller.abort();
  }, [idSolicitado, resultadoDemonstrativo]);

  const respostaBackend = estadoBackend?.id === idSolicitado ? estadoBackend : null;
  const carregandoBackend = Boolean(idSolicitado && !resultadoDemonstrativo && !respostaBackend);
  const erroBackend = respostaBackend?.erro;
  const resultado = resultadoDemonstrativo || normalizarResultadoBackend(respostaBackend?.resultado);
  const [entradaBackend, setEntradaBackend] = useState(null);
  const simulacaoId = resultado?.backend ? resultado.simulacao_id : null;

  async function salvar() {
    if (salvando) return;
    setSalvando(true);
    setErroSalvar("");
    try {
      await salvarSimulacao(simulacaoId);
      setSalvoId(simulacaoId);
    } catch (erro) {
      if (erro.status === 401) setSessaoExpirada(true);
      setErroSalvar(erro.status === 401
        ? "Sua sessão expirou. Entre novamente para salvar a simulação."
        : erro.status === 404
          ? "A prévia expirou. Faça uma nova simulação."
          : erro.message);
    } finally {
      setSalvando(false);
    }
  }

  useEffect(() => {
    if (!simulacaoId) return undefined;
    const controller = new AbortController();
    buscarSimulacao(simulacaoId, controller.signal)
      .then((dados) => setEntradaBackend({ id: simulacaoId, dados }))
      .catch((erro) => {
        if (erro.name !== "AbortError") setEntradaBackend({ id: simulacaoId, erro: erro.message });
      });
    return () => controller.abort();
  }, [simulacaoId]);

  async function baixarPdf() {
    if (!relatorioRef.current) return;

    const relatorio = relatorioRef.current;

    setGerandoPdf(true);
    setErroPdf("");
    try {
      const { default: html2pdf } = await import("html2pdf.js");
      const identificador = resultado.id || "simulacao";
      const nomeArquivo = `relatorio-viabilidade-solar-${identificador}.pdf`;
      const pdf = await html2pdf()
        .set({
          margin: 5,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#f5f5f4",
            windowWidth: 1280,
            onclone: (documentoClonado) => {
              documentoClonado.querySelectorAll("[data-pdf-report]").forEach((relatorio) => {
                relatorio.style.position = "static";
                relatorio.style.top = "auto";
                relatorio.style.left = "auto";
                relatorio.style.zIndex = "auto";
                relatorio.style.opacity = "1";
                relatorio.style.pointerEvents = "auto";
              });

              documentoClonado.querySelectorAll("*").forEach((elemento) => {
                const estilos = documentoClonado.defaultView.getComputedStyle(elemento);
                for (const propriedade of estilos) {
                  const valor = estilos.getPropertyValue(propriedade);
                  if (valor.includes("oklch(")) {
                    elemento.style.setProperty(propriedade, converterOklchParaRgb(valor));
                  }
                }
              });
            },
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: [] },
        })
        .from(relatorio)
        .outputPdf("blob");
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = nomeArquivo;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (erro) {
      console.error("Falha ao gerar o relatório em PDF.", erro);
      setErroPdf("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerandoPdf(false);
    }
  }

  if (carregandoBackend) {
    return (
      <div className="grid min-h-[calc(100vh-15rem)] place-items-center">
        <section
          className="flex min-h-64 w-full max-w-2xl flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm"
          role="status"
          aria-live="polite"
        >
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-[#c7e2bd] border-t-[#16483f]" />
          <h1 className="mt-4 text-2xl font-bold text-[#16483f]">
            Carregando resultado da simulação
          </h1>
          <p className="mt-2 text-stone-600">Estamos preparando os dados da sua simulação.</p>
        </section>
      </div>
    );
  }

  if (!resultados.length && !idSolicitado) {
    return <EstadoMensagem titulo="Nenhum resultado encontrado" texto="Ainda não há simulações cadastradas no arquivo local." />;
  }

  if (erroBackend) {
    return (
      <EstadoMensagem
        titulo="Não foi possível carregar o resultado"
        texto={erroBackend.status === 404 ? "Esta prévia expirou ou não está disponível nesta conta. Faça uma nova simulação." : erroBackend.message}
      />
    );
  }

  if (!resultado) {
    return (
      <EstadoMensagem
        titulo="Simulação não encontrada"
        texto="Não encontramos esse resultado no backend nem nos dados demonstrativos."
      />
    );
  }

  const entrada = entradaBackend?.id === simulacaoId ? entradaBackend : null;
  const simulacao = resultado.backend
    ? entrada?.dados && {
      localizacao: { cidade: entrada.dados.cidade, uf: entrada.dados.uf },
      imovel: { tipo_telhado: entrada.dados.tipo_telhado, sombreamento: entrada.dados.sombras },
    }
    : bancoDados.simulacoes.find((item) => item.id === resultado.simulacao_id);

  if (!resultado.backend && !simulacao) {
    return (
      <EstadoMensagem
        titulo="Dados da simulação indisponíveis"
        texto="Não encontramos a simulação de entrada vinculada a este resultado."
      />
    );
  }

  const dados = resultado.resultado_final;
  const geracaoMensal = dados.geracao_mensal_estimada_kwh;
  const mediaMensal = geracaoMensal.reduce((total, valor) => total + valor, 0) / geracaoMensal.length;
  const dataReferencia = formatarData(resultado.tarifa_aplicada.data_referencia);
  const consumoMensal = entrada?.dados?.consumo_kwh;
  const explicarEconomiaZero = resultado.backend
    && consumoMensal != null && Number(consumoMensal) > 0 && Number(consumoMensal) <= 50
    && dados.economia_anual_estimada === 0 && dados.payback_meses == null;
  const explicacaoEconomiaZero = "O cálculo considera 50 kWh por mês como custo de disponibilidade. Como o consumo informado não supera esse valor, a economia estimada é zero e não é possível calcular o payback. A conta real pode incluir outras cobranças.";

  return (
    <section className="w-full text-[#143f38]">
      <div className="p-3">
      <div className="mb-3 px-1">
        {!resultado.backend && (
          <p className="mb-3 rounded-xl bg-[#EEF7F0] p-3 text-sm">
            Exemplo demonstrativo com valores fixos do JSON. Não é uma estimativa calculada para o imóvel informado.
          </p>
        )}
        {entrada?.erro && <p role="alert" className="mb-3 text-sm text-red-800">{entrada.erro}</p>}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Relatório de Viabilidade Solar</h1>
      </div>

      <section aria-label="Resumo financeiro" className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <CartaoIndicador
          titulo="Investimento Estimado"
          valor={formatarMoeda(dados.investimento_estimado)}
          icone="casaDinheiro"
        />
        <CartaoIndicador
          titulo="Economia Mensal Estimada"
          valor={formatarMoeda(dados.economia_mensal_estimada)}
          icone="investimento"
        />
        <CartaoIndicador
          titulo="Economia Anual Estimada"
          valor={formatarMoeda(dados.economia_anual_estimada)}
          icone="investimento"
        />
        <CartaoIndicador
          titulo="Payback em Meses"
          valor={dados.payback_meses == null ? "Indisponível" : `${formatarNumero(dados.payback_meses)} meses`}
          icone="payback"
        />
      </section>

      {explicarEconomiaZero && (
        <p className="mb-5 text-sm text-[#143f38]">{explicacaoEconomiaZero}</p>
      )}

      <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
        <section className="pdf-avoid-break min-w-0 rounded-2xl bg-white p-5 shadow-[0_3px_2px_rgba(0,0,0,0.25)] sm:p-6">
          <h2 className="mb-4 text-2xl font-bold">Projeção de Geração</h2>
          <div className="mb-4 grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] sm:gap-4">
            <div className="col-span-2 flex items-center gap-4 sm:col-span-1">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c7e2bd] text-[#419b31] shadow-[0_2px_3px_rgba(0,0,0,0.25)]">
                <Icone nome="energia" className="h-[40.32px] w-[40.32px]" />
              </span>
              <div>
                <p className="text-base font-bold text-[#419b31]">Geração Anual em KWh</p>
                <p className="text-2xl font-bold leading-tight text-black">
                  {formatarNumero(dados.geracao_anual_kwh)} kWh
                </p>
              </div>
            </div>
            <div className="hidden h-14 bg-stone-400 sm:block" />
            <div className="col-start-2 min-w-0 sm:col-start-auto sm:pl-4">
              <p className="text-base font-bold text-[#419b31]">Geração Média Mensal</p>
              <p className="text-2xl font-bold leading-tight text-black">
                {formatarNumero(mediaMensal)} kWh
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-stone-100 px-2 pt-3 shadow-[0_2px_3px_rgba(0,0,0,0.2)] sm:px-4">
            <GraficoGeracao valores={geracaoMensal} />
          </div>
        </section>

        <div className="flex h-full min-w-0 flex-col gap-3">
          <section className="pdf-avoid-break rounded-2xl bg-white p-5 shadow-[0_3px_2px_rgba(0,0,0,0.2)] sm:p-6">
            <h2 className="mb-3 text-2xl font-bold">Sistema Recomendado</h2>
            <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
              <DadoSistema
                titulo="Potência em KWp"
                valor={`${formatarNumero(dados.potencia_kwp, 2)} KWp`}
                icone="potencia"
                className="sm:border-r sm:border-stone-300"
              />
              <DadoSistema
                titulo="Quantidade De Painéis"
                valor={`${formatarNumero(dados.quantidade_paineis)} placas`}
                icone="paineis"
                className="border-t border-stone-300 sm:border-0"
              />
              <DadoSistema
                titulo={resultado.backend ? "Orientação considerada" : "Orientação Recomendada"}
                valor={dados.orientacao_recomendada}
                icone="orientacao"
                className="border-t border-stone-300 sm:border-r sm:border-stone-300"
              />
              <DadoSistema
                titulo="Inclinação Recomendada"
                valor={`${formatarNumero(dados.inclinacao_recomendada_graus)} graus`}
                icone="inclinacao"
                className="border-t border-stone-300"
              />
            </div>
            {resultado.backend && (
              <div className="mt-3 text-sm text-stone-600">
                {entrada?.dados && !entrada.dados.orientacao && entrada.dados.tipo_telhado !== "Cobertura Plana (Laje)" && (
                  <p>Orientação não informada: norte adotado como estimativa.</p>
                )}
                {resultado.limitado_pela_area && <p>Quantidade de painéis limitada pela área disponível.</p>}
              </div>
            )}
          </section>

          <section className="pdf-avoid-break rounded-2xl bg-white p-5 shadow-[0_3px_2px_rgba(0,0,0,0.2)] sm:p-6">
            <h2 className="mb-3 text-2xl font-bold">Informações da Simulação</h2>
            <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-3">
              <div>
                <dt className="text-base font-semibold">Localização</dt>
                <dd className="text-base font-bold">
                  {simulacao?.localizacao
                    ? `${simulacao.localizacao.cidade} - ${simulacao.localizacao.uf}`
                    : "Aguardando dados da simulação"}
                </dd>
              </div>
              <div>
                <dt className="text-base font-semibold">Tipo de Telhado</dt>
                <dd className="text-base font-bold">
                  {simulacao?.imovel?.tipo_telhado || "Aguardando dados da simulação"}
                </dd>
              </div>
              <div>
                <dt className="text-base font-semibold">Sombreamento</dt>
                <dd className="text-base font-bold">
                  {simulacao?.imovel?.sombreamento || "Aguardando dados da simulação"}
                </dd>
              </div>
            </dl>
          </section>

          <div className="mt-auto grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
            <section className="min-w-0 px-2">
              <h2 className="text-2xl font-bold">Base de Cálculo</h2>
              <dl className="mt-1 grid min-w-0 grid-cols-2 gap-x-4 text-base sm:grid-cols-3 sm:gap-x-6">
                <div>
                  <dt className="font-semibold">Concessionária</dt>
                  <dd className="font-bold">{resultado.tarifa_aplicada.concessionaria}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Valor KWh</dt>
                  <dd className="font-bold">
                    {new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(resultado.tarifa_aplicada.valor_kwh)}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="font-semibold">Data de Referência</dt>
                  <dd className="font-bold">{dataReferencia}</dd>
                </div>
              </dl>
            </section>

            <div data-html2canvas-ignore="true" className="flex flex-wrap justify-end gap-3">
              <Link
                to="/simular"
                state={{ entradaDemonstrativa: state?.entradaDemonstrativa }}
                className="rounded-full bg-[#ffb900] px-3 py-2 text-base font-bold text-black shadow-sm transition hover:bg-[#e6a800] sm:px-5"
              >
                {resultado.backend ? "Nova simulação" : "Editar simulação"}
              </Link>
              <button
                type="button"
                onClick={baixarPdf}
                disabled={gerandoPdf || (resultado.backend && !simulacao)}
                className="rounded-full bg-[#10483e] px-3 py-2 text-base font-bold text-white shadow-sm transition hover:bg-[#0b392f] disabled:cursor-wait disabled:opacity-70 sm:px-5"
              >
                {gerandoPdf ? "Gerando PDF..." : "Salvar PDF"}
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>

      {erroPdf && (
        <p role="alert" className="mt-3 text-right text-sm font-semibold text-red-700">
          {erroPdf}
        </p>
      )}

      {resultado.backend && <aside className="mt-5 flex flex-col gap-3 rounded-3xl border border-[#16483f] bg-white px-4 py-3 shadow-[0_5px_6px_rgba(22,72,63,0.45)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-sm font-semibold">Salve esta simulação</h2>
          <p className="mt-1 text-xs font-medium text-stone-600">
            {erroSessao || (resultado.usuarioId || salvoId === simulacaoId
              ? "Simulação salva em sua conta."
              : !contasNaApi ? "O salvamento exige uma conta conectada ao servidor."
              : usuario ? "Salve para consultar esta simulação na sua conta."
              : "Para salvar esta simulação, crie uma conta ou faça login na sua conta.")}
          </p>
          {erroSalvar && <p role="alert" className="mt-1 text-xs text-red-700">{erroSalvar}</p>}
        </div>
        {carregandoSessao ? <span>Verificando sessão...</span>
          : erroSessao || !contasNaApi ? null
          : usuario && !sessaoExpirada ? <button type="button" onClick={salvar}
              disabled={salvando || Boolean(resultado.usuarioId) || salvoId === simulacaoId}
              className="w-fit shrink-0 rounded-full bg-[#10483e] px-5 py-2 text-center text-base font-bold text-white transition hover:bg-[#0b392f] disabled:opacity-60">
              {resultado.usuarioId || salvoId === simulacaoId ? "Simulação salva" : salvando ? "Salvando..." : "Salvar simulação"}
            </button>
          : <Link
          to="/entrar"
          state={{ retornoResultado: resultado.id }}
          className="w-fit shrink-0 rounded-full bg-[#10483e] px-5 py-2 text-center text-base font-bold text-white transition hover:bg-[#0b392f]"
        >
          Entrar ou criar conta
        </Link>}
      </aside>}
      <div
        ref={relatorioRef}
        aria-hidden="true"
        data-pdf-report
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "740px",
          boxSizing: "border-box",
          padding: "10px",
          backgroundColor: "#ffffff",
          color: "#0b3d34",
          fontFamily: "Montserrat, Arial, sans-serif",
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", backgroundColor: "#123C37", borderBottom: "4px solid #FDB913", borderRadius: "8px", padding: "12px 14px", marginBottom: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
            <img src={geoSolarLogo} alt="" style={{ width: "54px", height: "54px", objectFit: "contain", flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.5px", whiteSpace: "nowrap" }}>
                <span style={{ color: "#3F7A3C" }}>GEO</span><span style={{ color: "#C4912B" }}>SOLAR</span>
              </div>
              <div style={{ color: "#3F7A3C", fontSize: "8px", fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                Mapeamento de potencial solar
              </div>
            </div>
          </div>
          <div style={{ minWidth: 0, textAlign: "right" }}>
            <h1 style={{ margin: 0, color: "#ffffff", fontSize: "19px", fontWeight: 800, lineHeight: 1.12 }}>
              RELATÓRIO DE<br />VIABILIDADE
            </h1>
            <p style={{ margin: "4px 0 0", color: "#d1e8dc", fontSize: "9px" }}>Proposta Comercial &amp; Dimensionamento</p>
          </div>
        </header>

        {resultado.backend
          && ((entrada?.dados && !entrada.dados.orientacao && entrada.dados.tipo_telhado !== "Cobertura Plana (Laje)")
            || resultado.limitado_pela_area) && (
          <p style={{ fontSize: "10px", margin: "0 0 10px" }}>
            {entrada?.dados && !entrada.dados.orientacao && entrada.dados.tipo_telhado !== "Cobertura Plana (Laje)"
              ? " Orientação não informada: norte adotado como estimativa." : ""}
            {resultado.limitado_pela_area ? " Quantidade de painéis limitada pela área disponível." : ""}
          </p>
        )}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", backgroundColor: "#f8fafc", borderTop: "3px solid #f3b51b", borderBottom: "1px solid #dbe4ec", padding: "10px 12px", rowGap: "12px", marginBottom: "16px" }}>
          {[
            ["INVESTIMENTO ESTIMADO", formatarMoeda(dados.investimento_estimado), "#0b3d34"],
            ["ECONOMIA MENSAL", formatarMoeda(dados.economia_mensal_estimada), "#329b55"],
            ["ECONOMIA ANUAL", formatarMoeda(dados.economia_anual_estimada), "#329b55"],
            ["RETORNO (PAYBACK)", dados.payback_meses == null ? "Indisponível" : `${formatarNumero(dados.payback_meses)} meses`, "#0b3d34"],
          ].map(([titulo, valor, cor]) => (
            <div key={titulo} style={{ padding: "0 8px" }}>
              <div style={{ color: "#334155", fontSize: "10px", fontWeight: 700, letterSpacing: "0.5px" }}>{titulo}</div>
              <div style={{ marginTop: "4px", color: cor, fontSize: "21px", fontWeight: 800 }}>{valor}</div>
            </div>
          ))}
        </section>

        {explicarEconomiaZero && (
          <p style={{ fontSize: "10px", margin: "0 0 10px" }}>{explicacaoEconomiaZero}</p>
        )}

        <section style={{ marginBottom: "14px" }}>
            <h2 style={{ margin: "0 0 10px", padding: "0 0 8px 12px", borderLeft: "5px solid #45ad62", borderBottom: "1px solid #cbd5e1", color: "#0b3d34", fontSize: "18px", fontWeight: 800, textTransform: "uppercase" }}>
              Projeção de Geração
            </h2>
            <div style={{ display: "flex", gap: "32px", marginBottom: "8px" }}>
              <div>
                <div style={{ color: "#64748b", fontSize: "11px" }}>Geração Anual</div>
                <strong style={{ color: "#0b3d34", fontSize: "17px" }}>{formatarNumero(dados.geracao_anual_kwh)} kWh</strong>
              </div>
              <div>
                <div style={{ color: "#64748b", fontSize: "11px" }}>Geração Média Mensal</div>
                <strong style={{ color: "#0b3d34", fontSize: "17px" }}>{formatarNumero(mediaMensal)} kWh</strong>
              </div>
            </div>
            <div style={{ width: "100%" }}>
              <GraficoGeracao valores={geracaoMensal} altura={250} />
            </div>
        </section>

          <section style={{ marginBottom: "14px" }}>
            <h2 style={{ margin: "0 0 10px", padding: "0 0 8px 12px", borderLeft: "5px solid #45ad62", borderBottom: "1px solid #cbd5e1", color: "#0b3d34", fontSize: "18px", fontWeight: 800, textTransform: "uppercase" }}>
              Dimensionamento Recomendado
            </h2>
            {[
              ["Potência do Sistema", `${formatarNumero(dados.potencia_kwp, 2)} KWp`],
              ["Quantidade de Módulos", `${formatarNumero(dados.quantidade_paineis)} Placas Solares`],
              [resultado.backend ? "Orientação considerada" : "Orientação Ideal", dados.orientacao_recomendada],
              ["Inclinação Recomendada", `${formatarNumero(dados.inclinacao_recomendada_graus)} graus`],
              ["Tipo de Telhado", simulacao?.imovel?.tipo_telhado || "Aguardando dados"],
              ["Fator de Sombreamento", simulacao?.imovel?.sombreamento || "Aguardando dados"],
              ["Localização da Instalação", simulacao?.localizacao ? `${simulacao.localizacao.cidade} - ${simulacao.localizacao.uf}` : "Aguardando dados"],
            ].map(([titulo, valor]) => (
              <div key={titulo} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", minHeight: "32px", borderBottom: "1px solid #e2e8f0", padding: "3px 8px" }}>
                <span style={{ color: "#64748b", fontSize: "11px", lineHeight: 1.2, fontWeight: 700 }}>{titulo}</span>
                <strong style={{ color: valor === "Aguardando dados" ? "#94a3b8" : "#0f172a", fontSize: "11px", lineHeight: 1.2, fontStyle: valor === "Aguardando dados" ? "italic" : "normal" }}>{valor}</strong>
              </div>
            ))}
          </section>

        <section>
          <h2 style={{ margin: "0 0 10px", padding: "0 0 8px 12px", borderLeft: "5px solid #45ad62", borderBottom: "1px solid #cbd5e1", color: "#0b3d34", fontSize: "18px", fontWeight: 800, textTransform: "uppercase" }}>
            Parâmetros da Simulação
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", borderRadius: "8px", backgroundColor: "#123C37", padding: "12px", color: "#ffffff" }}>
            <div>
              <div style={{ color: "#a7e6bd", fontSize: "9px", fontWeight: 600, letterSpacing: "0.3px" }}>CONCESSIONÁRIA LOCAL</div>
              <strong style={{ fontSize: "13px" }}>{resultado.tarifa_aplicada.concessionaria}</strong>
            </div>
            <div>
              <div style={{ color: "#a7e6bd", fontSize: "9px", fontWeight: 600, letterSpacing: "0.3px" }}>TARIFA DE ENERGIA (KWH)</div>
              <strong style={{ fontSize: "13px" }}>
                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 }).format(resultado.tarifa_aplicada.valor_kwh)}
              </strong>
            </div>
            <div>
              <div style={{ color: "#a7e6bd", fontSize: "9px", fontWeight: 600, letterSpacing: "0.3px" }}>DATA DE VALIDADE/REFERÊNCIA</div>
              <strong style={{ fontSize: "13px" }}>{dataReferencia}</strong>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
