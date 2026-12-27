# Seta

Aplicação para organizar atletas de tiro com arco.

## Desenvolvimento

```bash
npm install
npm run dev
```

Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no `.env.local` para conectar a aplicação.

## Contas

O app aceita login com e-mail e senha. O e-mail é usado somente como identificador; o app não envia mensagens. O cadastro de contas é administrativo. A tabela `public.athletes` usa RLS para cada conta acessar somente os próprios registros.

No Supabase, em **Authentication → Sign In / Providers**, mantenha o provedor **Email** ativado e desative **Allow new users to sign up** e **Allow anonymous sign-ins**. Contas criadas pelo comando são confirmadas pela API administrativa e não recebem e-mail.

Para criar uma conta ou redefinir a senha de uma conta existente, preencha `SUPABASE_URL` e `SUPABASE_SECRET_KEY` em `.env.local` e execute:

```bash
npm run user:credentials
```

O comando pergunta o e-mail usado como identificador, cria a conta se ainda não existir ou redefine a senha se já existir. Se encontrar a conta antiga somente com telefone, oferece convertê-la para o e-mail e preservar os atletas vinculados. Ele gera uma senha aleatória de 24 caracteres e a mostra uma única vez no terminal. Anote e entregue a senha por um canal seguro. O comando exige um terminal interativo e não grava a senha em arquivo.

Nunca use a chave secreta em variáveis `NEXT_PUBLIC_` nem a publique em um repositório. O script administrativo lê a chave desse arquivo apenas no processo local.
