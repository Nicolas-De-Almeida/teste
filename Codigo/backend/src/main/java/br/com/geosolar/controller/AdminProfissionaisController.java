package br.com.geosolar.controller;

import java.util.Date;
import java.util.List;

import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/profissionais")
public class AdminProfissionaisController {
    private final MongoTemplate mongo;

    public AdminProfissionaisController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    public record PerfilPendente(String id, String nome, String email, String cidadeUf,
                                Date criadoEm, boolean perfilPublico, DadosProfissional profissional) {}
    public record Decisao(String status, String motivo) {}

    @GetMapping
    public List<PerfilPendente> listarPendentes() {
        Query consulta = Query.query(Criteria.where("tipoUsuario").is("PROFISSIONAL")
            .and("profissional.statusAprovacao").is("PENDENTE"));
        return mongo.find(consulta, Usuario.class).stream()
            .map(usuario -> new PerfilPendente(usuario.getId(), usuario.getNome(), usuario.getEmail(),
                usuario.getCidadeUf(), usuario.getCriadoEm(),
                usuario.getPrivacidade() != null && usuario.getPrivacidade().publico(), usuario.getProfissional()))
            .toList();
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Void> decidir(@PathVariable String id, @RequestBody Decisao decisao) {
        String status = decisao.status();
        if (!"APROVADO".equals(status) && !"REJEITADO".equals(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Decisão inválida.");
        }
        String motivo = decisao.motivo() == null ? "" : decisao.motivo().strip();
        if ("REJEITADO".equals(status) && (motivo.isEmpty() || motivo.length() > 500)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o motivo da rejeição com até 500 caracteres.");
        }
        Query consulta = Query.query(Criteria.where("id").is(id).and("tipoUsuario").is("PROFISSIONAL")
            .and("profissional.statusAprovacao").is("PENDENTE"));
        Update alteracao = new Update().set("profissional.statusAprovacao", status);
        if ("REJEITADO".equals(status)) {
            alteracao.set("profissional.motivoRejeicao", motivo);
        } else {
            alteracao.unset("profissional.motivoRejeicao");
        }
        if (mongo.updateFirst(consulta, alteracao, Usuario.class).getMatchedCount() == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Perfil não encontrado ou já avaliado. Atualize a lista.");
        }
        return ResponseEntity.noContent().build();
    }
}
