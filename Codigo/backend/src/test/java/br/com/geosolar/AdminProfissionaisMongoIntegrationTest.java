package br.com.geosolar;

import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import br.com.geosolar.service.UsuarioService;
import com.mongodb.ConnectionString;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named = "MONGODB_TEST_URI", matches = ".+")
class AdminProfissionaisMongoIntegrationTest {
    private static final String BANCO = "geosolar_admin_test_" + UUID.randomUUID().toString().replace("-", "");
    @Autowired MockMvc mvc;
    @Autowired MongoTemplate mongo;
    @Autowired UsuarioService usuarios;

    @DynamicPropertySource
    static void bancoIsolado(DynamicPropertyRegistry registry) {
        String uri = System.getenv("MONGODB_TEST_URI");
        var conexao = new ConnectionString(uri);
        if (conexao.getHosts().stream().anyMatch(host -> !host.startsWith("127.0.0.1:") && !host.startsWith("localhost:"))) {
            throw new IllegalArgumentException("Este teste aceita somente MongoDB temporário local.");
        }
        registry.add("spring.mongodb.uri", () -> uri);
        registry.add("spring.mongodb.database", () -> BANCO);
    }

    @AfterAll
    void limparSomenteBancoDeTeste() {
        assertEquals(BANCO, mongo.getDb().getName());
        assertTrue(BANCO.startsWith("geosolar_admin_test_"));
        mongo.getDb().drop();
    }

    @Test
    void decisoesPersistemEEdicaoPreservaResultado() throws Exception {
        Usuario profissional = new Usuario();
        profissional.setId("prof-teste");
        profissional.setTipoUsuario("PROFISSIONAL");
        profissional.setNome("Pessoa");
        profissional.setProfissional(new DadosProfissional());
        mongo.insert(profissional);
        var admin = user("admin").roles("ADMIN");

        mvc.perform(get("/api/admin/profissionais").with(admin))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("prof-teste"));
        mvc.perform(patch("/api/admin/profissionais/prof-teste").with(admin).with(csrf())
            .contentType("application/json").content("{\"status\":\"REJEITADO\",\"motivo\":\"Dados incompletos\"}"))
            .andExpect(status().isNoContent());
        mvc.perform(patch("/api/admin/profissionais/prof-teste").with(admin).with(csrf())
            .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isConflict());
        mvc.perform(get("/api/admin/profissionais").with(admin))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        Usuario edicao = new Usuario();
        edicao.setNome("Nome atualizado");
        edicao.setProfissional(new DadosProfissional());
        edicao.getProfissional().setStatusAprovacao("APROVADO");
        usuarios.atualizar("prof-teste", edicao);
        Usuario salvo = mongo.findById("prof-teste", Usuario.class);
        assertNotNull(salvo);
        assertEquals("Nome atualizado", salvo.getNome());
        assertEquals("REJEITADO", salvo.getProfissional().getStatusAprovacao());
        assertEquals("Dados incompletos", salvo.getProfissional().getMotivoRejeicao());
    }

    @Test
    void perfilAprovadoApareceNaListaQuandoTitularAtivaPublicacao() throws Exception {
        Usuario profissional = new Usuario();
        profissional.setId("aprovado-publico");
        profissional.setTipoUsuario("PROFISSIONAL");
        profissional.setNome("Pessoa");
        profissional.setProfissional(new DadosProfissional());
        profissional.getProfissional().setNomePublico("Empresa");
        profissional.setPrivacidade(new Usuario.Privacidade(false, false, false, false));
        mongo.insert(profissional);

        mvc.perform(patch("/api/admin/profissionais/aprovado-publico").with(user("admin").roles("ADMIN")).with(csrf())
            .contentType("application/json").content("{\"status\":\"APROVADO\"}"))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/profissionais/aprovado-publico")).andExpect(status().isNotFound());

        Usuario edicao = new Usuario();
        edicao.setNome("Pessoa");
        edicao.setPrivacidade(new Usuario.Privacidade(true, false, false, false));
        usuarios.atualizar("aprovado-publico", edicao);
        mvc.perform(get("/api/profissionais/aprovado-publico")).andExpect(status().isOk());
        mvc.perform(get("/api/profissionais"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value("aprovado-publico"));
    }
}
