package br.com.geosolar.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.PropertySource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import br.com.geosolar.dto.AnaliseViabilidadeRequest;
import br.com.geosolar.model.NivelSombreamento;
import br.com.geosolar.model.Orientacao;
import br.com.geosolar.model.Resultado;
import br.com.geosolar.model.ResultadoFinal;
import br.com.geosolar.model.TarifaAplicada;
import br.com.geosolar.model.TipoTelhado;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@PropertySource("classpath:impostos-referencia.properties")
public class AnaliseViabilidadeService {
    private static final double POTENCIA_PAINEL_WP = 550;
    private static final double AREA_PAINEL_M2 = 2.58;
    private static final double CUSTO_DISPONIBILIDADE_KWH = 50;
    private static final double CUSTO_POR_KWP = 4500;
    private static final Set<String> UFS = Set.of(
        "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
        "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
        "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
    );

    private static final Map<TipoTelhado, ConfiguracaoTelhado> CONFIGURACAO_TELHADO = Map.of(
        TipoTelhado.TELHADO_PLANO_LAJE, new ConfiguracaoTelhado(15, false, 0.50, 1.10),
        TipoTelhado.TELHADO_PADRAO, new ConfiguracaoTelhado(20, true, 0.75, 1.00),
        TipoTelhado.TELHADO_INGREME, new ConfiguracaoTelhado(30, true, 0.80, 1.05),
        TipoTelhado.TELHADO_UMA_AGUA, new ConfiguracaoTelhado(20, true, 0.75, 1.00),
        TipoTelhado.TELHADO_DUAS_AGUAS, new ConfiguracaoTelhado(20, true, 0.75, 1.00),
        TipoTelhado.TELHADO_MULTIPLAS_AGUAS, new ConfiguracaoTelhado(20, true, 0.75, 1.00),
        TipoTelhado.TELHADO_EMBUTIDO_PLATIBANDA, new ConfiguracaoTelhado(20, true, 0.75, 1.00)
    );

    private static final Map<NivelSombreamento, Double> FATOR_SOMBREAMENTO = Map.of(
        NivelSombreamento.NENHUMA_SOMBRA, 1.00,
        NivelSombreamento.POUCAS_SOMBRAS, 0.90,
        NivelSombreamento.MUITAS_SOMBRAS, 0.75
    );

    private final AneelTariffClient aneelTariffClient;
    private final SolarGenerationService solarGenerationService;

    @Value("${geosolar.impostos.icms-percentual}")
    private double aliquotaIcmsPercentual;

    @Value("${geosolar.impostos.pis-percentual}")
    private double aliquotaPisPercentual;

    @Value("${geosolar.impostos.cofins-percentual}")
    private double aliquotaCofinsPercentual;

    @Value("${geosolar.impostos.vigencia-inicio}")
    private LocalDate vigenciaImpostosInicio;

    @Value("${geosolar.impostos.vigencia-fim}")
    private LocalDate vigenciaImpostosFim;

    @Value("${geosolar.impostos.fontes}")
    private String fonteImpostos;

    public Resultado analisar(AnaliseViabilidadeRequest request) {
        validarCoordenadas(request);

        LocalDate dataAnalise = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        String ufTributaria = request.uf().trim().toUpperCase(Locale.ROOT);
        if (!UFS.contains(ufTributaria)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe uma UF brasileira válida.");
        }
        if (dataAnalise.isBefore(vigenciaImpostosInicio) || dataAnalise.isAfter(vigenciaImpostosFim)) {
            throw new ResponseStatusException(
                HttpStatus.UNPROCESSABLE_CONTENT,
                "A tabela de alíquotas estimadas está fora da vigência; atualize impostos-referencia.properties."
            );
        }
        ConfiguracaoTelhado telhado = CONFIGURACAO_TELHADO.get(request.tipoTelhado());
        Orientacao orientacaoResultado = telhado.usaDirecao()
            ? request.direcaoTelhado()
            : Orientacao.NORTE;
        AneelTariffClient.TarifaEncontrada tarifa =
            aneelTariffClient.buscar(request.distribuidora(), request.tipoImovel());
        SolarGenerationService.ProducaoSolar producaoSolar = solarGenerationService.obterProducao(
            request.latitude(),
            request.longitude(),
            telhado.inclinacaoGraus(),
            orientacaoResultado
        );
        double fatorSombra = FATOR_SOMBREAMENTO.get(request.sombreamento());
        List<Double> producaoMensal = producaoSolar.mensalPorKwp().stream()
            .map(producao -> producao * fatorSombra)
            .toList();
        double producaoAnualPorKwp = producaoMensal.stream().mapToDouble(Double::doubleValue).sum();
        if (producaoMensal.size() != 12 || !Double.isFinite(producaoAnualPorKwp)
            || producaoAnualPorKwp <= 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "A fonte de geração solar não retornou uma produção anual válida."
            );
        }

