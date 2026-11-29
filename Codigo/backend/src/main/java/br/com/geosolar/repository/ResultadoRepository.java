package br.com.geosolar.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import br.com.geosolar.model.Resultado;
import java.util.List;
import java.util.Optional;

public interface ResultadoRepository extends MongoRepository<Resultado, String> {
    List<Resultado> findByUsuarioId(String usuarioId);
    Optional<Resultado> findByIdAndUsuarioId(String id, String usuarioId);
    Optional<Resultado> findBySimulacaoIdAndUsuarioId(String simulacaoId, String usuarioId);
    long deleteByIdAndUsuarioId(String id, String usuarioId);
}


