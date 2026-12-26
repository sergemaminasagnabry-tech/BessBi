// ============================================================================
// Supabase Edge Function : notify-new-client.ts
// Envoie automatiquement le nombre total de clients inscrits à chaque nouveau
// compte (SMS via API ou Telegram gratuit), SANS exposer aucune clé sur le site.
// ============================================================================

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(async (req) => {
  try {
    const body = await req.json();
    const record = body?.record;
    if (!record || record.event_type !== "new_client") {
      return new Response(JSON.stringify({ ignored: true }), { status: 200 });
    }

    const fullName = record.payload?.full_name ?? "Client BessBi";
    const totalClients = record.payload?.total_clients ?? "?";
    const message = `BessBi : Nouveau client inscrit (${fullName}). Total inscrits : ${totalClients}.`;

    // Option A (Recommandée, GRATUITE) : Bot Telegram
    const tgToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const tgChatId = Deno.env.get("TELEGRAM_CHAT_ID");
    if (tgToken && tgChatId) {
      await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: tgChatId, text: message }),
      });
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
      await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      return new Response(JSON.stringify({ ok: true, channel: "sms" }), { status: 200 });
    }

    return new Response(
      JSON.stringify({ ok: false, reason: "Aucun secret TELEGRAM_* ou TWILIO_* configuré." }),
      { status: 500 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
