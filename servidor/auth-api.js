// auth-api.js - API mock de autenticacao da clinica (Aula 4)
//
// Servidor HTTP escrito so com o modulo 'http' do Node: nao precisa instalar
// nada. Ele existe porque o json-server sozinho nao sabe autenticar - ele
// entrega qualquer recurso para qualquer um que peca.
//
// Rode com:   node auth-api.js
// Ele sobe em http://0.0.0.0:3001 (porta 3001 para nao brigar com o
// json-server da Aula 3, que usa a 3000).
//
// Endpoints:
//   POST /login      { email, senha }  -> 200 { token, usuario } | 401
//   GET  /medicos    (Authorization: Bearer <token>) -> 200 [...] | 401
//   GET  /perfil     (Authorization: Bearer <token>) -> 200 {...} | 401
//   POST /consultas/:id/sms  { tipo }  (Authorization: Bearer <token>)
//        -> 202 { id, status: 'enfileirada', texto, para } | 400 401 403 404 409 422 502 503
//        Pede o SMS de confirmacao, reagendamento ou cancelamento (Aula 13).
//        O app manda so o id da consulta e o tipo: quem decide o numero e o
//        texto e o servidor, e so ele fala com o gateway (servidor/gateway-sms.js).
//
// ATENCAO - este servidor e didatico, NAO e um modelo de producao:
//   - as senhas estao em texto puro no codigo (o certo e guardar um hash,
//     com bcrypt/argon2);
//   - o "token" e um texto aleatorio guardado em memoria, nao um JWT assinado;
//   - o servidor fala HTTP, nao HTTPS.
// Cada um desses tres pontos e discutido no Momento 1.

const http = require('http');
const crypto = require('crypto');

const PORTA = 3001;

// Onde esta API encontra os outros servidores: as consultas ficam no
// json-server, e o SMS sai pelo gateway. Os dois rodam na mesma maquina.
const API_CONSULTAS = process.env.API_CONSULTAS_URL || 'http://localhost:3000';
const GATEWAY_SMS = process.env.GATEWAY_SMS_URL || 'http://localhost:3002';

// Servidor que nao responde nao pode prender o pedido do app para sempre.
const TIMEOUT_MS = 8000;

// "Banco" de usuarios da clinica. Em producao: hash da senha, nunca o texto.
const USUARIOS = [
  { id: 1, email: 'recepcao@clinica.com', senha: 'clinica123', nome: 'Recepção', perfil: 'recepcao' },
  // medicoId liga o login do médico ao cadastro dele em /medicos do json-server
  // (os dois cadastros têm ids próprios). É por ele que a agenda do médico filtra.
  { id: 2, email: 'joao@clinica.com',     senha: 'medico123',  nome: 'Dr. João de Oliveira', perfil: 'medico', medicoId: 'joao-oliveira' },
  // telefone: para onde vão os SMS de confirmação/cancelamento de consulta.
  { id: 3, email: 'fernanda@clinica.com', senha: 'paciente123', nome: 'Fernanda Lima', perfil: 'paciente', telefone: '(31) 92222-2222' },
];

const MEDICOS = [
  { id: 1, nome: 'João de Oliveira', especialidade: 'Cardiologista', crm: '12345/MG' },
  { id: 2, nome: 'Antônio de Oliveira', especialidade: 'Pediatra', crm: '23456/MG' },
  { id: 3, nome: 'Maria da Silva', especialidade: 'Dermatologista', crm: '34567/SP' },
  { id: 4, nome: 'Beatriz Souza', especialidade: 'Ginecologista', crm: '45678/RJ' },
];

// Tokens validos, em memoria: token -> id do usuario.
// Reiniciar o servidor invalida todas as sessoes (isso e proposital: os
// alunos veem o app cair para a tela de login quando o token deixa de valer).
const SESSOES = new Map();

function json(res, status, corpo) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(texto);
}

