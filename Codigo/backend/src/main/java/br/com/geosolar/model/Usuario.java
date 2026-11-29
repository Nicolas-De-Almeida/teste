package br.com.geosolar.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import java.util.Date;

// @Field = nome do campo no MongoDB.
// @JsonProperty = nome do campo no JSON que o site envia e recebe.
@Document(collection = "usuarios")
public class Usuario {

    @Id
    @JsonProperty("_id")
    private String id;

    @Field("tipo_usuario")
    @JsonProperty("tipo_usuario")
    private String tipoUsuario; // "CONSUMIDOR" ou "PROFISSIONAL"

    private String nome;

    private String email;

    // WRITE_ONLY: o backend recebe a senha, mas nunca a devolve para o site
    @Field("senha_hash")
    @JsonProperty(value = "senha_hash", access = JsonProperty.Access.WRITE_ONLY)
    private String senhaHash;

    @Field("cidade_uf")
    @JsonProperty("cidade_uf")
    private String cidadeUf;

    @Field("email_verificado")
    @JsonProperty("email_verificado")
    private boolean emailVerificado = false;

    @Field("criado_em")
    @JsonProperty("criado_em")
    private Date criadoEm = new Date();

    private DadosProfissional profissional;

    private Privacidade privacidade;
    private String bio;
    private String telefone;

    public record Privacidade(boolean publico, boolean mostrarCidade,
        boolean mostrarEconomia, boolean mostrarAvaliacoes) {}

    public Privacidade getPrivacidade() { return privacidade; }
    public void setPrivacidade(Privacidade privacidade) { this.privacidade = privacidade; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getTelefone() { return telefone; }
    public void setTelefone(String telefone) { this.telefone = telefone; }

    public Usuario() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTipoUsuario() { return tipoUsuario; }
    public void setTipoUsuario(String tipoUsuario) { this.tipoUsuario = tipoUsuario; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getSenhaHash() { return senhaHash; }
    public void setSenhaHash(String senhaHash) { this.senhaHash = senhaHash; }

    public String getCidadeUf() { return cidadeUf; }
    public void setCidadeUf(String cidadeUf) { this.cidadeUf = cidadeUf; }

    public boolean isEmailVerificado() { return emailVerificado; }
    public void setEmailVerificado(boolean emailVerificado) { this.emailVerificado = emailVerificado; }

    public Date getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Date criadoEm) { this.criadoEm = criadoEm; }

    public DadosProfissional getProfissional() { return profissional; }
    public void setProfissional(DadosProfissional profissional) { this.profissional = profissional; }
}