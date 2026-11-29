import { requisitarApi } from "./api.js";

export function buscarResultado(id, { signal } = {}) {
  return requisitarApi(`/resultados/${encodeURIComponent(id)}`, { signal });
}

export function normalizarResultadoBackend(resultado) {
  if (!resultado || resultado.backend || !resultado.resultadoFinal) return resultado;

  const final = resultado.resultadoFinal;
  const tarifa = resultado.tarifaAplicada;

  return {
    ...resultado,
    backend: true,
    id: resultado.id,
    simulacao_id: resultado.simulacaoId,
    tarifa_aplicada: {
      concessionaria: tarifa?.concessionaria,
      valor_kwh: tarifa?.valorKwh,
      data_referencia: tarifa?.dataReferencia,
    },
    resultado_final: {
      potencia_kwp: final.potenciaKwp,
      quantidade_paineis: final.quantidadePaineis,
      orientacao_recomendada: final.orientacao,
      inclinacao_recomendada_graus: final.inclinacao,
      geracao_mensal_estimada_kwh: final.geracaoMensalEstimada,
      geracao_anual_kwh: final.geracaoAnualEstimada,
      economia_mensal_estimada: final.economiaMensalEstimada,
      economia_anual_estimada: final.economiaAnualEstimada,
      investimento_estimado: final.investimentoEstimado,
      payback_meses: final.paybackMeses,
    },
  };
}
