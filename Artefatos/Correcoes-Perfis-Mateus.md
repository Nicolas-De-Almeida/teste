# Correções dos perfis — branch mateus

## Resultado

A edição usa os componentes, serviços e JSON existentes, sem novas dependências. O commit deve ser aplicado somente à branch `mateus`, sem merge.

| Item | Comportamento |
| --- | --- |
| Privacidade do consumidor | Perfil privado indisponível publicamente; cidade, economia e avaliações exigem consentimento. Autoria de avaliação fica anônima quando necessário. |
| Privacidade do profissional | Lista e detalhe consultam a mesma projeção pública. A cidade e a região são removidas quando ocultadas. |
| Foto e trabalhos | Seleção, prévia, persistência e remoção no cadastro e na edição. Até seis trabalhos; JPG/PNG/WebP até 300 KB cada. |
| Publicação | Status em Minha Conta e na lista. Perfil só entra na listagem com aprovação e privacidade pública. O titular não altera a aprovação. |
| Dados do cadastro | Registro preenchido pelo usuário é salvo no navegador, reaberto pelo seletor de cadastros e sincronizado com o perfil. |
| Base demonstrativa | Exemplos continuam identificados. Foram corrigidos os profissionais sem usuário correspondente no JSON. |

Os cadastros e fotos usam o armazenamento local. A sessão guarda apenas o ID da conta selecionada, e a leitura usa o registro atualizado. Fotos profissionais não são duplicadas no armazenamento do perfil.

## Roteiro

1. Criar consumidor e confirmar nome/cidade em Minha Conta.
2. Editar bio e privacidade. Conferir `/usuarios/:id` com perfil público e depois privado.
3. Em um consumidor com simulações de exemplo, alternar a exibição da economia. Em um autor de avaliação, alternar a identificação pública.
4. Criar profissional com foto e trabalhos. Recarregar, abrir o cadastro salvo e verificar fotos e status pendente.
5. Editar Cadastro, trocar foto, adicionar/remover trabalhos e salvar. Cancelar deve manter o estado anterior.
6. Em um profissional demonstrativo aprovado, alternar Perfil público e Mostrar cidade. Conferir a lista, a busca e o detalhe por ID/slug.
7. Conferir que cadastro pendente não publica mesmo ao ativar Perfil público.
8. Excluir um cadastro local e conferir que não reaparece ao recarregar.

## Limite de integração

O backend desta branch não tem cadastro/login de usuários nem os endpoints de Minha Conta. Esta entrega não cria autenticação, aprovação administrativa ou upload no servidor. A privacidade local controla a apresentação e não constitui autorização contra outra pessoa que tenha acesso ao navegador.

Os exemplos aprovados não representam profissionais verificados. Novos cadastros permanecem pendentes até existir integração administrativa. O modo API e seus contratos anteriores foram preservados, mas não validados contra um servidor.

## Verificação desta alteração

- Casos dos serviços executados em JavaScript isolado com armazenamento e respostas HTTP simulados, incluindo os testes preexistentes.
- Sintaxe JavaScript/JSX validada com parser.
- Imports locais revisados.
- Sem terminal ou navegador de execução disponíveis nesta sessão: `npm test`, `npm run lint`, `npm run build` e o roteiro visual ainda precisam ser executados no ambiente do projeto.
