# A.E. Avacalhados - Sócio-Torcedor

App de sócio-torcedor com carteirinha digital, mensalidade por Pix (Mercado Pago), painel da diretoria e conteúdo do clube. Guia de publicação: veja `DEPLOY.md`.

## Instalação
```bash
npm install
cp .env.example .env.local   # preencha com suas chaves
npm run dev                  # http://localhost:3000
```

## Supabase
1. Crie um projeto em supabase.com.
2. Em *SQL Editor*, rode `supabase/migrations/0001_schema.sql`.
3. Copie URL, anon key e service role key para `.env.local`.
   A service role key é só do servidor: nunca use `NEXT_PUBLIC_` nela.
4. Para criar o primeiro superadministrador, depois de cadastrar seu usuário:
   `insert into admin_roles (user_id, role) values ('<seu-uuid>', 'superadmin');`

## Mercado Pago (Etapas 5 e 6, ainda não implementadas)
Preencha `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_WEBHOOK_SECRET` com credenciais de **teste** primeiro.

## Segurança do banco
- Sócio lê só os próprios dados; não altera o próprio status.
- Cobranças e pagamentos só são gravados pelo servidor (service role), via webhook validado.
- Índice único impede dois pagamentos aprovados para a mesma mensalidade.
- O QR Code carrega apenas `card_token` (UUID aleatório), sem CPF ou dados pessoais.

## Próximas etapas
Cadastro/login (2), área do sócio e carteirinha (4), Pix (5), webhook (6), painel (7), conteúdo (8), testes (9), publicação (10).

## Etapa 2: autenticação
Rotas: `/cadastro`, `/login`, `/recuperar-senha`, `/redefinir-senha`, `/painel` (protegida).
No Supabase, em **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000` (em produção, o endereço real do app)
- Redirect URLs: `http://localhost:3000/auth/callback` (e o equivalente em produção)

## Etapa 4: carteirinha digital
- `/painel`: carteirinha com foto, número, situação e QR Code.
- Fotos ficam no bucket privado `avatars` (até 2 MB; JPG, PNG, WebP), acessadas por link temporário.
- O QR aponta para `NEXT_PUBLIC_APP_URL/admin/validar/<card_token>`. Só a diretoria logada vê o resultado.
- Rode também `supabase/migrations/0002_storage_and_grants.sql` (já aplicada no projeto Socio).
- Defina `NEXT_PUBLIC_APP_URL` com o endereço real do app antes de gerar carteirinhas em produção.

## Etapa 5: Pix com Mercado Pago
1. Em mercadopago.com.br/developers, crie uma aplicação (Suas integrações → Criar aplicação, Checkout Transparente / API de pagamentos).
2. Em **Credenciais de teste**, copie o **Access Token** para `MERCADOPAGO_ACCESS_TOKEN` no `.env.local`. Use SOMENTE credenciais de teste até validar tudo.
3. Pagador de teste: crie usuários de teste no painel do Mercado Pago (vendedor e comprador).
4. O valor vem do plano no banco (R$ 10,00), nunca do navegador. Cada mensalidade tem 1 cobrança aberta por vez.
5. O `notification_url` só é enviado quando `NEXT_PUBLIC_APP_URL` começa com `https://` (o Mercado Pago não alcança localhost). A confirmação automática (webhook) é a Etapa 6; até lá o pagamento não muda para "Pago" sozinho.

## Etapa 6: webhook e confirmação automática
1. Publique o app com HTTPS (ou use um túnel como ngrok/Cloudflare Tunnel em testes) e defina `NEXT_PUBLIC_APP_URL`.
2. No Mercado Pago: **Suas integrações → sua aplicação → Webhooks → Configurar notificações**.
   - URL: `https://SEU-DOMINIO/api/webhooks/mercadopago`
   - Evento: **Pagamentos**
   - Salve e copie a **assinatura secreta** para `MERCADOPAGO_WEBHOOK_SECRET`.
3. Fluxo: valida a assinatura (HMAC-SHA256) → registra o evento (idempotente) → consulta o pagamento na API do Mercado Pago → confere referência e valor → `confirm_payment()` ativa o sócio numa única transação.
4. Pagamento duplicado da mesma mensalidade fica marcado (`is_duplicate`) e vai para `audit_logs`. Estornos nunca rebaixam um pagamento sozinhos: viram alerta no `audit_logs`.
5. Testes: `npm test`.

