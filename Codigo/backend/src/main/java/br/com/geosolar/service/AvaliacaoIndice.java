package br.com.geosolar.service;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

import br.com.geosolar.model.Avaliacao;

@Component
public class AvaliacaoIndice {

    private final MongoTemplate mongo;
    private boolean confirmado;

    public AvaliacaoIndice(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    public synchronized void garantirUnicidade() {
        if (confirmado) return;

        // Idempotente se o índice já tem a mesma definição. Conflitos ou
        // duplicações interrompem a escrita, sem remover índices ou dados.
        mongo.indexOps(Avaliacao.class).createIndex(
            new Index()
                .on("profissional_id", Sort.Direction.ASC)
                .on("usuario_id", Sort.Direction.ASC)
                .unique()
                .named("avaliacoes_profissional_usuario_unique")
        );
        confirmado = true;
    }
}
