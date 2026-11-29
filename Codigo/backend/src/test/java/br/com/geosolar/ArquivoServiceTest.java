package br.com.geosolar;

import br.com.geosolar.config.WebConfig;
import br.com.geosolar.service.ArquivoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockServletContext;
import org.springframework.test.context.support.TestPropertySourceUtils;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ArquivoServiceTest {
    @TempDir Path pasta;

    @Configuration
    @EnableWebMvc
    @Import(WebConfig.class)
    static class Configuracao {
        @Bean
        ArquivoService arquivoService(@Value("${app.upload-dir}") String pasta) {
            return new ArquivoService(pasta);
        }
    }

    @Test
    void imagemSalvaRetornaCaminhoRelativoServidoPeloBackend() throws Exception {
        try (var contexto = new AnnotationConfigWebApplicationContext()) {
            contexto.setServletContext(new MockServletContext());
            TestPropertySourceUtils.addInlinedPropertiesToEnvironment(
                contexto, "app.upload-dir=" + pasta.toString().replace("\\", "\\\\"));
            contexto.register(Configuracao.class);
            contexto.refresh();

            byte[] imagem = {(byte) 0x89, 'P', 'N', 'G', 1, 2, 3, 4};
            var arquivo = new MockMultipartFile("foto", "foto.png", "image/png", imagem);
            String url = contexto.getBean(ArquivoService.class).salvar(arquivo);
            assertTrue(url.matches("/uploads/[0-9a-f-]{36}\\.png"));
            assertTrue(Files.exists(pasta.resolve(url.substring("/uploads/".length()))));
            MockMvcBuilders.webAppContextSetup(contexto).build().perform(get(url))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(imagem));
        }
    }
}
