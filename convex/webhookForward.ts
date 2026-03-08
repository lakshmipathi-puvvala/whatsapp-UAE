import { query, mutation, internalQuery, internalMutation, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// ─── Public query (no secret exposed) ────────────────────────────────────────
export const get = query({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        const cfg = await ctx.db
            .query("webhookConfig")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (!cfg) return null;
        return {
            _id: cfg._id,
            url: cfg.url,
            isEnabled: cfg.isEnabled,
            forwardInbound: cfg.forwardInbound,
            forwardOutbound: cfg.forwardOutbound,
            totalForwarded: cfg.totalForwarded ?? 0,
            lastForwardedAt: cfg.lastForwardedAt,
            hasSecret: !!(cfg.secret && cfg.secret.length > 0),
        };
    },
});

// ─── Internal query ──────────────────────────────────────────────────────────
export const getInternal = internalQuery({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        return await ctx.db
            .query("webhookConfig")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
    },
});

// ─── Save / update ────────────────────────────────────────────────────────────
export const save = mutation({
    args: {
        userId: v.id("users"),
        url: v.string(),
        secret: v.optional(v.string()),
        forwardInbound: v.boolean(),
        forwardOutbound: v.boolean(),
    },
    handler: async (ctx, { userId, url, secret, forwardInbound, forwardOutbound }) => {
        if (!url.startsWith("http")) throw new Error("URL must start with http:// or https://");

        const existing = await ctx.db
            .query("webhookConfig")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (existing) {
            const patch: Record<string, any> = { url, forwardInbound, forwardOutbound };
            if (secret !== undefined) patch.secret = secret;
            await ctx.db.patch(existing._id, patch);
        } else {
            await ctx.db.insert("webhookConfig", {
                userId,
                url,
                secret: secret || "",
                isEnabled: false,
                forwardInbound,
                forwardOutbound,
                totalForwarded: 0,
            });
        }
    },
});

// ─── Toggle ON/OFF ────────────────────────────────────────────────────────────
export const toggle = mutation({
    args: { userId: v.id("users"), isEnabled: v.boolean() },
    handler: async (ctx, { userId, isEnabled }) => {
        const cfg = await ctx.db
            .query("webhookConfig")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (!cfg) throw new Error("Webhook not configured yet.");
        if (!cfg.url) throw new Error("Webhook URL is missing.");
        await ctx.db.patch(cfg._id, { isEnabled });
    },
});

// ─── Internal: increment forward counter ─────────────────────────────────────
export const incrementForwarded = internalMutation({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        const cfg = await ctx.db
            .query("webhookConfig")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (cfg) {
            await ctx.db.patch(cfg._id, {
                totalForwarded: (cfg.totalForwarded ?? 0) + 1,
                lastForwardedAt: Date.now(),
            });
        }
    },
});

// ─── Save outbound message to DB ─────────────────────────────────────────────
export const saveOutboundMessage = internalMutation({
    args: { userId: v.id("users"), phone: v.string(), message: v.string(), waMessageId: v.optional(v.string()) },
    handler: async (ctx, { userId, phone, message, waMessageId }) => {
        let conv = await ctx.db
            .query("conversations")
            .withIndex("by_userId_phone", (q) => q.eq("userId", userId).eq("phone", phone))
            .unique();

        if (!conv) {
            const id = await ctx.db.insert("conversations", {
                userId,
                phone,
                contactName: phone,
                lastMessage: message,
                updatedAt: Date.now(),
                unreadCount: 0,
            });
            conv = await ctx.db.get(id);
        } else {
            await ctx.db.patch(conv._id, { lastMessage: message, updatedAt: Date.now() });
        }

        if (!conv) return;

        await ctx.db.insert("messages", {
            conversationId: conv._id,
            phone,
            message,
            direction: "outbound",
            status: "sent",
            waMessageId,
            createdAt: Date.now(),
        });
    },
});

