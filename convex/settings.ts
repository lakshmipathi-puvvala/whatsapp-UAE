import { query, mutation, internalQuery, internalMutation, action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// Generate a random token for webhook URLs
function generateToken(): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let token = "";
    for (let i = 0; i < 32; i++) {
        token += chars[Math.floor(Math.random() * chars.length)];
    }
    return token;
}

// ─── Public query: get settings for current user (no token exposed) ───────────
export const getPublic = query({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        const s = await ctx.db
            .query("settings")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (!s) return null;
        return {
            _id: s._id,
            phoneNumberId: s.phoneNumberId,
            wabaId: s.wabaId,
            appId: s.appId,
            webhookVerifyToken: s.webhookVerifyToken,
            webhookToken: s.webhookToken,       // Needed to show the user their unique webhook URL
            isConnected: s.isConnected ?? false,
            connectedAt: s.connectedAt,
            hasToken: !!s.accessToken && s.accessToken.length > 0,
            tokenPreview: s.accessToken ? s.accessToken.slice(0, 8) + "••••••••" : "",
        };
    },
});

// ─── Internal query: full settings by userId ──────────────────────────────────
export const getByUserId = internalQuery({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        return await ctx.db
            .query("settings")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
    },
});

// ─── Internal query: find settings by webhookToken (for webhook routing) ──────
export const getByWebhookToken = internalQuery({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        return await ctx.db
            .query("settings")
            .withIndex("by_webhookToken", (q) => q.eq("webhookToken", token))
            .unique();
    },
});

// ─── Internal query: find settings by phoneNumberId (webhook fallback) ────────
export const getByPhoneNumberId = internalQuery({
    args: { phoneNumberId: v.string() },
    handler: async (ctx, { phoneNumberId }) => {
        return await ctx.db
            .query("settings")
            .withIndex("by_phoneNumberId", (q) => q.eq("phoneNumberId", phoneNumberId))
            .first();
    },
});

// ─── LEGACY: internal .first() for backward compat — DEPRECATED ───────────────
export const get = internalQuery({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("settings").first();
    },
});


// ─── Save / update settings ───────────────────────────────────────────────────
export const save = mutation({
    args: {
        userId: v.id("users"),
        accessToken: v.optional(v.string()),
        phoneNumberId: v.string(),
        webhookVerifyToken: v.optional(v.string()),
        wabaId: v.optional(v.string()),
        appId: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("settings")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .unique();

        if (existing) {
            const patch: Record<string, any> = {
                phoneNumberId: args.phoneNumberId,
                isConnected: false,
            };
            if (args.accessToken && args.accessToken.trim().length > 0)
                patch.accessToken = args.accessToken.trim();
            if (args.webhookVerifyToken)
                patch.webhookVerifyToken = args.webhookVerifyToken;
            if (args.wabaId !== undefined) patch.wabaId = args.wabaId;
            if (args.appId !== undefined) patch.appId = args.appId;
            await ctx.db.patch(existing._id, patch);
        } else {
            if (!args.accessToken || args.accessToken.trim().length === 0)
                throw new Error("Access Token is required for first-time setup.");
            await ctx.db.insert("settings", {
                userId: args.userId,
                accessToken: args.accessToken.trim(),
                phoneNumberId: args.phoneNumberId,
                webhookVerifyToken: args.webhookVerifyToken || "whatsapp_webhook_token",
                webhookToken: generateToken(),   // Unique webhook URL token for this user
                wabaId: args.wabaId,
                appId: args.appId,
                isConnected: false,
            });
        }
    },
});

// ─── Internal: set connection status ──────────────────────────────────────────
export const _setStatus = internalMutation({
    args: { userId: v.id("users"), isConnected: v.boolean(), connectedAt: v.optional(v.number()) },
    handler: async (ctx, { userId, isConnected, connectedAt }) => {
        const existing = await ctx.db
            .query("settings")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique();
        if (existing) {
            await ctx.db.patch(existing._id, {
                isConnected,
                ...(connectedAt !== undefined ? { connectedAt } : {}),
            });
        }
    },
});

// ─── Action: test connection (by userId) ──────────────────────────────────────
export const testConnection = action({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }): Promise<Record<string, any>> => {
        const settings = await ctx.runQuery(internal.settings.getByUserId, { userId });
        if (!settings) return { success: false, error: "No settings saved yet." };

        const { accessToken, phoneNumberId } = settings;
        if (!accessToken || !phoneNumberId)
            return { success: false, error: "Access Token and Phone Number ID are required." };

        try {
            const res = await fetch(
                `https://graph.facebook.com/v21.0/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating,code_verification_status`,
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            const data = await res.json();

            if (data.error) {
                await ctx.runMutation(internal.settings._setStatus, { userId, isConnected: false });
                return {
                    success: false,
                    error: data.error.message || "Invalid credentials.",
                    errorCode: data.error.code,
                };
            }

            await ctx.runMutation(internal.settings._setStatus, {
                userId,
                isConnected: true,
                connectedAt: Date.now(),
            });

            return {
                success: true,
                phoneNumber: data.display_phone_number,
                name: data.verified_name,
                quality: data.quality_rating,
                verificationStatus: data.code_verification_status,
            };
        } catch (err: any) {
            await ctx.runMutation(internal.settings._setStatus, { userId, isConnected: false });
            return { success: false, error: err.message || "Network error connecting to Meta." };
        }
    },
});
