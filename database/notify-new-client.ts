// ============================================================================
// Supabase Edge Function : notify-new-client.ts (Sécurisée)
// Envoie automatiquement le nombre total de clients inscrits à chaque nouveau
// compte (SMS via API ou Telegram gratuit), SANS exposer aucune clé sur le site.
// ============================================================================

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const safeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const cleanText = (val: unknown, fallback: string, maxLen = 80): string => {
  const s = String(val ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim();
  return s ? s.slice(0, maxLen) : fallback;
};

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  // Vérification du secret de webhook pour empêcher le spam externe
  const expectedSecret = Deno.env.get("WEBHOOK_SECRET");
  if (expectedSecret) {
    const providedSecret = req.headers.get("x-bessbi-webhook-secret") ?? "";
    if (!safeEqual(providedSecret, expectedSecret)) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
  }

  try {
    const body = await req.json();
    const record = body?.record;
    if (!record || record.event_type !== "new_client") {
      return new Response(JSON.stringify({ ignored: true }), { status: 200 });
    }

    const fullName = cleanText(record.payload?.full_name, "Client BessBi", 60);
    const totalNum = Number(record.payload?.total_clients);
    const totalClients = Number.isFinite(totalNum) && totalNum >= 0 ? String(Math.floor(totalNum)) : "?";
    const message = `BessBi : Nouveau client inscrit (${fullName}). Total inscrits : ${totalClients}.`;

    // Option A (Recommandée, GRATUITE) : Bot Telegram
    const tgToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const tgChatId = Deno.env.get("TELEGRAM_CHAT_ID");
    if (tgToken && tgChatId) {
      const resp = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: tgChatId, text: message }),
      });
      if (!resp.ok) {
        return new Response(JSON.stringify({ ok: false, channel: "telegram" }), { status: 502 });
      }
      return new Response(JSON.stringify({ ok: true, channel: "telegram" }), { status: 200 });
    }

    // Option B (Payante par SMS) : Twilio vers +221765831606
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioFrom = Deno.env.get("TWILIO_FROM_NUMBER");
    const adminPhone = Deno.env.get("ADMIN_PHONE") ?? "+221765831606";

    if (twilioSid && twilioToken && twilioFrom) {
      const form = new URLSearchParams({
        To: adminPhone,
        From: twilioFrom,
        Body: message,
      });
      const auth = btoa(`${twilioSid}:${twilioToken}`);
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      if (!resp.ok) {
        return new Response(JSON.stringify({ ok: false, channel: "sms" }), { status: 502 });
      }
      return new Response(JSON.stringify({ ok: true, channel: "sms" }), { status: 200 });
    }

    return new Response(
      JSON.stringify({ ok: false, reason: "Notification channel not configured" }),
      { status: 500 }
    );
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400 });
  }
});
