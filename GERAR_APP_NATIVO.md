# Como gerar o aplicativo nativo (.apk Android / iPhone) — Rosa Flor de Papel

Este projeto já está totalmente configurado com **Capacitor 7**, projeto Android pronto na pasta `android/`, sua **logo oficial** aplicada em todos os ícones e tela de abertura (`#FEECE0`), e funcionamento **100% offline**.

## Opção A — Mais fácil: baixar o `.apk` pronto pelo GitHub (sem instalar nada no PC)

1. Exporte/conecte este projeto ao **GitHub** pelo botão do GitHub aqui no AI Studio.
2. Abra o repositório criado no GitHub e clique na aba **Actions**.
3. Clique no workflow **Gerar APK Android** (ele roda automaticamente ao enviar o código, ou clique em **Run workflow**).
4. Ao finalizar (cerca de 2 a 4 minutos), baixe o arquivo **`RosaFlorDePapel-Android-APK`**.
5. Extraia o arquivo `app-debug.apk`, envie para o seu celular Android e toque para instalar (se pedir, permita instalar apps de fontes desconhecidas).

## Opção B — Gerar pelo computador com Android Studio

1. Baixe o código do GitHub para o seu computador.
2. No terminal, dentro da pasta do projeto, execute:
   ```bash
   npm install
   npm run build:mobile
   npm run cap:android
   ```
3. No **Android Studio**, vá em **Build → Build Bundle(s) / APK(s) → Build APK(s)** (ou gere um `.aab` assinado se quiser publicar na Google Play).

## Opção C — Gerar para iPhone / iPad (precisa de Mac + Xcode)

1. No Mac, dentro da pasta do projeto, execute:
   ```bash
   npm install
   npx cap add ios
   npm run cap:sync
   npm run cap:ios
   ```
2. No **Xcode**, escolha seu iPhone conectado ou gere o arquivo para TestFlight / App Store.

---

### Observação sobre dados e backup
No aplicativo nativo, os dados (encomendas, caixa, insumos e ajustes) ficam salvos diretamente no aparelho e funcionam sem internet. Use **Ajustes → Exportar backup / Importar backup** sempre que quiser guardar uma cópia de segurança ou transferir tudo entre celular e computador.
