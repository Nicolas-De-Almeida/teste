package br.com.geosolar.repository;

import br.com.geosolar.model.Simulacao;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface SimulacaoRepository extends MongoRepository<Simulacao, String> {
}
