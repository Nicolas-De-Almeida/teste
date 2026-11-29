package br.com.geosolar.controller;

import java.net.URI;
import java.security.Principal;
import java.util.ArrayDeque;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.geosolar.model.Resultado;
import br.com.geosolar.model.ResultadoFinal;
import br.com.geosolar.model.Simulacao;
import br.com.geosolar.repository.ResultadoRepository;
import br.com.geosolar.repository.SimulacaoRepository;
import br.com.geosolar.service.SimulacaoViabilidadeService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class SimulacaoController {
    private static final Logger log = LoggerFactory.getLogger(SimulacaoController.class);
    private final SimulacaoRepository simulacoes;
    private final ResultadoRepository resultados;
    private final SimulacaoViabilidadeService viabilidade;

    public SimulacaoController(SimulacaoRepository simulacoes, ResultadoRepository resultados,
                               SimulacaoViabilidadeService viabilidade) {
        this.simulacoes = simulacoes;
        this.resultados = resultados;
        this.viabilidade = viabilidade;
    }

    private record Previa(Simulacao.Dados dados, Resultado resultado) {}
    private static class Previas {
        private final ArrayDeque<Previa> ordem = new ArrayDeque<>();
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrf) {
        return Map.of("headerName", csrf.getHeaderName(), "token", csrf.getToken());
    }

    @PostMapping("/simulacoes")
    public ResponseEntity<Map<String, String>> calcular(
            @Valid @RequestBody Simulacao.Dados dados, HttpSession sessao) {
        String simulacaoId = UUID.randomUUID().toString();
        Resultado resultado = viabilidade.calcular(dados, simulacaoId);
        resultado.setId(UUID.randomUUID().toString());
        Previa previa = new Previa(dados, resultado);
        synchronized (sessao) {
            Object atributo = sessao.getAttribute("previas");
            Previas previas = atributo instanceof Previas existentes ? existentes : new Previas();
            if (previas.ordem.size() == 20) {
                Previa antiga = previas.ordem.removeFirst();
                sessao.removeAttribute("previa-simulacao:" + antiga.resultado().getSimulacaoId());
                sessao.removeAttribute("previa-resultado:" + antiga.resultado().getId());
            }
            previas.ordem.addLast(previa);
            sessao.setAttribute("previas", previas);
            sessao.setAttribute("previa-simulacao:" + simulacaoId, previa);
            sessao.setAttribute("previa-resultado:" + resultado.getId(), previa);
        }
        return ResponseEntity.created(URI.create("/api/simulacoes/" + simulacaoId))
            .body(Map.of("id", simulacaoId, "resultadoId", resultado.getId()));
    }

    @PostMapping("/simulacoes/{id}/salvar")
    public ResponseEntity<Map<String, String>> salvar(
            @PathVariable String id, HttpServletRequest request, Principal usuario) {
        if (usuario == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        HttpSession sessao = request.getSession(false);
        if (sessao == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Prévia expirada. Faça uma nova simulação.");
        synchronized (sessao) {
            Previa previa = previa(sessao, "previa-simulacao:" + id);
            if (previa == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Prévia expirada. Faça uma nova simulação.");
            Resultado resultado = previa.resultado();
            if (resultado.getUsuarioId() != null) {
                if (!resultado.getUsuarioId().equals(usuario.getName())) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }
                return ResponseEntity.ok(Map.of("id", id, "resultadoId", resultado.getId()));
            }

            Resultado salvo = new Resultado(resultado.getId(), id, usuario.getName(),
                resultado.getTarifaAplicada(), resultado.getResultadoFinal(),
                resultado.getDataSimulacao(), resultado.getLimitadoPelaArea());
            try {
                simulacoes.insert(new Simulacao(id, previa.dados()));
            } catch (DuplicateKeyException erro) {
                throw erro;
            } catch (RuntimeException erro) {
                try {
                    simulacoes.deleteById(id);
                } catch (RuntimeException falhaExclusao) {
                    log.error("Não foi possível desfazer o salvamento da simulação {}.", id, falhaExclusao);
                    erro.addSuppressed(falhaExclusao);
                }
                throw erro;
            }
            try {
                resultados.insert(salvo);
            } catch (RuntimeException erro) {
                try {
                    resultados.deleteByIdAndUsuarioId(resultado.getId(), usuario.getName());
                    simulacoes.deleteById(id);
                } catch (RuntimeException falhaExclusao) {
                    log.error("Não foi possível desfazer o salvamento da simulação {}.", id, falhaExclusao);
                    erro.addSuppressed(falhaExclusao);
                }
                throw erro;
            }
            resultado.setUsuarioId(usuario.getName());
            return ResponseEntity.created(URI.create("/api/usuarios/me/simulacoes/" + id))
                .body(Map.of("id", id, "resultadoId", resultado.getId()));
        }
    }

    @GetMapping("/resultados")
    public List<Resultado> listarResultados(Principal usuario) {
        return resultados.findByUsuarioId(usuario.getName());
    }

    @GetMapping("/resultados/{id}")
    public ResponseEntity<Resultado> resultado(@PathVariable String id, HttpServletRequest request, Principal usuario) {
        Previa previa = previa(request.getSession(false), "previa-resultado:" + id);
        if (previa != null && acessivel(previa, usuario)) return ResponseEntity.ok(previa.resultado());
        if (usuario == null) return ResponseEntity.notFound().build();
        return ResponseEntity.of(resultados.findByIdAndUsuarioId(id, usuario.getName()));
    }

    @GetMapping("/simulacoes/{id}")
    public ResponseEntity<Simulacao.Dados> buscar(@PathVariable String id, HttpServletRequest request, Principal usuario) {
        Previa previa = previa(request.getSession(false), "previa-simulacao:" + id);
        if (previa != null && acessivel(previa, usuario)) return ResponseEntity.ok(previa.dados());
        if (usuario == null || resultados.findBySimulacaoIdAndUsuarioId(id, usuario.getName()).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.of(simulacoes.findById(id).map(Simulacao::dados));
    }

    @GetMapping("/usuarios/me/simulacoes")
    public List<Historico> historico(Principal usuario) {
        return resultados.findByUsuarioId(usuario.getName()).stream().map(this::historico).toList();
    }

    @GetMapping("/usuarios/me/simulacoes/{id}")
    public ResponseEntity<Historico> detalhe(@PathVariable String id, Principal usuario) {
        return ResponseEntity.of(resultados.findBySimulacaoIdAndUsuarioId(id, usuario.getName()).map(this::historico));
    }

    private Historico historico(Resultado resultado) {
        Simulacao simulacao = simulacoes.findById(resultado.getSimulacaoId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Dados da simulação salva estão indisponíveis."));
        Simulacao.Dados dados = simulacao.dados();
        ResultadoFinal finalResultado = resultado.getResultadoFinal();
        return new Historico(simulacao.id(), "Simulação " + dados.tipo_imovel(),
            dados.cidade() + " - " + dados.uf(), resultado.getDataSimulacao().toString(),
            dados.consumo_kwh().doubleValue(), finalResultado.getGeracaoAnualEstimada() / 12,
            finalResultado.getEconomiaMensalEstimada(), finalResultado.getInvestimentoEstimado(),
            finalResultado.getPotenciaKwp(), finalResultado.getQuantidadePaineis(),
            finalResultado.getPaybackMeses(), resultado.getId());
    }

    public record Historico(String id, String nome, String localizacao, String criadaEm,
        Double consumoKwh, Double geracaoKwh, Double economiaMensal, Double custoInstalacao,
        Double potenciaKwp, Integer quantidadePlacas, Integer retornoMeses, String resultadoId) {}

    private static Previa previa(HttpSession sessao, String chave) {
        if (sessao == null) return null;
        Object valor = sessao.getAttribute(chave);
        return valor instanceof Previa previa ? previa : null;
    }

    private static boolean acessivel(Previa previa, Principal usuario) {
        String dono = previa.resultado().getUsuarioId();
        return dono == null || (usuario != null && dono.equals(usuario.getName()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> erroAnalise(ResponseStatusException erro) {
        String motivo = erro.getReason() == null ? "Recurso não encontrado." : erro.getReason();
        return ResponseEntity.status(erro.getStatusCode()).body(Map.of("erro", motivo));
    }
}
