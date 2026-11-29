package br.com.geosolar.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TarifaAplicada {
    private String concessionaria;
    private Double valorKwh;
    private LocalDate dataReferencia;
}
