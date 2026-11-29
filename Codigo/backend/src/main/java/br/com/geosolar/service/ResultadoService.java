package br.com.geosolar.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import br.com.geosolar.model.Resultado;
import br.com.geosolar.repository.ResultadoRepository;

@Service
@RequiredArgsConstructor
public class ResultadoService {
    private final ResultadoRepository resultadoRepository;
    public Resultado findById(String id){
        Resultado resultado = resultadoRepository.findById(id).orElse(null);
        if(resultado == null){
            throw new RuntimeException("Resultado não encontrado com o ID: " + id);
        }
        return resultado;
    }

    @Transactional // Garante que a operação de criação seja executada dentro de uma transação, permitindo rollback em caso de falha.
    public Resultado create(Resultado resultado) {
        resultado.setId(null); // Garante que o ID seja nulo para que o MongoDB gere um novo ID automaticamente. E não sobrescreva um resultado existente.
        return resultadoRepository.save(resultado);
    }

    @Transactional
    public void deleteById(String id) {
        Resultado resultado = this.findById(id);
        if (resultado == null) {
            throw new RuntimeException("Resultado não encontrado com o ID: " + id);
        }
        this.resultadoRepository.delete(resultado);
    }
}
