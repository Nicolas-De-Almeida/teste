package br.com.geosolar.service;

import java.math.BigDecimal;
import java.io.IOException;
import java.io.InputStream;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import br.com.geosolar.model.TipoImovel;

@Service
public class AneelTariffClient {
    private final JsonNode registros;

    public AneelTariffClient(
        ObjectMapper objectMapper,
        @Value("classpath:tarifas-aneel.json") Resource arquivo
    ) {
        try (InputStream entrada = arquivo.getInputStream()) {
            JsonNode dados = objectMapper.readTree(entrada);
            JsonNode registrosCarregados = dados == null ? null : dados.path("registros");
            if (registrosCarregados == null || !registrosCarregados.isArray() || registrosCarregados.isEmpty()) {
                throw new IllegalStateException("A cópia local de tarifas da ANEEL está vazia ou é inválida.");
            }
            this.registros = registrosCarregados;
        } catch (IOException | JacksonException erro) {
            throw new IllegalStateException("Não foi possível carregar a cópia local de tarifas da ANEEL.", erro);
        }
    }

    public TarifaEncontrada buscar(String distribuidoraInformada, TipoImovel tipoImovel) {
        String agente = normalizarAgente(distribuidoraInformada);
        String subgrupo = subgrupo(tipoImovel);
        return selecionarTarifa(agente, subgrupo, tipoImovel);
    }

    private TarifaEncontrada selecionarTarifa(
        String agente,
        String subgrupo,
        TipoImovel tipoImovel
    ) {
        LocalDate hoje = LocalDate.now();
        ArrayList<JsonNode> candidatos = new ArrayList<>();
        registros.forEach(registro -> {
            if (agente.equals(texto(registro, "SigAgente"))
                && subgrupo.equals(texto(registro, "DscSubGrupo"))
                && ehTarifaResidencialPadrao(registro, hoje, tipoImovel)) {
                candidatos.add(registro);
            }
        });

        JsonNode tarifa = candidatos.stream()
            .max((a, b) -> data(a, "DatInicioVigencia").compareTo(data(b, "DatInicioVigencia")))
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNPROCESSABLE_CONTENT,
                "Não há tarifa vigente na cópia da ANEEL para " + agente + " no subgrupo " + subgrupo
                    + ". Atualize os dados da ANEEL."
            ));

        String unidade = texto(tarifa, "DscUnidadeTerciaria");
        BigDecimal valorTe = decimalBr(tarifa, "VlrTE");
        BigDecimal valorTusd = decimalBr(tarifa, "VlrTUSD");
        BigDecimal valorPorKwh = valorTe.add(valorTusd);
        if ("MWh".equalsIgnoreCase(unidade)) {
            valorPorKwh = valorPorKwh.movePointLeft(3);
        } else if (!"kWh".equalsIgnoreCase(unidade)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "A ANEEL retornou uma unidade tarifária não reconhecida: " + unidade + "."
            );
        }

        return new TarifaEncontrada(
            valorPorKwh.doubleValue(),
            LocalDate.parse(texto(tarifa, "DatInicioVigencia")),
            agente
        );
    }

    private boolean ehTarifaResidencialPadrao(
        JsonNode registro,
        LocalDate hoje,
        TipoImovel tipoImovel
    ) {
        LocalDate inicio = data(registro, "DatInicioVigencia");
        LocalDate fim = data(registro, "DatFimVigencia");
        if (inicio == null || inicio.isAfter(hoje) || (fim != null && fim.isBefore(hoje))) {
            return false;
        }
        return "Convencional".equalsIgnoreCase(texto(registro, "DscModalidadeTarifaria"))
            && classeTarifaria(tipoImovel).equals(normalizarTexto(texto(registro, "DscClasse")))
            && "NAO SE APLICA".equals(normalizarTexto(texto(registro, "DscDetalhe")))
            && "NAO SE APLICA".equals(normalizarTexto(texto(registro, "NomPostoTarifario")))
            && subclassePadrao(texto(registro, "DscSubClasse"), tipoImovel);
    }

    private boolean subclassePadrao(String subclasse, TipoImovel tipoImovel) {
        String normalizada = normalizarTexto(subclasse);
        if (normalizada.contains("BAIXA RENDA")
            || normalizada.contains("TARIFA SOCIAL")
            || normalizada.contains("COOPERATIVA")
            || normalizada.contains("SCEE")) {
            return false;
        }
        return switch (tipoImovel) {
            case RESIDENCIAL -> "RESIDENCIAL".equals(normalizada) || "NAO SE APLICA".equals(normalizada);
            case COMERCIAL -> "NAO SE APLICA".equals(normalizada)
                || normalizada.contains("COMERCIAL");
            case RURAL -> "NAO SE APLICA".equals(normalizada);
        };
    }

    private String classeTarifaria(TipoImovel tipoImovel) {
        return switch (tipoImovel) {
            case RESIDENCIAL -> "RESIDENCIAL";
            case COMERCIAL -> "NAO SE APLICA";
            case RURAL -> "RURAL";
        };
    }

    private String subgrupo(TipoImovel tipoImovel) {
        return switch (tipoImovel) {
            case RESIDENCIAL -> "B1";
            case RURAL -> "B2";
            case COMERCIAL -> "B3";
        };
    }

    private String normalizarAgente(String distribuidora) {
        String agente = normalizarTexto(distribuidora).replaceAll("[^A-Z0-9]", "");
        Map<String, String> aliases = new HashMap<>();
        aliases.put("CEMIG", "CEMIG-D");
        aliases.put("CEMIGD", "CEMIG-D");
        aliases.put("COPEL", "COPEL-DIS");
        aliases.put("CPFLPAULISTA", "CPFL-PAULISTA");
        aliases.put("CPFLPIRATININGA", "CPFL-PIRATINING");
        aliases.put("LIGHT", "LIGHT SESA");
        if (aliases.containsKey(agente)) {
            return aliases.get(agente);
        }
        String sigla = distribuidora.trim().toUpperCase(Locale.ROOT);
        if (sigla.matches("[A-Z0-9][A-Z0-9 .-]{0,99}")) {
            return sigla;
        }
        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "Informe a sigla ANEEL da distribuidora ou uma sigla conhecida."
        );
    }

    private String normalizarTexto(String texto) {
        if (texto == null) {
            return "";
        }
        return Normalizer.normalize(texto, Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "")
            .trim()
            .toUpperCase(Locale.ROOT);
    }

    private String texto(JsonNode registro, String campo) {
        JsonNode valor = registro.get(campo);
        return valor == null || valor.isNull() ? "" : valor.asText().trim();
    }

    private LocalDate data(JsonNode registro, String campo) {
        String valor = texto(registro, campo);
        return valor.isBlank() || "null".equalsIgnoreCase(valor) ? null : LocalDate.parse(valor);
    }

    private BigDecimal decimalBr(JsonNode registro, String campo) {
        String valor = texto(registro, campo);
        if (valor.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "A ANEEL retornou a tarifa sem o campo " + campo + "."
            );
        }
        String normalizado = valor.contains(",")
            ? valor.replace(".", "").replace(',', '.')
            : valor;
        return new BigDecimal(normalizado);
    }

    public record TarifaEncontrada(double valorKwh, LocalDate dataReferencia, String distribuidora) {
    }
}
