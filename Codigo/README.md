# Código do Projeto

Mantenha neste diretório todo o código do projeto. Se necessário, descreva neste arquivo aspectos relevantes da estrutura de diretórios criada para organização do código.

## Administração de profissionais

Uma conta com `tipo_usuario` igual a `ADMIN` deve ser provisionada de forma segura diretamente no banco de dados; o cadastro público não cria administradores. Entre com o e-mail e a senha da conta pela opção de login de consumidor e acesse `/admin/profissionais` pelo nome no cabeçalho.

O campo `senha_hash` da conta deve conter um hash BCrypt da senha, não a senha em texto. Uma alternativa é cadastrar uma conta de consumidor pelo site e, após verificar que é a conta correta, alterar somente seu `tipo_usuario` para `ADMIN` no banco. Para uma conta já criada, use "Esqueceu a senha?" na opção consumidor para definir uma senha pelo e-mail cadastrado; o envio de e-mail precisa estar configurado.

O painel lista somente profissionais pendentes. A aprovação ou rejeição exige confirmação, e a rejeição exige um motivo de até 500 caracteres, mostrado ao profissional em seu perfil. Decisões não podem ser alteradas pelo painel. Um perfil aprovado só aparece publicamente se o profissional também o configurar como público.

## Tarifas da ANEEL

O cálculo usa uma cópia local dos [dados oficiais da ANEEL](https://dadosabertos.aneel.gov.br/dataset/tarifas-distribuidoras-energia-eletrica), sem consultar a API em tempo real. A cópia inclui tarifas convencionais dos subgrupos B1, B2 e B3 ainda vigentes ou futuras na data de geração do conjunto. O cálculo verifica a vigência de cada tarifa, mas não verifica a idade da cópia: alterações posteriores da ANEEL podem não estar refletidas no resultado.

Para atualizar a cópia em um computador com Python 3 e acesso à ANEEL, execute na raiz do repositório:

```powershell
python Codigo\backend\scripts\atualizar-tarifas-aneel.py
```

O script baixa o CSV oficial e substitui `Codigo\backend\src\main\resources\tarifas-aneel.json`. Faça commit desse arquivo e publique novamente o backend. Se não houver tarifa vigente para a distribuidora e o tipo de imóvel, o cálculo informa o erro e pede a atualização dos dados.

## Localidades

Os cadastros e a edição de perfil usam uma cópia local das unidades federativas e municípios do IBGE, sem depender de uma consulta externa no navegador. Para atualizar, execute `node Codigo\frontend\scripts\atualizar-localidades.mjs` na raiz do repositório, com acesso à [API de localidades do IBGE](https://servicodados.ibge.gov.br/api/docs/localidades), e publique o frontend com o arquivo gerado.

## Fotos de profissionais

As imagens enviadas ficam na pasta local `uploads` do backend e são acessadas por `/uploads/`. O Vite e a Vercel encaminham esse caminho ao backend. Com `VITE_API_URL` configurada, o frontend usa essa origem para as imagens.

No plano gratuito do Render essa pasta é temporária: fotos são perdidas quando o serviço reinicia, é publicado novamente ou fica inativo. Os endereços permanecem no cadastro, mas não recuperam os arquivos apagados; nesse caso, é necessário reenviar as fotos. Esta solução é apenas para o protótipo.

## E-mails de cadastro

Após salvar a conta, o backend tenta enviar a confirmação em segundo plano; o sucesso do cadastro não garante a entrega do e-mail. Falhas aparecem nos logs do backend. Existe uma rota autenticada de reenvio (`POST /api/usuarios/reenviar-confirmacao`), mas ela também depende de um serviço de e-mail funcional. A fila é mantida apenas em memória, por isso uma reinicialização pode interromper os envios pendentes.

O [Render gratuito bloqueia as portas SMTP 25, 465 e 587](https://render.com/docs/free#other-limitations). Para confirmação de e-mail e recuperação de senha funcionarem nesse plano, é necessário configurar um serviço de e-mail acessível por uma porta permitida ou integrar um provedor via HTTPS.