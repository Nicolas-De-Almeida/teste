package br.com.geosolar;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import br.com.geosolar.model.TipoImovel;
import br.com.geosolar.service.AneelTariffClient;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class AneelTariffClientTest {
    private AneelTariffClient cliente(String registros) {
        String json = "{\"registros\":[" + registros + "]}";
        return new AneelTariffClient(new ObjectMapper(), new ByteArrayResource(json.getBytes(StandardCharsets.UTF_8)));
    }

    private String tarifa(String agente, String grupo, String classe, String subclasse, LocalDate inicio, LocalDate fim,
                          String tusd, String te) {
        return """
            {"SigAgente":"%s","DscSubGrupo":"%s","DscClasse":"%s","DscSubClasse":"%s",
             "DatInicioVigencia":"%s","DatFimVigencia":"%s","DscModalidadeTarifaria":"Convencional",
             "DscDetalhe":"Não se aplica","NomPostoTarifario":"Não se aplica",
             "DscUnidadeTerciaria":"MWh","VlrTUSD":"%s","VlrTE":"%s"}
            """.formatted(agente, grupo, classe, subclasse, inicio, fim, tusd, te);
    }

    @Test
    void selecionaTarifaVigenteDaDistribuidoraESubgrupoCorretos() {
        LocalDate hoje = LocalDate.now();
        var cliente = cliente(String.join(",",
            tarifa("CEMIG-D", "B1", "Residencial", "Residencial", hoje.minusDays(10), hoje.plusDays(10), "500,00", "300,00"),
            tarifa("CEMIG-D", "B1", "Residencial", "Baixa Renda", hoje.minusDays(1), hoje.plusDays(10), "1,00", "1,00"),
            tarifa("CEMIG-D", "B1", "Residencial", "Residencial", hoje.plusDays(1), hoje.plusDays(20), "1,00", "1,00"),
            tarifa("CEMIG-D", "B3", "Não se aplica", "Não se aplica", hoje.minusDays(1), hoje.plusDays(10), "1,00", "1,00"),
            tarifa("OUTRA", "B1", "Residencial", "Residencial", hoje.minusDays(1), hoje.plusDays(10), "1,00", "1,00")
        ));

        var resultado = cliente.buscar("CEMIG", TipoImovel.RESIDENCIAL);
        assertEquals(0.8, resultado.valorKwh(), 0.000001);
        assertEquals(hoje.minusDays(10), resultado.dataReferencia());
        assertEquals("CEMIG-D", resultado.distribuidora());
    }

    @Test
    void recusaTarifaExpirada() {
        LocalDate hoje = LocalDate.now();
        var cliente = cliente(tarifa("CEMIG-D", "B1", "Residencial", "Residencial",
            hoje.minusDays(20), hoje.minusDays(1), "500,00", "300,00"));

        var erro = assertThrows(ResponseStatusException.class, () -> cliente.buscar("CEMIG", TipoImovel.RESIDENCIAL));
        assertEquals(HttpStatus.UNPROCESSABLE_CONTENT, erro.getStatusCode());
        assertTrue(erro.getReason().contains("Atualize os dados da ANEEL"));
    }

    @Test
    void recusaCopiaVazia() {
        assertThrows(IllegalStateException.class, () -> cliente(""));
    }

    @Test
    void consultaCopiaOficialEmpacotada() {
        try (var contexto = new AnnotationConfigApplicationContext()) {
            contexto.registerBean(ObjectMapper.class);
            contexto.register(AneelTariffClient.class);
            contexto.refresh();
            var tarifa = contexto.getBean(AneelTariffClient.class).buscar("CEMIG", TipoImovel.RESIDENCIAL);
            assertTrue(tarifa.valorKwh() > 0);
            assertFalse(tarifa.dataReferencia().isAfter(LocalDate.now()));
        }
    }

    @Test
    void selecionaOsSubgruposComercialERural() {
        LocalDate hoje = LocalDate.now();
        var cliente = cliente(String.join(",",
            tarifa("CEMIG-D", "B3", "Não se aplica", "Não se aplica", hoje.minusDays(1), hoje.plusDays(1), "400,00", "200,00"),
            tarifa("CEMIG-D", "B2", "Rural", "Não se aplica", hoje.minusDays(1), hoje.plusDays(1), "200,00", "100,00")
        ));

        assertEquals(0.6, cliente.buscar("CEMIG", TipoImovel.COMERCIAL).valorKwh(), 0.000001);
        assertEquals(0.3, cliente.buscar("CEMIG", TipoImovel.RURAL).valorKwh(), 0.000001);
    }
}
