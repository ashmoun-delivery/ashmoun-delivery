// No SMS or WhatsApp provider is connected yet. Deployments with AUTH_LOG_CODES=true write
// codes to the Convex logs (Dashboard → Logs) so sign-in can be tested; every other
// deployment refuses to send.
export function canSendSms() {
  return process.env.AUTH_LOG_CODES === "true";
}

export async function sendSms(phone: string, message: string) {
  console.warn(`[sms:not-configured] to ${phone}: ${message}`);
}
