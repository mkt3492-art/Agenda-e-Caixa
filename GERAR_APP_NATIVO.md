# Como gerar o aplicativo nativo (.apk Android / iPhone) — Rosa Flor de Papel

Este projeto já está totalmente configurado com **Capacitor 7**, pasta **`android/`** pronta, sua **logo oficial** aplicada em todos os ícones e tela de abertura (`#FEECE0`), e funcionamento **100% offline**.

## Opção A — Mais fácil: baixar o `.apk` pronto pelo GitHub (sem instalar nada no PC)

1. Exporte/sincronize este projeto com o **GitHub** usando o botão **GitHub** aqui no AI Studio.
2. Abra o repositório no GitHub e clique em **Add file → Create new file**.
3. Digite o nome exato do arquivo:
   `.github/workflows/build-android-apk.yml`
4. Cole o conteúdo abaixo e clique em **Commit changes**:

```yaml
name: Gerar APK Android

on:
  workflow_dispatch:
  push:
    branches:
      - main
      - master

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Baixar codigo do projeto
        uses: actions/checkout@v4

      - name: Configurar Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Configurar Java 21
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - name: Instalar dependencias
        run: npm install --legacy-peer-deps

      - name: Gerar build web
        run: npm run build

      - name: Sincronizar projeto Android (Capacitor)
        run: npx cap sync android

      - name: Gerar arquivo APK instalavel
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Disponibilizar APK para download
        uses: actions/upload-artifact@v4
        with:
          name: RosaFlorDePapel-Android-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
```

5. Clique na aba **Actions** do repositório, aguarde cerca de 2 a 4 minutos e baixe o arquivo **`RosaFlorDePapel-Android-APK`**.
6. Extraia o arquivo `app-debug.apk`, envie para o celular Android e toque para instalar.

## Opção B — Gerar pelo computador com Android Studio

1. Baixe o código do GitHub para o seu computador.
2. No terminal, dentro da pasta do projeto, execute:
   ```bash
   npm install --legacy-peer-deps
   npm run build:mobile
   npm run cap:android
   ```
3. No **Android Studio**, vá em **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Opção C — Gerar para iPhone / iPad (precisa de Mac + Xcode)

1. No Mac, dentro da pasta do projeto, execute:
   ```bash
   npm install --legacy-peer-deps
   npx cap add ios
   npm run cap:sync
   npm run cap:ios
   ```
2. No **Xcode**, conecte o iPhone ou gere o arquivo para TestFlight / App Store.

---

### Observação sobre dados e backup
No aplicativo nativo, os dados ficam salvos diretamente no aparelho e funcionam sem internet. Use **Ajustes → Exportar backup / Importar backup** sempre que quiser guardar uma cópia de segurança ou transferir tudo entre celular e computador.
