
package br.com.geosolar.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import br.com.geosolar.model.Avaliacao;

public interface AvaliacaoRepository
        extends MongoRepository<Avaliacao, String> {

    @Query(
        value = "{ 'profissional_id': ?0 }",
        sort = "{ 'data_criacao': -1 }"
    )
    List<Avaliacao> buscarPorProfissional(String profissionalId);

    @Query(value = "{ 'usuario_id': ?0 }", sort = "{ 'data_criacao': -1 }")
    List<Avaliacao> buscarPorUsuario(String usuarioId);

    @Query("{ 'profissional_id': ?0, 'usuario_id': ?1 }")
    Optional<Avaliacao> buscarPorProfissionalEUsuario(
        String profissionalId,
        String usuarioId
    );
}
