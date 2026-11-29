
package br.com.geosolar;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.springframework.http.HttpStatus;

import br.com.geosolar.controller.ProfissionalController;
import br.com.geosolar.model.Profissional;
import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import br.com.geosolar.repository.ProfissionalRepository;
import br.com.geosolar.repository.AvaliacaoRepository;

class ProfissionalControllerTest {

    @Test
    void deveRetornarPerfilDoProfissional() {
        ProfissionalRepository repository = mock(ProfissionalRepository.class);

        Profissional profissional = new Profissional(
            "prof-1",
            "PROFISSIONAL",
            "Solar Energy",
            "contato@exemplo.com",
            "31999999999",
            "Belo Horizonte - MG",
            "Região Metropolitana",
            List.of("Instalação"),
            null,
            List.of(),
            "Descrição pública"
        );

        when(repository.findByIdAndTipoUsuario("prof-1", "PROFISSIONAL"))
            .thenReturn(Optional.of(profissional));

        ProfissionalController controller =
            new ProfissionalController(repository, mock(AvaliacaoRepository.class));

        var resposta = controller.buscarPorId("prof-1");

        assertEquals(HttpStatus.OK, resposta.getStatusCode());
        assertEquals("Solar Energy", resposta.getBody().nome_publico());

        verify(repository).findByIdAndTipoUsuario(
            "prof-1",
            "PROFISSIONAL"
        );
    }

    @Test
    void deveExporEnderecoECidadeDoFormatoDoPlanejamento() {
        var repository = mock(ProfissionalRepository.class);
        var profissional = new Profissional("p", "PROFISSIONAL", "Empresa", "conta@example.invalid",
            "31000000000", null, "Região metropolitana", List.of("Instalação"), null,
            List.of(), "Descrição", "contato@example.invalid", null,
            new Profissional.Localizacao("Belo Horizonte", "MG", "Rua de referência, 100"));
        when(repository.findByIdAndTipoUsuario("p", "PROFISSIONAL"))
            .thenReturn(Optional.of(profissional));
        var perfil = new ProfissionalController(repository, mock(AvaliacaoRepository.class)).buscarPorId("p").getBody();
        assertEquals("Belo Horizonte - MG", perfil.cidade_uf());
        assertEquals("Rua de referência, 100", perfil.endereco_referencia());
        assertEquals("contato@example.invalid", perfil.email_contato());
    }

    @Test
    void deveRetornar404QuandoProfissionalNaoExiste() {
        ProfissionalRepository repository = mock(ProfissionalRepository.class);

        when(repository.findByIdAndTipoUsuario("inexistente", "PROFISSIONAL"))
            .thenReturn(Optional.empty());

        ProfissionalController controller =
            new ProfissionalController(repository, mock(AvaliacaoRepository.class));

        var resposta = controller.buscarPorId("inexistente");

        assertEquals(HttpStatus.NOT_FOUND, resposta.getStatusCode());
    }

    @Test
    void listagemPublicaIncluiContatoEDescricaoDoProfissional() {
        var repository = mock(ProfissionalRepository.class);
        var avaliacoes = mock(AvaliacaoRepository.class);
        var profissional = new Profissional("p1", "PROFISSIONAL", "Solar BH", "conta@example.invalid",
            "31999999999", "Belo Horizonte - MG", "BH", List.of("Instalação"), null,
            List.of(), "Projetos e manutenção de energia solar");

        when(repository.buscarPublicados()).thenReturn(List.of(profissional));
        when(avaliacoes.buscarPorProfissional("p1")).thenReturn(List.of());

        var itens = new ProfissionalController(repository, avaliacoes).listar();
        assertEquals(1, itens.size());
        assertEquals("Solar BH", itens.get(0).nome_publico());
        assertEquals("31999999999", itens.get(0).telefone());
        assertEquals("Projetos e manutenção de energia solar", itens.get(0).descricao());
        assertEquals("Publicação liberada", itens.get(0).status_publicacao());
    }

    @Test
    void listaAprovadoPublicoSemExporPerfisPrivadosOuPendentes() {
        var repository = mock(ProfissionalRepository.class);
        var avaliacoes = mock(AvaliacaoRepository.class);
        var aprovado = new DadosProfissional();
        aprovado.setNomePublico("Empresa aprovada");
        aprovado.setStatusAprovacao("APROVADO");
        var pendente = new DadosProfissional();
        pendente.setNomePublico("Empresa pendente");
        var publico = new Usuario.Privacidade(true, false, false, false);
        var privado = new Usuario.Privacidade(false, false, false, false);
        var publicado = new Profissional("publico", "PROFISSIONAL", null, null, null, null, null,
            null, null, null, null, null, null, null, aprovado, publico);
        var oculto = new Profissional("privado", "PROFISSIONAL", null, null, null, null, null,
            null, null, null, null, null, null, null, aprovado, privado);
        var aguardando = new Profissional("pendente", "PROFISSIONAL", null, null, null, null, null,
            null, null, null, null, null, null, null, pendente, publico);
        when(repository.buscarPublicados()).thenReturn(List.of(publicado, oculto, aguardando));
        when(avaliacoes.buscarPorProfissional("publico")).thenReturn(List.of());

        var itens = new ProfissionalController(repository, avaliacoes).listar();
        assertEquals(1, itens.size());
        assertEquals("publico", itens.get(0).id());
        assertEquals("Empresa aprovada", itens.get(0).nome_publico());
    }

}
