# RysGym

App de treino para academia: plano semanal, treino guiado com cronômetro de descanso, registro
de carga e repetições por exercício, evolução e histórico. Funciona no celular como aplicativo
instalável (PWA) e também como APK Android.

Este guia mostra as funcionalidades e, passo a passo, como colocar o app no ar e preencher
cada variável.

## Funcionalidades

**Planejar**
- Plano semanal com uma rotina por dia, e troca ou folga pontual em um dia específico.
- Biblioteca de exercícios pesquisável, com imagens, demonstrações animadas e instruções.
- Exercícios personalizados, além dos da biblioteca.
- Plano inicial pronto para quem está começando.
- Compartilhar o plano em arquivo para outra pessoa importar, ou imprimir/salvar em PDF.

**Treinar**
- Treino guiado, série por série, com cargas pré-preenchidas a partir da última sessão.
- Cronômetro de descanso com alerta sonoro.
- Exercícios por repetições, por tempo, cardio (tempo e velocidade), peso corporal e por lado.
- Superséries.
- Progressão de carga por regra: linear, Greyskull LP e dupla progressão.
- Detecção de recordes e 1RM estimado por exercício.

**Acompanhar**
- Histórico completo dos treinos.
- Evolução de carga e estatísticas por exercício.
- Mapa muscular mostrando o que foi treinado e mapa de atividade (dias treinados).
- Gráfico opcional de peso corporal com meta.

**Conta e dados**
- Login com Google ou com código enviado por e-mail. Não existe senha.
- Modo convidado: usa o app sem conta, com os dados só no aparelho.
- Sincronização entre aparelhos para quem tem conta. O app grava primeiro no aparelho e
  sincroniza quando há internet, então dá para treinar sem sinal.
- "Sair de todos os dispositivos".
- Excluir a conta e todos os dados pelo próprio app.
- Exportação e restauração de backup completo em JSON.
- Importação de histórico do FitNotes, Strong, Hevy e Apple Health.
- Página de apresentação com a seção "Instale no seu celular": botão de instalar o PWA e, se `VITE_APK_URL` estiver definido, o download do APK.

**Administração (só na web)**
- Lista de pessoas cadastradas com nome, data de cadastro, total de treinos e último treino.
- Rotinas e histórico de treinos de cada pessoa.
- Bloquear e desbloquear contas.
- O painel não mostra e-mail nem peso corporal.

**App**
- Página de apresentação com capturas reais do app para quem ainda não entrou (só na web).
- Quem já entrou continua logado: o app abre direto nos treinos, sem pedir login de novo.
- Instalável pelo navegador (PWA) no Android e no iPhone.
- APK Android que funciona sem conta e sem internet, com lembrete do dia de treino.
- No APK Android, o cronômetro de descanso continua visível como notificação com contagem regressiva quando você abre outro app, e avisa quando o descanso termina.
- Temas claro e escuro.
- Interface em 12 idiomas, com português do Brasil como padrão.

## Como o projeto é montado

