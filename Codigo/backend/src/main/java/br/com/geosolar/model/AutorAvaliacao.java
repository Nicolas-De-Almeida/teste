package br.com.geosolar.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "usuarios")
public record AutorAvaliacao(@Id String id, String nome) {}
