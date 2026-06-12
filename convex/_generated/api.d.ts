/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as canvas_events from "../canvas/events.js";
import type * as canvas_frames from "../canvas/frames.js";
import type * as canvas_generate from "../canvas/generate.js";
import type * as canvas_prompts from "../canvas/prompts.js";
import type * as lib_codes from "../lib/codes.js";
import type * as lib_fal from "../lib/fal.js";
import type * as lib_keys from "../lib/keys.js";
import type * as lookup from "../lookup.js";
import type * as relay_beats from "../relay/beats.js";
import type * as relay_events from "../relay/events.js";
import type * as relay_generate from "../relay/generate.js";
import type * as relay_shots from "../relay/shots.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "canvas/events": typeof canvas_events;
  "canvas/frames": typeof canvas_frames;
  "canvas/generate": typeof canvas_generate;
  "canvas/prompts": typeof canvas_prompts;
  "lib/codes": typeof lib_codes;
  "lib/fal": typeof lib_fal;
  "lib/keys": typeof lib_keys;
  lookup: typeof lookup;
  "relay/beats": typeof relay_beats;
  "relay/events": typeof relay_events;
  "relay/generate": typeof relay_generate;
  "relay/shots": typeof relay_shots;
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
