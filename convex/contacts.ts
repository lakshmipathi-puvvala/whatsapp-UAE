import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const get = query({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        return await ctx.db
            .query("contacts")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .order("desc")
            .collect();
    },
});

export const add = mutation({
    args: {
        userId: v.id("users"),
        phone: v.string(),
        name: v.optional(v.string()),
        email: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("contacts")
            .withIndex("by_userId_phone", (q) => q.eq("userId", args.userId).eq("phone", args.phone))
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, {
                name: args.name ?? existing.name,
                email: args.email ?? existing.email,
            });
            return existing._id;
        }

        return await ctx.db.insert("contacts", {
            userId: args.userId,
            phone: args.phone,
            name: args.name,
            email: args.email,
            createdAt: Date.now(),
        });
    },
});

export const importMany = mutation({
    args: {
        userId: v.id("users"),
        contacts: v.array(
            v.object({
                phone: v.string(),
                name: v.optional(v.string()),
                email: v.optional(v.string()),
            })
        ),
    },
    handler: async (ctx, args) => {
        let count = 0;
        for (const contact of args.contacts) {
            const existing = await ctx.db
                .query("contacts")
                .withIndex("by_userId_phone", (q) => q.eq("userId", args.userId).eq("phone", contact.phone))
                .first();

            if (!existing) {
                await ctx.db.insert("contacts", {
                    userId: args.userId,
                    ...contact,
                    createdAt: Date.now(),
                });
                count++;
            }
        }
        return count;
    },
});
