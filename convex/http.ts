import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal, api } from "./_generated/api";

const http = httpRouter();

// ─── GET /webhook — Meta verification challenge ───────────────────────────────
// URL format: /webhook?token=<user_webhook_token>&hub.mode=subscribe&...
http.route({
    path: "/webhook",
    method: "GET",
    handler: httpAction(async (ctx, request) => {
        const url = new URL(request.url);
        const mode = url.searchParams.get("hub.mode");
        const verifyToken = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge");
        const userToken = url.searchParams.get("token");

        console.log("🔍 Webhook verify attempt:", { mode, verifyToken, challenge, userToken });

        if (!userToken) {
            console.log("❌ No user token in URL — cannot identify user");
            return new Response("Missing token parameter", { status: 403 });
        }

        // Look up which user owns this webhook token
        const settings = await ctx.runQuery(internal.settings.getByWebhookToken, { token: userToken });
        if (!settings) {
            console.log("❌ No user found for token:", userToken);
            return new Response("Invalid token", { status: 403 });
        }

        const expectedVerifyToken = settings.webhookVerifyToken || "whatsapp_webhook_token";
        console.log("🔑 Expected verify token:", expectedVerifyToken, "for user:", settings.userId);

        if (mode === "subscribe" && verifyToken === expectedVerifyToken) {
            console.log("✅ Webhook verified for user:", settings.userId);
            return new Response(challenge, { status: 200 });
        }

        console.log("❌ Verification failed — token mismatch");
        return new Response("Forbidden", { status: 403 });
    }),
});

// ─── GET /webhook-debug ──────────────────────────────────────────────────────
http.route({
    path: "/webhook-debug",
    method: "GET",
    handler: httpAction(async (_ctx, _request) => {
        return new Response(JSON.stringify({
            status: "alive",
            time: new Date().toISOString(),
            message: "Multi-tenant webhook running. Each user has a unique ?token= URL.",
        }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
        });
    }),
});

// ─── POST /webhook — Incoming messages & status updates ──────────────────────
// URL format: /webhook?token=<user_webhook_token>
http.route({
    path: "/webhook",
    method: "POST",
    handler: httpAction(async (ctx, request) => {
        const url = new URL(request.url);
        const userToken = url.searchParams.get("token");

        const rawText = await request.text();
        console.log("📨 RAW Webhook POST body:", rawText.slice(0, 500));

        // ── Identify which user this belongs to ──
        let settings: any = null;

        if (userToken) {
            // Method 1: Token in URL (preferred)
            settings = await ctx.runQuery(internal.settings.getByWebhookToken, { token: userToken });
        }

        if (!settings) {
            // Method 2: Try to find user by phoneNumberId from the payload
            try {
                const body = JSON.parse(rawText);
                const phoneNumberId = body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
                if (phoneNumberId) {
                    settings = await ctx.runQuery(internal.settings.getByPhoneNumberId, { phoneNumberId });
                }
            } catch { }
        }

        if (!settings) {
            console.log("⚠️ Cannot identify user — no token and no matching phoneNumberId");
            return new Response("OK", { status: 200 }); // Still 200 so Meta doesn't retry
        }

        const userId = settings.userId;
        console.log(`✅ Webhook routed to user: ${userId}`);

        let body: any;
        try {
            body = JSON.parse(rawText);
        } catch (parseErr) {
            console.error("❌ JSON parse error:", parseErr);
            return new Response("OK", { status: 200 });
        }

        try {
            const entry = body?.entry?.[0];
            const changes = entry?.changes?.[0];
            const value = changes?.value;

            // Handle incoming messages
            if (value?.messages?.length > 0) {
                console.log(`💬 [User ${userId}] Incoming messages: ${value.messages.length}`);

                for (const msg of value.messages) {
                    if (msg.type !== "text") {
                        console.log(`⏭️ Skipping non-text: ${msg.type}`);
                        continue;
                    }

                    const phone = msg.from;
                    const text = msg.text?.body || "";
                    const waMessageId = msg.id;

                    // Upsert conversation for THIS user
                    const conversationId = await ctx.runMutation(api.conversations.upsert, {
                        userId,
                        phone,
                        lastMessage: text,
                    });

                    // Save inbound message
                    await ctx.runMutation(internal.messages.saveInbound, {
                        conversationId,
                        phone,
                        message: text,
                        waMessageId,
                    });
                    console.log(`✅ [User ${userId}] Message saved from: ${phone}`);

                    // Auto-reply priority:
                    // 1st: n8n Webhook (if ON) → sends AI reply from n8n
                    // 2nd: Internal Gemini AI (if ON)
                    // 3rd: No auto-reply → human replies

                    const webhookHandled = await ctx.runAction(internal.webhookForward.forwardAndReply, {
                        userId,
                        phone,
                        message: text,
                        waMessageId,
                    });

                    if (!webhookHandled) {
                        await ctx.runAction(internal.aiAgent.autoReply, {
                            userId,
                            phone,
                            inboundMessage: text,
                        });
                    }
                }
            }

            // Handle status updates
            if (value?.statuses?.length > 0) {
                for (const statusUpdate of value.statuses) {
                    const { id: waMessageId, status } = statusUpdate;
                    await ctx.runMutation(internal.messages.updateStatus, {
                        waMessageId,
                        status,
                    });
                }
            }
        } catch (error) {
            console.error("❌ Webhook processing error:", error);
        }

        return new Response("OK", { status: 200 });
    }),
});

// ─── OPTIONS /webhook — CORS preflight ───────────────────────────────────────
http.route({
    path: "/webhook",
    method: "OPTIONS",
    handler: httpAction(async () => {
        return new Response(null, {
            status: 204,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        });
    }),
});

export default http;
