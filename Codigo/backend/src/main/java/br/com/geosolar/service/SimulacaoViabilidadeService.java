package br.com.geosolar.service;

import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import br.com.geosolar.dto.AnaliseViabilidadeRequest;
import br.com.geosolar.model.NivelSombreamento;
import br.com.geosolar.model.Orientacao;
import br.com.geosolar.model.Resultado;
import br.com.geosolar.model.Simulacao;
import br.com.geosolar.model.TipoImovel;
import br.com.geosolar.model.TipoTelhado;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SimulacaoViabilidadeService {
    private final LocalizacaoMunicipioService localizacao;
    private final AnaliseViabilidadeService analise;

    public Resultado calcular(Simulacao.Dados dados, String simulacaoId) {
        var coordenadas = localizacao.buscar(dados.cidade(), dados.uf());
        TipoTelhado telhado = switch (dados.tipo_telhado()) {
            case "Cobertura Plana (Laje)" -> TipoTelhado.TELHADO_PLANO_LAJE;
            case "Telhado de Uma Água" -> TipoTelhado.TELHADO_UMA_AGUA;
            case "Telhado de Duas Águas" -> TipoTelhado.TELHADO_DUAS_AGUAS;
            case "Telhado de Múltiplas Águas" -> TipoTelhado.TELHADO_MULTIPLAS_AGUAS;
            case "Telhado Embutido (Platibanda)" -> TipoTelhado.TELHADO_EMBUTIDO_PLATIBANDA;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de telhado inválido.");
        };
        NivelSombreamento sombra = switch (dados.sombras()) {
            case "Nenhuma sombra" -> NivelSombreamento.NENHUMA_SOMBRA;
            case "Poucas sombras" -> NivelSombreamento.POUCAS_SOMBRAS;
            case "Muitas sombras" -> NivelSombreamento.MUITAS_SOMBRAS;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nível de sombreamento inválido.");
        };
        return analise.analisar(new AnaliseViabilidadeRequest(
            simulacaoId, null, null, coordenadas.latitude(), coordenadas.longitude(), dados.uf(),
            dados.consumo_kwh().doubleValue(), dados.concessionaria(),
            TipoImovel.valueOf(dados.tipo_imovel().toUpperCase(Locale.ROOT)), telhado,
            dados.orientacao() == null ? Orientacao.NORTE : Orientacao.valueOf(dados.orientacao()),
            dados.area().doubleValue(), sombra
        ));
    }
}
