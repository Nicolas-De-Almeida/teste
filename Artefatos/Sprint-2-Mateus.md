# Sprint 2 — Mateus

Atualizei a branch `mateus` com a `main` e trabalhei nos itens 11 e 12 do planejamento.

- Perfil e privacidade: leitura, validação, edição e confirmação após salvar. A API é consultada novamente antes de mostrar sucesso.
- Simulações: histórico, busca por nome ou cidade sem acentos, ordem por data e detalhe da conta selecionada.
- Carregamento, nova tentativa, sessão expirada, acesso negado e resultado inexistente.
- Na demonstração, alterações locais ficam separadas por conta. Isso não substitui autenticação.

## Contrato preparado

As rotas abaixo são as propostas do planejamento. **Ainda não existem na `main` incorporada nesta entrega.**

| Método | Rota | Resposta esperada |
| --- | --- | --- |
| GET | `/api/usuarios/me` | Perfil da sessão |
| PATCH | `/api/usuarios/me` | Sucesso ao atualizar o perfil |
| GET | `/api/usuarios/me/simulacoes` | Lista de simulações da sessão |
| GET | `/api/usuarios/me/simulacoes/{id}` | Uma simulação da sessão |

O perfil usa `tipo` (`consumidor` ou `empresa`), `nome`, `cidade`, `uf`, `telefone`, `bio`, `razaoSocial`, `cnpj` e `privacidade`. As preferências são `publico`, `mostrarCidade`, `mostrarEconomia` e `mostrarAvaliacoes`.

Cada simulação usa `id`, `nome`, `localizacao` e `criadaEm` (data ISO). Os números opcionais são `consumoKwh`, `geracaoKwh`, `economiaMensal`, `custoInstalacao`, `potenciaKwp`, `quantidadePlacas` e `retornoMeses`. Zero continua sendo zero; campos ausentes aparecem como não informados. A tela não recalcula resultados.

As chamadas enviam a sessão por cookie. O backend precisa identificar e autorizar a conta, validar os dados e definir a proteção das alterações. Não são enviados IDs de usuário escolhidos na tela. Erros 401 e 403 são apresentados ao usuário; 404 no detalhe mostra simulação não encontrada. Falhas da API nunca são substituídas por exemplos.

## Como conferir

Em `Codigo/frontend`, execute `npm run dev` e abra `/minha-conta`. A demonstração é o padrão e não acessa o backend. O login demonstrativo continua sem autenticação real.

Depois do alinhamento com Nicolas, Lucas e Gustavo, use `.env.local` com `VITE_CONTA_SOURCE=api`. `VITE_API_URL` é opcional; sem ele, as chamadas usam o proxy `/api` já configurado no Vite. Reinicie o frontend após mudar essas opções. A integração real depende dos serviços da equipe e ainda não foi validada contra um servidor.

## Verificação

Lint, build e 14 testes dos serviços de perfil, conta e simulações passaram. Os testes de API usam respostas simuladas.

A suíte geral tem uma falha que já veio da `main`: há profissionais demonstrativos sem usuário correspondente em `dadosDemonstrativos.json`. Os arquivos dos colegas foram preservados.

## Commits

- `3b23b2c` — Atualiza branch mateus com a main.
- `1e6821e` — Integra perfil e privacidade ao serviço da conta.
- `34081bc` — Conecta histórico e detalhe das simulações à conta.
- O último registra esta entrega e a configuração para o backend.
