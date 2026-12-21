/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as automation from "../automation.js";
import type * as automationActivity from "../automationActivity.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as http from "../http.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_availability from "../lib/availability.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_ids from "../lib/ids.js";
import type * as lib_outbox from "../lib/outbox.js";
import type * as lib_rateLimit from "../lib/rateLimit.js";
import type * as lib_removeListing from "../lib/removeListing.js";
import type * as loans from "../loans.js";
import type * as loansInternal from "../loansInternal.js";
import type * as reminders from "../reminders.js";
import type * as requests from "../requests.js";
import type * as retention from "../retention.js";
import type * as seed from "../seed.js";
import type * as tools from "../tools.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  automation: typeof automation;
  automationActivity: typeof automationActivity;
  crons: typeof crons;
  dashboard: typeof dashboard;
  http: typeof http;
  "lib/audit": typeof lib_audit;
  "lib/auth": typeof lib_auth;
  "lib/availability": typeof lib_availability;
  "lib/errors": typeof lib_errors;
  "lib/ids": typeof lib_ids;
  "lib/outbox": typeof lib_outbox;
  "lib/rateLimit": typeof lib_rateLimit;
  "lib/removeListing": typeof lib_removeListing;
  loans: typeof loans;
  loansInternal: typeof loansInternal;
  reminders: typeof reminders;
  requests: typeof requests;
  retention: typeof retention;
  seed: typeof seed;
  tools: typeof tools;
  users: typeof users;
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
