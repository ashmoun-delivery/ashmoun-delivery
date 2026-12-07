// مرسل رسائل الواتساب الخفيف.
// يُضبط عبر متغيرات البيئة في لوحة Convex:
//   WHATSAPP_API_URL : نقطة نهاية إرسال الرسائل (مثل API مزود الخدمة)
//   WHATSAPP_TOKEN   : رمز التفويض Bearer
// عند عدم التكوين، تُ書ى الرسالة إلى السجلات لتسهيل التطوير والاختبار.
export async function sendWhatsApp(phone: string, message: string) {
  const apiUrl = process.env.WHATSAPP_API_URL;
  const token = process.env.WHATSAPP_TOKEN;

  if (!apiUrl || !token) {
    console.warn("[whatsapp:not-configured] to", phone, ":", message);
    return;
  }

  const body = JSON.stringify({ to: phone, message });
  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`فشل إرسال رسالة الواتساب (${res.status}): ${text}`);
  }
}
