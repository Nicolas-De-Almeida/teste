# GeoSolar

O **GeoSolar** é uma plataforma web desenvolvida para auxiliar na análise de viabilidade da instalação de sistemas de energia solar em imóveis e terrenos.

Por meio da localização do imóvel e de informações sobre o consumo de energia elétrica, a plataforma permitirá estimar a geração solar, a economia financeira, o investimento necessário e o prazo de retorno. Também oferecerá uma área para encontrar profissionais especializados em instalação e manutenção de sistemas fotovoltaicos.

## Alunos integrantes da equipe

- Gustavo Ryan Gomes Guedes
- Lucas Gomes Esteves da Silva
- Luiz Gustavo Moura
- Mateus Andrade Motta
- Nicolas Rodrigues Bessa de Almeida
- Warlley Silva Baião Braga

## Professores responsáveis

- Danilo de Quadros Maia Filho
- Diego Augusto de Faria Barros
- Laís Soares Caldeira

## Instruções de utilização

### Pré-requisitos

- Node.js e npm
- Java JDK compatível com a versão configurada no projeto
- MongoDB

### Tecnologias utilizadas

- **Frontend:** React, JavaScript, Vite e Tailwind CSS.
- **Backend:** Java e Spring Boot.
- **Banco de dados:** MongoDB.
- **Gerenciamento de dependências:** npm e Maven.

### Executando o frontend

Na raiz do repositório, execute:

```bash
cd Codigo/frontend
npm install
npm run dev
```

Acesse o endereço local informado pelo Vite.

### Executando o backend

Em outro terminal, na raiz do repositório, execute:

```bash
cd Codigo/backend
./mvnw.cmd spring-boot:run
```

No Linux ou macOS, utilize `./mvnw spring-boot:run`.

### Banco de dados

O backend está preparado para utilizar MongoDB. Configure a variável de ambiente `MONGODB_URI` conforme o exemplo disponível em `Codigo/backend/.env.example`.

A conexão com o banco precisa estar configurada e acessível para as funcionalidades que dependem dela.

### Estado do desenvolvimento

A Sprint 1 possui frontend demonstrativo integrado. Para a demonstração, execute somente o frontend; backend, MongoDB e JSON server não são necessários. Os registros fictícios estão centralizados em `Codigo/frontend/src/data/dadosDemonstrativos.json`. Login, cadastro, recuperação e resultados são identificados como demonstração, sem autenticação, cálculo real ou persistência no servidor. Consulte `Documentacao/Integracao-Sprint-1.md` para validações, limitações e pendências de segurança antes do merge.