        double energiaAlvoAnual = 12 * Math.max(
            request.consumoMensalKwh() - CUSTO_DISPONIBILIDADE_KWH,
            0
        );
        double kwpNecessario = energiaAlvoAnual / producaoAnualPorKwp;
        int paineisNecessarios = (int) Math.ceil(kwpNecessario * 1000 / POTENCIA_PAINEL_WP);
        int paineisMaximos = (int) Math.floor(
            request.areaDisponivelM2() * telhado.fatorOcupacao() / AREA_PAINEL_M2
        );

        if (paineisMaximos == 0) {
            throw new ResponseStatusException(
                HttpStatus.UNPROCESSABLE_CONTENT,
                "A área disponível não comporta nenhum painel solar."
            );
        }

        boolean limitadoPelaArea = paineisNecessarios > paineisMaximos;
        int quantidadePaineis = Math.min(Math.max(1, paineisNecessarios), paineisMaximos);
        double potenciaKwp = quantidadePaineis * POTENCIA_PAINEL_WP / 1000;

        ArrayList<Integer> geracaoMensal = new ArrayList<>(12);
        for (double producaoMensalKwhPorKwp : producaoMensal) {
            geracaoMensal.add((int) Math.round(potenciaKwp * producaoMensalKwhPorKwp));
        }
        double geracaoAnual = geracaoMensal.stream().mapToInt(Integer::intValue).sum();
        double energiaCompensada = Math.min(geracaoAnual, energiaAlvoAnual);
        double valorKwhComImpostos = calcularTarifaComImpostos(tarifa.valorKwh());
        double economiaAnual = arredondarMoeda(energiaCompensada * valorKwhComImpostos);
        double economiaMensal = Math.round(economiaAnual / 12);
        double investimento = arredondarMoeda(
            potenciaKwp * CUSTO_POR_KWP * telhado.multiplicadorCusto()
        );
        Integer paybackMeses = economiaMensal == 0
            ? null
            : (int) Math.ceil(investimento / economiaMensal);

        ResultadoFinal resultadoFinal = new ResultadoFinal(
            potenciaKwp,
            quantidadePaineis,
            orientacaoResultado,
            telhado.inclinacaoGraus(),
            geracaoMensal,
            geracaoAnual,
            economiaAnual,
            economiaMensal,
            investimento,
            paybackMeses
        );

        Resultado resultado = new Resultado(
            null,
            request.simulacaoId(),
            request.usuarioId(),
            new TarifaAplicada(
                tarifa.distribuidora(),
                valorKwhComImpostos,
                tarifa.dataReferencia()
            ),
            resultadoFinal,
            request.criadoEm() == null ? dataAnalise : request.criadoEm(),
            limitadoPelaArea
        );
        return resultado;
    }

    private double calcularTarifaComImpostos(double valorBaseKwh) {
        double aliquotaTotal = (aliquotaIcmsPercentual
            + aliquotaPisPercentual
            + aliquotaCofinsPercentual) / 100;
        if (aliquotaTotal >= 1) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "A soma das alíquotas tributárias da configuração deve ser menor que 100%."
            );
        }
        return BigDecimal.valueOf(valorBaseKwh)
            .divide(BigDecimal.ONE.subtract(BigDecimal.valueOf(aliquotaTotal)), 5, RoundingMode.HALF_UP)
            .doubleValue();
    }

    private void validarCoordenadas(AnaliseViabilidadeRequest request) {
        if (request.latitude() < -33.75 || request.latitude() > 5.27
            || request.longitude() < -73.99 || request.longitude() > -34.79) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "As coordenadas devem estar dentro dos limites geográficos do Brasil."
            );
        }
    }

    private double arredondarMoeda(double valor) {
        return BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private record ConfiguracaoTelhado(
        double inclinacaoGraus,
        boolean usaDirecao,
        double fatorOcupacao,
        double multiplicadorCusto
    ) {
    }
}
