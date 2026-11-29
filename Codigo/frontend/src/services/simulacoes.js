import { requisitarApi } from "./api.js";

export function calcularSimulacao(dados) {
  return requisitarApi("/simulacoes", { method: "POST", dados });
}

export function salvarSimulacao(id) {
  return requisitarApi(`/simulacoes/${encodeURIComponent(id)}/salvar`, { method: "POST" });
}

export function buscarResultado(id, { signal } = {}) {
  return requisitarApi(`/resultados/${encodeURIComponent(id)}`, { signal });
}

export function buscarSimulacao(id, signal) {
  return requisitarApi(`/simulacoes/${encodeURIComponent(id)}`, { signal });
}