// ─── MAIN: Forward inbound to n8n, read AI reply, send WhatsApp reply ─────────
export const forwardAndReply = internalAction({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        message: v.string(),
        waMessageId: v.optional(v.string()),
    },
    handler: async (ctx, { userId, phone, message, waMessageId }): Promise<boolean> => {
        // 1. Get THIS user's webhook config
        const cfg = await ctx.runQuery(internal.webhookForward.getInternal, { userId });
        if (!cfg || !cfg.isEnabled || !cfg.url || !cfg.forwardInbound) return false;

        // 2. Build payload
        const payload = {
            event: "message.received",
            timestamp: new Date().toISOString(),
            data: { phone, message, direction: "inbound", waMessageId: waMessageId ?? null },
        };

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "X-WhatsApp-UAE-Event": "message.received",
        };
        if (cfg.secret) headers["X-Webhook-Secret"] = cfg.secret;

        try {
            const res = await fetch(cfg.url, {
                method: "POST",
                headers,
                body: JSON.stringify(payload),
            });

            console.log(`[Webhook→n8n] [User ${userId}] Status: ${res.status}`);

            if (!res.ok) {
                const errBody = await res.text().catch(() => "");
                console.error(`[Webhook→n8n] Failed ${res.status}:`, errBody.slice(0, 200));
                return false;
            }

            await ctx.runMutation(internal.webhookForward.incrementForwarded, { userId });

            // 4. Parse n8n response
            const responseData = await res.json().catch(() => null);
            console.log("[Webhook→n8n] Response:", JSON.stringify(responseData));

            const aiReply: string | null =
                responseData?.output ||
                responseData?.message ||
                responseData?.text ||
                responseData?.reply ||
                null;

            if (!aiReply || aiReply.trim().length === 0) {
                console.log("[Webhook→n8n] No reply text — skipping WhatsApp send");
                return true;
            }

            console.log(`[Webhook→n8n] AI reply to ${phone}: ${aiReply.slice(0, 100)}`);

            // 5. Send reply using THIS user's WhatsApp credentials
            const settings = await ctx.runQuery(internal.settings.getByUserId, { userId });
            if (!settings) return true;

            const normalized = phone.replace(/^\+/, "");

            const waRes = await fetch(
                `https://graph.facebook.com/v21.0/${settings.phoneNumberId}/messages`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${settings.accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messaging_product: "whatsapp",
                        to: normalized,
                        type: "text",
                        text: { body: aiReply },
                    }),
                }
            );

            const waData = await waRes.json();
            if (waData.error) {
                console.error("[Webhook→n8n] WhatsApp send error:", waData.error);
                return true;
            }

            const outboundWaId = waData.messages?.[0]?.id;

            // 6. Save outbound to THIS user's data
            await ctx.runMutation(internal.webhookForward.saveOutboundMessage, {
                userId,
                phone: normalized,
                message: aiReply,
                waMessageId: outboundWaId,
            });

            // 7. Forward outbound if enabled
            if (cfg.forwardOutbound) {
                const outPayload = {
                    event: "message.sent",
                    timestamp: new Date().toISOString(),
                    data: { phone: normalized, message: aiReply, direction: "outbound", waMessageId: outboundWaId ?? null },
                };
                fetch(cfg.url, {
                    method: "POST",
                    headers: { ...headers, "X-WhatsApp-UAE-Event": "message.sent" },
                    body: JSON.stringify(outPayload),
                }).catch(() => { });
            }

            return true;
        } catch (err: any) {
            console.error("[Webhook→n8n] Network error:", err.message);
            return false;
        }
    },
});

// ─── Simple forward (outbound only, fire & forget) ───────────────────────────
export const forwardOutbound = internalAction({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        message: v.string(),
        waMessageId: v.optional(v.string()),
    },
    handler: async (ctx, { userId, phone, message, waMessageId }): Promise<void> => {
        const cfg = await ctx.runQuery(internal.webhookForward.getInternal, { userId });
        if (!cfg || !cfg.isEnabled || !cfg.url || !cfg.forwardOutbound) return;

        const payload = {
            event: "message.sent",
            timestamp: new Date().toISOString(),
            data: { phone, message, direction: "outbound", waMessageId: waMessageId ?? null },
        };

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "X-WhatsApp-UAE-Event": "message.sent",
        };
        if (cfg.secret) headers["X-Webhook-Secret"] = cfg.secret;

        try {
            await fetch(cfg.url, { method: "POST", headers, body: JSON.stringify(payload) });
            await ctx.runMutation(internal.webhookForward.incrementForwarded, { userId });
        } catch (err: any) {
            console.error("[Webhook] Outbound forward error:", err.message);
        }
    },
});
