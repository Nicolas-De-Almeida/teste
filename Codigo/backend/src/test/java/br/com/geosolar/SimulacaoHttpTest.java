package br.com.geosolar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import br.com.geosolar.config.SecurityConfig;
import br.com.geosolar.config.WebConfig;
import br.com.geosolar.controller.SimulacaoController;
import br.com.geosolar.model.Resultado;
import br.com.geosolar.model.ResultadoFinal;
import br.com.geosolar.model.Simulacao;
import br.com.geosolar.repository.ResultadoRepository;
import br.com.geosolar.repository.SimulacaoRepository;
import br.com.geosolar.service.SimulacaoViabilidadeService;
import com.mongodb.client.MongoClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = SimulacaoController.class,
    excludeFilters = @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = WebConfig.class))
@Import(SecurityConfig.class)
class SimulacaoHttpTest {
    @Autowired MockMvc mvc;
    @MockitoBean SimulacaoRepository simulacoes;
    @MockitoBean ResultadoRepository resultados;
    @MockitoBean SimulacaoViabilidadeService viabilidade;
    @MockitoBean MongoClient mongoClient;

    private static final String DADOS = """
        {"cep":"30140-071","rua":"Rua teste","numero":"10","bairro":"Centro",
         "cidade":"Belo Horizonte","uf":"MG","tipo_imovel":"Residencial",
         "valor_conta":250,"consumo_kwh":200,"concessionaria":"CEMIG",
         "area":40,"sombras":"Nenhuma sombra","tipo_telhado":"Cobertura Plana (Laje)"}
        """;

    @BeforeEach
    void preparar() {
        when(viabilidade.calcular(any(), anyString())).thenAnswer(chamada -> {
            Resultado resultado = new Resultado();
            resultado.setSimulacaoId(chamada.getArgument(1));
            resultado.setDataSimulacao(LocalDate.of(2026, 1, 1));
            resultado.setResultadoFinal(new ResultadoFinal(2.2, 4, null, 15.0,
                new ArrayList<>(List.of(100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100)),
                1200.0, 1200.0, 100.0, 9000.0, 90));
            return resultado;
        });
    }

    private String campo(String json, String nome) {
        Matcher matcher = Pattern.compile("\"" + nome + "\":\"([^\"]+)\"").matcher(json);
        assertTrue(matcher.find(), json);
        return matcher.group(1);
    }

