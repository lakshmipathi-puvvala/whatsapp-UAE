import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

// Check what permissions the current token has
export const checkTokenPermissions = action({
    args: {},
    handler: async (ctx) => {
        const settings = await ctx.runQuery(internal.settings.get);
        if (!settings) return { error: "No settings saved" };

        const { accessToken, phoneNumberId } = settings;

        const debugRes = await fetch(
            `https://graph.facebook.com/v21.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const debugData = await debugRes.json();
        console.log("🔑 Token debug:", JSON.stringify(debugData, null, 2));

        const phoneRes = await fetch(
            `https://graph.facebook.com/v21.0/${phoneNumberId}?fields=display_phone_number,verified_name,code_verification_status,quality_rating`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const phoneData = await phoneRes.json();
        console.log("📱 Phone status:", JSON.stringify(phoneData, null, 2));

        const appRes = await fetch(
            `https://graph.facebook.com/v21.0/me?fields=id,name`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const appData = await appRes.json();
        console.log("🆔 Token owner:", JSON.stringify(appData, null, 2));

        return {
            tokenInfo: debugData?.data || debugData?.error,
            phoneStatus: phoneData,
            tokenOwner: appData,
        };
    },
});

// Check full account status
export const checkAccount = action({
    args: {},
    handler: async (ctx) => {
        const settings = await ctx.runQuery(internal.settings.get);
        if (!settings) return { error: "No settings saved" };

        const { accessToken, phoneNumberId } = settings;

        const phoneRes = await fetch(
            `https://graph.facebook.com/v21.0/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating,platform_type,code_verification_status,name_status`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const phoneData = await phoneRes.json();
        console.log("📱 Phone Number Info:", JSON.stringify(phoneData, null, 2));

        // Try to get WABA by listing WABAs on this business
        const wabaListRes = await fetch(
            `https://graph.facebook.com/v21.0/me/businesses?fields=whatsapp_business_accounts`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const wabaList = await wabaListRes.json();
        console.log("🏢 Business/WABA list:", JSON.stringify(wabaList, null, 2));

        return { phoneData, wabaList };
    },
});

// Subscribe WABA 884307854241919 to this app so webhooks fire on incoming messages
export const subscribeNow = action({
    args: {},
    handler: async (ctx) => {
        const settings = await ctx.runQuery(internal.settings.get);
        if (!settings) return { error: "No settings saved" };

        const { accessToken } = settings;
        const wabaId = "884307854241919"; // Correct WABA ID from WhatsApp Manager URL

        // Check what's currently subscribed
        const checkRes = await fetch(
            `https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const checkData = await checkRes.json();
        console.log("🔔 Current subscriptions:", JSON.stringify(checkData, null, 2));

        // Subscribe this app to the WABA
        const subRes = await fetch(
            `https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`,
            {
                method: "POST",
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );
        const subData = await subRes.json();
        console.log("✅ Subscribe result:", JSON.stringify(subData, null, 2));

        return { wabaId, currentSubs: checkData, subscribeResult: subData };
    },
});

// List all WABAs accessible to this token
export const listWABAs = action({
    args: {},
    handler: async (ctx) => {
        const settings = await ctx.runQuery(internal.settings.get);
        if (!settings) return { error: "No settings saved" };

        const { accessToken } = settings;

        // Get app ID from token debug
        const debugRes = await fetch(
            `https://graph.facebook.com/v21.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`
        );
        const debugData = await debugRes.json();
        const appId = debugData?.data?.app_id;
        console.log("🆔 App ID:", appId);

        // List WABAs accessible to this token
        const wabaRes = await fetch(
            `https://graph.facebook.com/v21.0/${appId}/subscriptions`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const wabaData = await wabaRes.json();
        console.log("📋 App subscriptions:", JSON.stringify(wabaData, null, 2));

        // Try getting WABAs via system user
        const suRes = await fetch(
            `https://graph.facebook.com/v21.0/me?fields=id,name,businesses`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const suData = await suRes.json();
        console.log("👤 System user businesses:", JSON.stringify(suData, null, 2));

        return { appId, appSubscriptions: wabaData, systemUser: suData };
    },
});
