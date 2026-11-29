package br.com.geosolar.model;

import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "usuarios")
public record Profissional(
        @Id
        String id,
        String tipo_usuario,
        String nome_publico,
        String email,
        String telefone,
        String cidade_uf,
        String regiao_atendimento,
        List<String> servicos,
        String foto_perfil_url,
        List<String> imagens_servicos,
        String descricao,
        String email_contato,
        String endereco_referencia,
        Localizacao localizacao,
        DadosProfissional profissional,
        Usuario.Privacidade privacidade
        ) {

    public Profissional(String id, String tipo_usuario, String nome_publico,
        String email, String telefone, String cidade_uf, String regiao_atendimento,
        List<String> servicos, String foto_perfil_url, List<String> imagens_servicos,
        String descricao) {
        this(id, tipo_usuario, nome_publico, email, telefone, cidade_uf,
            regiao_atendimento, servicos, foto_perfil_url, imagens_servicos,
            descricao, null, null, null);
    }

    public Profissional(String id, String tipo_usuario, String nome_publico,
        String email, String telefone, String cidade_uf, String regiao_atendimento,
        List<String> servicos, String foto_perfil_url, List<String> imagens_servicos,
        String descricao, String email_contato, String endereco_referencia, Localizacao localizacao) {
        this(id, tipo_usuario, nome_publico, email, telefone, cidade_uf, regiao_atendimento,
            servicos, foto_perfil_url, imagens_servicos, descricao, email_contato,
            endereco_referencia, localizacao, null, null);
    }

    public boolean publicado() {
        if (profissional == null && privacidade == null) return nome_publico != null;
        return profissional != null && privacidade != null && privacidade.publico()
            && "APROVADO".equals(profissional.getStatusAprovacao());
    }

    public record Localizacao(String cidade, String uf, String endereco_referencia) {}
}
