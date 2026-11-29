package br.com.geosolar.repository;

import br.com.geosolar.model.TokenUsuario;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TokenUsuarioRepository extends MongoRepository<TokenUsuario, String> {
    Optional<TokenUsuario> findByToken(String token);
    void deleteByUsuarioIdAndTipo(String usuarioId, String tipo);
}