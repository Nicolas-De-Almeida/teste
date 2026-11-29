package br.com.geosolar.service;

import br.com.geosolar.model.TokenUsuario;
import br.com.geosolar.repository.TokenUsuarioRepository;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;

@Service
public class TokenService {

    public static final String CONFIRMAR_EMAIL = "CONFIRMAR_EMAIL";
    public static final String REDEFINIR_SENHA = "REDEFINIR_SENHA";

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final TokenUsuarioRepository tokenRepository;

    public TokenService(TokenUsuarioRepository tokenRepository) {
        this.tokenRepository = tokenRepository;
    }

    // Gera um código imprevisível e salva. Devolve o código para ir no link do e-mail.
    public String criar(String usuarioId, String tipo, long horasDeValidade) {
        // Só o link mais recente vale: apaga os anteriores do mesmo tipo
        tokenRepository.deleteByUsuarioIdAndTipo(usuarioId, tipo);

        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String codigo = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        TokenUsuario token = new TokenUsuario();
        token.setToken(codigo);
        token.setUsuarioId(usuarioId);
        token.setTipo(tipo);
        token.setExpiraEm(new Date(System.currentTimeMillis() + horasDeValidade * 60 * 60 * 1000));
        tokenRepository.save(token);

        return codigo;
    }

    // Confere o código, marca como usado e devolve o id do usuário dono dele
    public String consumir(String codigo, String tipo) {
        if (codigo == null || codigo.isBlank()) {
            throw new RuntimeException("Link inválido ou expirado.");
        }

        TokenUsuario token = tokenRepository.findByToken(codigo)
                .filter(t -> t.getTipo().equals(tipo))
                .orElseThrow(() -> new RuntimeException("Link inválido ou expirado."));

        if (token.isUsado() || token.getExpiraEm().before(new Date())) {
            throw new RuntimeException("Link inválido ou expirado.");
        }

        token.setUsado(true);
        tokenRepository.save(token);
        return token.getUsuarioId();
    }
}