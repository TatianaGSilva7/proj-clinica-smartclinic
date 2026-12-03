<!--
TEMPLATE — cada squad deve copiar este arquivo para a RAIZ do próprio
repositório do projeto (o app da clínica) e ir preenchendo os campos entre
colchetes [ ] ao longo do semestre, conforme cada funcionalidade é
implementada. Não deixe nenhum "[a preencher]" na versão final (Aula 16).

-->

# Smart Clinic— Sistema de Agendamento para Clínica Médica

> Projeto integrador da Unidade Curricular **Aplicações Mobile**, construído ao longo de 16 aulas.

**Squad:** Henrique Linhares Pinheiro Loiola / Kaique dos Santos Silva / Tatiana das Graças Silva / Victor Lemos Barbosa
          
**Curso:** Superior de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma STADS
**Professor:** Prof. Dr. Maurício Falvo

---

## Sobre o desafio

Este projeto é a resposta à Situação de Aprendizagem Desafiadora da unidade curricular:
criar a aplicação mobile de um sistema de agendamento de consultas para uma clínica
médica, atendendo pacientes e médicos com um aplicativo que vai além do CRUD básico.

O aplicativo consome a API RESTful da clínica (cadastro de pacientes, médicos,
especialidades, horários, agendamento e cancelamento de consultas — toda a comunicação
ocorre via HTTPS por lidar com dados sensíveis de pacientes) e integra:

- **Recursos nativos do dispositivo:** câmera, Bluetooth, GPS e biometria.
- **Recursos de plataforma:** notificações locais/push, mapas, SMS e processamento em
  segundo plano (background), com uso de multithread para não travar a interface.
- **Web Services de terceiros:** notificação push, gateway de SMS e provedor de mapas.

## Funcionalidades

Checklist dos entregáveis previstos na Situação de Aprendizagem Desafiadora do Plano de
Ensino. Marque conforme cada item for implementado pela squad — cada aula do curso avança
alguns destes itens.