## Etapa 7: painel administrativo
Rotas em `/admin` (só quem tem linha em `admin_roles`):
- `/admin` painel com números, gráfico de 6 meses e movimentações (todos os níveis).
- `/admin/socios`, `/admin/socios/novo`, `/admin/socios/[id]`: busca por nome/CPF, filtro, cadastro manual, edição, ativar/suspender (superadmin e admin).
- `/admin/financeiro`: transações, detalhes da cobrança, inadimplentes, duplicados, exportação CSV (todos os níveis).
- `/admin/auditoria`: registro de ações (superadmin e admin).
- Níveis: **superadmin** e **admin** gerenciam sócios e clube; **financeiro** só vê painel e financeiro.
- Inadimplência: botão "Atualizar inadimplência" no painel (a Etapa 10 agenda isso por dia).
- Primeiro superadmin: `insert into admin_roles (user_id, role) values ('<uuid do seu usuário>', 'superadmin');`

## Etapa 8: notícias, jogos e comunicados
- Público: `/` (banners, notícias, próximos jogos), `/noticias`, `/noticias/[id]`, `/jogos`.
- Sócio logado: comunicados e próximos jogos em `/painel`.
- Diretoria (`superadmin`/`admin`): `/admin/noticias`, `/admin/jogos` (inclui lançar resultado), `/admin/comunicados`, `/admin/banners`, `/admin/ajustes`.
- Imagens vão para o bucket público `club-media` (JPG/PNG/WebP até 3 MB, conferidas pelo conteúdo do arquivo). Só o servidor grava.
- Comunicados só são lidos por usuários logados (RLS).
- Rode `supabase/migrations/0005_club_content.sql` (já aplicada no projeto Socio).
- Rode `supabase/migrations/0005_club_content.sql` (já aplicada no projeto Socio).

## Etapa 9: verificação
- `npm test`: 10 testes (assinatura do webhook, status do Mercado Pago, CSV, textos do clube).
- Regras de acesso testadas no banco com usuários simulados (anônimo, sócio, financeiro, admin): sócio vê só o próprio, não se ativa, não troca CPF, não cria pagamento nem vira admin; financeiro não gerencia sócios; só o servidor confirma pagamentos.
- Alertas restantes do verificador do Supabase são intencionais: `is_admin()` e `has_role()` precisam ser executáveis porque as políticas RLS os usam (devolvem só "sim/não" sobre o próprio usuário); `admin_dashboard()` e `validate_member_card()` checam a diretoria por dentro.
- Migração `0006_security_hardening.sql` (já aplicada) também remove um gatilho antigo `on_signup` que duplicava o cadastro de perfil.

## Etapa 10: publicação
- `DEPLOY.md`: passo a passo (Supabase, GitHub, Vercel, administrador, Mercado Pago teste e produção).
- `0007_scheduled_jobs.sql` (já aplicada): rotina diária de inadimplência e expiração de Pix a cada 15 minutos.

## Confirmação sem webhook (alternativa)
`GET /api/pagamentos/[id]` consulta o Mercado Pago pelo servidor enquanto o Pix está pendente e confirma com as mesmas conferências do webhook (referência e valor). Assim o app funciona mesmo sem configurar o webhook; o webhook pode ser ligado depois como reforço.

## Abacate Pay (provedor alternativo de Pix)
- Defina `PAYMENT_PROVIDER=abacatepay` e `ABACATEPAY_API_KEY` (chave de modo desenvolvimento = testes; chave de produção = dinheiro real).
- O app cria o QR (`POST /v2/transparents/create`, method PIX) e o servidor consulta o status (`GET /v2/transparents/check`) enquanto o sócio espera. Não depende de webhook.
- O valor é conferido na criação da cobrança (a resposta deve trazer o mesmo valor do plano) e o pagamento só é confirmado pelo servidor, via `confirm_payment()`.
- Migração `0008_payment_provider.sql` (já aplicada no projeto Socio).
- A chave de API precisa das permissões `TRANSPARENT:CREATE` e `CHECKOUT:READ`. O modo de testes simula o pagamento com `POST /v2/transparents/simulate-payment`.
