package br.com.geosolar.model;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

@Document("simulacoes")
public record Simulacao(@Id String id, Dados dados) {

    public record Dados(
            @NotBlank @Pattern(regexp = "[0-9]{5}-[0-9]{3}") String cep,
            @NotBlank @Size(max = 150) String rua,
            @NotBlank @Size(max = 30) String numero,
            @NotBlank @Size(max = 100) String bairro,
            @NotBlank @Size(max = 100) String cidade,
            @NotBlank @Pattern(regexp = "[A-Z]{2}") String uf,
            @NotBlank @Pattern(regexp = "Residencial|Comercial|Rural") String tipo_imovel,
            @NotNull @PositiveOrZero @Digits(integer = 10, fraction = 2)
            @Field(targetType = FieldType.DECIMAL128) BigDecimal valor_conta,
            @NotNull @Positive @Digits(integer = 10, fraction = 6)
            @Field(targetType = FieldType.DECIMAL128) BigDecimal consumo_kwh,
            @NotBlank @Size(max = 100) String concessionaria,
            @NotNull @Positive @Digits(integer = 10, fraction = 6)
            @Field(targetType = FieldType.DECIMAL128) BigDecimal area,
            @NotBlank @Pattern(regexp = "Muitas sombras|Poucas sombras|Nenhuma sombra") String sombras,
            @NotBlank @Pattern(regexp = "Cobertura Plana \\(Laje\\)|Telhado de Uma Água|Telhado de Duas Águas|Telhado de Múltiplas Águas|Telhado Embutido \\(Platibanda\\)") String tipo_telhado,
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String estado,
            @Pattern(regexp = "NORTE|NORDESTE|LESTE|SUDESTE|SUL|SUDOESTE|OESTE|NOROESTE") String orientacao) {

        public Dados {
            // Documentos antigos usavam estado. Gravações novas usam apenas uf.
            if (uf == null) {
                uf = estado;
            }
            estado = null;
        }
    }
}
