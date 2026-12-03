// Gateway de SMS SIMULADO (mock), no lugar de um serviço de terceiros
// (Twilio, Zenvia, AWS SNS...). Ele não envia SMS de verdade: só registra a
// mensagem no console e na memória, para a equipe ver o que o app mandaria.
//
//   POST /mensagens  { para, texto }  -> 202 { id, para, status: 'enviado' } | 400
//   GET  /mensagens                    -> 200 [ ...mensagens recebidas ]
//
// Porta 3002 (3000 = json-server, 3001 = auth-api).
// Em produção, quem chama o gateway real deve ser o BACK-END da clínica: a chave
// de um gateway pago nunca pode ficar dentro do app, onde qualquer um a extrai.

const http = require('http');
const crypto = require('crypto');

const PORTA = 3002;
const MENSAGENS = [];

function json(res, status, corpo) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(corpo));
}

function lerCorpo(req) {
  return new Promise((resolve) => {
    let dados = '';
    req.on('data', (pedaco) => { dados += pedaco; });
    req.on('end', () => {
      try { resolve(JSON.parse(dados || '{}')); } catch (e) { resolve(null); }
    });
  });
}

const servidor = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});

  if (req.method === 'POST' && req.url === '/mensagens') {
    const corpo = await lerCorpo(req);
    const digitos = String(corpo?.para ?? '').replace(/\D/g, '');
    if (digitos.length < 10 || !corpo?.texto) {
      return json(res, 400, { erro: 'Informe "para" (telefone com DDD) e "texto".' });
    }
    const mensagem = {
      id: crypto.randomBytes(6).toString('hex'),
      para: corpo.para,
      texto: String(corpo.texto).slice(0, 320),
      enviadoEm: new Date().toISOString(),
      status: 'enviado',
    };
    MENSAGENS.push(mensagem);
    console.log(`SMS para ${mensagem.para}: ${mensagem.texto}`);
    return json(res, 202, { id: mensagem.id, para: mensagem.para, status: mensagem.status });
  }

  if (req.method === 'GET' && req.url === '/mensagens') {
    return json(res, 200, MENSAGENS);
  }

  json(res, 404, { erro: 'Rota não encontrada.' });
});

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log(`Gateway de SMS simulado em http://localhost:${PORTA}`);
  console.log('As mensagens aparecem aqui e em GET /mensagens (nada é enviado de verdade).');
});