- [x] Protótipo wireframe das interfaces da aplicação (Figma) 
- [x] Projeto do aplicativo configurado e versionado no Git 
- [x] Cadastro de foto de perfil (paciente e médico) via câmera do dispositivo 
- [x] Login com biometria implementado para médico/recepção 
- [x] Geolocalização (GPS) com cálculo de distância/tempo até a clínica 
- [x] Importação de sinais vitais de um periférico via Bluetooth antes da consulta
      (modo simulado por padrão — ver [Como executar](#como-executar))
- [x] Implementação das interfaces de listagem (leitura) para pacientes, médicos,
      especialidades e horários, consumindo a API RESTful
- [x] Operações de escrita (cadastro/edição/exclusão) para pacientes, médicos,
      especialidades e horários 
- [x] Integração inicial com os endpoints de usuários e login, via HTTPS
      (mock local em HTTP — ver [Segurança da comunicação](#segurança-da-comunicação-http--https))
- [x] Identificação dos recursos que dependem de Web Services de terceiros
      (ver [Web Services de terceiros](#web-services-de-terceiros))
- [x] Notificação local/push como lembrete de consulta agendada (notificação local)
- [ ] Processamento multithread para tarefas pesadas não travarem a interface
      (a sincronização roda fora da thread da interface; falta tarefa pesada dedicada)
- [x] Sincronização da agenda em segundo plano (tarefa/serviço background)
- [x] Mapa exibindo a localização da clínica dentro do aplicativo
- [x] Confirmação/cancelamento de consulta enviado por SMS (gateway simulado)
- [x] Funcionalidade de agendamento de consultas (paciente)
- [x] Funcionalidade de listagem das consultas agendadas
- [x] Funcionalidade de cancelamento de consulta
- [x] Funcionalidade de visualização de agenda para o médico
- [ ] Aplicação com testes end-to-end rodando com sucesso
      (fluxos escritos em `.maestro/`; falta executar num build de desenvolvimento)
- [x] Documentação do sistema — [guia do usuário](Docs/GUIA_DO_USUARIO.md) e técnica (este README)
- [ ] Build de produção gerado e documentação dos passos de publicação nas lojas (App
      Store/Google Play) — passos em [Docs/PUBLICACAO.md](Docs/PUBLICACAO.md); falta gerar o build
- [ ] Versão final do aplicativo pronta para apresentação 

## Telas principais

<!-- Documentem cada tela conforme forem construindo, descrevendo função e navegação. -->

| Tela | Funcionalidade | Navega para |
|---|---|---|
| Login biométrico | Tela inicial do app. Confere sensor, biometria cadastrada e token no cofre; com os três, libera a sessão salva pela digital. A biometria não autentica na API: só destranca o token já guardado. Link **Entrar com e-mail e senha** sempre visível. | Home (digital confirmada), Login (sem sessão ou pelo link) |
| Login | E-mail e senha; envia `POST /login` e guarda o token no armazenamento seguro. | Home |
| Home | Saudação, **Próxima consulta** (do paciente logado, sem canceladas) com **Detalhes** e **Reagendar**, **Agendar nova consulta**, ações rápidas e especialidades. Atalho **Minha agenda** (médico) ou **Cadastros** (recepção). Liga a sincronização em segundo plano. | Detalhes da consulta, Agendamento, Sinais vitais, Unidades próximas, Agenda do médico, Cadastros |
| Agendamento | Especialidade → médico → dia (7 dias) → horário livre (30 em 30 min, a partir de `/horarios`). Confirma, agenda o lembrete de 1 h antes e envia SMS. No reagendamento, abre com o mesmo médico e cancela a consulta antiga depois de criar a nova. | Home, Minhas consultas |
| Minhas consultas | Abas **Próximas** e **Anteriores** com as consultas do usuário, selo de status e cancelamento (com confirmação, remoção do lembrete e SMS). Botão **+** abre o agendamento. | Detalhes da consulta, Agendamento |
| Detalhes da consulta | Médico, data, hora e unidade; **mapa da clínica** (OpenStreetMap) com distância e tempo estimados pelo GPS; **Abrir rota** no app de mapas; **Reagendar** e **Cancelar consulta**. | Sinais vitais, Agendamento, Minhas consultas |
| Unidades próximas | Endereço e mapa da clínica dentro do app; **Abrir no mapa** externo. | Home |
| Sinais vitais | Busca e conecta o aparelho Bluetooth (simulado por padrão), mostra frequência cardíaca ao vivo, oxigênio, temperatura e pressão, e importa para o prontuário (`POST /sinais-vitais`) na próxima consulta **do paciente**. Sem consulta, não envia. Inserção manual como alternativa. | Tela anterior |
| Agenda do médico | Consultas marcadas com o médico logado (`medicoId`), em **Próximas** e **Anteriores**, agrupadas por dia. | Home |
| Cadastros | Hub da recepção: Médicos, Pacientes, Especialidades e Horários disponíveis. | Médicos, Cadastro |
| Cadastro | Tela genérica de CRUD (pacientes, especialidades, horários) montada a partir de `src/domains/cadastros/recursos.js`, com validação. | Cadastros |
| Médicos | Listagem de médicos e formulário de cadastro/edição/exclusão (CRUD). Botão **Sair** no cabeçalho. | Cadastros, Login (ao sair) |
| Perfil | Foto pela câmera ou galeria, dados pessoais, preferências (login por biometria, lembretes, sincronização) e **Sair da conta**. | Login (ao sair) |

## Tecnologias

- [React Native](https://reactnative.dev/) com [Expo](https://expo.dev/)
- React Navigation (`@react-navigation/native`, `@react-navigation/stack`), com
  `react-native-screens`, `react-native-safe-area-context` e `react-native-gesture-handler`
- `expo-secure-store` — armazenamento seguro do token de sessão (Keychain no iOS,
  Keystore no Android)
- `expo-local-authentication` — login biométrico: confirma a digital no aparelho para
  liberar o token já guardado no cofre
- `expo-image-picker` — foto de perfil pela câmera ou galeria
- `expo-location` — GPS para distância e tempo até a clínica
- `react-native-ble-plx` — leitura de sinais vitais via Bluetooth (modo simulado por padrão)
- `expo-notifications` — lembrete local 1 hora antes da consulta
- `expo-background-task` + `expo-task-manager` — sincronização da agenda em segundo plano
- `react-native-webview` — mapa do OpenStreetMap dentro do app (iframe na web)
- `react-native-svg` e `lucide-react-native` — gráficos e ícones
- API RESTful da clínica (mock local via `json-server` durante o desenvolvimento), API
  de autenticação mock (`servidor/auth-api.js`) e gateway de SMS simulado
  (`servidor/gateway-sms.js`), ambos em Node puro, sem dependências
- [Maestro](https://maestro.mobile.dev) — testes end-to-end (`.maestro/`)
- EAS Build/Submit — build de produção e envio às lojas (`eas.json`)

### Web Services de terceiros

| Serviço | Para quê | Onde |
|---|---|---|
| Nominatim (OpenStreetMap) | Geocodificar o endereço da clínica (coordenadas) | `src/api/geocoding.js` |
| OpenStreetMap (mapa embutido) | Mapa da clínica dentro do app | `src/domains/clinica/components/MapaClinica.js` |
| Google Maps (link) | **Abrir rota** / **Abrir no mapa** no app de mapas do celular | `src/domains/clinica/services/clinicaService.js` |
| Gateway de SMS | Confirmação, reagendamento e cancelamento por SMS (simulado por `servidor/gateway-sms.js`). O app pede à `auth-api` (`POST /consultas/:id/sms`), que monta o texto e chama o gateway: o app nunca fala com o gateway | `src/services/sms.js` |

Todos passam por `src/api/httpExterno.js` (timeout e sem o token da clínica), exceto os
links e o mapa embutido, que são abertos pelo próprio sistema/WebView. O lembrete é uma
notificação **local**, agendada no aparelho, sem serviço de push de terceiros.

## Pré-requisitos

- [Node.js](https://nodejs.org/) (versão LTS recomendada)
- npm
- [Expo Go](https://expo.dev/go) instalado no celular físico, **ou** um emulador
  Android/iOS configurado
- Conta Expo (gratuita, em [expo.dev/signup](https://expo.dev/signup)) — o Expo Go exige
  login no computador e no celular com a mesma conta
- Celular e computador na **mesma rede**. Redes que isolam os aparelhos (comum em
  faculdades e empresas) impedem a conexão; nesse caso, use o roteamento de internet do
  celular
- Git

## Instalação e configuração

```bash
git clone https://github.com/TatianaGSilva7/proj-clinica-smartclinic
cd proj-clinica-smartclinic
npm install
```

### Variáveis de configuração

Os endereços das APIs vêm de um arquivo `.env` na raiz, que **não vai para o Git**: cada
integrante tem o seu, com o IP da própria máquina. Para criar o seu, copie o modelo:

```bash
cp .env.example .env   # depois troque SEU_IP pelo seu IP
```

```env
EXPO_PUBLIC_API_URL=http://SEU_IP:3000    # json-server (CRUD)
EXPO_PUBLIC_AUTH_URL=http://SEU_IP:3001   # auth-api (login e pedidos de SMS)
```

O gateway de SMS (porta 3002) não entra no `.env`: quem fala com ele é a `auth-api`.

O `src/api/config.js` lê essas variáveis (sem `.env`, usa `localhost`). Depois de alterar o
`.env`, reinicie o Expo com `npx expo start --clear`: as variáveis são lidas na geração do
bundle, não em tempo de execução.

> Variáveis `EXPO_PUBLIC_` são copiadas para dentro do app e **não são segredo**. Servem para
> endereços como estes; chaves sensíveis (ex.: gateway de SMS) devem ficar num servidor.

Foi decidido pela squad que o json-server roda na porta **3000** e a API de autenticação
na porta **3001**, para os dois poderem ficar no ar ao mesmo tempo. O login usa o
`AUTH_BASE_URL`; as demais requisições (via `src/api/http.js`) usam o `BASE_URL`.

> Em dispositivo físico (Expo Go), `localhost` não funciona — use o IP da máquina que
> está rodando a API/mock, na mesma rede Wi-Fi (`ipconfig` no Windows). Cada integrante
> deve ajustar o IP para a própria máquina.

### Subindo as APIs (durante o desenvolvimento)

Cada comando em um terminal separado, mantidos abertos enquanto o app estiver em uso:

```bash
npm run mock-api   # json-server com mockup/db.json, porta 3000
npm run auth-api   # API de autenticação (servidor/auth-api.js), porta 3001
npm run gateway    # gateway de SMS simulado (servidor/gateway-sms.js), porta 3002
```

Usuários de teste da API de autenticação:

| Perfil | E-mail | Senha | Observação |
|---|---|---|---|
| Recepção | `recepcao@clinica.com` | `clinica123` | vê o atalho **Cadastros** |
| Médico | `joao@clinica.com` | `medico123` | vê **Minha agenda** (`medicoId: joao-oliveira`) |
| Paciente | `fernanda@clinica.com` | `paciente123` | tem consultas no mock e telefone para SMS |

Os tokens ficam em memória: reiniciar o `auth-api` encerra todas as sessões (saia e entre
de novo no app). Os SMS "enviados" aparecem no terminal do `gateway` e em
`GET http://localhost:3002/mensagens`. O app mostra "enfileirado", e não "entregue":
o gateway só aceitou a mensagem; a entrega acontece depois (simulada em 4 s).

## Como executar

> **Aviso sobre Bluetooth:** O modo real do `react-native-ble-plx` NÃO funciona no Expo Go (precisa de código nativo). O modo real exige development build (`npx expo run:android` ou EAS Build). Por padrão o app roda em MODO_SIMULADO, que funciona perfeitamente no Expo Go.

Com as APIs no ar, em outro terminal:

```bash
npx expo start
```

Escaneie o QR Code com o app Expo Go, ou pressione `a`/`i` no terminal para abrir em um
emulador Android/iOS.

> O Expo Go exige login: rode `npx expo login` no computador e entre com a **mesma conta**
> no app Expo Go do celular.
>
> Para testar no navegador, pressione `w` ou rode `npm run web`. Com as APIs rodando no mesmo
> computador, use `localhost` para as portas 3000 e 3001. Na web, entre com e-mail e senha.
> A sessão fica em memória e atualizar a página exige um novo login.

## Autenticação e sessão

O app só mostra dados para quem fez login. A senha é enviada **uma única vez**; em troca,
a API devolve um **token**, e é ele que acompanha as requisições seguintes.

### Onde fica cada peça

```
src/api/                          ← infraestrutura compartilhada (não conhece nenhum domínio)
├── config.js    → BASE_URL (3000) e AUTH_BASE_URL (3001)
├── sessao.js    → único acesso ao cofre: salvarToken, obterToken, limparToken, estaLogado
├── http.js      → único ponto que fala com a API da clínica: requisicao(), get/post/put/remover,
│                  SessaoExpirada
└── httpExterno.js → único ponto que fala com serviços de terceiros (ViaCEP, Nominatim...):
                   buscarExterno(servico, url), ServicoExternoIndisponivel. Sem token,
                   com timeout (8 s) e User-Agent

src/domains/login/                ← regra de negócio da autenticação
├── services/authService.js       → login() (POST /login + salva o token) e logout()
├── hooks/useLogin.js             → estado da tela de login
├── hooks/useEncerrarSessao.js    → apaga o token e volta ao Login (com aviso opcional)
├── components/BotaoSair.js       → botão Sair do cabeçalho
└── screens/LoginScreen.js
```

Os domínios dependem de `src/api/`, nunca o contrário.

### Fluxo

1. **Abertura do app:** no celular, abre a tela de **biometria**, que confere o token no
   cofre e a preferência do Perfil. Sem sessão (ou com a biometria desligada), vai para o
   **Login**; com a digital confirmada, vai para a **Home**. Na web, abre direto no Login.
2. **Login:** `login()` envia e-mail e senha, recebe o token e o grava no cofre
   (`expo-secure-store`). A senha é apagada do estado. Credencial errada (401) mostra
   "E-mail ou senha inválidos", sem dizer qual campo errou.
3. **Requisições:** `http.js` lê o token e envia `Authorization: Bearer <token>` em todas
   as chamadas.
4. **Sessão expirada:** se a API responder 401, `http.js` apaga o token e lança
   `SessaoExpirada`; a tela chama `useEncerrarSessao` e o usuário volta ao Login com o
   aviso "Sessão expirada".
5. **Sair:** apaga o token do cofre **e** volta ao Login. Só navegar deixaria a sessão
   viva no aparelho.

A navegação para o Login usa `navigation.reset`, para o gesto de voltar não retornar à
tela anterior.

### Ao criar um novo domínio (pacientes, consultas...)

- Faça as chamadas com `get`/`post`/`put`/`remover` de `src/api/http.js` — nada de
  `fetch` direto nem `BASE_URL` nas telas.
- Nos `catch`, trate `SessaoExpirada` com `useEncerrarSessao('Sessão expirada')` antes
  de tratar como erro genérico (veja `src/domains/medicos/hooks/useMedicos.js`).
- Nunca use `console.log` com token, senha ou dados de paciente.

## Segurança da comunicação (HTTP × HTTPS)

Durante o desenvolvimento, o json-server e o auth-api rodam em **HTTP** porque o tráfego
não sai da rede local — é uma decisão consciente de laboratório, não descuido. Em HTTP,
tudo o que o app envia (e-mail, senha, token) trafega em texto puro e pode ser lido por
qualquer um no caminho da rede.

A API real da clínica **exigirá HTTPS**, por lidar com credenciais e dados de pacientes.
No app, basta trocar `http://` por `https://` em `src/api/config.js`; o restante é
responsabilidade do servidor (certificado válido, domínio e renovação). iOS e Android já
bloqueiam HTTP puro em apps de produção, e essa liberação não deve ir para as lojas.

## Permissões necessárias

O aplicativo solicita acesso aos seguintes recursos do dispositivo. Documentem, para cada
um, quando a permissão é pedida e o que acontece se o usuário negar:

| Recurso | Quando é solicitado | Comportamento se negado |
|---|---|---|
| Câmera | Ao tocar em **Tirar foto** no Perfil | Aviso explicando como liberar; a galeria continua disponível |
| Biometria | Ao abrir o app com sessão salva, ou ao ligar **Login por biometria** no Perfil | Entra com e-mail e senha |
| Localização (GPS) | Ao abrir **Detalhes da consulta** | Some só a distância/tempo; endereço e **Abrir rota** continuam funcionando |
| Bluetooth | Ao abrir **Sinais vitais** (modo real) | Aviso explicando como liberar; **Inserir manualmente** continua disponível |
| Notificações | Ao confirmar uma consulta com **Lembrar 1 hora antes** ligado | A consulta é confirmada normalmente; a tela explica como permitir as notificações para receber o lembrete |

## Testes

Testes end-to-end com [Maestro](https://maestro.mobile.dev): login, agendar e cancelar
consulta, agenda do médico, CRUD de especialidade e sair da conta. Pré-requisitos e
detalhes em [`.maestro/README.md`](.maestro/README.md).

```bash
maestro test -e APP_ID=br.com.smartclinic.app .maestro/
```

## Build de produção e publicação

Feito com EAS Build e EAS Submit (perfis `development`, `preview` e `production` no
[`eas.json`](eas.json)). O passo a passo completo, com o checklist antes de publicar,
a Google Play e a App Store, está em [Docs/PUBLICACAO.md](Docs/PUBLICACAO.md).

```bash
eas build --profile production --platform android
eas submit --profile production --platform android
```

## Equipe e colaboração

Consulte o combinado de colaboração da squad definido na Aula 1 (branches, padrão de
commit, revisão em pares) para saber como contribuir com este repositório.

## Licença

[a definir pela squad, se aplicável]
