import { mutation, query, internalQuery } from "./_generated/server";
import { v } from "convex/values";

// Upsert user profile from Clerk — called on every sign-in
export const upsert = mutation({
    args: {
        clerkId: v.string(),
        email: v.string(),
        name: v.optional(v.string()),
        imageUrl: v.optional(v.string()),
    },
    handler: async (ctx, { clerkId, email, name, imageUrl }) => {
        const now = Date.now();

        const existing = await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
            .unique();

        if (existing) {
            // Update last seen + any changed fields
            await ctx.db.patch(existing._id, {
                lastSeenAt: now,
                email,
                ...(name !== undefined ? { name } : {}),
                ...(imageUrl !== undefined ? { imageUrl } : {}),
            });
            return existing._id;
        } else {
            // New user — create profile
            return await ctx.db.insert("users", {
                clerkId,
                email,
                name,
                imageUrl,
                createdAt: now,
                lastSeenAt: now,
            });
        }
    },
});

// Get user by Clerk ID (public — for frontend to resolve userId)
export const getByClerkId = query({
    args: { clerkId: v.string() },
    handler: async (ctx, { clerkId }) => {
        return await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
            .unique();
    },
});

// Internal: get user by Clerk ID (for backend use)
export const getByClerkIdInternal = internalQuery({
    args: { clerkId: v.string() },
    handler: async (ctx, { clerkId }) => {
        return await ctx.db
            .query("users")
            .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
            .unique();
    },
});

// List all users (for admin view)
export const list = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db
            .query("users")
            .order("desc")
            .collect();
    },
});
