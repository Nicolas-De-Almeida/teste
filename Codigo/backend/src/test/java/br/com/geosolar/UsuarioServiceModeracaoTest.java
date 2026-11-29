package br.com.geosolar;

import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import br.com.geosolar.repository.UsuarioRepository;
import br.com.geosolar.service.ArquivoService;
import br.com.geosolar.service.EmailService;
import br.com.geosolar.service.TokenService;
import br.com.geosolar.service.UsuarioService;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class UsuarioServiceModeracaoTest {
    private final UsuarioRepository repository = mock(UsuarioRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final TokenService tokens = mock(TokenService.class);
    private final EmailService email = mock(EmailService.class);
    private final ArquivoService arquivos = mock(ArquivoService.class);
    private final MongoTemplate mongo = mock(MongoTemplate.class);
    private final UsuarioService service = new UsuarioService(repository, encoder, tokens, email, arquivos, mongo, "http://localhost", Runnable::run);
    private Usuario anterior;
    private Usuario avaliado;

    @BeforeEach
    void preparar() {
        anterior = new Usuario();
        anterior.setId("prof-1");
        anterior.setTipoUsuario("PROFISSIONAL");
        anterior.setProfissional(new DadosProfissional());
        avaliado = new Usuario();
        avaliado.setId("prof-1");
        avaliado.setProfissional(new DadosProfissional());
        avaliado.getProfissional().setStatusAprovacao("REJEITADO");
        avaliado.getProfissional().setMotivoRejeicao("Dados incompletos");
        when(repository.findById("prof-1")).thenReturn(Optional.of(anterior));
        when(mongo.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(Usuario.class)))
            .thenReturn(avaliado);
    }

    private Document camposAtualizados() {
        ArgumentCaptor<Update> captor = ArgumentCaptor.forClass(Update.class);
        verify(mongo).findAndModify(any(Query.class), captor.capture(), any(FindAndModifyOptions.class), eq(Usuario.class));
        Document campos = captor.getValue().getUpdateObject().get("$set", Document.class);
        assertFalse(campos.containsKey("profissional"));
        assertFalse(campos.containsKey("profissional.statusAprovacao"));
        assertFalse(campos.containsKey("profissional.motivoRejeicao"));
        verify(repository, never()).save(any(Usuario.class));
        return campos;
    }

    @Test
    void edicaoNaoSobrescreveDecisaoConcorrente() {
        Usuario novos = new Usuario();
        novos.setNome("Novo nome");
        novos.setProfissional(new DadosProfissional());
        novos.getProfissional().setStatusAprovacao("APROVADO");
        novos.getProfissional().setMotivoRejeicao("alterado");
        novos.getProfissional().setNomePublico("Novo perfil");
        Usuario resultado = service.atualizar("prof-1", novos);
        assertEquals("Novo perfil", camposAtualizados().get("profissional.nomePublico"));
        assertEquals("REJEITADO", resultado.getProfissional().getStatusAprovacao());
        assertEquals("Dados incompletos", resultado.getProfissional().getMotivoRejeicao());
    }

    @Test
    void fotosNaoSobrescrevemDecisaoConcorrente() {
        var foto = new MockMultipartFile("foto", "foto.png", "image/png", new byte[] {1});
        when(arquivos.salvar(foto)).thenReturn("/uploads/foto.png");
        assertSame(avaliado, service.atualizarFotos("prof-1", foto, null));
        assertEquals("/uploads/foto.png", camposAtualizados().get("profissional.fotoPerfilUrl"));
    }

    @Test
    void confirmarEmailNaoSobrescreveDecisao() {
        when(tokens.consumir("token", TokenService.CONFIRMAR_EMAIL)).thenReturn("prof-1");
        service.confirmarEmail("token");
        assertEquals(true, camposAtualizados().get("emailVerificado"));
    }

    @Test
    void redefinirSenhaNaoSobrescreveDecisao() {
        when(tokens.consumir("token", TokenService.REDEFINIR_SENHA)).thenReturn("prof-1");
        when(encoder.encode("novasenha")).thenReturn("hash");
        service.redefinirSenha("token", "novasenha");
        assertEquals("hash", camposAtualizados().get("senhaHash"));
    }

    @Test
    void linkDeEmailNaoDuplicaBarraNaUrlDoFrontend() {
        var serviceComBarra = new UsuarioService(repository, encoder, tokens, email, arquivos, mongo, "https://site.example/", Runnable::run);
        anterior.setEmail("pessoa@example.invalid");
        anterior.setNome("Pessoa");
        when(tokens.criar("prof-1", TokenService.CONFIRMAR_EMAIL, 24)).thenReturn("token");
        serviceComBarra.enviarEmailConfirmacao(anterior);
        verify(email).enviarComBotao(eq("pessoa@example.invalid"), anyString(), eq("Pessoa"),
            anyString(), anyString(), anyString(), eq("https://site.example/confirmar-email?token=token"), anyString());
    }
}
