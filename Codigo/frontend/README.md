# GeoSolar — frontend

Inicie o backend na porta 8080 com a variável `MONGODB_URI` apontando para o banco da equipe. Em `Codigo/frontend`, rode `npm ci` e `npm run dev`. O Vite encaminha `/api` para o backend. Em produção, encaminhe `/api` na mesma origem do frontend para manter a sessão HTTP.

No backend em produção, configure `APP_FRONTEND_URL` com a origem HTTPS do frontend (por exemplo, `https://seu-projeto.vercel.app`), sem caminho. Essa origem é autorizada pelo CORS e usada nos links de e-mail; `http://localhost:5173` continua permitido para desenvolvimento. URLs de prévia da Vercel são origens diferentes e não são autorizadas automaticamente.

Em **Minha conta → Editar perfil**, os formulários de consumidor e profissional editam os dados da conta. Depois de salvar, recarregue a página para conferir os dados. O perfil começa privado. Novos profissionais aparecem na lista quando o cadastro está aprovado e **Perfil público** está ativo. No modo conectado, o backend aceita JPG, PNG, GIF e WebP de até 5 MB cada, com até dez fotos de trabalhos.

`VITE_CONTA_SOURCE=demo` ativa a prévia local com contas de exemplo. A prévia usa dados próprios e pode ser executada apenas com Vite.

Verificações do frontend: `npm run lint`, `npm run build` e `npm test`.

A recuperação de senha depende da configuração de e-mail no backend.

O cálculo gera uma prévia temporária na sessão, sem gravar no banco. Após entrar, volte ao resultado e clique em **Salvar simulação** para adicioná-lo a **Minha conta → Minhas simulações**. A sessão guarda até 20 prévias; elas expiram com a sessão ou ao reiniciar o servidor. Contas do modo demonstrativo não salvam no banco.
