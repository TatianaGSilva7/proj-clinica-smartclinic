# Testes end-to-end (Maestro)

Os fluxos simulam um usuário de verdade tocando no app: login, agendar e
cancelar consulta, agenda do médico, cadastro da recepção e sair da conta.

## Pré-requisitos

1. [Maestro](https://maestro.mobile.dev) instalado (`curl -fsSL "https://get.maestro.mobile.dev" | bash`;
   no Windows, pelo WSL).
2. Um emulador Android (ou aparelho com depuração USB) com um **build de
   desenvolvimento** do app instalado: `npx expo run:android`.
   O Expo Go não serve aqui, porque o Maestro abre o app pelo pacote
   (`br.com.smartclinic.app`).
3. As APIs simuladas no ar, cada uma num terminal:
   `npm run mock-api`, `npm run auth-api` e `npm run sms-api`.

## Rodando

```bash
maestro test -e APP_ID=br.com.smartclinic.app .maestro/
```

Um fluxo só:

```bash
maestro test -e APP_ID=br.com.smartclinic.app .maestro/02-agendar-e-cancelar.yaml
```

## Observações

- Cada fluxo começa com `clearState`, então não depende do anterior.
- O fluxo 02 marca e cancela uma consulta real no `mockup/db.json`. Ela fica
  como "Cancelada" no histórico da Fernanda.
- O fluxo 02 usa a quarta-feira do Dr. Rafael (14h–18h). Numa quarta depois
  das 17h30 não sobra horário livre e o fluxo falha. Nesse caso, rode em outro dia.
