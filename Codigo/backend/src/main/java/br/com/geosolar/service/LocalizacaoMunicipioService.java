package br.com.geosolar.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import tools.jackson.databind.JsonNode;

@Service
public class LocalizacaoMunicipioService {
    private static final Map<String, String> ESTADOS = Map.ofEntries(
        Map.entry("AC", "Acre"), Map.entry("AL", "Alagoas"), Map.entry("AP", "Amapá"),
        Map.entry("AM", "Amazonas"), Map.entry("BA", "Bahia"), Map.entry("CE", "Ceará"),
        Map.entry("DF", "Distrito Federal"), Map.entry("ES", "Espírito Santo"),
        Map.entry("GO", "Goiás"), Map.entry("MA", "Maranhão"), Map.entry("MT", "Mato Grosso"),
        Map.entry("MS", "Mato Grosso do Sul"), Map.entry("MG", "Minas Gerais"), Map.entry("PA", "Pará"),
        Map.entry("PB", "Paraíba"), Map.entry("PR", "Paraná"), Map.entry("PE", "Pernambuco"),
        Map.entry("PI", "Piauí"), Map.entry("RJ", "Rio de Janeiro"), Map.entry("RN", "Rio Grande do Norte"),
        Map.entry("RS", "Rio Grande do Sul"), Map.entry("RO", "Rondônia"), Map.entry("RR", "Roraima"),
        Map.entry("SC", "Santa Catarina"), Map.entry("SP", "São Paulo"), Map.entry("SE", "Sergipe"),
        Map.entry("TO", "Tocantins")
    );

    private final RestClient restClient;
    private final String url;

    public LocalizacaoMunicipioService(
        RestClient restClient,
        @Value("${geosolar.apis.geocodificacao-url:https://geocoding-api.open-meteo.com/v1/search}") String url
    ) {
        this.restClient = restClient;
        this.url = url;
    }

    public Coordenadas buscar(String cidade, String uf) {
        String estado = ESTADOS.get(uf);
        if (estado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe uma UF brasileira válida.");
        }
        JsonNode resposta;
        try {
            resposta = restClient.get()
                .uri(UriComponentsBuilder.fromUriString(url)
                    .queryParam("name", cidade)
                    .queryParam("count", 100)
                    .queryParam("language", "pt")
                    .queryParam("countryCode", "BR")
                    .build().encode().toUri())
                .retrieve().body(JsonNode.class);
        } catch (RestClientException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Não foi possível consultar a localização da cidade.", erro);
        }
        if (resposta == null || !resposta.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "O serviço de localização retornou uma resposta inválida.");
        }
        JsonNode resultados = resposta.path("results");
        if (resultados.isArray()) {
            for (JsonNode item : resultados) {
                if (normalizar(item.path("name").asText()).equals(normalizar(cidade))
                    && normalizar(item.path("admin1").asText()).equals(normalizar(estado))
                    && "BR".equals(item.path("country_code").asText())
                    && item.path("latitude").isNumber() && item.path("longitude").isNumber()) {
                    return new Coordenadas(item.path("latitude").asDouble(), item.path("longitude").asDouble());
                }
            }
        } else if (!resultados.isMissingNode()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "O serviço de localização retornou uma resposta inválida.");
        }
        throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "Cidade e UF não encontradas para calcular a localização aproximada.");
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "").trim().toUpperCase(Locale.ROOT);
    }

    public record Coordenadas(double latitude, double longitude) {}
}
