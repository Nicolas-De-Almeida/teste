
package br.com.geosolar.repository;

import java.util.Optional;
import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import br.com.geosolar.model.Profissional;

public interface ProfissionalRepository
        extends MongoRepository<Profissional, String> {

    @Query("""
        { 'tipo_usuario': 'PROFISSIONAL', '$or': [
          { 'profissional.status_aprovacao': 'APROVADO', 'privacidade.publico': true },
          { 'profissional': null, 'privacidade': null, 'nome_publico': { '$type': 'string' } }
        ] }
        """)
    List<Profissional> buscarPublicados();

    @Query("{ '_id': ?0, 'tipo_usuario': ?1 }")
    Optional<Profissional> findByIdAndTipoUsuario(
        String id,
        String tipoUsuario
    );
}
