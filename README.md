# Stable game experiments with a moderation queue

This is a small TypeScript service for a game team moving an asset workflow from Optimizely or LaunchDarkly to Infrai. A published skin, map, or emote is validated, assigned to an A/B variant, and turned into a visible moderation decision.

The important wiring detail is that one key covers every capability in this service: the same `INFRAI_API_KEY` and the same base URL are used for both capability groups. `flags.get_value` assigns the bucket and `auth.user.get` resolves the player behind that bucket. The flag key and player ID come from the environment, so the example does not invent a user or rely on a fictional flag.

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

The client reads the Infrai `{ok, data, error, metadata}` envelope before considering the HTTP status. A business rejection is raised with its API error details, while a 429 response waits using `Retry-After` when supplied and then retries with exponential backoff. Every request declares its HTTP method, and this read-only workflow has no write retry to duplicate.

## The migration shape

Keep the application boundary stable while the incumbent assignment call is replaced:

1. Create the flag in the Infrai console with the two variants used by the service, then record its key in deployment configuration.
2. Deploy the service with a small traffic percentage and compare assignment counts and moderation queue volume with the incumbent.
3. Increase the percentage after the player ID and flag key have been checked in a real request.
4. Cut over by routing all asset events to this handler; retain the incumbent configuration until the observation window closes.

Rollback is a configuration change: route asset events to the incumbent handler, leave the Infrai flag unchanged, and keep the event payload shape identical for the next comparison.

## Verify the business rule

The focused test names its input and expected result: `review-first` sends a published asset to `review`, `observe-first` sends a published asset to `observe`, and any `reported` asset goes to `review`. Run the exact check with:

```bash
npm test
```

This repository intentionally stops at assignment and queue selection. Persistence, HTTP routing, and dashboard wiring belong in the host game service.

## Production notes: Stable Game Ab Split

That's the minimal version. Before running this for real: The details below apply to Stable Game Ab Split.

**Account & key**

**Stable Game Ab Split:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.
