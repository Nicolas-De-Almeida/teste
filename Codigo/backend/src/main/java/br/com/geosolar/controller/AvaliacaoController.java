
package br.com.geosolar.controller;

import java.security.Principal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.geosolar.model.Avaliacao;
import br.com.geosolar.model.AutorAvaliacao;
import br.com.geosolar.repository.AutorAvaliacaoRepository;
import br.com.geosolar.repository.AvaliacaoRepository;
import br.com.geosolar.repository.ProfissionalRepository;
import br.com.geosolar.model.Profissional;
import br.com.geosolar.service.AvaliacaoIndice;

@RestController
@RequestMapping("/api/profissionais/{profissionalId}/avaliacoes")
public class AvaliacaoController {

    private final AvaliacaoIndice indice;
    private final AutorAvaliacaoRepository autores;
    private final AvaliacaoRepository avaliacoes;
    private final ProfissionalRepository profissionais;

    public AvaliacaoController(
        AvaliacaoRepository avaliacoes,
        ProfissionalRepository profissionais,
        AutorAvaliacaoRepository autores,
        AvaliacaoIndice indice
    ) {
        this.indice = indice;
        this.autores = autores;
        this.avaliacoes = avaliacoes;
        this.profissionais = profissionais;
    }

    @GetMapping
    public ResponseEntity<?> listar(
        @PathVariable String profissionalId
    ) {
        if (!profissionalExiste(profissionalId)) {
            return ResponseEntity.notFound().build();
        }

        List<AvaliacaoPublica> lista = avaliacoes
            .buscarPorProfissional(profissionalId)
            .stream()
            .filter(a -> a.nota() != null
                && a.nota() >= 1 && a.nota() <= 5)
            .map(this::publica)
            .toList();

        double media = lista.stream()
            .mapToInt(AvaliacaoPublica::nota)
            .average()
            .orElse(0);

        return ResponseEntity.ok(
            new ResumoAvaliacoes(
                profissionalId,
                lista.size(),
                media,
                lista
            )
        );
    }

    @GetMapping("/sessao")
    public ResponseEntity<?> sessao(
        @PathVariable String profissionalId,
        Principal principal,
        CsrfToken csrf
    ) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        if (!consumidor(principal)) {
            return ResponseEntity.status(403).build();
        }
        if (!profissionalExiste(profissionalId)) {
            return ResponseEntity.notFound().build();
        }

        String nome = autores.findById(principal.getName())
            .map(AutorAvaliacao::nome).orElse("Consumidor");

