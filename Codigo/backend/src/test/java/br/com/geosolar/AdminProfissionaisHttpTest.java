package br.com.geosolar;

import java.util.List;

import br.com.geosolar.config.SecurityConfig;
import br.com.geosolar.config.CorsConfig;
import br.com.geosolar.config.WebConfig;
import br.com.geosolar.controller.AdminProfissionaisController;
import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import com.mongodb.client.MongoClient;
import com.mongodb.client.result.UpdateResult;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.convert.MappingMongoConverter;
import org.springframework.data.mongodb.core.convert.NoOpDbRefResolver;
import org.springframework.data.mongodb.core.convert.QueryMapper;
import org.springframework.data.mongodb.core.convert.UpdateMapper;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.mockito.ArgumentCaptor;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminProfissionaisController.class,
    properties = "app.frontend-url=https://geosolar-teste.vercel.app/",
    excludeFilters = @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = WebConfig.class))
@Import({SecurityConfig.class, CorsConfig.class})
class AdminProfissionaisHttpTest {
    @Autowired MockMvc mvc;
    @MockitoBean MongoTemplate mongo;
    @MockitoBean MongoClient mongoClient;

    @Test
    void apenasAdminAcessaEAlteracoesExigemCsrf() throws Exception {
        mvc.perform(get("/api/admin/profissionais")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/profissionais").with(user("usuario").roles("CONSUMIDOR")))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/profissionais").with(user("empresa").roles("PROFISSIONAL")))
            .andExpect(status().isForbidden());
        mvc.perform(patch("/api/admin/profissionais/1").with(user("admin").roles("ADMIN"))
            .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(patch("/api/admin/profissionais/1").with(user("usuario").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isForbidden());
        verifyNoInteractions(mongo);
    }

    @Test
    void navegadorPodeEnviarDecisaoDeOrigemPermitida() throws Exception {
        mvc.perform(options("/api/admin/profissionais/1")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "PATCH")
                .header("Access-Control-Request-Headers", "content-type,x-csrf-token"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
            .andExpect(header().string("Access-Control-Allow-Credentials", "true"))
            .andExpect(header().string("Access-Control-Allow-Methods", org.hamcrest.Matchers.containsString("PATCH")));
        mvc.perform(options("/api/admin/profissionais/1")
                .header("Origin", "https://geosolar-teste.vercel.app")
                .header("Access-Control-Request-Method", "PATCH")
                .header("Access-Control-Request-Headers", "content-type,x-csrf-token"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "https://geosolar-teste.vercel.app"))
            .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
        mvc.perform(options("/api/admin/profissionais/1")
                .header("Origin", "https://origem-nao-autorizada.example")
                .header("Access-Control-Request-Method", "PATCH")
                .header("Access-Control-Request-Headers", "content-type,x-csrf-token"))
            .andExpect(status().isForbidden());

        when(mongo.updateFirst(any(Query.class), any(Update.class), eq(Usuario.class)))
            .thenReturn(UpdateResult.acknowledged(1, 1L, null));
        mvc.perform(patch("/api/admin/profissionais/1").with(user("admin").roles("ADMIN")).with(csrf())
                .header("Origin", "https://geosolar-teste.vercel.app")
                .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isNoContent())
            .andExpect(header().string("Access-Control-Allow-Origin", "https://geosolar-teste.vercel.app"));
    }

    @Test
    void naoAceitaOrigemCoringaOuUrlComCaminho() {
        var cors = new CorsConfig();
        assertThrows(IllegalArgumentException.class, () -> cors.corsConfigurationSource("*"));
        assertThrows(IllegalArgumentException.class, () -> cors.corsConfigurationSource("https://site.example/perfil"));
    }

    @Test
    void listaSomenteDadosDeAvaliacaoSemSenha() throws Exception {
        Usuario usuario = new Usuario();
        usuario.setId("prof-1");
        usuario.setNome("Profissional");
        usuario.setSenhaHash("hash-nao-publico");
        usuario.setProfissional(new DadosProfissional());
        when(mongo.find(any(Query.class), eq(Usuario.class))).thenReturn(List.of(usuario));
        mvc.perform(get("/api/admin/profissionais").with(user("admin").roles("ADMIN")))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("prof-1"))
            .andExpect(jsonPath("$[0].profissional.status_aprovacao").value("PENDENTE"))
            .andExpect(jsonPath("$[0].senha_hash").doesNotExist());
        verify(mongo).find(argThat(q -> "PROFISSIONAL".equals(q.getQueryObject().get("tipoUsuario"))
            && "PENDENTE".equals(q.getQueryObject().get("profissional.statusAprovacao"))), eq(Usuario.class));
    }

    @Test
    void rejeicaoExigeMotivoEDecisaoSoAlteraPendentes() throws Exception {
        var admin = user("admin").roles("ADMIN");
        for (String corpo : List.of("{\"status\":\"REJEITADO\"}", "{\"status\":\"REJEITADO\",\"motivo\":\"  \"}",
                "{\"status\":\"PENDENTE\"}", "{\"status\":\"REJEITADO\",\"motivo\":\"" + "x".repeat(501) + "\"}")) {
            mvc.perform(patch("/api/admin/profissionais/1").with(admin).with(csrf())
                .contentType("application/json").content(corpo)).andExpect(status().isBadRequest());
        }
        verifyNoInteractions(mongo);
        when(mongo.updateFirst(any(Query.class), any(Update.class), eq(Usuario.class)))
            .thenReturn(UpdateResult.acknowledged(1, 1L, null))
            .thenReturn(UpdateResult.acknowledged(0, 0L, null));
        mvc.perform(patch("/api/admin/profissionais/1").with(admin).with(csrf())
            .contentType("application/json").content("{\"status\":\"REJEITADO\",\"motivo\":\"  Dados incompletos  \"}"))
            .andExpect(status().isNoContent());
        verify(mongo).updateFirst(
            argThat(q -> "PENDENTE".equals(q.getQueryObject().get("profissional.statusAprovacao"))),
            argThat(u -> "Dados incompletos".equals(((org.bson.Document) u.getUpdateObject().get("$set"))
                .get("profissional.motivoRejeicao"))), eq(Usuario.class));
        mvc.perform(patch("/api/admin/profissionais/1").with(admin).with(csrf())
            .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isConflict());
    }

    @Test
    void camposDaDecisaoSaoMapeadosParaONomeNoMongo() throws Exception {
        when(mongo.updateFirst(any(Query.class), any(Update.class), eq(Usuario.class)))
            .thenReturn(UpdateResult.acknowledged(1, 1L, null));
        new AdminProfissionaisController(mongo).decidir("prof-1",
            new AdminProfissionaisController.Decisao("REJEITADO", "Dados incompletos"));
        var consulta = ArgumentCaptor.forClass(Query.class);
        var alteracao = ArgumentCaptor.forClass(Update.class);
        verify(mongo).updateFirst(consulta.capture(), alteracao.capture(), eq(Usuario.class));

        var context = new MongoMappingContext();
        context.afterPropertiesSet();
        var converter = new MappingMongoConverter(NoOpDbRefResolver.INSTANCE, context);
        converter.afterPropertiesSet();
        var entity = context.getRequiredPersistentEntity(Usuario.class);
        var filtro = new QueryMapper(converter).getMappedObject(consulta.getValue().getQueryObject(), entity);
        var update = new UpdateMapper(converter).getMappedObject(alteracao.getValue().getUpdateObject(), entity)
            .get("$set", org.bson.Document.class);
        assertEquals("PROFISSIONAL", filtro.get("tipo_usuario"));
        assertEquals("PENDENTE", filtro.get("profissional.status_aprovacao"));
        assertEquals("REJEITADO", update.get("profissional.status_aprovacao"));
        assertEquals("Dados incompletos", update.get("profissional.motivo_rejeicao"));
    }
}
