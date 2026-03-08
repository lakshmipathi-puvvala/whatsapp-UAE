/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiAgent from "../aiAgent.js";
import type * as contacts from "../contacts.js";
import type * as conversations from "../conversations.js";
import type * as diagnostics from "../diagnostics.js";
import type * as http from "../http.js";
import type * as messages from "../messages.js";
import type * as settings from "../settings.js";
import type * as users from "../users.js";
import type * as webhookForward from "../webhookForward.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aiAgent: typeof aiAgent;
  contacts: typeof contacts;
  conversations: typeof conversations;
  diagnostics: typeof diagnostics;
  http: typeof http;
  messages: typeof messages;
  settings: typeof settings;
  users: typeof users;
  webhookForward: typeof webhookForward;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