        return ResponseEntity.ok()
            .header("Cache-Control", "no-store")
            .body(new SessaoAvaliacao(
                new UsuarioAvaliador(principal.getName(), nome, "CONSUMIDOR"),
                new ProtecaoCsrf(csrf.getHeaderName(), csrf.getToken())
            ));
    }

    @PostMapping
    public ResponseEntity<?> criar(
        @PathVariable String profissionalId,
        @RequestBody DadosAvaliacao dados,
        Principal principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        if (!consumidor(principal)) {
            return ResponseEntity.status(403).build();
        }

        if (!profissionalExiste(profissionalId)) {
            return ResponseEntity.notFound().build();
        }

        if (!dadosValidos(dados)) {
            return ResponseEntity.badRequest()
                .body(Map.of(
                    "erro", "Informe uma nota de 1 a 5 e um comentário de até 1000 caracteres."
                ));
        }

        try {
            indice.garantirUnicidade();
        } catch (DataAccessException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("erro", "Avaliações temporariamente indisponíveis."));
        }

        String usuarioId = principal.getName();

        if (avaliacoes.buscarPorProfissionalEUsuario(
            profissionalId, usuarioId
        ).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                    "erro", "Você já avaliou este profissional."
                ));
        }

        Instant agora = Instant.now();

        Avaliacao avaliacao = new Avaliacao(
            null,
            profissionalId,
            usuarioId,
            dados.nota(),
            dados.comentario().trim(),
            agora,
            agora
        );

        try {
            Avaliacao salva = avaliacoes.save(avaliacao);
        
            return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(publica(salva));
        
        } catch (DuplicateKeyException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                    "erro", "Você já avaliou este profissional."
                ));
        }
    }

    @PutMapping("/{avaliacaoId}")
    public ResponseEntity<?> editar(
        @PathVariable String profissionalId,
        @PathVariable String avaliacaoId,
        @RequestBody DadosAvaliacao dados,
        Principal principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        if (!consumidor(principal)) {
            return ResponseEntity.status(403).build();
        }

        if (!dadosValidos(dados)) {
            return ResponseEntity.badRequest()
                .body(Map.of("erro", "Dados inválidos."));
        }

        var encontrada = avaliacoes.findById(avaliacaoId);

        if (encontrada.isEmpty()
            || !profissionalId.equals(
                encontrada.get().profissional_id()
            )) {
            return ResponseEntity.notFound().build();
        }

        Avaliacao atual = encontrada.get();

        if (!atual.usuario_id().equals(principal.getName())) {
            return ResponseEntity.status(403).build();
        }

        Avaliacao atualizada = new Avaliacao(
            atual.id(),
            atual.profissional_id(),
            atual.usuario_id(),
            dados.nota(),
            dados.comentario().trim(),
            atual.data_criacao(),
            Instant.now()
        );

        return ResponseEntity.ok(
            publica(avaliacoes.save(atualizada))
        );
    }

    @DeleteMapping("/{avaliacaoId}")
    public ResponseEntity<?> excluir(
        @PathVariable String profissionalId,
        @PathVariable String avaliacaoId,
        Principal principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        if (!consumidor(principal)) {
            return ResponseEntity.status(403).build();
        }

        var encontrada = avaliacoes.findById(avaliacaoId);

        if (encontrada.isEmpty()
            || !profissionalId.equals(
                encontrada.get().profissional_id()
            )) {
            return ResponseEntity.notFound().build();
        }

        Avaliacao avaliacao = encontrada.get();

        if (!avaliacao.usuario_id().equals(principal.getName())) {
            return ResponseEntity.status(403).build();
        }

        avaliacoes.delete(avaliacao);

        return ResponseEntity.noContent().build();
    }

    private AvaliacaoPublica publica(Avaliacao a) {
        String nome = autores.findById(a.usuario_id())
            .map(AutorAvaliacao::nome).orElse("Consumidor");
        return new AvaliacaoPublica(a.id(), a.usuario_id(), a.nota(),
            a.comentario(), a.data_criacao(), nome);
    }

    private boolean profissionalExiste(String id) {
        return profissionais
            .findByIdAndTipoUsuario(id, "PROFISSIONAL")
            .filter(Profissional::publicado)
            .isPresent();
    }

    private boolean consumidor(Principal principal) {
        return principal instanceof Authentication autenticacao
            && autenticacao.isAuthenticated()
            && autenticacao.getAuthorities().stream()
                .anyMatch(a -> "ROLE_CONSUMIDOR".equals(a.getAuthority()));
    }

    private boolean dadosValidos(DadosAvaliacao dados) {
        return dados != null
            && dados.nota() != null
            && dados.nota() >= 1
            && dados.nota() <= 5
            && dados.comentario() != null
            && !dados.comentario().isBlank()
            && dados.comentario().length() <= 1000;
    }

    public record UsuarioAvaliador(String id, String nome, String tipo_usuario) {}

    public record ProtecaoCsrf(String headerName, String token) {}

    public record SessaoAvaliacao(UsuarioAvaliador usuario, ProtecaoCsrf csrf) {}

    public record DadosAvaliacao(
        Integer nota,
        String comentario
    ) {}

    public record AvaliacaoPublica(
        String id,
        String usuario_id,
        Integer nota,
        String comentario,
        Instant data_criacao,
        String nome_usuario
    ) {}

    public record ResumoAvaliacoes(
        String profissional_id,
        int total,
        double media,
        List<AvaliacaoPublica> avaliacoes
    ) {}
}
