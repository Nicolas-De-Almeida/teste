
package br.com.geosolar.model;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "avaliacoes")

@CompoundIndex(
    name = "avaliacoes_profissional_usuario_unique",
    def = "{ 'profissional_id': 1, 'usuario_id': 1 }",
    unique = true
)

public record Avaliacao(
    @Id String id,
    String profissional_id,
    String usuario_id,
    Integer nota,
    String comentario,
    Instant data_criacao,
    Instant data_atualizacao
) {}
