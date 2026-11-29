import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarResultadoBackend } from './resultadosService.js';

test('preserva a concessionária retornada pelo backend no relatório', () => {
  const resultado = normalizarResultadoBackend({
    simulacaoId: 'simulacao-1',
    tarifaAplicada: {
      concessionaria: 'CEMIG-D',
      valorKwh: 1.33,
      dataReferencia: '2026-05-28',
    },
    resultadoFinal: {},
  });

  assert.equal(resultado.tarifa_aplicada.concessionaria, 'CEMIG-D');
  assert.equal(resultado.tarifa_aplicada.valor_kwh, 1.33);
  assert.equal(resultado.tarifa_aplicada.data_referencia, '2026-05-28');
});
