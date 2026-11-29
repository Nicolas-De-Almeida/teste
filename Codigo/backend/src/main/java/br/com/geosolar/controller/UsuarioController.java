package br.com.geosolar.controller;

import java.util.List;
import java.util.Map;

import br.com.geosolar.model.Usuario;
import br.com.geosolar.repository.AvaliacaoRepository;
import br.com.geosolar.repository.UsuarioRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import br.com.geosolar.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;
    private final SecurityContextRepository securityContextRepository;
    private final UsuarioRepository usuarios;
    private final AvaliacaoRepository avaliacoes;

    public UsuarioController(UsuarioService usuarioService,
                             SecurityContextRepository securityContextRepository,
                             UsuarioRepository usuarios, AvaliacaoRepository avaliacoes) {
        this.usuarioService = usuarioService;
        this.securityContextRepository = securityContextRepository;
        this.usuarios = usuarios;
        this.avaliacoes = avaliacoes;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    @GetMapping("/publico/{id}")
    public PerfilPublico visualizar(@PathVariable String id) {
        Usuario usuario = usuarios.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var privacidade = usuario.getPrivacidade();
        if (!"CONSUMIDOR".equals(usuario.getTipoUsuario()) || privacidade == null || !privacidade.publico()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        List<AvaliacaoPerfil> lista = privacidade.mostrarAvaliacoes() ? avaliacoes.buscarPorUsuario(id).stream()
            .map(a -> new AvaliacaoPerfil(a.id(), a.nota(), a.comentario(), a.profissional_id())).toList() : List.of();
        return new PerfilPublico(usuario.getNome(), usuario.getBio(),
            privacidade.mostrarCidade() ? usuario.getCidadeUf() : "", lista);
    }

    public record AvaliacaoPerfil(String id, Integer nota, String comentario, String profissionalId) {}
    public record PerfilPublico(String nome, String bio, String cidade, List<AvaliacaoPerfil> avaliacoes) {}

    @PostMapping(value = "/cadastrar", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> cadastrar(@RequestBody Usuario usuario) {
        System.out.println(">>> [API] Recebida requisição de CADASTRO para: " + usuario.getEmail());
        try {
            Usuario novo = usuarioService.cadastrar(usuario);
            System.out.println(">>> [API] Usuário cadastrado com SUCESSO. ID: " + novo.getId());
            return ResponseEntity.ok(novo);
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO no cadastro: " + e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Cadastro com fotos: os dados vão em JSON (parte "dados") e as imagens como arquivos
    @PostMapping(value = "/cadastrar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> cadastrarComFotos(
            @RequestPart("dados") Usuario usuario,
            @RequestPart(value = "foto_perfil", required = false) MultipartFile fotoPerfil,
            @RequestPart(value = "imagens_servicos", required = false) List<MultipartFile> imagensServicos) {
        try {
            return ResponseEntity.ok(usuarioService.cadastrar(usuario, fotoPerfil, imagensServicos));
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO no cadastro com fotos: " + e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Edição: envia fotos novas (só o próprio dono da conta)
    @PostMapping(value = "/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> enviarFotos(
            @PathVariable String id,
            @RequestPart(value = "foto_perfil", required = false) MultipartFile fotoPerfil,
            @RequestPart(value = "imagens_servicos", required = false) List<MultipartFile> imagensServicos,
            Authentication authentication) {
        if (!podeMexer(authentication, id)) {
            return ResponseEntity.status(403).body("Você não tem permissão para alterar esta conta.");
        }
        try {
            return ResponseEntity.ok(usuarioService.atualizarFotos(id, fotoPerfil, imagensServicos));
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO ao enviar fotos: " + e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    
    @PostMapping("/login/consumidor")
    public ResponseEntity<?> loginConsumidor(@RequestBody Usuario credenciais,
                                             HttpServletRequest request,
                                             HttpServletResponse response) {
        System.out.println(">>> [API] Recebida tentativa de LOGIN (Consumidor): " + credenciais.getEmail());
        try {
            Usuario usuario = usuarioService.autenticarConsumidor(credenciais.getEmail(), credenciais.getSenhaHash());
            iniciarSessao(usuario, request, response);
            return ResponseEntity.ok(usuario);
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO no login consumidor: " + e.getMessage());
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    @PostMapping("/login/profissional")
    public ResponseEntity<?> loginProfissional(@RequestBody Usuario credenciais,
                                               HttpServletRequest request,
                                               HttpServletResponse response) {
        String cpfCnpj = credenciais.getProfissional() != null ? credenciais.getProfissional().getCpfCnpj() : null;
        System.out.println(">>> [API] Recebida tentativa de LOGIN (Profissional CPF/CNPJ): " + cpfCnpj);
        try {
            Usuario usuario = usuarioService.autenticarProfissional(cpfCnpj, credenciais.getSenhaHash());
            iniciarSessao(usuario, request, response);
            return ResponseEntity.ok(usuario);
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO no login profissional: " + e.getMessage());
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    // Quem está logado agora (o site usa para confirmar que a sessão ainda vale)
    @GetMapping("/me")
    public ResponseEntity<?> usuarioLogado(Authentication authentication) {
        try {
            return ResponseEntity.ok(usuarioService.buscarPorId(authentication.getName()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao != null) {
            sessao.invalidate();
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    // Chamado pela página do site
    @PostMapping("/confirmar-email")
    public ResponseEntity<?> confirmarEmail(@RequestBody Map<String, String> corpo) {
        try {
            usuarioService.confirmarEmail(corpo.get("token"));
            return ResponseEntity.ok("E-mail confirmado com sucesso.");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Para quem perdeu ou deixou o link expirar
    @PostMapping("/reenviar-confirmacao")
    public ResponseEntity<?> reenviarConfirmacao(Authentication authentication) {
        try {
            usuarioService.reenviarConfirmacao(authentication.getName());
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Sempre responde igual (204), exista a conta ou não
    @PostMapping("/recuperar-senha")
    public ResponseEntity<Void> recuperarSenha(@RequestBody Map<String, String> corpo) {
        usuarioService.solicitarRecuperacaoSenha(corpo.get("modo"), corpo.get("identificador"));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/redefinir-senha")
    public ResponseEntity<?> redefinirSenha(@RequestBody Map<String, String> corpo) {
        try {
            usuarioService.redefinirSenha(corpo.get("token"), corpo.get("senha"));
            return ResponseEntity.ok("Senha alterada com sucesso.");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> atualizar(@PathVariable String id,
                                       @RequestBody Usuario dadosNovos,
                                       Authentication authentication) {
        if (!podeMexer(authentication, id)) {
            return ResponseEntity.status(403).body("Você não tem permissão para alterar esta conta.");
        }
        System.out.println(">>> [API] Recebida requisição de ATUALIZAÇÃO para ID: " + id);
        try {
            Usuario atualizado = usuarioService.atualizar(id, dadosNovos);
            return ResponseEntity.ok(atualizado);
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO ao atualizar: " + e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> excluir(@PathVariable String id, Authentication authentication,
                                     HttpServletRequest request) {
        if (!podeMexer(authentication, id)) {
            return ResponseEntity.status(403).body("Você não tem permissão para excluir esta conta.");
        }
        System.out.println(">>> [API] Recebida requisição de EXCLUSÃO para ID: " + id);
        try {
            usuarioService.excluir(id);
            if (id.equals(authentication.getName())) return logout(request);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            System.err.println(">>> [API] ERRO ao excluir: " + e.getMessage());
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Só o dono da conta pode editar/excluir
    private boolean podeMexer(Authentication authentication, String id) {
        boolean ehDono = authentication.getName().equals(id);
        boolean ehAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        return ehDono || ehAdmin;
    }

    // Cria a sessão: registra no Spring Security quem é o usuário e salva isso no cookie de sessão
    private void iniciarSessao(Usuario usuario, HttpServletRequest request, HttpServletResponse response) {
        // Troca o id de uma sessão antiga, se existir (evita "fixação de sessão")
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }

        Authentication autenticacao = UsernamePasswordAuthenticationToken.authenticated(
                usuario.getId(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getTipoUsuario())));

        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        SecurityContextHolder.setContext(contexto);
        securityContextRepository.saveContext(contexto, request, response);
    }
}
