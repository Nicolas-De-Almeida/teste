package br.com.geosolar.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import br.com.geosolar.model.AutorAvaliacao;

public interface AutorAvaliacaoRepository extends MongoRepository<AutorAvaliacao, String> {}
