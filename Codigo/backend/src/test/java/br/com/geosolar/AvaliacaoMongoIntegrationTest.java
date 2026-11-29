package br.com.geosolar;

import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.mongodb.ConnectionString;
import org.bson.Document;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import br.com.geosolar.model.Avaliacao;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named = "MONGODB_TEST_URI", matches = ".+")
class AvaliacaoMongoIntegrationTest {

    private static final String BANCO = "geosolar_avaliacoes_test_" + UUID.randomUUID().toString().replace("-", "");
    private static final String URL = "/api/profissionais/empresa-teste/avaliacoes";

    @Autowired MockMvc mvc;
    @Autowired MongoTemplate mongo;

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
        assertTrue(BANCO.startsWith("geosolar_avaliacoes_test_"));
        mongo.getDb().drop();
    }

    @Test
    void validarHttpCsrfPersistenciaEIndiceUnicoReais() throws Exception {
        mongo.insert(new Document("_id", "empresa-teste")
            .append("tipo_usuario", "PROFISSIONAL").append("nome_publico", "Empresa de teste")
            .append("descricao", "Descrição pública de teste").append("email", "empresa@example.invalid")
            .append("telefone", "31000000000").append("cidade_uf", "Belo Horizonte - MG")
            .append("regiao_atendimento", "Região metropolitana")
            .append("servicos", java.util.List.of("Instalação", "Manutenção"))
            .append("foto_perfil_url", "/images/perfil.jpg")
            .append("imagens_servicos", java.util.List.of("/images/trabalho.jpg")), "usuarios");
        mongo.insert(new Document("_id", "autor-teste")
            .append("tipo_usuario", "CONSUMIDOR").append("nome", "Autor de teste"), "usuarios");

        mvc.perform(get("/api/profissionais/empresa-teste"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.nome_publico").value("Empresa de teste"))
            .andExpect(jsonPath("$.descricao").value("Descrição pública de teste"))
            .andExpect(jsonPath("$.cidade_uf").value("Belo Horizonte - MG"))
            .andExpect(jsonPath("$.email").value("empresa@example.invalid"))
            .andExpect(jsonPath("$.telefone").value("31000000000"))
            .andExpect(jsonPath("$.servicos.length()").value(2))
            .andExpect(jsonPath("$.imagens_servicos[0]").value("/images/trabalho.jpg"));
        mvc.perform(get("/api/profissionais/inexistente")).andExpect(status().isNotFound());

        var sessao = new MockHttpSession();
        var respostaSessao = mvc.perform(get(URL + "/sessao").session(sessao)
            .with(user("autor-teste").roles("CONSUMIDOR")))
            .andExpect(status().isOk()).andReturn();
        String token = JsonPath.read(respostaSessao.getResponse().getContentAsString(), "$.csrf.token");

        mvc.perform(post(URL).session(sessao).with(user("autor-teste").roles("CONSUMIDOR"))
            .header("X-CSRF-TOKEN", token).contentType("application/json")
            .content("{\"nota\":5,\"comentario\":\"Persistência real\"}"))
            .andExpect(status().isCreated());

        Avaliacao salva = mongo.findOne(Query.query(Criteria.where("usuario_id").is("autor-teste")), Avaliacao.class);
        assertNotNull(salva);
        assertEquals("Persistência real", salva.comentario());
        String id = salva.id();
        // Nova requisição pública relê o documento gravado no MongoDB.
        mvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.media").value(5.0)).andExpect(jsonPath("$.avaliacoes[0].nome_usuario").value("Autor de teste"));
        Document indice = mongo.getCollection("avaliacoes").listIndexes().into(new java.util.ArrayList<>()).stream()
            .filter(i -> "avaliacoes_profissional_usuario_unique".equals(i.getString("name"))).findFirst().orElseThrow();
        assertEquals(Boolean.TRUE, indice.getBoolean("unique"));
        assertEquals(new Document("profissional_id", 1).append("usuario_id", 1), indice.get("key"));
        assertThrows(org.springframework.dao.DuplicateKeyException.class, () -> mongo.insert(
            new Avaliacao(null, "empresa-teste", "autor-teste", 1, "Duplicada direta", salva.data_criacao(), salva.data_atualizacao())));

        mvc.perform(post(URL).session(sessao).with(user("autor-teste").roles("CONSUMIDOR"))
            .header("X-CSRF-TOKEN", token).contentType("application/json").content("{\"nota\":4,\"comentario\":\"Duplicada\"}"))
            .andExpect(status().isConflict());
        mvc.perform(delete(URL + "/" + id).with(user("terceiro").roles("CONSUMIDOR")).with(csrf()))
            .andExpect(status().isForbidden());
        mvc.perform(put(URL + "/" + id).session(sessao).with(user("autor-teste").roles("CONSUMIDOR"))
            .header("X-CSRF-TOKEN", token).contentType("application/json").content("{\"nota\":3,\"comentario\":\"Editada no MongoDB\"}"))
            .andExpect(status().isOk());
        assertEquals(3, mongo.findById(id, Avaliacao.class).nota());
        mvc.perform(get(URL)).andExpect(jsonPath("$.media").value(3.0));
        mvc.perform(delete(URL + "/" + id).session(sessao).with(user("autor-teste").roles("CONSUMIDOR"))
            .header("X-CSRF-TOKEN", token)).andExpect(status().isNoContent());
        assertNull(mongo.findById(id, Avaliacao.class));
        mvc.perform(get(URL)).andExpect(jsonPath("$.total").value(0));
        mvc.perform(post(URL).session(sessao).with(user("autor-teste").roles("CONSUMIDOR"))
            .header("X-CSRF-TOKEN", token).contentType("application/json").content("{\"nota\":4,\"comentario\":\"Republicada\"}"))
            .andExpect(status().isCreated());
        assertEquals(1, mongo.count(new Query(), Avaliacao.class));
    }
}
