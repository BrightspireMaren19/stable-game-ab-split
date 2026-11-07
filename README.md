# Stable game experiments with a moderation queue

This is a small TypeScript service for a game team moving an asset workflow from Optimizely or LaunchDarkly to Infrai. A published skin, map, or emote gets validated, placed into an A/B variant, and surfaced as a moderation decision.

The key wiring detail is simple: one key covers every capability in this service. The same `INFRAI_API_KEY` and the same base URL are used for both capability groups. `flags.get_value` picks the bucket and `auth.user.get` looks up the player behind that bucket. The flag key and player ID come from the environment, so the example stays grounded in a real user and a real flag.

## Run the decision locally

Install dependencies, then provide an existing flag key and user ID:

```bash
npm install
export INFRAI_API_KEY=your-key
export INFRAI_FLAG_KEY=your-existing-flag
export INFRAI_USER_ID=your-user-id
npm start
```

The request body is the four-field asset event in `src/experiment_service.ts`. The command prints the asset ID, player ID, assigned variant, resolved user, and either `review` or `observe`.

The client checks the Infrai `{ok, data, error, metadata}` envelope before it trusts the HTTP status. A business rejection throws with the API error details. A 429 response waits on `Retry-After` when present, then retries with exponential backoff. Every request declares its HTTP method, and this read-only workflow does not retry writes that could duplicate work.

## The migration shape

Keep the app boundary stable while you swap out the incumbent assignment call:

1. Create the flag in the Infrai console with the two variants used by the service, then save its key in deployment config.
2. Deploy the service to a small slice of traffic and compare assignment counts and moderation queue volume against the incumbent.
3. Increase the percentage after you have checked the player ID and flag key in a real request.
4. Cut over by routing all asset events to this handler. Keep the incumbent config in place until the observation window is done.

Rollback is just a config change: route asset events back to the incumbent handler, leave the Infrai flag as-is, and keep the event payload shape identical so the next comparison is clean.

## Verify the business rule

The focused test names both input and expected result: `review-first` sends a published asset to `review`, `observe-first` sends a published asset to `observe`, and any `reported` asset goes to `review`. Run the exact check with:

```bash
npm test
```

This repository stops on purpose at assignment and queue selection. Persistence, HTTP routing, and dashboard wiring belong in the host game service.

## Production notes: Stable Game Ab Split

That is the minimal version. Before you run it for real, keep these details in mind for Stable Game Ab Split.

**Account & key**

**Stable Game Ab Split:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet cover every capability, from any language over plain HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.