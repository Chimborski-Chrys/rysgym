# App móvel (Android e iOS)

O RysGym tem dois modos a partir do mesmo código:

| | **Web / PWA** (padrão do repositório) | **App móvel** (`VITE_MOBILE=1`) |
|---|---|---|
| Onde roda | Em qualquer navegador, instalável na tela inicial | Nativo no Android e iPhone (casca Capacitor) |
| Contas | Login com Google ou código por e-mail (Supabase) | Nenhuma: o aparelho é a conta |
| Dados | No aparelho e sincronizados com o Supabase | Ficam no aparelho, em arquivo na área privada do app |
| Lembretes | Não tem | Notificações locais nativas |
| Mídia dos exercícios | CDN pública, ou local no Docker (`img/`, `gif/`) | Carregada de CDN pública |
| Painel administrativo | Sim, para administradores | Não |

O modo móvel não fala com o Supabase: não tem tela de login, sincronização nem telemetria.
Quem usa o APK não aparece no painel administrativo.
O estado é espelhado do `localStorage` para `rysgym-state.json`, na pasta privada do app, a cada
alteração. O iOS pode apagar o armazenamento do WebView sob pressão de memória, então esse arquivo
é a cópia durável, restaurada na abertura. Os backups saem pelo menu de compartilhamento do sistema.

## Pré-requisitos

- Node.js 20 ou superior.
- **Android:** Android Studio (inclui o SDK). Java 21 para o Gradle.
- **iOS:** um Mac com Xcode 15 ou superior e CocoaPods (`brew install cocoapods`).
  Uma conta Apple gratuita basta para rodar o app no seu próprio iPhone.

## Configurar antes do build

1. Troque o ID do aplicativo. O valor de exemplo `com.example.rysgym` precisa ser substituído por um ID seu,
   no formato `com.seudominio.rysgym`, em três lugares:
   - `frontend/android/gradle.properties`: variável `APP_ID`.
   - `frontend/capacitor.config.json`: campo `appId`. Deve ser igual ao `APP_ID`.
   - `frontend/ios/App/App.xcodeproj`: bundle identifier, no Xcode, em *Signing & Capabilities*.
2. Após mudar o `capacitor.config.json`, rode `npx cap sync` (o `build:mobile` já faz isso).

## Build e execução

```bash
cd frontend
npm install
npm run build:mobile        # build com VITE_MOBILE=1 e cap sync para android/ e ios/

npx cap open android        # abre o Android Studio: rode no emulador ou no aparelho
npx cap open ios            # abre o Xcode (só no Mac): escolha seu time de assinatura e rode
```

O `npm run build:mobile` aponta a mídia para a CDN e copia o build para os projetos nativos.
Rode-o de novo a cada alteração do código web antes de compilar o app nativo.

> **Atenção:** depois do `build:mobile`, a pasta `frontend/dist` contém o build móvel.
> Para publicar o site, rode `npm run build` de novo antes.

## Ícones e tela de abertura

O arquivo `frontend/resources/icon.svg` tem 1024×1024 pixels e é a fonte dos ícones.
Gere os recursos de todas as plataformas com:

```bash
cd frontend
npx @capacitor/assets generate --iconBackgroundColor '#0c0e12' --splashBackgroundColor '#0c0e12'
```

Se o gerador não aceitar o SVG, exporte o arquivo para `resources/icon.png` em 1024×1024 e rode de novo.

## Distribuição

O app não é publicado nas lojas. A instalação é feita pelo APK assinado por você, ou pelo iOS
com a conta gratuita.

### Android: gerar e assinar o APK

```bash
cd frontend && npm run build:mobile
cd android && ./gradlew assembleRelease
# saída: app/build/outputs/apk/release/app-release-unsigned.apk
```

Crie a keystore uma única vez e guarde-a com segurança. Atualizações precisam ser assinadas com a
mesma chave, ou o Android recusa instalar a nova versão por cima da antiga:

```bash
keytool -genkeypair -keystore minha.keystore -alias rysgym -keyalg RSA -validity 10950
```

Depois, alinhe e assine (as ferramentas `zipalign` e `apksigner` vêm com o Android SDK build-tools):

```bash
zipalign -f -p 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks minha.keystore --ks-key-alias rysgym --out rysGym.apk aligned.apk
```

Para instalar, copie o APK para o aparelho. O Android pede permissão para instalar apps de fora
da loja, na primeira vez.

### iPhone

A Apple não permite instalar apps fora da App Store por arquivo. As opções gratuitas são:

- **PWA** (recomendado): abra o endereço do site no Safari →
  Compartilhar → *Adicionar à Tela de Início*. Funciona em tela cheia, com login e sincronização.
- **Xcode com assinatura gratuita**: abra `frontend/ios/` no Xcode, escolha sua conta Apple como time
  e rode no seu iPhone. A assinatura expira em 7 dias, e é preciso rodar de novo para renovar.
- **AltStore**: automatiza essa renovação de 7 dias pela rede Wi-Fi, com um app companheiro no Mac.

### Notas para quem mantém o projeto

- Aumente `versionCode` e `versionName` em `frontend/android/app/build.gradle` a cada versão, e mantenha
  `versionName` igual à `version` de `frontend/package.json`. O `versionCode` precisa crescer sempre,
  ou a atualização não instala por cima da versão anterior.
- O app pede permissão de notificações só quando o lembrete de dia de treino é ativado. No Android,
  declara `SCHEDULE_EXACT_ALARM` para o lembrete disparar no minuto marcado.
- O projeto está sob AGPL-3.0. Veja [NOTICE.md](../NOTICE.md) e [LICENSE](../LICENSE) antes de distribuir o app.