function lerCorpo(req) {
  return new Promise((resolve) => {
    let dados = '';
    req.on('data', (pedaco) => { dados += pedaco; });
    req.on('end', () => {
      // Este log existe de proposito: em HTTP puro, tudo o que o app envia
      // chega legivel deste lado - e a qualquer um no caminho.
      console.log('  corpo recebido (texto puro):', dados);
      try { resolve(JSON.parse(dados || '{}')); } catch (e) { resolve(null); }
    });
  });
}

// O que o app pode saber do usuário (nunca a senha). medicoId só existe para
// médicos; telefone, para quem tem um cadastrado.
function dadosPublicos(usuario) {
  const { id, nome, perfil, medicoId, telefone } = usuario;
  return {
    id, nome, perfil,
    ...(medicoId && { medicoId }),
    ...(telefone && { telefone }),
  };
}

function usuarioDoToken(req) {
  const cabecalho = req.headers['authorization'] || '';
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
  if (!token) return null;
  const id = SESSOES.get(token);
  if (!id) return null;
  return USUARIOS.find((u) => u.id === id) || null;
}

// ------------------------------------------------------------------- SMS
// Formato internacional (E.164): +55 DDD numero, so digitos. O gateway e a
// operadora exigem esse formato: numero mal formatado e a causa nº 1 de SMS
// que "some". Devolve null quando nao da para normalizar.
function normalizarNumero(numero) {
  const digitos = String(numero || '').replace(/\D/g, '');
  if (/^55\d{10,11}$/.test(digitos)) return `+${digitos}`;
  if (/^\d{10,11}$/.test(digitos)) return `+55${digitos}`;
  return null;
}

// O app mostra para onde o SMS foi, sem devolver o numero inteiro.
function mascararNumero(e164) {
  return `(${e164.slice(3, 5)}) *****-${e164.slice(-4)}`;
}

// Modelos SEM acento (acento derruba o limite de 160 para 70 caracteres) e
// SEM dado clinico: nem medico, nem especialidade. SMS aparece na tela
// bloqueada, a vista de qualquer um.
function dataEHora(dataHora) {
  const [data = '', hora = ''] = String(dataHora).split('T');
  const [, mes, dia] = data.split('-');
  return { dia: `${dia}/${mes}`, hora: hora.slice(0, 5) };
}

const MODELOS_SMS = {
  confirmacao: ({ dia, hora }) => `SmartClinic: sua consulta de ${dia} as ${hora} esta confirmada.`,
  reagendamento: ({ dia, hora }) => `SmartClinic: sua consulta foi remarcada para ${dia} as ${hora}.`,
  cancelamento: ({ dia, hora }) => `SmartClinic: sua consulta de ${dia} as ${hora} foi cancelada.`,
};

const estaCancelada = (consulta) => String(consulta.status || '').toLowerCase().startsWith('cancel');

