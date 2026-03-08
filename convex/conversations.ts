import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Normalize phone: always strip leading + so inbound/outbound match
function normalizePhone(phone: string): string {
    return phone.startsWith("+") ? phone.slice(1) : phone;
}

// Get all conversations for a specific user, sorted by latest activity
export const list = query({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        return await ctx.db
            .query("conversations")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .order("desc")
            .collect();
    },
});

// Get a single conversation by phone number for a user
export const getByPhone = query({
    args: { userId: v.id("users"), phone: v.string() },
    handler: async (ctx, { userId, phone }) => {
        const normalized = normalizePhone(phone);
        return await ctx.db
            .query("conversations")
            .withIndex("by_userId_phone", (q) => q.eq("userId", userId).eq("phone", normalized))
            .unique();
    },
});

// Upsert conversation (create or update) — scoped to userId
export const upsert = mutation({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        lastMessage: v.string(),
        contactName: v.optional(v.string()),
    },
    handler: async (ctx, { userId, phone, lastMessage, contactName }) => {
        const normalized = normalizePhone(phone);

        const existing = await ctx.db
            .query("conversations")
            .withIndex("by_userId_phone", (q) => q.eq("userId", userId).eq("phone", normalized))
            .unique();

        if (existing) {
            await ctx.db.patch(existing._id, {
                lastMessage,
                updatedAt: Date.now(),
                ...(contactName ? { contactName } : {}),
            });

            // Sync with contacts table
            const contact = await ctx.db
                .query("contacts")
                .withIndex("by_userId_phone", (q) => q.eq("userId", userId).eq("phone", normalized))
                .first();
            if (contact) {
                if (contactName && contactName !== contact.name) {
                    await ctx.db.patch(contact._id, { name: contactName });
                }
            } else {
                await ctx.db.insert("contacts", {
                    userId,
                    phone: normalized,
                    name: contactName || normalized,
                    createdAt: Date.now(),
                });
            }

            return existing._id;
        } else {
            // Create contact too
            const existingContact = await ctx.db
                .query("contacts")
                .withIndex("by_userId_phone", (q) => q.eq("userId", userId).eq("phone", normalized))
                .first();
            if (!existingContact) {
                await ctx.db.insert("contacts", {
                    userId,
                    phone: normalized,
                    name: contactName || normalized,
                    createdAt: Date.now(),
                });
            }

            return await ctx.db.insert("conversations", {
                userId,
                phone: normalized,
                lastMessage,
                contactName: contactName || normalized,
                updatedAt: Date.now(),
                unreadCount: 1,
            });
        }
    },
});

// Mark conversation as read
export const markRead = mutation({
    args: { id: v.id("conversations") },
    handler: async (ctx, { id }) => {
        await ctx.db.patch(id, { unreadCount: 0 });
    },
});
