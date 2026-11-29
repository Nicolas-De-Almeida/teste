import { writeFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const base = 'https://servicodados.ibge.gov.br/api/v1/localidades';
const destino = fileURLToPath(new URL('../src/data/localidades-ibge.json', import.meta.url));
const temporario = `${destino}.tmp`;

async function consultar(caminho) {
  const resposta = await fetch(`${base}/${caminho}`, { signal: AbortSignal.timeout(60000) });
  if (!resposta.ok) throw new Error(`IBGE respondeu HTTP ${resposta.status} para ${caminho}.`);
  const dados = await resposta.json();
  if (!Array.isArray(dados) || dados.length === 0) throw new Error(`Lista inválida para ${caminho}.`);
  return dados;
}

const [estadosIbge, municipios] = await Promise.all([consultar('estados'), consultar('municipios')]);
const estados = estadosIbge.map(({ sigla, nome }) => ({ sigla, nome }))
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
const cidades = Object.fromEntries(estados.map(({ sigla }) => [sigla, []]));
if (estados.length !== 27 || Object.keys(cidades).length !== 27
    || estados.some(({ sigla, nome }) => !sigla || !nome)) {
  throw new Error('A lista de estados do IBGE está incompleta ou inválida.');
}

for (const municipio of municipios) {
  const uf = municipio['regiao-imediata']?.['regiao-intermediaria']?.UF?.sigla
    ?? municipio.microrregiao?.mesorregiao?.UF?.sigla;
  if (!cidades[uf] || !municipio.nome) throw new Error(`Município sem nome ou UF válida: ${municipio.id}.`);
  cidades[uf].push(municipio.nome);
}
for (const lista of Object.values(cidades)) {
  if (!lista.length) throw new Error('Um estado não possui municípios na resposta do IBGE.');
  lista.sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

try {
  await writeFile(temporario, JSON.stringify({ estados, cidades }) + '\n', 'utf8');
  await rename(temporario, destino);
} finally {
  await rm(temporario, { force: true });
}
console.log(`Localidades atualizadas: ${estados.length} estados e ${municipios.length} municípios.`);
