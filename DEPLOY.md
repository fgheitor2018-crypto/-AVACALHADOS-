# Publicação do app A.E. Avacalhados (passo a passo)

## 0. Antes de começar
Você precisa de contas gratuitas em **github.com**, **vercel.com**, **supabase.com** (já criada) e **mercadopago.com.br**.

## 1. Banco de dados (Supabase)
As migrações `0001` a `0007` já foram aplicadas no projeto **Socio**. Em outro projeto, rode os arquivos de `supabase/migrations/` em ordem no SQL Editor.
Em **Authentication → URL Configuration**:
- **Site URL**: o endereço final do app (ex.: `https://avacalhados.vercel.app`)
- **Redirect URLs**: `https://SEU-ENDERECO/auth/callback`
Em **Authentication → Providers → Email**: mantenha **Confirm email** ligado.
Em **Authentication → Rate Limits / Emails**: para muitos cadastros por hora, configure um SMTP próprio (o e-mail padrão do Supabase tem limite baixo).

## 2. Código no GitHub
Crie um repositório **privado** e envie o conteúdo da pasta `avacalhados` (o `.gitignore` já protege o `.env.local`).

## 3. Hospedagem (Vercel)
1. Em vercel.com: **Add New → Project**, escolha o repositório. Framework: Next.js (automático).
2. Em **Environment Variables**, cadastre (valores do seu painel, nunca no código):
   | Nome | Onde pegar |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API (anon public) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API (service_role). Segredo! |
   | `MERCADOPAGO_ACCESS_TOKEN` | Mercado Pago → Credenciais |
   | `MERCADOPAGO_WEBHOOK_SECRET` | Mercado Pago → Webhooks |
   | `NEXT_PUBLIC_APP_URL` | O endereço final com https, sem barra no fim |
3. Clique em **Deploy**. Anote o endereço gerado.
4. Se o endereço mudar (domínio próprio), atualize `NEXT_PUBLIC_APP_URL` e as URLs do Supabase, e faça **Redeploy**.

## 4. Primeiro superadministrador
1. Cadastre-se no app em `/cadastro` e confirme o e-mail.
2. Supabase → Authentication → Users: copie o seu **UID**.
3. SQL Editor: `insert into admin_roles (user_id, role) values ('SEU-UID', 'superadmin');`
4. Abra `/painel` e toque em **Painel da diretoria**.

## 5. Mercado Pago em TESTE primeiro
1. Credenciais de teste no `MERCADOPAGO_ACCESS_TOKEN`.
2. Webhooks: URL `https://SEU-ENDERECO/api/webhooks/mercadopago`, evento **Pagamentos**; copie a assinatura secreta para `MERCADOPAGO_WEBHOOK_SECRET` e faça Redeploy.
3. Pague um Pix com um comprador de teste e confira: pagamento "Pago", sócio "Ativo", movimento no painel financeiro.
4. Teste também: clicar duas vezes em "Pagar" (deve reaproveitar a cobrança) e pagar a mesma mensalidade duas vezes (deve marcar duplicado).

## 6. Ir para produção
1. Troque para as credenciais de **produção** (Access Token e a assinatura do webhook de produção) e faça Redeploy.
2. Faça um pagamento real de R$ 10,00 com a própria conta e confira o fluxo completo.
3. Divulgue o endereço. No celular: abrir o site → menu do navegador → **Adicionar à tela inicial** (o app é instalável).

## Rotinas automáticas (já ativas no Supabase)
- Todo dia às 06:00 (Brasília): sócio ativo sem mensalidade do mês paga depois do dia 10 vira inadimplente.
- A cada 15 minutos: Pix vencido passa para "expirado".

## Cuidados
- Nunca compartilhe `SUPABASE_SERVICE_ROLE_KEY`, `MERCADOPAGO_ACCESS_TOKEN` nem o segredo do webhook. Se vazarem, gere novos e atualize na Vercel.
- Faça backup: Supabase → Database → Backups.
- Revise o **Registro de ações** do painel de vez em quando.

---

# Publicação no Netlify (alternativa à Vercel)
Já existe o site **ae-avacalhados-socio** (endereço: https://ae-avacalhados-socio.netlify.app) com `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `NEXT_PUBLIC_APP_URL` configuradas e acesso público liberado.

1. Envie o projeto para um repositório **privado** no GitHub.
2. No Netlify, abra o site **ae-avacalhados-socio** → **Project configuration → Build & deploy → Continuous deployment → Link repository** e escolha o repositório. O arquivo `netlify.toml` já traz o comando de build e o plugin do Next.js.
3. Em **Project configuration → Environment variables**, adicione, marcando **Contains secret values**:
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `MERCADOPAGO_ACCESS_TOKEN`
   - `MERCADOPAGO_WEBHOOK_SECRET`
4. Faça **Deploys → Trigger deploy → Deploy site**.
5. No Supabase, em **Authentication → URL Configuration**: Site URL `https://ae-avacalhados-socio.netlify.app` e Redirect URL `https://ae-avacalhados-socio.netlify.app/auth/callback`.
6. No Mercado Pago, o webhook usa `https://ae-avacalhados-socio.netlify.app/api/webhooks/mercadopago`.
Depois siga os itens 4 a 6 do guia acima (administrador, teste e produção).
