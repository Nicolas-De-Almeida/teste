package br.com.geosolar;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.core.env.Environment;
import org.springframework.beans.factory.annotation.Autowired;

import java.io.File;

@SpringBootApplication
public class BackendApplication {

    @Autowired
    private Environment env;

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }

    @Bean
    public MongoClient mongoClient() {
        String uri = env.getProperty("MONGODB_URI");

        if (uri == null || uri.isEmpty()) {
            File arquivo = new File(".env");
            throw new IllegalStateException(
                "MONGODB_URI não encontrada. Procurei o .env em: " + arquivo.getAbsolutePath()
                + " (o arquivo existe: " + arquivo.exists() + ")"
            );
        }

        ConnectionString connectionString = new ConnectionString(uri);
        MongoClientSettings settings = MongoClientSettings.builder()
            .applyConnectionString(connectionString)
            .build();

        return MongoClients.create(settings);
    }

    // Banco usado: o MONGODB_DATABASE do .env. Se não existir, usa "geosolar" (o banco do grupo).
    @Bean
    public MongoTemplate mongoTemplate(MongoClient mongoClient) {
        String banco = env.getProperty("MONGODB_DATABASE", "geosolar");
        return new MongoTemplate(mongoClient, banco);
    }
}