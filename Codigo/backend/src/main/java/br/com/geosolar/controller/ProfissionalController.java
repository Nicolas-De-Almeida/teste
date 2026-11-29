
package br.com.geosolar.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.geosolar.model.Profissional;
import br.com.geosolar.repository.ProfissionalRepository;
import br.com.geosolar.repository.AvaliacaoRepository;

@RestController
@RequestMapping("/api/profissionais")
public class ProfissionalController {

    private final ProfissionalRepository repository;

    private final AvaliacaoRepository avaliacoes;

    public ProfissionalController(ProfissionalRepository repository, AvaliacaoRepository avaliacoes) {
        this.repository = repository;
        this.avaliacoes = avaliacoes;
    }

    @GetMapping
    public List<ProfissionalListado> listar() {
        return repository.buscarPublicados().stream().filter(Profissional::publicado).map(p -> {
            var perfil = PerfilPublico.from(p);
            var notas = avaliacoes.buscarPorProfissional(p.id()).stream()
                .map(a -> a.nota()).filter(nota -> nota != null && nota >= 1 && nota <= 5).toList();
            String[] local = perfil.cidade_uf() == null ? new String[0] : perfil.cidade_uf().split(" - ", 2);
            return new ProfissionalListado(p.id(), perfil.nome_publico(), perfil.foto_perfil_url(),
                local.length > 0 ? local[0] : "", local.length > 1 ? local[1] : "",
                perfil.regiao_atendimento(), perfil.servicos(),
                notas.stream().mapToInt(Integer::intValue).average().orElse(0), notas.size(),
                "Publicação liberada", perfil.telefone(), perfil.descricao());
        }).toList();
    }

    public record ProfissionalListado(String id, String nome_publico, String foto_perfil_url,
        String cidade, String uf, String regiao_atendimento, List<String> servicos,
        double avaliacao, int totalAvaliacoes, String status_publicacao,
        String telefone, String descricao) {}

    @GetMapping("/{id}")
    public ResponseEntity<PerfilPublico> buscarPorId(
        @PathVariable String id
    ) {
        return repository
            .findByIdAndTipoUsuario(id, "PROFISSIONAL")
            .filter(Profissional::publicado)
            .map(PerfilPublico::from)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    public record PerfilPublico(
        String id,
        String nome_publico,
        String email,
        String telefone,
        String cidade_uf,
        String regiao_atendimento,
        List<String> servicos,
        String foto_perfil_url,
        List<String> imagens_servicos,
        String descricao,
        String email_contato,
        String endereco_referencia
    ) {
        public static PerfilPublico from(Profissional p) {
            if (p.profissional() != null) {
                var dados = p.profissional();
                boolean mostrarCidade = p.privacidade().mostrarCidade();
                var local = mostrarCidade ? dados.getLocalizacao() : null;
                String cidade = local != null && local.getCidade() != null && local.getUf() != null
                    ? local.getCidade() + " - " + local.getUf() : mostrarCidade ? p.cidade_uf() : null;
                String regiao = mostrarCidade && dados.getRegioes() != null ? String.join(", ", dados.getRegioes()) : "";
                return new PerfilPublico(p.id(), dados.getNomePublico(), null, dados.getTelefone(),
                    cidade, regiao, dados.getServicos() == null ? List.of() : dados.getServicos(),
                    dados.getFotoPerfilUrl(), dados.getImagensServicos() == null ? List.of() : dados.getImagensServicos(),
                    dados.getDescricao(), dados.getEmailContato(), local == null ? null : local.getEnderecoReferencia());
            }
            String cidade = p.cidade_uf();
            String endereco = p.endereco_referencia();
            if (p.localizacao() != null) {
                if (cidade == null || cidade.isBlank()) {
                    cidade = String.join(" - ", java.util.stream.Stream.of(
                        p.localizacao().cidade(), p.localizacao().uf())
                        .filter(v -> v != null && !v.isBlank()).toList());
                }
                if (endereco == null || endereco.isBlank()) {
                    endereco = p.localizacao().endereco_referencia();
                }
            }

            return new PerfilPublico(
                p.id(),
                p.nome_publico(),
                p.email(),
                p.telefone(),
                cidade,
                p.regiao_atendimento(),
                p.servicos(),
                p.foto_perfil_url(),
                p.imagens_servicos(),
                p.descricao(),
                p.email_contato(),
                endereco
            );
        }
    }
}
