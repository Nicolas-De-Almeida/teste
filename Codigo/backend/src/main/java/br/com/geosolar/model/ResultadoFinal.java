package br.com.geosolar.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;

@Getter
@Setter
@NoArgsConstructor 
@AllArgsConstructor 
public class ResultadoFinal {
    private Double potenciaKwp; // Potência instalada do sistema fotovoltaico em quilowatts-pico (kWp).
    private Integer quantidadePaineis; // Quantidade de painéis solares instalados no sistema.
    private Orientacao orientacao; // Orientação dos painéis solares em relação ao norte geográfico.
    private Double inclinacao; // Inclinação dos painéis solares em relação ao plano horizontal, em graus.
    private ArrayList<Integer> geracaoMensalEstimada; // Lista contendo a estimativa de geração mensal de energia elétrica em quilowatt-hora (kWh).
    private Double geracaoAnualEstimada; // Estimativa da geração anual de energia elétrica em quilowatt-hora (kWh).
    private Double economiaAnualEstimada; // Estimativa da economia anual em reais (R$) com a geração de energia elétrica pelo sistema fotovoltaico.
    private Double economiaMensalEstimada; // Estimativa da economia mensal em reais (R$) com a geração de energia elétrica pelo sistema fotovoltaico.
    private Double investimentoEstimado; // Estimativa do investimento necessário para a instalação do sistema fotovoltaico em reais (R$).
    private Integer paybackMeses; // Estimativa do tempo de retorno do investimento em meses, considerando a economia gerada pelo sistema fotovoltaico.    
}
