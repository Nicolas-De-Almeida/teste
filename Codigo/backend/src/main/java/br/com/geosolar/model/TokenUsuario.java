package br.com.geosolar.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Document(collection = "tokens")
public class TokenUsuario {

    @Id
    private String id;

    private String token;      // o código que vai no link do e-mail
    private String usuarioId;  
    private String tipo;       
    private Date expiraEm;
    private boolean usado = false;

    public TokenUsuario() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getUsuarioId() { return usuarioId; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }

    public Date getExpiraEm() { return expiraEm; }
    public void setExpiraEm(Date expiraEm) { this.expiraEm = expiraEm; }

    public boolean isUsado() { return usado; }
    public void setUsado(boolean usado) { this.usado = usado; }
}