package br.com.geosolar.dto;

import java.time.LocalDate;

import br.com.geosolar.model.NivelSombreamento;
import br.com.geosolar.model.Orientacao;
import br.com.geosolar.model.TipoImovel;
import br.com.geosolar.model.TipoTelhado;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record AnaliseViabilidadeRequest(
    String simulacaoId,
    String usuarioId,
    LocalDate criadoEm,
    @NotNull
    @DecimalMin("-33.75")
    @DecimalMax("5.27")
    Double latitude,
    @NotNull
    @DecimalMin("-73.99")
    @DecimalMax("-34.79")
    Double longitude,
    @NotBlank
    @Pattern(regexp = "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO")
    String uf,
    @NotNull
    @Positive
    Double consumoMensalKwh,
    @NotBlank
    String distribuidora,
    @NotNull
    TipoImovel tipoImovel,
    @NotNull
    TipoTelhado tipoTelhado,
    @NotNull
    Orientacao direcaoTelhado,
    @NotNull
    @Positive
    Double areaDisponivelM2,
    @NotNull
    NivelSombreamento sombreamento
) {
}
