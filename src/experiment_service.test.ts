import assert from "node:assert/strict";
import { moderationQueue } from "./experiment_service.ts";

assert.equal(moderationQueue("review-first", { playerId: "p1", assetId: "a1", assetType: "skin", event: "published" }), "review");
assert.equal(moderationQueue("observe-first", { playerId: "p1", assetId: "a1", assetType: "map", event: "published" }), "observe");
assert.equal(moderationQueue("observe-first", { playerId: "p1", assetId: "a1", assetType: "emote", event: "reported" }), "review");
console.log("moderation decisions passed");
