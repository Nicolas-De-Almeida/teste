
package br.com.geosolar.config;

import java.util.List;
import java.net.URI;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class CorsConfig {

    @Bean
    public UrlBasedCorsConfigurationSource corsConfigurationSource(
            @Value("${app.frontend-url}") String frontendUrl) {
        URI origem = URI.create(frontendUrl);
        if (!("http".equalsIgnoreCase(origem.getScheme()) || "https".equalsIgnoreCase(origem.getScheme()))
                || origem.getHost() == null || origem.getUserInfo() != null
                || !(origem.getRawPath().isEmpty() || "/".equals(origem.getRawPath()))
                || origem.getQuery() != null || origem.getFragment() != null) {
            throw new IllegalArgumentException("APP_FRONTEND_URL deve ser uma origem HTTP(S), sem caminho.");
        }
        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of(
            "http://localhost:5173",
            frontendUrl
        ));

        config.setAllowedMethods(List.of(
            "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        config.setAllowedHeaders(List.of(
            "Content-Type",
            "Authorization",
            "X-CSRF-TOKEN"
        ));

        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/api/**", config);

        return source;
    }
}
