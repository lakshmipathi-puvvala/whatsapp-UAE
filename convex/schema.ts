import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    settings: defineTable({
        userId: v.optional(v.id("users")),
        accessToken: v.string(),
        phoneNumberId: v.string(),
        webhookVerifyToken: v.optional(v.string()),
        webhookToken: v.optional(v.string()),              // Unique token for this user's webhook URL
        wabaId: v.optional(v.string()),
        appId: v.optional(v.string()),
        isConnected: v.optional(v.boolean()),
        connectedAt: v.optional(v.number()),
    }).index("by_userId", ["userId"])
        .index("by_phoneNumberId", ["phoneNumberId"])
        .index("by_webhookToken", ["webhookToken"]),

    aiAgent: defineTable({
        userId: v.optional(v.id("users")),
        geminiApiKey: v.string(),
        systemPrompt: v.string(),
        model: v.string(),
        isEnabled: v.boolean(),
        totalReplies: v.optional(v.number()),
        lastReplyAt: v.optional(v.number()),
    }).index("by_userId", ["userId"]),

    webhookConfig: defineTable({
        userId: v.optional(v.id("users")),
        url: v.string(),
        secret: v.optional(v.string()),
        isEnabled: v.boolean(),
        forwardInbound: v.boolean(),
        forwardOutbound: v.boolean(),
        totalForwarded: v.optional(v.number()),
        lastForwardedAt: v.optional(v.number()),
    }).index("by_userId", ["userId"]),

    users: defineTable({
        clerkId: v.string(),
        email: v.string(),
        name: v.optional(v.string()),
        imageUrl: v.optional(v.string()),
        createdAt: v.number(),
        lastSeenAt: v.number(),
    }).index("by_clerkId", ["clerkId"]),

    conversations: defineTable({
        userId: v.optional(v.id("users")),
        phone: v.string(),
        contactName: v.optional(v.string()),
        lastMessage: v.string(),
        updatedAt: v.number(),
        unreadCount: v.optional(v.number()),
    }).index("by_phone", ["phone"])
        .index("by_updatedAt", ["updatedAt"])
        .index("by_userId", ["userId"])
        .index("by_userId_phone", ["userId", "phone"]),

    messages: defineTable({
        conversationId: v.id("conversations"),
        phone: v.string(),
        message: v.string(),
        direction: v.union(v.literal("inbound"), v.literal("outbound")),
        status: v.string(),
        waMessageId: v.optional(v.string()),
        createdAt: v.number(),
    }).index("by_conversationId", ["conversationId"])
        .index("by_phone", ["phone"])
        .index("by_waMessageId", ["waMessageId"]),

    contacts: defineTable({
        userId: v.optional(v.id("users")),
        phone: v.string(),
        name: v.optional(v.string()),
        email: v.optional(v.string()),
        createdAt: v.number(),
    }).index("by_phone", ["phone"])
        .index("by_userId", ["userId"])
        .index("by_userId_phone", ["userId", "phone"]),
});
