// مرسل الرسائل النصية عبر textbee: بوابة SMS تعمل على هاتف أندرويد.
// يُضبط عبر متغيرات البيئة في لوحة Convex:
//   TEXTBEE_API_KEY   : مفتاح الـ API من لوحة textbee
//   TEXTBEE_DEVICE_ID : (اختياري) جهاز الإرسال عند امتلاك أكثر من هاتف
//   TEXTBEE_API_URL   : (اختياري) عنوان الـ API للاستضافة الذاتية، افتراضيًا https://api.textbee.dev
// عند عدم التكوين، تُكتب الرسالة إلى السجلات لتسهيل التطوير والاختبار.
import { normalizePhone } from "./phone";

const DEFAULT_API_URL = "https://api.textbee.dev";

// textbee يستقبل الأرقام بصيغة دولية (E.164)، وأرقامنا المصرية المحلية تبدأ بـ 0.
function toE164(phone: string): string {
  const normalized = normalizePhone(phone) ?? phone;
  if (/^01\d{9}$/.test(normalized)) return `+20${normalized.slice(1)}`;
  return normalized.startsWith("+") ? normalized : `+${normalized}`;
}

export async function sendSms(phone: string, message: string) {
  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;
  const apiUrl = (process.env.TEXTBEE_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, "");

  if (!apiKey) {
    console.warn("[sms:not-configured] to", phone, ":", message);
    return;
  }

  const res = await fetch(`${apiUrl}/api/v1/gateway/send-sms`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      recipients: [toE164(phone)],
      message,
      ...(deviceId ? { deviceId } : {}),
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`فشل إرسال الرسالة النصية (${res.status}): ${text}`);
  }
}
