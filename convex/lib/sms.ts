import { ConvexError } from "convex/values";

// No SMS or WhatsApp provider is connected yet. Deployments with AUTH_LOG_CODES=true write
// codes to the Convex logs (Dashboard → Logs) so sign-in can be tested; every other
// deployment refuses to send.
export async function sendSms(phone: string, message: string) {
  if (process.env.AUTH_LOG_CODES !== "true") {
    throw new ConvexError("الدخول بالكود مش متاح دلوقتي، جرب تاني بعدين");
  }
  console.warn(`[sms:not-configured] to ${phone}: ${message}`);
}
