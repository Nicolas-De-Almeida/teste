package br.com.geosolar.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class ArquivoService {

    private static final long LIMITE_BYTES = 5L * 1024 * 1024;

    private final Path pasta;

    public ArquivoService(@Value("${app.upload-dir}") String pasta) {
        this.pasta = Paths.get(pasta).toAbsolutePath().normalize();
    }

    public Path getPasta() {
        return pasta;
    }

    // Confere se é mesmo uma imagem e devolve a extensão certa (.jpg, .png, .gif ou .webp)
    public String validar(MultipartFile arquivo) {
        if (arquivo.getSize() > LIMITE_BYTES) {
            throw new RuntimeException("Imagem muito grande (máximo 5 MB).");
        }
        try (InputStream entrada = arquivo.getInputStream()) {
            byte[] c = entrada.readNBytes(12);
            if (c.length >= 3 && (c[0] & 0xFF) == 0xFF && (c[1] & 0xFF) == 0xD8 && (c[2] & 0xFF) == 0xFF) {
                return ".jpg";
            }
            if (c.length >= 4 && (c[0] & 0xFF) == 0x89 && c[1] == 'P' && c[2] == 'N' && c[3] == 'G') {
                return ".png";
            }
            if (c.length >= 4 && c[0] == 'G' && c[1] == 'I' && c[2] == 'F' && c[3] == '8') {
                return ".gif";
            }
            if (c.length >= 12 && c[0] == 'R' && c[1] == 'I' && c[2] == 'F' && c[3] == 'F'
                    && c[8] == 'W' && c[9] == 'E' && c[10] == 'B' && c[11] == 'P') {
                return ".webp";
            }
        } catch (IOException e) {
            throw new RuntimeException("Não foi possível ler a imagem.");
        }
        throw new RuntimeException("Imagem inválida. Envie arquivos JPG, PNG, GIF ou WEBP.");
    }

    // Salva o arquivo na pasta e devolve o endereço dele (é isso que vai para o MongoDB)
    public String salvar(MultipartFile arquivo) {
        String extensao = validar(arquivo);
        String nome = UUID.randomUUID() + extensao;
        try {
            Files.createDirectories(pasta);
            arquivo.transferTo(pasta.resolve(nome));
        } catch (IOException e) {
            throw new RuntimeException("Não foi possível salvar a imagem.");
        }
        return "/uploads/" + nome;
    }
}