| Parte | Onde fica | Para que serve |
|---|---|---|
| Site (PWA) | Cloudflare Pages **ou** Docker | As telas do app. É um site estático. |
| Login e banco | [Supabase](https://supabase.com) | Login com Google e por e-mail, e banco Postgres com os treinos. |
| Envio de e-mail | Serviço de e-mail (ex.: Resend) | Entrega o código de acesso por e-mail. |

O app não tem servidor próprio: o site fala direto com o Supabase. A proteção dos dados está
nas regras do banco (arquivo `supabase/schema.sql`), que você ativa no passo 2.

Siga na ordem: **Parte 1** (Supabase e Google), depois **Parte 2** (publicar o site, por
Cloudflare ou Docker). A **Parte 3** (APK) é opcional.

---

## Parte 1: Supabase, Google e e-mail

Os nomes dos menus desses painéis mudam com frequência. Se algum não estiver exatamente como
descrito, procure pelo nome da seção.

### Passo 1: criar o projeto no Supabase

1. Cadastre-se em <https://supabase.com> e clique em **New project**.
2. Escolha um nome, a região mais próxima dos seus usuários (para o Brasil, São Paulo) e uma
   senha para o banco. Guarde essa senha em um gerenciador de senhas; o app não a usa.
3. Na sua conta do Supabase, ative a verificação em duas etapas (**Account → Security**). Quem
   entra na sua conta tem acesso a todos os dados.

### Passo 2: criar as tabelas e ativar as regras de segurança

1. No painel do projeto, abra **SQL Editor → New query**.
2. Copie todo o conteúdo do arquivo [`supabase/schema.sql`](supabase/schema.sql), cole e clique
   em **Run**.
3. Abra **Table Editor** e confira que as tabelas `profiles`, `user_state` e `exercise_names` existem e aparecem
   com o RLS ativado (*RLS enabled*).
4. Abra **Advisors → Security Advisor** e confira que não há alerta sobre essas tabelas.

O que as regras garantem:

- Cada pessoa lê e grava apenas os próprios treinos.
- Nenhuma tabela do app guarda e-mail. O e-mail fica só na área de autenticação do Supabase.
- Ninguém consegue se tornar administrador nem se desbloquear pelo app.
- Conta bloqueada só consegue apagar os próprios treinos. O login bloqueado continua existindo, então não dá para se cadastrar de novo com o mesmo e-mail.
- Administradores veem nome, rotinas e treinos dos demais, sem e-mail e sem peso corporal.
- Quem não está logado só lê os nomes de exercícios editados no painel (tabela `exercise_names`); o resto é negado. Só administradores alteram esses nomes.

O arquivo pode ser executado de novo quando for atualizado; ele não apaga dados.

### Passo 3: copiar a URL e a chave pública

Em **Project Settings → API** (ou **API Keys**), copie:

| Valor no painel | Vira a variável | Observação |
|---|---|---|
| Project URL | `VITE_SUPABASE_URL` | Algo como `https://abcdefgh.supabase.co` |
| Chave `anon` ou `publishable` | `VITE_SUPABASE_ANON_KEY` | É pública; pode ir no site. |

Nunca use a chave `service_role` (ou `secret`) no app, em variável do site ou no GitHub. Ela
ignora todas as regras de segurança.

### Passo 4: ativar o login com Google

1. Acesse <https://console.cloud.google.com> com uma conta Google e crie um projeto.
2. Abra **APIs e serviços → Tela de permissão OAuth**. Escolha o tipo **Externo**, informe o
   nome do app e um e-mail de suporte. Depois publique o app (**Publicar aplicativo**); enquanto
   estiver em modo de teste, só os e-mails que você cadastrar conseguem entrar.
3. Abra **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**, tipo
   **Aplicativo da Web**.
4. No Supabase, abra **Authentication → Sign In / Providers → Google**. Copie a **Callback URL**
   mostrada ali (termina em `/auth/v1/callback`).
5. De volta ao Google, cole essa URL em **URIs de redirecionamento autorizados** e crie a
   credencial.
6. Copie o **ID do cliente** e a **Chave secreta do cliente** e cole nos campos do provedor
   Google no Supabase. Ative o provedor e salve.

### Passo 5: ativar o código por e-mail

1. No Supabase, em **Authentication → Sign In / Providers → Email**, deixe o provedor ativado.
2. Em **Authentication → Emails** (modelos), edite o modelo **Magic Link** para mostrar o
   código. O modelo precisa conter `{{ .Token }}`. Exemplo:

   ```html
   <h2>Seu código de acesso</h2>
   <p>Digite este código no RysGym:</p>
   <p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
   <p>Se você não pediu este código, ignore este e-mail.</p>
   ```

3. Configure um serviço de envio. O envio embutido do Supabase é limitado a poucos e-mails por
   hora e serve só para teste. Uma opção com plano gratuito é o [Resend](https://resend.com):
   - Crie a conta, adicione e verifique o seu domínio (o Resend mostra os registros DNS a criar).
   - Crie uma chave de API.
   - No Supabase, abra **Authentication → SMTP Settings**, ative **Custom SMTP** e preencha
     com os dados que o Resend informa (servidor `smtp.resend.com`, usuário `resend`, e a chave
     de API como senha), além do remetente, por exemplo `acesso@seudominio.com.br`.

Se você não tiver domínio próprio para enviar e-mail, pode começar só com o login do Google e
ativar o código por e-mail depois. Nesse caso, desative o provedor Email no item 1.

### Passo 6: informar os endereços do site

Em **Authentication → URL Configuration**:

- **Site URL**: o endereço principal do app, por exemplo `https://rysgym.pages.dev`.
- **Redirect URLs**: adicione cada endereço em que o app será aberto, por exemplo
  `https://rysgym.pages.dev`, `http://localhost:8080` (Docker local) e `http://localhost:5173`
  (desenvolvimento).

Se o endereço não estiver nessa lista, o login com Google volta para o endereço errado ou
falha. Você pode voltar aqui depois de publicar o site, quando souber o endereço definitivo.

### Passo 7: conferir as opções de segurança

Em **Authentication**, confira:

| Opção | Como deixar | Motivo |
|---|---|---|
| Anonymous sign-ins | Desativado | Impede a criação de contas sem identificação. |
| Confirmação e validade do código (Email OTP) | Validade curta, de até 1 hora | Código antigo não deve funcionar. |
| Rate limits | Padrão ou mais restrito | Limita abuso no envio de códigos. |
| Proteção contra bots (CAPTCHA) | Opcional | Vale ativar se houver abuso no envio de e-mails. |

### Passo 8: tornar-se administrador

Faça isto depois de publicar o site (Parte 2):

1. Entre no app com a sua conta.
2. No Supabase, abra **Authentication → Users** e copie o **UID** da sua conta.
3. Em **SQL Editor**, rode, trocando o valor:

   ```sql
   update public.profiles set is_admin = true where id = 'COLE-SEU-UID-AQUI';
   ```

4. Saia do app e entre de novo. O painel administrativo aparece em Configurações.

Só é possível criar administradores por aqui, de propósito: o app não tem essa função.

---

## Parte 2: publicar o site

Escolha uma das duas opções.

### Opção A: Cloudflare Pages (gratuito, sem servidor)

O GitHub Actions publica o site a cada push na branch `main`.

1. **Contas**: cadastre-se em <https://dash.cloudflare.com/sign-up> e em
   <https://github.com/signup>. Crie um repositório seu para este código, mas só envie o código
   no item 6.
2. **Account ID**: no painel da Cloudflare, abra **Workers & Pages** e copie o **Account ID**
   mostrado na lateral.
3. **Token**: em **My Profile → API Tokens → Create Token**, use o modelo **Edit Cloudflare
   Workers**, selecione a sua conta e copie o token (ele aparece uma única vez).
4. **Projeto Pages**: no terminal, com [Node.js](https://nodejs.org/) instalado:

   ```bash
   npx wrangler login
   npx wrangler pages project create NOME_DO_PROJETO --production-branch main
   ```

   Anote o domínio exibido, como `https://NOME_DO_PROJETO.pages.dev`. Se o nome já estiver em
   uso, a Cloudflare acrescenta um sufixo. Coloque esse endereço no passo 6 da Parte 1.
5. **Variáveis no GitHub**: no repositório, abra **Settings → Secrets and variables → Actions**.

   Aba **Secrets**:

   | Nome | Valor |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | O token do item 3 |
   | `CLOUDFLARE_ACCOUNT_ID` | O Account ID do item 2 |

   Aba **Variables**:

   | Nome | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL do Supabase (Parte 1, passo 3) |
   | `VITE_SUPABASE_ANON_KEY` | Chave `anon`/`publishable` do Supabase |
   | `PAGES_PROJECT_NAME` | O nome usado no item 4, sem sufixo e sem `.pages.dev` |
   | `VITE_REPO_URL` | Link público do código-fonte (veja [Licença](#licença-e-créditos)) |
   | `VITE_APK_URL` | Opcional. Link https de download do APK (veja a Parte 3) |
   | `VITE_OWNER_NAME` | Opcional. Nome de quem é responsável pelos dados (veja [Privacidade](#privacidade)) |
   | `VITE_CONTACT_EMAIL` | Opcional. E-mail para pedidos sobre dados (veja [Privacidade](#privacidade)) |

6. **Publicar**:

   ```bash
   git remote set-url origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push origin main
   ```

   Acompanhe em **Actions** no GitHub. Se faltar alguma variável do Supabase, o workflow para
   com uma mensagem dizendo qual.

### Opção B: Docker (seu servidor ou seu computador)

1. Instale o [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows e Mac)
   ou o Docker Engine com o plugin Compose (Linux).
2. Na raiz do projeto, crie o arquivo de variáveis:

   ```bash
   cp .env.example .env
   ```

3. Preencha o `.env`:

   | Variável | Como preencher |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL do Supabase (Parte 1, passo 3) |
   | `VITE_SUPABASE_ANON_KEY` | Chave `anon`/`publishable` do Supabase |
   | `VITE_REPO_URL` | Link público do código-fonte. Pode ficar vazio em uso pessoal. |
   | `VITE_APK_URL` | Link https de download do APK (Parte 3). Vazio esconde o botão. |
   | `VITE_OWNER_NAME` | Nome de quem é responsável pelos dados. Pode ficar vazio em uso pessoal. |
   | `VITE_CONTACT_EMAIL` | E-mail para pedidos sobre dados. Vazio esconde a linha de contato. |
   | `WEB_PORT` | Porta em que o site fica disponível. Padrão: `8080`. |

4. Suba o site:

   ```bash
   docker compose up -d --build
   ```

   Na primeira execução, o serviço `media` baixa cerca de 140 MB de imagens e GIFs dos
   exercícios para `./media`. Depois abra `http://localhost:8080`.
5. Para acesso pelo celular, coloque o site em um domínio com HTTPS, usando um proxy como o
   [Caddy](https://caddyserver.com/) ou o Cloudflare Tunnel na frente da porta `WEB_PORT`.
   A instalação como aplicativo (PWA) exige HTTPS. Adicione o endereço no passo 6 da Parte 1.

As variáveis são embutidas no site durante o build. Depois de mudar o `.env`, rode
`docker compose up -d --build` de novo. Não há dados no servidor para fazer backup: tudo fica
no Supabase.

---

## Parte 3: APK Android (opcional)

O APK funciona sem conta e sem internet: os dados ficam no celular. Quem usa o APK não aparece
no painel administrativo. Para alunos de academia, o PWA é a forma recomendada, porque funciona
em Android e iPhone, tem login e se atualiza sozinho.

1. Instale o [Node.js](https://nodejs.org/) 22 ou mais recente e o
   [Android Studio](https://developer.android.com/studio).
2. Defina o ID do app, no formato de domínio invertido (por exemplo `br.com.seunome.rysgym`),
   trocando o valor de exemplo `com.example.rysgym` em:

   | Arquivo | Campo |
   |---|---|
   | `frontend/android/gradle.properties` | `APP_ID` |
   | `frontend/capacitor.config.json` | `appId` |

   Escolha o ID antes de distribuir. Mudar depois faz o Android tratar o app como outro
   aplicativo.
3. Gere o app:

   ```bash
   cd frontend
   npm install
   npm run build:mobile
   npx cap open android
   ```

   No Android Studio, use **Build → Generate Signed App Bundle or APK**. Guarde o arquivo da
   chave de assinatura e a senha: sem eles não é possível publicar atualizações do mesmo app.
4. **Disponibilizar o APK para download** (opcional): suba o `.apk` assinado em um lugar público
   com https, por exemplo nos Releases do próprio repositório no GitHub. Copie o link direto do
   arquivo e coloque em `VITE_APK_URL`. A página de apresentação passa a mostrar o botão
   **Baixar APK**. A cada versão nova, suba o arquivo novo; se o link mudar, atualize a variável
   e publique o site de novo. O APK precisa ser sempre assinado com a mesma chave, senão o
   Android não deixa atualizar por cima.

Detalhes sobre ícones, assinatura por linha de comando e iPhone estão em
[docs/MOBILE.md](docs/MOBILE.md).

---

## Como os alunos instalam (PWA)

- **Android (Chrome)**: abrir o endereço do site, tocar no menu e em **Instalar aplicativo** ou
  **Adicionar à tela inicial**.
- **iPhone (Safari)**: abrir o endereço do site, tocar em **Compartilhar** e em **Adicionar à
  Tela de Início**.

O iPhone pode apagar os dados locais de um PWA que fica muito tempo sem uso. Quem tem conta
recupera tudo ao entrar de novo.

## Desenvolvimento local

```bash
cd frontend
npm install
```

Crie o arquivo `frontend/.env.local` (ele não vai para o Git):

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

```bash
npm run dev     # site em http://localhost:5173
npm test        # testes
```

Sem essas duas variáveis o app abre só no modo convidado, sem login.

## Resumo das variáveis

| Variável | Onde preencher | Obrigatória | De onde vem |
|---|---|---|---|
| `VITE_SUPABASE_URL` | GitHub (Variables), `.env` ou `frontend/.env.local` | Sim, para ter login | Supabase → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Os mesmos lugares | Sim, para ter login | Supabase → API Keys (chave `anon`/`publishable`) |
| `VITE_REPO_URL` | Os mesmos lugares | Se você hospeda para outras pessoas | Link do seu repositório público |
| `VITE_APK_URL` | Os mesmos lugares | Não | Link https direto do arquivo `.apk` (veja a Parte 3) |
| `VITE_OWNER_NAME` | Os mesmos lugares | Se você hospeda para outras pessoas | Seu nome ou o da organização responsável pelos dados |
| `VITE_CONTACT_EMAIL` | Os mesmos lugares | Se você hospeda para outras pessoas | E-mail para pedidos sobre dados pessoais |
| `PAGES_PROJECT_NAME` | GitHub (Variables) | Só na Cloudflare | Nome do projeto Pages |
| `CLOUDFLARE_API_TOKEN` | GitHub (Secrets) | Só na Cloudflare | Cloudflare → API Tokens |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub (Secrets) | Só na Cloudflare | Cloudflare → Workers & Pages |
| `WEB_PORT` | `.env` | Só no Docker | Você escolhe |
| `APP_ID` / `appId` | Arquivos do Android | Só no APK | Você escolhe |

As credenciais do Google (ID e chave secreta do cliente) e do serviço de e-mail ficam apenas
no painel do Supabase. Elas não entram em nenhum arquivo do projeto.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| A tela de login só mostra o modo convidado | `VITE_SUPABASE_URL` ou `VITE_SUPABASE_ANON_KEY` não estavam definidas no build. |
| O login com Google volta para o endereço errado ou dá erro | O endereço do site não está em **Redirect URLs** (Parte 1, passo 6), ou a Callback URL não foi colada no Google (passo 4). |
| O Google diz que o app não foi verificado ou bloqueia o acesso | A tela de permissão OAuth ainda está em modo de teste. Publique o app. |
| O e-mail chega com um link em vez de um código | O modelo **Magic Link** não contém `{{ .Token }}` (passo 5). |
| O e-mail com o código não chega | O envio embutido atingiu o limite, ou o serviço de e-mail não está configurado (passo 5). |
| Os treinos não sincronizam | O arquivo `supabase/schema.sql` não foi executado, ou a conta foi bloqueada no painel. |
| O painel administrativo não aparece | Falta marcar a conta como administradora (passo 8) ou entrar de novo depois de marcar. |

## Privacidade

O app guarda o e-mail de quem cria conta (na autenticação do Supabase), o nome de exibição e
os treinos. Administradores veem nome e treinos das demais pessoas. Informe isso aos usuários
em uma política de privacidade. O app já oferece o que a LGPD pede de mais básico: exportar os
dados (backup) e excluir a conta com todos os dados.

O texto pronto está na página **Privacidade e seus dados** (`#/privacy`), que descreve só o que o app faz. Preencha `VITE_OWNER_NAME` e `VITE_CONTACT_EMAIL` para identificar o responsável e o contato; revise o texto se você mudar o comportamento do app.

## Licença e créditos

O RysGym é um projeto derivado do openGym, Copyright (C) 2026 Duarte Santos, licenciado sob a
GNU AGPL v3.0. Veja [LICENSE](LICENSE) e [NOTICE.md](NOTICE.md), que também trazem os créditos
de terceiros.

Quem hospeda o serviço para outras pessoas deve disponibilizar o código-fonte, incluindo as
modificações, sob a mesma licença. Defina `VITE_REPO_URL` com o link do seu repositório
público para que ele apareça no app.

O app traz as páginas públicas **Privacidade e seus dados** (`#/privacy`) e **Sobre e licença**
(`#/about`), com links na página de apresentação, no login e nas Configurações. Para quem hospeda
para outras pessoas, preencha `VITE_OWNER_NAME` (responsável pelos dados) e `VITE_CONTACT_EMAIL`
(contato para pedidos sobre dados); vazias, as páginas usam um texto neutro e escondem o e-mail.
Sem `VITE_REPO_URL`, a página Sobre manda pedir o código-fonte ao responsável.
