import { query, mutation, action, internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { internal, api } from "./_generated/api";

// Get all messages for a conversation (no userId needed — conversationId is already scoped)
export const listByConversation = query({
    args: { conversationId: v.id("conversations") },
    handler: async (ctx, { conversationId }) => {
        return await ctx.db
            .query("messages")
            .withIndex("by_conversationId", (q) => q.eq("conversationId", conversationId))
            .order("asc")
            .collect();
    },
});

// Internal: save inbound message from webhook
export const saveInbound = internalMutation({
    args: {
        conversationId: v.id("conversations"),
        phone: v.string(),
        message: v.string(),
        waMessageId: v.optional(v.string()),
    },
    handler: async (ctx, { conversationId, phone, message, waMessageId }) => {
        return await ctx.db.insert("messages", {
            conversationId,
            phone,
            message,
            direction: "inbound",
            status: "received",
            waMessageId,
            createdAt: Date.now(),
        });
    },
});

// Internal: save outbound message
export const saveOutbound = internalMutation({
    args: {
        conversationId: v.id("conversations"),
        phone: v.string(),
        message: v.string(),
        waMessageId: v.optional(v.string()),
    },
    handler: async (ctx, { conversationId, phone, message, waMessageId }) => {
        return await ctx.db.insert("messages", {
            conversationId,
            phone,
            message,
            direction: "outbound",
            status: "sent",
            waMessageId,
            createdAt: Date.now(),
        });
    },
});

// Internal: update message status
export const updateStatus = internalMutation({
    args: {
        waMessageId: v.string(),
        status: v.string(),
    },
    handler: async (ctx, { waMessageId, status }) => {
        const msg = await ctx.db
            .query("messages")
            .withIndex("by_waMessageId", (q) => q.eq("waMessageId", waMessageId))
            .unique();
        if (msg) {
            await ctx.db.patch(msg._id, { status });
        }
    },
});

// Public action: send message via WhatsApp Cloud API — needs userId to find right credentials
export const sendMessage = action({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        message: v.string(),
    },
    handler: async (ctx, { userId, phone, message }): Promise<Record<string, any>> => {
        // Get THIS user's settings
        const settings = await ctx.runQuery(internal.settings.getByUserId, { userId });
        if (!settings) throw new Error("WhatsApp settings not configured");

        const { accessToken, phoneNumberId } = settings;
        const normalizedPhone = phone.startsWith("+") ? phone.slice(1) : phone;

        console.log(`📤 [User ${userId}] Sending to: ${normalizedPhone}`);

        const response = await fetch(
            `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    messaging_product: "whatsapp",
                    to: normalizedPhone,
                    type: "text",
                    text: { body: message },
                }),
            }
        );

        if (!response.ok) {
            const errBody = await response.json().catch(() => response.text());
            const errMsg = typeof errBody === "string" ? errBody : JSON.stringify(errBody);
            console.error("❌ WhatsApp send failed:", errMsg);
            throw new Error(`WhatsApp API error (${response.status}): ${errMsg}`);
        }

        const data = await response.json();
        const waMessageId = data?.messages?.[0]?.id;

        // Upsert conversation — scoped to this user
        const conversationId = await ctx.runMutation(api.conversations.upsert, {
            userId,
            phone: normalizedPhone,
            lastMessage: message,
        });

        // Save outbound message
        await ctx.runMutation(internal.messages.saveOutbound, {
            conversationId,
            phone: normalizedPhone,
            message,
            waMessageId,
        });

        return { success: true, waMessageId };
    },
});
