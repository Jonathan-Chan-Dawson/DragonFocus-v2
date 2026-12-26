# Optional dragon dialogue

Leave `EXPO_PUBLIC_DRAGON_API_URL` unset for offline play. The optional server runs on the same machine as the web browser. It has no account system or database.

## Try it locally

Use Node.js 24 and two PowerShell windows in the project root. In the first window, clear any inherited API key for this session and start the server with fixed dialogue.

```powershell
$env:OPENAI_API_KEY = $null
node server/dragon/index.cjs
```

In the second window, start the web app with the full endpoint URL.

```powershell
$env:EXPO_PUBLIC_DRAGON_API_URL = 'http://127.0.0.1:4190/dragon'
npx expo start --web --port 4185
```

Open [the web app](http://localhost:4185) and request a dragon message. The server accepts browser requests from HTTP origins on `localhost` or `127.0.0.1` on ports 4185 and 4174. Restart Expo after changing the URL. On a physical phone, the loopback address refers to the phone itself.

## Enable generated lines

Start the server in a separate shell with `OPENAI_API_KEY` supplied by your environment or secret manager. Keep the key out of Expo, source control, and all `EXPO_PUBLIC_*` variables. The server prints its mode at startup. OpenAI requests may incur API charges.

Each request sends only three game values. The mood describes the dragon. The server rejects extra fields, including names, goals, journal entries and survey responses. For example, a JSON POST to `/dragon` can contain the following body.

```json
{"stage":"hatchling","mood":"calm","event":"focus"}
```

- `stage` is a dragon stage ID from [the world constants](../src/constants/world.constants.ts).
- `mood` is `calm`, `restless` or `furious`.
- `event` is `greeting`, `focus` or `rest`.

The response contains a `message` of up to 160 characters and a `source` of `local` or `openai`. With a key, the server sends the validated context and fixed instructions to [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) through the [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) with `store: false`. Provider failures, including the six-second timeout, return a generic HTTP 502. The server allows ten valid requests per rolling minute across all clients.

Keep this development server on loopback. A public deployment would need HTTPS, authentication and per-user usage limits. Run `node --test scripts/dragon-ai.test.cjs` to check the local endpoint and mocked provider without API calls.
