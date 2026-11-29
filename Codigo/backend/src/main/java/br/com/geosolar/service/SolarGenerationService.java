package br.com.geosolar.service;

import java.time.Instant;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import tools.jackson.databind.JsonNode;

import br.com.geosolar.model.Orientacao;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class SolarGenerationService {
    private static final int PERDAS_SISTEMA_PERCENTUAL = 14;
    private static final double PERFORMANCE_RATIO_NASA = 0.80;
    private static final long CACHE_DIAS = 365;
    private static final int CACHE_MAXIMO = 10_000;

    private static final Map<Orientacao, Integer> AZIMUTE_PVGIS = Map.of(
        Orientacao.NORTE, 180,
        Orientacao.NORDESTE, -135,
        Orientacao.NOROESTE, 135,
        Orientacao.LESTE, -90,
        Orientacao.OESTE, 90,
        Orientacao.SUDESTE, -45,
        Orientacao.SUDOESTE, 45,
        Orientacao.SUL, 0
    );

    private static final Map<Orientacao, Double> FATOR_ORIENTACAO_NASA = Map.of(
        Orientacao.NORTE, 1.00,
        Orientacao.NORDESTE, 0.97,
        Orientacao.NOROESTE, 0.97,
        Orientacao.LESTE, 0.90,
        Orientacao.OESTE, 0.90,
        Orientacao.SUDESTE, 0.82,
        Orientacao.SUDOESTE, 0.82,
        Orientacao.SUL, 0.75
    );

    private final RestClient restClient;
    private final ConcurrentHashMap<CacheKey, CacheEntry> cache = new ConcurrentHashMap<>();

    @Value("${geosolar.apis.pvgis-base-url:https://re.jrc.ec.europa.eu/api/v5_3}")
    private String pvgisBaseUrl;

    @Value("${geosolar.apis.nasa-base-url:https://power.larc.nasa.gov/api/temporal/monthly/point}")
    private String nasaUrl;

    public ProducaoSolar obterProducao(
        double latitude,
        double longitude,
        double inclinacao,
        Orientacao orientacao
    ) {
        double latitudeCache = arredondarCoordenada(latitude);
        double longitudeCache = arredondarCoordenada(longitude);
        int inclinacaoGraus = (int) Math.round(inclinacao);
        int azimute = AZIMUTE_PVGIS.get(orientacao);
        CacheKey chave = new CacheKey(latitudeCache, longitudeCache, inclinacaoGraus, azimute);
        CacheEntry cacheada = cache.get(chave);
        if (cacheada != null && cacheada.consultadaEm().isAfter(Instant.now().minusSeconds(CACHE_DIAS * 86_400))) {
            return cacheada.producao();
        }

        ProducaoSolar producao;
        try {
            producao = consultarPvgis(latitudeCache, longitudeCache, inclinacaoGraus, azimute);
        } catch (RestClientException erroPvgis) {
            log.warn("PVGIS indisponível para {}, {}. Consultando NASA POWER.", latitudeCache, longitudeCache, erroPvgis);
            try {
                producao = consultarNasa(latitudeCache, longitudeCache, orientacao);
            } catch (RestClientException erroNasa) {
                erroNasa.addSuppressed(erroPvgis);
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "PVGIS e NASA POWER estão indisponíveis para estimar a geração solar.",
                    erroNasa
                );
            }
        }

        if (cache.size() >= CACHE_MAXIMO) {
            cache.entrySet().removeIf(entry ->
                entry.getValue().consultadaEm().isBefore(Instant.now().minusSeconds(CACHE_DIAS * 86_400))
            );
        }
        cache.put(chave, new CacheEntry(producao, Instant.now()));
        return producao;
    }

    private ProducaoSolar consultarPvgis(
        double latitude,
        double longitude,
        int inclinacao,
        int azimute
    ) {
        JsonNode resposta = restClient.get()
            .uri(UriComponentsBuilder.fromUriString(pvgisBaseUrl)
                .path("/PVcalc")
                .queryParam("lat", latitude)
                .queryParam("lon", longitude)
                .queryParam("peakpower", 1)
                .queryParam("loss", PERDAS_SISTEMA_PERCENTUAL)
                .queryParam("angle", inclinacao)
                .queryParam("aspect", azimute)
                .queryParam("outputformat", "json")
                .build()
                .encode()
                .toUri())
            .retrieve()
            .body(JsonNode.class);

        JsonNode meses = resposta == null ? null : resposta.path("outputs").path("monthly").path("fixed");
        if (meses == null || !meses.isArray() || meses.size() != 12) {
            throw new RestClientException("Resposta mensal inválida do PVGIS.");
        }
        List<Double> producaoMensal = new ArrayList<>(12);
        for (JsonNode mes : meses) {
            double energia = mes.path("E_m").asDouble(Double.NaN);
            if (!Double.isFinite(energia) || energia < 0) {
                throw new RestClientException("Resposta mensal inválida do PVGIS.");
            }
            producaoMensal.add(energia);
        }
        return new ProducaoSolar(producaoMensal, "PVGIS");
    }

    private ProducaoSolar consultarNasa(double latitude, double longitude, Orientacao orientacao) {
        int ultimoAnoCompleto = YearMonth.now().getYear() - 1;
        int primeiroAno = ultimoAnoCompleto - 9;
        JsonNode resposta = restClient.get()
            .uri(UriComponentsBuilder.fromUriString(nasaUrl)
                .queryParam("parameters", "ALLSKY_SFC_SW_DWN")
                .queryParam("community", "RE")
                .queryParam("longitude", longitude)
                .queryParam("latitude", latitude)
                .queryParam("format", "JSON")
                .queryParam("start", primeiroAno)
                .queryParam("end", ultimoAnoCompleto)
                .build()
                .encode()
                .toUri())
            .retrieve()
            .body(JsonNode.class);

        JsonNode irradiacao = resposta == null
            ? null
            : resposta.path("properties").path("parameter").path("ALLSKY_SFC_SW_DWN");
        if (irradiacao == null || !irradiacao.isObject()) {
            throw new RestClientException("Resposta mensal inválida da NASA POWER.");
        }

        double[] somaPorMes = new double[12];
        int[] contagemPorMes = new int[12];
        for (Map.Entry<String, JsonNode> item : irradiacao.properties()) {
            String periodo = item.getKey();
            if (periodo.length() != 6) {
                continue;
            }
            int ano = Integer.parseInt(periodo.substring(0, 4));
            int mes = Integer.parseInt(periodo.substring(4, 6));
            double irradiacaoDiaria = item.getValue().asDouble(Double.NaN);
            if (mes < 1 || mes > 12 || !Double.isFinite(irradiacaoDiaria) || irradiacaoDiaria < 0) {
                continue;
            }
            int diasNoMes = YearMonth.of(ano, mes).lengthOfMonth();
            somaPorMes[mes - 1] += irradiacaoDiaria
                * diasNoMes
                * PERFORMANCE_RATIO_NASA
                * FATOR_ORIENTACAO_NASA.get(orientacao);
            contagemPorMes[mes - 1]++;
        }

        List<Double> producaoMensal = new ArrayList<>(12);
        for (int indice = 0; indice < 12; indice++) {
            if (contagemPorMes[indice] == 0) {
                throw new RestClientException("A NASA POWER não retornou irradiância para todos os meses.");
            }
            producaoMensal.add(somaPorMes[indice] / contagemPorMes[indice]);
        }
        return new ProducaoSolar(producaoMensal, "NASA_POWER");
    }

    private double arredondarCoordenada(double coordenada) {
        return Math.round(coordenada * 100.0) / 100.0;
    }

    public record ProducaoSolar(List<Double> mensalPorKwp, String fonte) {
    }

    private record CacheKey(double latitude, double longitude, int inclinacao, int azimute) {
    }

    private record CacheEntry(ProducaoSolar producao, Instant consultadaEm) {
    }
}