// Busca em outro servidor com tempo limite. Falha de rede e timeout viram
// null: quem chama decide a resposta (503), em vez de derrubar esta API.
async function buscarComTimeout(url, opcoes = {}) {
  try {
    return await fetch(url, { ...opcoes, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    console.log(`  falha ao acessar ${url}: ${e.name}`);
    return null;
  }
}

// POST /consultas/:id/sms - o servidor e a fonte da verdade: ele confere a
// consulta ANTES de gastar um SMS. E o que impede, por exemplo, a consulta
// cancelada que continua recebendo "confirmada".
async function pedirSmsDaConsulta(req, res, consultaId) {
  const usuario = usuarioDoToken(req);
  if (!usuario) return json(res, 401, { erro: 'Token ausente ou inválido.' });

  const corpo = await lerCorpo(req);
  const tipo = corpo?.tipo;
  if (!MODELOS_SMS[tipo]) {
    return json(res, 400, { erro: 'Informe o tipo: confirmacao, reagendamento ou cancelamento.' });
  }

  const respostaConsulta = await buscarComTimeout(
    `${API_CONSULTAS}/consultas/${encodeURIComponent(consultaId)}`
  );
  if (!respostaConsulta) return json(res, 503, { erro: 'API de consultas indisponível.' });
  if (respostaConsulta.status === 404) return json(res, 404, { erro: 'Consulta não encontrada.' });
  if (!respostaConsulta.ok) return json(res, 503, { erro: 'API de consultas indisponível.' });
  const consulta = await respostaConsulta.json();

  // Quem pode pedir: o paciente dono da consulta e a recepcao.
  const ehDono = String(consulta.usuarioId) === String(usuario.id);
  if (!ehDono && usuario.perfil !== 'recepcao') {
    return json(res, 403, { erro: 'Você não pode pedir SMS desta consulta.' });
  }

  // Regra de negocio: o SMS precisa combinar com o estado real da consulta.
  const cancelada = estaCancelada(consulta);
  if (tipo === 'cancelamento' ? !cancelada : cancelada) {
    return json(res, 409, { erro: `A consulta está ${cancelada ? 'cancelada' : 'ativa'}: SMS de ${tipo} não enviado.` });
  }

  const paciente = USUARIOS.find((u) => String(u.id) === String(consulta.usuarioId));
  const para = normalizarNumero(paciente?.telefone);
  if (!para) return json(res, 422, { erro: 'Paciente sem telefone válido cadastrado.' });

  const texto = MODELOS_SMS[tipo](dataEHora(consulta.dataHora));
  const respostaGateway = await buscarComTimeout(`${GATEWAY_SMS}/mensagens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ para, texto }),
  });
  if (!respostaGateway) return json(res, 503, { erro: 'Gateway de SMS indisponível.' });
  const dados = await respostaGateway.json().catch(() => ({}));
  if (!respostaGateway.ok) {
    // 502 Bad Gateway: esta API esta bem; quem recusou foi o gateway.
    return json(res, 502, { erro: dados.erro || 'O gateway de SMS recusou a mensagem.' });
  }

  // 202: aceita para envio, ainda nao entregue - o app deve dizer "enfileirado".
  return json(res, 202, { id: dados.id, status: dados.status, texto, para: mascararNumero(para) });
}

const servidor = http.createServer(async (req, res) => {
  console.log(`${req.method} ${req.url}`);

  if (req.method === 'OPTIONS') return json(res, 204, {});

  // ---------------------------------------------------------------- LOGIN
  if (req.method === 'POST' && req.url === '/login') {
    const corpo = await lerCorpo(req);
    if (!corpo || !corpo.email || !corpo.senha) {
      return json(res, 400, { erro: 'Informe e-mail e senha.' });
    }
    const usuario = USUARIOS.find(
      (u) => u.email === corpo.email && u.senha === corpo.senha
    );
    if (!usuario) {
      // 401: "eu nao sei quem voce e". Repare que a mensagem NAO diz se o
      // que errou foi o e-mail ou a senha - dizer isso entrega ao atacante
      // quais e-mails existem no sistema.
      return json(res, 401, { erro: 'E-mail ou senha inválidos.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    SESSOES.set(token, usuario.id);
    return json(res, 200, {
      token,
      usuario: dadosPublicos(usuario),
    });
  }

  // ------------------------------------------------------- ROTAS PROTEGIDAS
  if (req.method === 'GET' && (req.url === '/medicos' || req.url === '/perfil')) {
    const usuario = usuarioDoToken(req);
    if (!usuario) {
      return json(res, 401, { erro: 'Token ausente ou inválido.' });
    }
    if (req.url === '/perfil') {
      return json(res, 200, dadosPublicos(usuario));
    }
    return json(res, 200, MEDICOS);
  }

  // ------------------------------------------------------- SMS DA CONSULTA
  const rotaSms = req.method === 'POST' && req.url.match(/^\/consultas\/([^/]+)\/sms$/);
  if (rotaSms) {
    return pedirSmsDaConsulta(req, res, decodeURIComponent(rotaSms[1]));
  }

  json(res, 404, { erro: 'Rota não encontrada.' });
});

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log(`API de autenticação da clínica em http://localhost:${PORTA}`);
  console.log('Usuários de teste:');
  USUARIOS.forEach((u) => console.log(`  ${u.email} / ${u.senha}`));
});
