# Validação do perfil público e avaliações

Validação realizada em 08/11/2026 na branch `warlley`, restrita ao perfil e às avaliações.

## Resultados executados

- Frontend: `npm test` — 17 testes aprovados.
- `npm run lint` e `npm run build` — aprovados.
- Backend: `MONGODB_TEST_URI=<MongoDB local temporário> .\mvnw.cmd test` — 18 testes aprovados, incluindo o teste de integração com banco real, sem testes ignorados.
- MongoDB 8.2.6 temporário iniciado por `mongodb-memory-server` em uma porta local aleatória. O teste cria um banco `geosolar_avaliacoes_test_<UUID>` e o remove ao terminar. Não acessa nem altera o Atlas.

## O que foi validado

Interface React executada em JSDOM, carregando o componente real pelo Vite:
- Visitante visualiza nome, contatos e trabalhos, sem formulário de publicação.
- Consumidor abre o formulário por **Avaliar**, seleciona estrelas e vê o contador e limite de 1000 caracteres.
- Publicação, edição e exclusão atualizam a interface. Comentário com somente espaços é recusado. Cancelar fecha o formulário.
- Conta profissional não pode avaliar.

API Spring MVC com segurança e repositórios reais no MongoDB temporário:
- Perfil público retorna nome, descrição, localização, contato, serviços e trabalhos. ID inexistente retorna 404.
- Sessão de consumidor recebe identidade do servidor e token CSRF. Visitante recebe 401 e profissional recebe 403 nesse endpoint.
- POST gravou no MongoDB; outra requisição GET releu o documento, nome do autor, nota, comentário e média.
- PUT alterou o documento e a média; DELETE removeu o documento; o mesmo consumidor pôde publicar novamente.
- Duplicata pela API retorna 409. Inserção duplicada diretamente pelo repositório é recusada pelo MongoDB. A opção `unique: true` e as duas chaves do índice foram verificadas no banco real.
- Outro consumidor não pode alterar/excluir avaliações. Identidade enviada no corpo não substitui a identidade autenticada.
- Falta de CSRF, falta de sessão e papel profissional bloqueiam publicação.

## Limites e integração da equipe

Os testes autenticam requisições com os mecanismos de teste do Spring Security. Não criam endpoint de login, não contornam a segurança da aplicação e não representam validação do login real da equipe.

O frontend em modo API consulta `GET /api/profissionais/{id}/avaliacoes/sessao` com cookie antes de habilitar avaliação e antes de cada mutação. O servidor retorna a identidade autenticada e o token CSRF; o frontend encaminha `X-CSRF-TOKEN` em POST/PUT/DELETE. Não há flag local que conceda autorização real.

Para a sessão de produção funcionar, a autenticação da equipe precisa fornecer `Authentication.getName()` igual ao ID persistido do consumidor, com autoridade `ROLE_CONSUMIDOR`. O login atual continua demonstrativo e não gera essa sessão. Não foi alterado nesta entrega. A validação no Atlas com login real ainda depende dessa integração e da conexão da aplicação.

O modo demonstrativo continua separado, com avaliações em memória. A persistência definitiva foi validada no modo API com MongoDB real local, não no modo demonstrativo.

A interface foi validada funcionalmente em JSDOM. Não foi feita nova inspeção visual em navegador nem certificação de layout em dispositivos físicos.

## Como repetir

Frontend, em `Codigo/frontend`:

```powershell
npm ci
npm test
npm run lint
npm run build
```

Backend, em `Codigo/backend`, com um MongoDB local de teste ativo:

```powershell
$env:MONGODB_TEST_URI = "mongodb://127.0.0.1:27017/"
.\mvnw.cmd clean test
```

O teste de banco aceita somente conexão local e usa sempre um banco novo com nome gerado, independentemente do banco da URI. Sem `MONGODB_TEST_URI`, somente esse teste é ignorado; os demais continuam executando. Isso não equivale à validação de persistência.

## Conferência com o planejamento individual

O PDF `TIAW - Planejamento Sprint 2 Warlley.pdf` prevê cadastro, edição e exclusão de avaliações e integração do perfil/avaliações ao backend e MongoDB. Também relaciona identificação da empresa, logotipo, descrição, cidade, telefone, e-mail, endereço de referência, galeria ampliável, mapa, média/estrelas/comentários e serviços.

Após a leitura do documento, foi acrescentado suporte a `email_contato` e endereço de referência, incluindo leitura de `localizacao.cidade`, `localizacao.uf` e `localizacao.endereco_referencia` quando o cadastro usa o formato do exemplo. Cadastros no formato anterior continuam aceitos. O endereço só é exibido quando foi informado; dados pessoais não são inventados.

A conferência adicional passou com 17 testes frontend, lint e build. No backend, 18 testes passaram e o teste de MongoDB temporário foi ignorado nesta nova rodada por não haver `MONGODB_TEST_URI`; a execução real anterior permanece registrada acima. O teste adicional verifica cidade, endereço e e-mail público do formato do planejamento.

O documento também exige consumidores autenticados. As regras e a integração com sessão do servidor estão implementadas e testadas com Spring Security; o login definitivo da equipe e sua execução no Atlas continuam fora desta validação. A conclusão da implementação individual não deve ser confundida com uma homologação desse login.
