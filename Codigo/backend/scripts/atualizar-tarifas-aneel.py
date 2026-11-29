import csv
import io
import json
import os
import tempfile
from datetime import date
from pathlib import Path
from urllib.request import urlopen


URL = (
    "https://dadosabertos.aneel.gov.br/dataset/"
    "5a583f3e-1646-4f67-bf0f-69db4203e89e/resource/"
    "fcf2906c-7c32-4b9b-a637-054e7a5234f4/download/"
    "tarifas-homologadas-distribuidoras-energia-eletrica.csv"
)
DESTINO = Path(__file__).resolve().parent.parent / "src" / "main" / "resources" / "tarifas-aneel.json"
CAMPOS = (
    "SigAgente", "DscSubGrupo", "DatInicioVigencia", "DatFimVigencia",
    "DscModalidadeTarifaria", "DscClasse", "DscSubClasse", "DscDetalhe",
    "NomPostoTarifario", "DscUnidadeTerciaria", "VlrTUSD", "VlrTE",
)


def main():
    registros = []
    data_geracao = None
    with urlopen(URL, timeout=60) as resposta:
        with io.TextIOWrapper(resposta, encoding="utf-8-sig", newline="") as arquivo:
            for linha in csv.DictReader(arquivo, delimiter=";"):
                data_linha = date.fromisoformat(linha["DatGeracaoConjuntoDados"])
                if data_geracao is None:
                    data_geracao = data_linha
                elif data_linha != data_geracao:
                    raise ValueError("O CSV contem datas de geracao inconsistentes.")

                if (
                    linha["DscSubGrupo"] not in ("B1", "B2", "B3")
                    or linha["DscBaseTarifaria"] != "Tarifa de Aplicação"
                    or linha["DscModalidadeTarifaria"] != "Convencional"
                    or linha["DscDetalhe"] != "Não se aplica"
                    or linha["NomPostoTarifario"] != "Não se aplica"
                ):
                    continue
                fim = linha["DatFimVigencia"].strip()
                if fim and fim.lower() != "null" and date.fromisoformat(fim) < data_geracao:
                    continue
                date.fromisoformat(linha["DatInicioVigencia"])
                registros.append({campo: linha[campo] for campo in CAMPOS})

    if not registros or data_geracao is None:
        raise ValueError("O CSV nao contem tarifas compativeis; a copia anterior nao foi alterada.")

    dados = {"fonte": URL, "dataGeracao": data_geracao.isoformat(), "registros": registros}
    temporario = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=DESTINO.parent, delete=False) as arquivo:
            temporario = Path(arquivo.name)
            json.dump(dados, arquivo, ensure_ascii=False, separators=(",", ":"))
        os.replace(temporario, DESTINO)
    finally:
        if temporario is not None and temporario.exists():
            temporario.unlink()

    print(f"Copia atualizada: {len(registros)} tarifas; dados gerados em {data_geracao}.")


if __name__ == "__main__":
    main()
