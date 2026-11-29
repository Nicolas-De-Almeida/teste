package br.com.geosolar;

import br.com.geosolar.config.CadastroEmailConfig;
import br.com.geosolar.model.Usuario;
import br.com.geosolar.repository.UsuarioRepository;
import br.com.geosolar.service.ArquivoService;
import br.com.geosolar.service.EmailService;
import br.com.geosolar.service.TokenService;
import br.com.geosolar.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CadastroEmailTest {
    private final UsuarioRepository repository = mock(UsuarioRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final TokenService tokens = mock(TokenService.class);
    private final EmailService email = mock(EmailService.class);
    private final ArquivoService arquivos = mock(ArquivoService.class);
    private final MongoTemplate mongo = mock(MongoTemplate.class);

    private Usuario usuario() {
        Usuario usuario = new Usuario();
        usuario.setId("usuario-teste");
        usuario.setTipoUsuario("CONSUMIDOR");
        usuario.setNome("Pessoa Teste");
        usuario.setEmail("pessoa@example.invalid");
        usuario.setSenhaHash("senhateste");
        when(repository.save(any(Usuario.class))).thenAnswer(chamada -> chamada.getArgument(0));
        when(encoder.encode(anyString())).thenReturn("hash");
        return usuario;
    }

    private UsuarioService service(TaskExecutor executor) {
        return new UsuarioService(repository, encoder, tokens, email, arquivos, mongo, "http://localhost", executor);
    }

    @Test
    void cadastroRetornaEnquantoEnvioDeEmailAguarda() throws Exception {
        var inicio = new CountDownLatch(1);
        var liberar = new CountDownLatch(1);
        var concluido = new CountDownLatch(1);
        when(tokens.criar(anyString(), eq(TokenService.CONFIRMAR_EMAIL), eq(24L))).thenReturn("token");
        doAnswer(chamada -> {
            inicio.countDown();
            if (!liberar.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("Teste expirou.");
            concluido.countDown();
            return null;
        })
            .when(email).enviarComBotao(anyString(), anyString(), anyString(), anyString(),
                anyString(), anyString(), anyString(), anyString());

        try (var contexto = new AnnotationConfigApplicationContext(CadastroEmailConfig.class);
             var chamada = Executors.newSingleThreadExecutor()) {
            var service = service(contexto.getBean("cadastroEmailExecutor", TaskExecutor.class));
            Usuario usuario = usuario();
            try {
                var resultado = chamada.submit(() -> service.cadastrar(usuario));
                assertTrue(inicio.await(2, TimeUnit.SECONDS));
                assertSame(usuario, resultado.get(2, TimeUnit.SECONDS));
                verify(repository).save(usuario);
            } finally {
                liberar.countDown();
            }
            assertTrue(concluido.await(2, TimeUnit.SECONDS));
        }
    }

    @Test
    void filaCheiaNaoTransformaContaSalvaEmFalhaDeCadastro() {
        TaskExecutor executor = tarefa -> { throw new TaskRejectedException("Fila cheia"); };
        Usuario usuario = usuario();
        assertSame(usuario, service(executor).cadastrar(usuario));
        verify(repository).save(usuario);
        verify(tokens).criar("usuario-teste", TokenService.CONFIRMAR_EMAIL, 24);
        verifyNoInteractions(email);
    }
}
