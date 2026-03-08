import { query, mutation, internalQuery, internalMutation, action, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// ─── Public query: get config for a user (NO api key exposed) ─────────────────
export const get = query({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        const cfg = await ctx.db
            .query("aiAgent")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (!cfg) return null;
        return {
            _id: cfg._id,
            model: cfg.model,
            systemPrompt: cfg.systemPrompt,
            isEnabled: cfg.isEnabled,
            totalReplies: cfg.totalReplies ?? 0,
            lastReplyAt: cfg.lastReplyAt,
            hasKey: cfg.geminiApiKey.length > 0,
            keyPreview: cfg.geminiApiKey
                ? cfg.geminiApiKey.slice(0, 8) + "••••••••"
                : "",
        };
    },
});

// ─── Internal query: full config by userId ────────────────────────────────────
export const getInternal = internalQuery({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        return await ctx.db
            .query("aiAgent")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
    },
});

// ─── Save / update config ─────────────────────────────────────────────────────
export const save = mutation({
    args: {
        userId: v.id("users"),
        geminiApiKey: v.optional(v.string()),
        systemPrompt: v.string(),
        model: v.string(),
    },
    handler: async (ctx, { userId, geminiApiKey, systemPrompt, model }) => {
        const existing = await ctx.db
            .query("aiAgent")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (existing) {
            const patch: Record<string, any> = { systemPrompt, model };
            if (geminiApiKey && geminiApiKey.trim().length > 0)
                patch.geminiApiKey = geminiApiKey.trim();
            await ctx.db.patch(existing._id, patch);
        } else {
            if (!geminiApiKey || geminiApiKey.trim().length === 0)
                throw new Error("Gemini API Key is required for first-time setup.");
            await ctx.db.insert("aiAgent", {
                userId,
                geminiApiKey: geminiApiKey.trim(),
                systemPrompt,
                model,
                isEnabled: false,
                totalReplies: 0,
            });
        }
    },
});

// ─── Toggle ON/OFF ────────────────────────────────────────────────────────────
export const toggle = mutation({
    args: { userId: v.id("users"), isEnabled: v.boolean() },
    handler: async (ctx, { userId, isEnabled }) => {
        const cfg = await ctx.db
            .query("aiAgent")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (!cfg) throw new Error("AI Agent not configured yet.");
        if (!cfg.geminiApiKey) throw new Error("Gemini API Key is missing.");
        await ctx.db.patch(cfg._id, { isEnabled });
    },
});

// ─── Internal: increment reply counter for a user ─────────────────────────────
export const incrementReplies = internalMutation({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        const cfg = await ctx.db
            .query("aiAgent")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (cfg) {
            await ctx.db.patch(cfg._id, {
                totalReplies: (cfg.totalReplies ?? 0) + 1,
                lastReplyAt: Date.now(),
            });
        }
    },
});

// ─── Test Gemini ──────────────────────────────────────────────────────────────
export const testGemini = action({
    args: { userId: v.id("users"), testMessage: v.optional(v.string()) },
    handler: async (ctx, { userId, testMessage }): Promise<Record<string, any>> => {
        const cfg = await ctx.runQuery(internal.aiAgent.getInternal, { userId });
        if (!cfg) return { success: false, error: "Not configured." };
        if (!cfg.geminiApiKey) return { success: false, error: "No API key." };

        const msg = testMessage || "Hello! Can you introduce yourself briefly?";
        const reply = await callGemini(cfg.geminiApiKey, cfg.model, cfg.systemPrompt, msg);

        if (reply.error) return { success: false, error: reply.error };
        return { success: true, reply: reply.text };
    },
});

