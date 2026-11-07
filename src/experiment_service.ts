import { z } from "zod";
import { InfraiClient, infrai } from "./infrai_client.ts";

export const assetEventSchema = z.object({
  playerId: z.string().min(1),
  assetId: z.string().min(1),
  assetType: z.enum(["skin", "map", "emote"]),
  event: z.enum(["published", "reported"]),
});
export type AssetEvent = z.infer<typeof assetEventSchema>;

export function moderationQueue(variant: string, event: AssetEvent): "review" | "observe" {
  return event.event === "reported" || variant === "review-first" ? "review" : "observe";
}

export async function handleAssetEvent(input: unknown, client: InfraiClient, flagKey: string) {
  const event = assetEventSchema.parse(input);
  const user = await infrai.auth.user.get(client, event.playerId);
  const variant = await infrai.flags.get_value(client, flagKey, event.playerId);
  return { assetId: event.assetId, playerId: event.playerId, variant, queue: moderationQueue(variant, event), user };
}

if (import.meta.main) {
  const key = process.env.INFRAI_API_KEY;
  const flagKey = process.env.INFRAI_FLAG_KEY;
  const userId = process.env.INFRAI_USER_ID;
  if (!key || !flagKey || !userId) throw new Error("Set INFRAI_API_KEY, INFRAI_FLAG_KEY, and INFRAI_USER_ID");
  const result = await handleAssetEvent({ playerId: userId, assetId: "demo-skin", assetType: "skin", event: "published" }, new InfraiClient(key), flagKey);
  console.log(JSON.stringify(result, null, 2));
}
