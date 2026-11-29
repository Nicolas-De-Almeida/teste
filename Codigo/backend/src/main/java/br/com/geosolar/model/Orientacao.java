package br.com.geosolar.model;

public enum Orientacao {
    NORTE("Norte"),
    NORDESTE("Nordeste"),
    LESTE("Leste"),
    SUDESTE("Sudeste"),
    SUL("Sul"),
    SUDOESTE("Sudoeste"),
    OESTE("Oeste"),
    NOROESTE("Noroeste");

    private final String descricao;

    Orientacao(String descricao) {
        this.descricao = descricao;
    }

    public String getDescricao() {
        return descricao;
    }
}
