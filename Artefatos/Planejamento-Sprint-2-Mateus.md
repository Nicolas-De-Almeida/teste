# Planejamento da Sprint 2 de Mateus Andrade Motta

Equipe G7 Mentalist, projeto GeoSolar. Continuidade da área de perfil desenvolvida na Sprint 1, com foco na integração das telas aos serviços da equipe.

## Atividades previstas

| ID na equipe | Atividade | Tipo | Critério de aceite |
| --- | --- | --- | --- |
| 11 | Integrar a interface de perfil e privacidade aos endpoints de usuário | CI e AI | Carregar o perfil da sessão, editar e validar os campos, salvar pela API e confirmar os dados após recarregar. Apresentar falhas e sessão expirada. |
| 12 | Integrar Minhas Simulações e o detalhe aos resultados do usuário autenticado | AI | Exibir somente as simulações do usuário autenticado, ordenar por data, buscar por nome ou localização e abrir o resultado correspondente. Tratar lista vazia, acesso não autorizado e falhas. |

CI significa Cadastro de Informações; AI significa Apresentação de Informação.

## Sequência de implementação

1. Alinhar os contratos de perfil, autenticação e resultados com a equipe. As rotas descritas no DOCX são propostas e dependem desse alinhamento.
2. Adaptar a camada de serviço do perfil para consumir a API, com estados de carregamento, validação, sucesso e erro.
3. Conectar o histórico e o detalhe aos resultados vinculados à sessão autenticada, adaptando os campos retornados para os dados apresentados nas telas.
4. Validar salvar e recarregar, falhas da API, sessão expirada, busca, lista vazia, detalhe inexistente e navegação no celular. Registrar as evidências na branch `mateus`.

Nicolas continua responsável pela persistência do cadastro e das edições no banco; Mateus integra essas operações às telas da área pessoal. Lucas fornece os resultados das simulações; o perfil apenas apresenta os valores, sem refazer os cálculos. A identificação do usuário e a autorização devem ser aplicadas no backend, a partir da autenticação.

## Melhoria já realizada nesta entrega

A tela Minhas Simulações recebeu uma busca por nome ou localização que ignora acentos e diferenças entre maiúsculas e minúsculas. A tela apresenta a quantidade encontrada e permite limpar a busca, devolvendo o foco ao campo. A ordenação por data e o acesso ao detalhe foram mantidos.

O estado atual continua sendo uma prévia com `localStorage`. A busca funciona sobre os registros locais existentes; a integração com login, API e MongoDB permanece prevista. As simulações mostradas no documento individual são dados fictícios usados somente no navegador de verificação. Não foram adicionados registros de exemplo automaticamente ao produto.

Validação desta entrega: lint, build e sete testes existentes do serviço aprovados; verificação no navegador de busca sem acentos, cidade, diferenças de caixa, resultado vazio, limpeza e foco, detalhe, separação entre as prévias e largura de 390 px.

## Documentos

- `Planejamento-Sprint-2-Mateus.docx`: individual editável, baseado no exemplo fornecido, com escopo, telas, funcionalidades e exemplos JSON.
- `Planejamento-Sprint-2-Equipe-com-Mateus.pdf`: documento coletivo original com os itens 11 e 12 preenchidos e o detalhamento individual acrescentado ao final.
