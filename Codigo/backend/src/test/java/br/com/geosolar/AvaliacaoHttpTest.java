package br.com.geosolar;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import br.com.geosolar.model.Avaliacao;
import br.com.geosolar.model.AutorAvaliacao;
import br.com.geosolar.model.Profissional;
import br.com.geosolar.repository.AvaliacaoRepository;
import br.com.geosolar.repository.AutorAvaliacaoRepository;
import br.com.geosolar.repository.ProfissionalRepository;
import br.com.geosolar.service.AvaliacaoIndice;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

@SpringBootTest
@AutoConfigureMockMvc
class AvaliacaoHttpTest {

    @Autowired MockMvc mvc;
    @MockitoBean AvaliacaoRepository avaliacoes;
    @MockitoBean AutorAvaliacaoRepository autores;
    @MockitoBean ProfissionalRepository profissionais;
    @MockitoBean AvaliacaoIndice indice;

    private static final String URL = "/api/profissionais/p/avaliacoes";
    private final Map<String, Avaliacao> registros = new LinkedHashMap<>();

    @BeforeEach
    void configurar() {
        when(profissionais.findByIdAndTipoUsuario("p", "PROFISSIONAL"))
            .thenReturn(Optional.of(
                new Profissional(
                    "p",
                    "PROFISSIONAL",
                    "Profissional de teste",
                    null,
                    null,
                    null,
                    null,
                    List.of(),
                    null,
                    List.of(),
                    "Descrição de teste"
                )
            ));
        when(autores.findById(anyString())).thenAnswer(i -> Optional.of(new AutorAvaliacao(i.getArgument(0), "Consumidor")));
        when(avaliacoes.buscarPorProfissional("p")).thenAnswer(i -> List.copyOf(registros.values()));
        when(avaliacoes.buscarPorProfissionalEUsuario(anyString(), anyString()))
            .thenAnswer(i -> registros.values().stream().filter(a -> a.profissional_id().equals(i.getArgument(0)) && a.usuario_id().equals(i.getArgument(1))).findFirst());
        when(avaliacoes.findById(anyString())).thenAnswer(i -> Optional.ofNullable(registros.get(i.getArgument(0))));
        when(avaliacoes.save(any())).thenAnswer(i -> {
            Avaliacao a = i.getArgument(0);
            Avaliacao salva = new Avaliacao(a.id() == null ? UUID.randomUUID().toString() : a.id(), a.profissional_id(), a.usuario_id(), a.nota(), a.comentario(), a.data_criacao(), Instant.now());
            registros.put(salva.id(), salva);
            return salva;
        });
        doAnswer(i -> { registros.remove(((Avaliacao) i.getArgument(0)).id()); return null; }).when(avaliacoes).delete(any(Avaliacao.class));
    }

    @Test
    void cicloCompletoDeAvaliacaoComAutoriaEMedia() throws Exception {
        mvc.perform(post(URL).with(user("autor").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":5,\"comentario\":\"Excelente\",\"usuario_id\":\"falso\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.usuario_id").value("autor"));
        String id = registros.keySet().iterator().next();
        mvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.media").value(5.0))
            .andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.avaliacoes[0].nome_usuario").value("Consumidor"));
        mvc.perform(post(URL).with(user("autor").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":4,\"comentario\":\"Duplicada\"}"))
            .andExpect(status().isConflict());
        mvc.perform(put(URL + "/" + id).with(user("terceiro").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":1,\"comentario\":\"Indevida\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(delete(URL + "/" + id).with(user("terceiro").roles("CONSUMIDOR")).with(csrf()))
            .andExpect(status().isForbidden());
        mvc.perform(put(URL + "/" + id).with(user("autor").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":3,\"comentario\":\"Atualizada\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.nota").value(3));
        mvc.perform(get(URL)).andExpect(jsonPath("$.media").value(3.0));
        mvc.perform(delete(URL + "/" + id).with(user("autor").roles("CONSUMIDOR")).with(csrf()))
            .andExpect(status().isNoContent());
        mvc.perform(get(URL)).andExpect(jsonPath("$.total").value(0));
        mvc.perform(post(URL).with(user("autor").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":4,\"comentario\":\"Nova avaliação\"}"))
            .andExpect(status().isCreated());
        verify(indice, times(3)).garantirUnicidade();
    }

    @Test
    void sessaoECsrfNaoConcedemLogin() throws Exception {
        mvc.perform(get(URL + "/sessao")).andExpect(status().isUnauthorized());
        mvc.perform(get(URL + "/sessao").with(user("empresa").roles("PROFISSIONAL")))
            .andExpect(status().isForbidden());
        mvc.perform(get(URL + "/sessao").with(user("autor").roles("CONSUMIDOR")))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.usuario.id").value("autor"))
            .andExpect(jsonPath("$.csrf.headerName").value("X-CSRF-TOKEN"))
            .andExpect(jsonPath("$.csrf.token").isNotEmpty());
        mvc.perform(post(URL).with(csrf()).contentType("application/json").content("{\"nota\":5,\"comentario\":\"Teste\"}"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post(URL).with(user("autor").roles("CONSUMIDOR"))
            .contentType("application/json").content("{\"nota\":5,\"comentario\":\"Teste\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(post(URL).with(user("empresa").roles("PROFISSIONAL")).with(csrf())
            .contentType("application/json").content("{\"nota\":5,\"comentario\":\"Teste\"}"))
            .andExpect(status().isForbidden());
        verify(avaliacoes, never()).save(any());
    }

    @Test
    void falhaNoIndiceImpedePublicacao() throws Exception {
        doThrow(new org.springframework.dao.DataIntegrityViolationException("conflito"))
            .when(indice).garantirUnicidade();
        mvc.perform(post(URL).with(user("autor").roles("CONSUMIDOR")).with(csrf())
            .contentType("application/json").content("{\"nota\":5,\"comentario\":\"Teste\"}"))
            .andExpect(status().isServiceUnavailable());
        verify(avaliacoes, never()).save(any());
    }
}