// ─── Internal action: auto-reply to an inbound WhatsApp message ───────────────
export const autoReply = internalAction({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        inboundMessage: v.string(),
    },
    handler: async (ctx, { userId, phone, inboundMessage }): Promise<void> => {
        // 1. Get THIS user's AI config
        const cfg = await ctx.runQuery(internal.aiAgent.getInternal, { userId });
        if (!cfg || !cfg.isEnabled || !cfg.geminiApiKey) return;

        // 2. Call Gemini
        const result = await callGemini(
            cfg.geminiApiKey,
            cfg.model,
            cfg.systemPrompt,
            inboundMessage
        );
        if (result.error || !result.text) {
            console.error("[AI Agent] Gemini error:", result.error);
            return;
        }

        console.log(`[AI Agent] [User ${userId}] Replying to ${phone}: ${result.text.slice(0, 80)}...`);

        // 3. Send WhatsApp reply using THIS user's credentials
        try {
            await ctx.runAction(internal.aiAgent.sendWhatsAppReply, {
                userId,
                phone,
                message: result.text,
            });
            await ctx.runMutation(internal.aiAgent.incrementReplies, { userId });

            // Forward outbound to webhook if configured
            await ctx.runAction(internal.webhookForward.forwardOutbound, {
                userId,
                phone,
                message: result.text,
            });
        } catch (err: any) {
            console.error("[AI Agent] Failed to send reply:", err.message);
        }
    },
});

// ─── Internal: send WhatsApp message using user's creds ───────────────────────
export const sendWhatsAppReply = internalAction({
    args: { userId: v.id("users"), phone: v.string(), message: v.string() },
    handler: async (ctx, { userId, phone, message }): Promise<void> => {
        const settings = await ctx.runQuery(internal.settings.getByUserId, { userId });
        if (!settings) return;

        const normalized = phone.replace(/^\+/, "");

        const res = await fetch(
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
                    text: { body: message },
                }),
            }
        );

        const data = await res.json();
        if (data.error) {
            console.error("[AI Agent] WhatsApp API error:", data.error);
            return;
        }

        // Save outbound message to THIS user's conversation
        const waMessageId = data.messages?.[0]?.id;
        await ctx.runMutation(internal.aiAgent.saveOutboundMessage, {
            userId,
            phone: normalized,
            message,
            waMessageId,
        });
    },
});

// ─── Internal: save outbound AI reply to DB ───────────────────────────────────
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

// ─── Helper: call Gemini REST API ─────────────────────────────────────────────
const MODEL_CONFIG: Record<string, { apiId: string; version: string }> = {
    'gemini-2.0-flash': { apiId: 'gemini-2.0-flash', version: 'v1' },
    'gemini-2.0-flash-lite': { apiId: 'gemini-2.0-flash-lite', version: 'v1' },
    'gemini-2.5-flash': { apiId: 'gemini-2.5-flash', version: 'v1' },
    'gemini-2.5-pro': { apiId: 'gemini-2.5-pro', version: 'v1' },
    'gemini-1.5-flash': { apiId: 'gemini-2.0-flash', version: 'v1' },
    'gemini-1.5-pro': { apiId: 'gemini-2.5-pro', version: 'v1' },
}

async function callGemini(
    apiKey: string,
    model: string,
    systemPrompt: string,
    userMessage: string
): Promise<{ text?: string; error?: string }> {
    try {
        const cfg = MODEL_CONFIG[model] ?? { apiId: model, version: 'v1' }
        const url = `https://generativelanguage.googleapis.com/${cfg.version}/models/${cfg.apiId}:generateContent?key=${apiKey}`;

        const contents: any[] = []

        if (systemPrompt.trim()) {
            contents.push({ role: "user", parts: [{ text: `[System Instructions]\n${systemPrompt.trim()}` }] })
            contents.push({ role: "model", parts: [{ text: "Understood. I will follow these instructions." }] })
        }

        contents.push({ role: "user", parts: [{ text: userMessage }] })

        const body: Record<string, any> = { contents }

        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });

        const data = await res.json();

        if (data.error) return { error: data.error.message };

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) return { error: "Empty response from Gemini." };

        return { text: text.trim() };
    } catch (err: any) {
        return { error: err.message || "Network error calling Gemini." };
    }
}
