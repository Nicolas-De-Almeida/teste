package br.com.geosolar.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.data.mongodb.core.mapping.Field;

// @Field = nome do campo no MongoDB.
// @JsonProperty = nome do campo no JSON que o site envia e recebe.
public class Localizacao {
    private String cidade;
    private String uf;

    @Field("endereco_referencia")
    @JsonProperty("endereco_referencia")
    private String enderecoReferencia;

    public Localizacao() {}

    public String getCidade() { return cidade; }
    public void setCidade(String cidade) { this.cidade = cidade; }

    public String getUf() { return uf; }
    public void setUf(String uf) { this.uf = uf; }

    public String getEnderecoReferencia() { return enderecoReferencia; }
    public void setEnderecoReferencia(String enderecoReferencia) { this.enderecoReferencia = enderecoReferencia; }
}