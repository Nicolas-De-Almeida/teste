import localidades from "../data/localidades-ibge.json";

const cidadesPorUf = Object.fromEntries(
    Object.entries(localidades.cidades).map(([uf, nomes]) => [
        uf,
        nomes.map((nome) => ({ nome })),
    ])
);

export function useEstados() {
    return localidades.estados;
}

export function useCidades(uf) {
    return { cidades: cidadesPorUf[uf] ?? [], carregando: false };
}