    @Test
    void previaNaoGravaESalvamentoExigeLoginECsrf() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(csrf())
            .contentType("application/json").content(DADOS))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = campo(resposta, "id");
        String resultadoId = campo(resposta, "resultadoId");
        verifyNoInteractions(simulacoes, resultados);

        mvc.perform(get("/api/resultados/" + resultadoId).session(sessao)).andExpect(status().isOk());
        mvc.perform(get("/api/simulacoes/" + id)).andExpect(status().isNotFound());
        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(csrf()))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(user("alice")))
            .andExpect(status().isForbidden());
        verifyNoInteractions(simulacoes, resultados);

        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(user("alice")).with(csrf()))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.resultadoId").value(resultadoId));
        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(user("alice")).with(csrf()))
            .andExpect(status().isOk());
        verify(simulacoes, times(1)).insert(argThat((Simulacao s) -> s.id().equals(id)));
        verify(resultados, times(1)).insert(argThat((Resultado r) ->
            r.getId().equals(resultadoId) && r.getSimulacaoId().equals(id) && r.getUsuarioId().equals("alice")));
        mvc.perform(get("/api/resultados/" + resultadoId).session(sessao).with(user("outro")))
            .andExpect(status().isNotFound());
        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(user("outro")).with(csrf()))
            .andExpect(status().isNotFound());
    }

    @Test
    void historicoConsultaApenasOUsuarioAutenticado() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(csrf())
            .contentType("application/json").content(DADOS)).andReturn().getResponse().getContentAsString();
        String id = campo(resposta, "id");
        mvc.perform(post("/api/simulacoes/" + id + "/salvar").session(sessao).with(user("alice")).with(csrf()))
            .andExpect(status().isCreated());
        var resultado = org.mockito.ArgumentCaptor.forClass(Resultado.class);
        var simulacao = org.mockito.ArgumentCaptor.forClass(Simulacao.class);
        verify(resultados).insert(resultado.capture());
        verify(simulacoes).insert(simulacao.capture());
        when(resultados.findByUsuarioId("alice")).thenReturn(List.of(resultado.getValue()));
        when(simulacoes.findById(id)).thenReturn(Optional.of(simulacao.getValue()));
        when(resultados.findBySimulacaoIdAndUsuarioId(id, "alice")).thenReturn(Optional.of(resultado.getValue()));
        mvc.perform(get("/api/usuarios/me/simulacoes")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/usuarios/me/simulacoes").with(user("alice")))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].resultadoId").value(resultado.getValue().getId()))
            .andExpect(jsonPath("$[0].localizacao").value("Belo Horizonte - MG"));
        mvc.perform(get("/api/usuarios/me/simulacoes/" + id).with(user("outro")))
            .andExpect(status().isNotFound());
        mvc.perform(get("/api/usuarios/me/simulacoes/" + id).with(user("alice")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.consumoKwh").value(200));
        when(resultados.findByIdAndUsuarioId(resultado.getValue().getId(), "alice"))
            .thenReturn(Optional.of(resultado.getValue()));
        mvc.perform(get("/api/resultados/" + resultado.getValue().getId()).with(user("alice")))
            .andExpect(status().isOk());
        mvc.perform(get("/api/resultados/" + resultado.getValue().getId()).with(user("outro")))
            .andExpect(status().isNotFound());
        mvc.perform(get("/api/simulacoes/" + id).with(user("alice"))).andExpect(status().isOk());
        mvc.perform(get("/api/simulacoes/" + id).with(user("outro"))).andExpect(status().isNotFound());
        mvc.perform(get("/api/resultados")).andExpect(status().isUnauthorized());
    }

    @Test
    void previaAutenticadaNaoGravaELimiteExpiraAMaisAntiga() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String primeira = null;
        for (int i = 0; i < 21; i++) {
            String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(user("alice")).with(csrf())
                .contentType("application/json").content(DADOS))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            if (i == 0) primeira = campo(resposta, "resultadoId");
        }
        verifyNoInteractions(simulacoes, resultados);
        mvc.perform(get("/api/resultados/" + primeira).session(sessao)).andExpect(status().isNotFound());
    }

    @Test
    void falhaAoGravarResultadoDesfazSimulacaoEPermiteTentarNovamente() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(csrf())
            .contentType("application/json").content(DADOS)).andReturn().getResponse().getContentAsString();
        String id = campo(resposta, "id");
        String resultadoId = campo(resposta, "resultadoId");
        when(resultados.insert(any(Resultado.class))).thenThrow(new IllegalStateException("falha"));
        assertThrows(Exception.class, () -> mvc.perform(post("/api/simulacoes/" + id + "/salvar")
            .session(sessao).with(user("alice")).with(csrf())));
        verify(resultados).deleteByIdAndUsuarioId(resultadoId, "alice");
        verify(simulacoes).deleteById(id);
        mvc.perform(get("/api/resultados/" + resultadoId).session(sessao))
            .andExpect(status().isOk()).andExpect(jsonPath("$.usuarioId").doesNotExist());
    }

    @Test
    void falhaAoGravarSimulacaoNaoGravaResultado() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(csrf())
            .contentType("application/json").content(DADOS)).andReturn().getResponse().getContentAsString();
        String id = campo(resposta, "id");
        when(simulacoes.insert(any(Simulacao.class))).thenThrow(new IllegalStateException("falha"));
        assertThrows(Exception.class, () -> mvc.perform(post("/api/simulacoes/" + id + "/salvar")
            .session(sessao).with(user("alice")).with(csrf())));
        verify(simulacoes).deleteById(id);
        verifyNoInteractions(resultados);
    }

    @Test
    void falhaNaCompensacaoNaoRetornaSucesso() throws Exception {
        MockHttpSession sessao = new MockHttpSession();
        String resposta = mvc.perform(post("/api/simulacoes").session(sessao).with(csrf())
            .contentType("application/json").content(DADOS)).andReturn().getResponse().getContentAsString();
        String id = campo(resposta, "id");
        when(resultados.insert(any(Resultado.class))).thenThrow(new IllegalStateException("falha ao gravar"));
        when(resultados.deleteByIdAndUsuarioId(anyString(), anyString())).thenThrow(new IllegalStateException("falha ao desfazer"));
        assertThrows(Exception.class, () -> mvc.perform(post("/api/simulacoes/" + id + "/salvar")
            .session(sessao).with(user("alice")).with(csrf())));
        verify(simulacoes, never()).deleteById(id);
    }
}
