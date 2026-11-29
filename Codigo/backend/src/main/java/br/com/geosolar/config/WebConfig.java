package br.com.geosolar.config;

import br.com.geosolar.service.ArquivoService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final ArquivoService arquivoService;

    public WebConfig(ArquivoService arquivoService) {
        this.arquivoService = arquivoService;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String local = arquivoService.getPasta().toUri().toString();
        if (!local.endsWith("/")) {
            local += "/";
        }
        registry.addResourceHandler("/uploads/**").addResourceLocations(local);
    }
}