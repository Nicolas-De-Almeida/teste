package br.com.geosolar.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.data.mongodb.core.mapping.Field;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

// @Field = nome do campo no MongoDB.
// @JsonProperty = nome do campo no JSON que o site envia e recebe.
public class DadosProfissional {

    @Field("nome_publico")
    @JsonProperty("nome_publico")
    private String nomePublico;

    @Field("cpf_cnpj")
    @JsonProperty("cpf_cnpj")
    private String cpfCnpj;

    private String telefone;

    @Field("email_contato")
    @JsonProperty("email_contato")
    private String emailContato;

    private Localizacao localizacao;

    private List<String> regioes;

    private List<String> servicos;

    private String descricao;

    // write = ALWAYS: grava "null" no MongoDB quando ainda não há foto
    @Field(name = "foto_perfil_url", write = Field.Write.ALWAYS)
    @JsonProperty("foto_perfil_url")
    private String fotoPerfilUrl;

    @Field("imagens_servicos")
    @JsonProperty("imagens_servicos")
    private List<String> imagensServicos = new ArrayList<>();

    @Field("status_aprovacao")
    @JsonProperty("status_aprovacao")
    private String statusAprovacao = "PENDENTE";

    @Field("motivo_rejeicao")
    @JsonProperty("motivo_rejeicao")
    private String motivoRejeicao;

    @Field("criado_em")
    @JsonProperty("criado_em")
    private Date criadoEm = new Date();

    public DadosProfissional() {}

    public String getNomePublico() { return nomePublico; }
    public void setNomePublico(String nomePublico) { this.nomePublico = nomePublico; }

    public String getCpfCnpj() { return cpfCnpj; }
    public void setCpfCnpj(String cpfCnpj) { this.cpfCnpj = cpfCnpj; }

    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }

    public String getEmailContato() { return emailContato; }
    public void setEmailContato(String emailContato) { this.emailContato = emailContato; }

    public Localizacao getLocalizacao() { return localizacao; }
    public void setLocalizacao(Localizacao localizacao) { this.localizacao = localizacao; }

    public List<String> getRegioes() { return regioes; }
    public void setRegioes(List<String> regioes) { this.regioes = regioes; }

    public List<String> getServicos() { return servicos; }
    public void setServicos(List<String> servicos) { this.servicos = servicos; }

    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }

    public String getFotoPerfilUrl() { return fotoPerfilUrl; }
    public void setFotoPerfilUrl(String fotoPerfilUrl) { this.fotoPerfilUrl = fotoPerfilUrl; }

    public List<String> getImagensServicos() { return imagensServicos; }
    public void setImagensServicos(List<String> imagensServicos) { this.imagensServicos = imagensServicos; }

    public String getStatusAprovacao() { return statusAprovacao; }
    public void setStatusAprovacao(String statusAprovacao) { this.statusAprovacao = statusAprovacao; }
    public String getMotivoRejeicao() { return motivoRejeicao; }
    public void setMotivoRejeicao(String motivoRejeicao) { this.motivoRejeicao = motivoRejeicao; }

    public Date getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Date criadoEm) { this.criadoEm = criadoEm; }
}