package br.com.geosolar.model;

import java.time.LocalDate;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Document(collection = Resultado.COLLECTION_NAME) // Define o nome da coleção no MongoDB usando a constante definida na classe.
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor  
public class Resultado {
    public static final String COLLECTION_NAME = "resultados"; // Para garantir o nome da coleção, definimos uma constante com o nome da coleção.

    @Id
    private String id; // ID do resultado, gerado automaticamente pelo MongoDB.

    private String simulacaoId; // ID da simulação associada a este resultado.

    private String usuarioId; // ID do usuário que realizou a simulação.

    @NotBlank // Garantia de que o campo não pode ser nulo ou vazio.
    private TarifaAplicada tarifaAplicada; // Objeto que contém informações sobre a tarifa aplicada na simulação.

    @NotBlank // Garantia de que o campo não pode ser nulo ou vazio.
    private ResultadoFinal resultadoFinal; // Objeto que contém os resultados finais da simulação, incluindo potência, quantidade de painéis, orientação, inclinação, geração estimada e economia estimada.

    @NotBlank 
    private LocalDate dataSimulacao; // Data em que a simulação foi realizada, armazenada como uma string.

    private Boolean limitadoPelaArea;
}
