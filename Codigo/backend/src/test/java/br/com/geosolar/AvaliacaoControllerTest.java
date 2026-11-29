
package br.com.geosolar;

import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.springframework.http.HttpStatus;

import br.com.geosolar.controller.AvaliacaoController;
import br.com.geosolar.model.Avaliacao;
import br.com.geosolar.model.Profissional;
import br.com.geosolar.repository.AvaliacaoRepository;
import br.com.geosolar.repository.ProfissionalRepository;

class AvaliacaoControllerTest {

    private AvaliacaoRepository avaliacoes;
    private ProfissionalRepository profissionais;
    private AvaliacaoController controller;

    private final Principal autor = org.springframework.security.authentication.UsernamePasswordAuthenticationToken.authenticated(
        "usuario-1", null, List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONSUMIDOR")));
    private final Principal outroUsuario = org.springframework.security.authentication.UsernamePasswordAuthenticationToken.authenticated(
        "usuario-2", null, List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONSUMIDOR")));

    @BeforeEach
    void configurar() {
        avaliacoes = mock(AvaliacaoRepository.class);
        profissionais = mock(ProfissionalRepository.class);

        controller = new AvaliacaoController(
            avaliacoes,
            profissionais,
            mock(br.com.geosolar.repository.AutorAvaliacaoRepository.class),
            mock(br.com.geosolar.service.AvaliacaoIndice.class)
        );
    }

    private Avaliacao criarAvaliacao() {
        Instant agora = Instant.now();

        return new Avaliacao(
            "avaliacao-1",
            "prof-1",
            "usuario-1",
            5,
            "Excelente atendimento",
            agora,
            agora
        );
    }

    private void configurarProfissionalExistente() {
        when(profissionais.findByIdAndTipoUsuario(
            "prof-1",
            "PROFISSIONAL"
        )).thenReturn(Optional.of(
            new Profissional(
                "prof-1",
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
    }

    @Test
    void deveListarAvaliacoesECalcularMedia() {
        configurarProfissionalExistente();

        when(avaliacoes.buscarPorProfissional("prof-1"))
            .thenReturn(List.of(criarAvaliacao()));

        var resposta = controller.listar("prof-1");

        assertEquals(HttpStatus.OK, resposta.getStatusCode());

        var corpo = (AvaliacaoController.ResumoAvaliacoes)
            resposta.getBody();

        assertNotNull(corpo);
        assertEquals(1, corpo.total());
        assertEquals(5.0, corpo.media());
    }

    @Test
    void deveBloquearCadastroSemAutenticacao() {
        var resposta = controller.criar(
            "prof-1",
            new AvaliacaoController.DadosAvaliacao(
                5,
                "Ótimo atendimento"
            ),
            null
        );

        assertEquals(
            HttpStatus.UNAUTHORIZED,
            resposta.getStatusCode()
        );

        verify(avaliacoes, never()).save(any(Avaliacao.class));
    }

    @Test
    void deveCadastrarAvaliacaoAutenticada() {
        configurarProfissionalExistente();

        when(avaliacoes.buscarPorProfissionalEUsuario(
            "prof-1",
            "usuario-1"
        )).thenReturn(Optional.empty());

        when(avaliacoes.save(any(Avaliacao.class)))
            .thenAnswer(invocacao -> invocacao.getArgument(0));

        var resposta = controller.criar(
            "prof-1",
            new AvaliacaoController.DadosAvaliacao(
                5,
                "Excelente atendimento"
            ),
            autor
        );

        assertEquals(
            HttpStatus.CREATED,
            resposta.getStatusCode()
        );

        verify(avaliacoes).save(any(Avaliacao.class));
    }

    @Test
    void deveImpedirEdicaoPorOutroUsuario() {
        when(avaliacoes.findById("avaliacao-1"))
            .thenReturn(Optional.of(criarAvaliacao()));

        var resposta = controller.editar(
            "prof-1",
            "avaliacao-1",
            new AvaliacaoController.DadosAvaliacao(
                4,
                "Comentário atualizado"
            ),
            outroUsuario
        );

        assertEquals(
            HttpStatus.FORBIDDEN,
            resposta.getStatusCode()
        );

        verify(avaliacoes, never()).save(any(Avaliacao.class));
    }

    @Test
    void devePermitirEdicaoPeloAutor() {
        when(avaliacoes.findById("avaliacao-1"))
            .thenReturn(Optional.of(criarAvaliacao()));

        when(avaliacoes.save(any(Avaliacao.class)))
            .thenAnswer(invocacao -> invocacao.getArgument(0));

        var resposta = controller.editar(
            "prof-1",
            "avaliacao-1",
            new AvaliacaoController.DadosAvaliacao(
                4,
                "Comentário atualizado"
            ),
            autor
        );

        assertEquals(HttpStatus.OK, resposta.getStatusCode());

        verify(avaliacoes).save(any(Avaliacao.class));
    }

    @Test
    void devePermitirExclusaoPeloAutor() {
        Avaliacao avaliacao = criarAvaliacao();

        when(avaliacoes.findById("avaliacao-1"))
            .thenReturn(Optional.of(avaliacao));

        var resposta = controller.excluir(
            "prof-1",
            "avaliacao-1",
            autor
        );

        assertEquals(
            HttpStatus.NO_CONTENT,
            resposta.getStatusCode()
        );

        verify(avaliacoes).delete(avaliacao);
    }

    @Test
    void deveImpedirExclusaoPorOutroUsuario() {
        when(avaliacoes.findById("avaliacao-1"))
            .thenReturn(Optional.of(criarAvaliacao()));

        var resposta = controller.excluir(
            "prof-1",
            "avaliacao-1",
            outroUsuario
        );

        assertEquals(
            HttpStatus.FORBIDDEN,
            resposta.getStatusCode()
        );

        verify(avaliacoes, never()).delete(any(Avaliacao.class));
    }

    @Test
    void deveBloquearProfissionalMesmoAutenticado() {
        Principal profissional = org.springframework.security.authentication.UsernamePasswordAuthenticationToken.authenticated(
            "usuario-1", null, List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_PROFISSIONAL")));
        var dados = new AvaliacaoController.DadosAvaliacao(5, "Comentário");
        assertEquals(HttpStatus.FORBIDDEN, controller.criar("prof-1", dados, profissional).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, controller.editar("prof-1", "avaliacao-1", dados, profissional).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, controller.excluir("prof-1", "avaliacao-1", profissional).getStatusCode());
        verify(avaliacoes, never()).save(any());
        verify(avaliacoes, never()).delete(any(Avaliacao.class));
    }

    @Test
    void deveRejeitarDadosInvalidos() {
        configurarProfissionalExistente();
        for (var dados : List.of(
            new AvaliacaoController.DadosAvaliacao(0, "Comentário"),
            new AvaliacaoController.DadosAvaliacao(6, "Comentário"),
            new AvaliacaoController.DadosAvaliacao(null, "Comentário"),
            new AvaliacaoController.DadosAvaliacao(5, "   "),
            new AvaliacaoController.DadosAvaliacao(5, "a".repeat(1001)))) {
            assertEquals(HttpStatus.BAD_REQUEST, controller.criar("prof-1", dados, autor).getStatusCode());
            assertEquals(HttpStatus.BAD_REQUEST, controller.editar("prof-1", "avaliacao-1", dados, autor).getStatusCode());
        }
        verify(avaliacoes, never()).save(any());
    }

    @Test
    void deveRejeitarDuplicataEConcorrencia() {
        configurarProfissionalExistente();
        var dados = new AvaliacaoController.DadosAvaliacao(5, "Comentário");
        when(avaliacoes.buscarPorProfissionalEUsuario("prof-1", "usuario-1"))
            .thenReturn(Optional.of(criarAvaliacao()));
        assertEquals(HttpStatus.CONFLICT, controller.criar("prof-1", dados, autor).getStatusCode());
        verify(avaliacoes, never()).save(any());
        when(avaliacoes.buscarPorProfissionalEUsuario("prof-1", "usuario-1")).thenReturn(Optional.empty());
        when(avaliacoes.save(any())).thenThrow(new org.springframework.dao.DuplicateKeyException("duplicada"));
        assertEquals(HttpStatus.CONFLICT, controller.criar("prof-1", dados, autor).getStatusCode());
    }

    @Test
    void deveBloquearAvaliacaoDeOutroPerfilESemSessao() {
        when(avaliacoes.findById("avaliacao-1")).thenReturn(Optional.of(criarAvaliacao()));
        var dados = new AvaliacaoController.DadosAvaliacao(5, "Comentário");
        assertEquals(HttpStatus.NOT_FOUND, controller.editar("outro-perfil", "avaliacao-1", dados, autor).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, controller.excluir("outro-perfil", "avaliacao-1", autor).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, controller.editar("prof-1", "avaliacao-1", dados, null).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, controller.excluir("prof-1", "avaliacao-1", null).getStatusCode());
    }
}
