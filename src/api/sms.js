import { SMS_BASE_URL } from './config';
import { buscarExterno } from './httpExterno';

// Envio de SMS pelo gateway (web service de terceiros). Passa pelo httpExterno:
// timeout, mensagens de erro por serviço e, importante, SEM o token da clínica.
// Durante o desenvolvimento o gateway é o mock servidor/sms-api.js.
export function enviarSms(para, texto) {
  return buscarExterno('Gateway de SMS', `${SMS_BASE_URL}/mensagens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ para, texto }),
  });
}
