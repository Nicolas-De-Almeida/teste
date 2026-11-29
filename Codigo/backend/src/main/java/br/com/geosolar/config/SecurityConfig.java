package br.com.geosolar.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

import jakarta.servlet.DispatcherType;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    // Encriptador de senhas
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Guarda o "quem está logado" dentro da sessão HTTP (cookie JSESSIONID)
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   SecurityContextRepository securityContextRepository) throws Exception {
        http
            .cors(Customizer.withDefaults())          // usa o corsConfigurationSource() do CorsConfig
            .securityContext(ctx -> ctx.securityContextRepository(securityContextRepository))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            // Sem login, responde 401 (em vez de redirecionar para uma página de login)
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            // Nosso login é feito pelos endpoints /api/usuarios/login/**, não pelos padrões do Spring
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .authorizeHttpRequests(auth -> auth
                // Páginas de erro do Spring (sem isso, um erro vira 401)
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                // Lista de profissionais é pública (somente leitura)
                .requestMatchers(HttpMethod.GET,
                        "/api/profissionais/**", "/api/usuarios/csrf", "/api/usuarios/publico/**",
                        "/api/resultados/*", "/api/simulacoes/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/simulacoes").permitAll()
                // Fotos enviadas pelos profissionais são públicas
                .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                // Rotas públicas de usuário
                .requestMatchers("/api/usuarios/cadastrar", "/api/usuarios/login/**", "/api/usuarios/logout",
                        "/api/usuarios/confirmar-email", "/api/usuarios/recuperar-senha",
                        "/api/usuarios/redefinir-senha").permitAll()
                // Todo o resto exige estar logado
                .anyRequest().authenticated()
            );
        return http.build();
    }
}