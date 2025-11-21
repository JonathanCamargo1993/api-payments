1) Criar ambiente com o Docker

docker-compose up -d

2) Executar migration:

npx prisma migrate dev --name init

3) Executar testes de integração

yarn test:integration

4) Scripts de verificação de código

npm run test:cov - Executa testes com cobertura
npm run format:check - Verifica formatação sem alterar arquivos
npm run type-check - Verifica erros de tipagem TypeScript
npm run verify - Verifica todo o projeto: formatação, lint, tipos e testes
npm run verify:fix - Verifica e corrige: formata, corrige lint, verifica tipos e testes
Use npm run verify antes de commits para garantir que tudo está correto.