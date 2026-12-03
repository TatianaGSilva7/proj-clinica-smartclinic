# Build de produção e publicação nas lojas

Passo a passo para gerar o app de produção com o **EAS Build** (serviço de build
da Expo) e enviá-lo para a Google Play e a App Store. Os perfis de build estão
no [`eas.json`](../eas.json).

> **Antes da primeira publicação:** os endereços `*.smartclinic.example` no
> `eas.json` são **exemplos**. Troque pelos endereços HTTPS reais da API da
> clínica. O app de produção não pode apontar para o mock nem usar HTTP.

## 1. Preparação (uma vez)

```bash
npm install -g eas-cli
eas login                 # conta Expo da squad
eas init                  # vincula o projeto à conta (grava o projectId no app.json)
```

O identificador do app já está definido no `app.json`:

| Plataforma | Campo | Valor |
|---|---|---|
| Android | `android.package` | `br.com.smartclinic.app` |
| iOS | `ios.bundleIdentifier` | `br.com.smartclinic.app` |

> Depois da primeira publicação, esse identificador **não pode mudar**. Para a loja,
> ele é outro app.

## 2. Perfis de build

| Perfil | Para quê | Saída |
|---|---|---|
| `development` | build de desenvolvimento (Bluetooth real, testes Maestro) | APK com o dev client |
| `preview` | testar em aparelhos antes de publicar (homologação) | APK instalável |
| `production` | enviar às lojas | AAB (Android) / IPA (iOS) |

```bash
eas build --profile preview --platform android      # APK para testar
eas build --profile production --platform android   # AAB para a Google Play
eas build --profile production --platform ios       # IPA para a App Store (conta Apple Developer)
```

O build roda nos servidores da Expo. No fim, o terminal mostra o link para baixar
o arquivo. A **assinatura** (keystore do Android e certificados da Apple) é criada
e guardada pelo EAS na primeira vez: responda "sim" quando ele perguntar.

## 3. Checklist antes de publicar

- [ ] `version` do `app.json` atualizada (ex.: `1.0.0` → `1.1.0`). O número de
      build sobe sozinho (`autoIncrement`).
- [ ] URLs de produção em HTTPS no perfil `production` do `eas.json`.
- [ ] Sem `MODO_SIMULADO` do Bluetooth ligado no build de produção (`src/services/bluetooth.js`).
- [ ] Testes end-to-end passando (`maestro test .maestro/`, ver [`.maestro/README.md`](../.maestro/README.md)).
- [ ] Ícone, splash e nome do app conferidos.
- [ ] Textos de permissão (câmera, localização, Face ID) revisados no `app.json`.
- [ ] Política de privacidade publicada (obrigatória nas duas lojas, porque o app
      trata dados de saúde e localização).

## 4. Google Play

1. Crie o app no [Google Play Console](https://play.google.com/console) (taxa única
   da conta de desenvolvedor).
2. Preencha a **ficha da loja**: descrição, capturas de tela, ícone 512×512 e
   gráfico de destaque 1024×500.
3. Preencha **Conteúdo do app**: política de privacidade, segurança dos dados
   (dados de saúde, localização e contato), classificação etária e público-alvo.
4. Na primeira vez, envie o AAB manualmente em **Teste interno → Criar versão**.
5. Das próximas vezes, o envio pode ser automático:
   ```bash
   eas submit --profile production --platform android
   ```
   Isso exige uma *service account* do Google Cloud com acesso ao Play Console,
   salva como `google-play-service-account.json` na raiz. **Esse arquivo é
   segredo:** ele não vai para o Git.
6. Promova a versão de **Teste interno** → **Produção** depois de validar.

## 5. App Store

1. É preciso uma conta no [Apple Developer Program](https://developer.apple.com/programs/) (anual).
2. Crie o app no [App Store Connect](https://appstoreconnect.apple.com) com o mesmo
   bundle identifier.
3. Envie o build:
   ```bash
   eas submit --profile production --platform ios
   ```
4. Teste pelo **TestFlight** antes de enviar para revisão.
5. Preencha descrição, capturas, **Privacidade do app** (dados de saúde e
   localização) e envie para revisão da Apple.

## 6. Atualizações

- Mudanças **só em JavaScript** (telas, regras) podem ir por atualização OTA com
  `eas update`, sem passar pela loja (requer configurar `expo-updates`).
- Mudanças **nativas** (nova biblioteca nativa, nova permissão, mudança no `app.json`)
  exigem um build novo e um novo envio às lojas.
