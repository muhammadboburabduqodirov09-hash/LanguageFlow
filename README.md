# LanguageFlow Telegram Mini App

## Architecture

- `index.js` runs the existing Telegraf bot, adds `/app`, and starts the web server.
- `webapp-server.js` serves the Mini App, authenticates Telegram `initData`, owns the API routes, and calls OpenRouter.
- `user-store.js` persists each Telegram user's track, preferences, test progress, review time, and cooldown.
- `data/daily-content.json` contains the curated General Dialogue and IELTS Academic word sets and test material.
- `public/` contains the mobile-first Mini App. It uses Telegram's WebApp SDK and same-origin `/api` requests.

The Mini App uses `meta-llama/llama-3.3-70b-instruct:free` at temperature `0.2`. The analysis endpoint returns structured vocabulary and a safely escaped `telegramHtml` example using `<tg-spoiler>`. The Mini App renders the same words with its own tap-to-reveal spoiler UI; Telegram HTML tags are not injected into the WebView.

The staged test checks synonyms locally against the curated JSON list first. Only answers that do not match locally are sent to OpenRouter for a brief nuance check. Cloze, collocation, and bonus answers are validated against the local data. Completing or skipping the optional bonus stage starts a 22-hour test lock; daily review cards remain available throughout it.

Learners can choose a target CEFR level from A1 to C2. The practice-passage generator uses that target to set vocabulary and grammar difficulty; vocabulary analysis prioritizes useful words at or just above the target. Each three successful text analyses advance the target by one CEFR level, while manually selecting a different target resets its progress. Analysis also provides an approximate IELTS Lexical Resource band based on vocabulary; this is not an official IELTS score.

In the Telegram chat bot, learners choose a CEFR level during setup or with `/level`. Generated and improved bilingual texts use the selected level for learning-language vocabulary and grammar. Every three successfully generated **Improve** actions advance the target; the bot reports the text's vocabulary CEFR estimate and, when English is the learning language, an approximate IELTS vocabulary band.

## Configure and run

1. Copy `.env.example` to `.env` and set `TELEGRAM_BOT_TOKEN` and `OPENROUTER_API_KEY`.
2. Deploy the app behind HTTPS and set `TELEGRAM_WEBAPP_URL` to its public HTTPS URL. Telegram Mini Apps require HTTPS.
3. Set `MINI_APP_STORE_PATH` to a persistent writable file path on the deployment volume if the default `data/miniapp-users.json` location is ephemeral.
4. Run `npm start` from this directory. The bot and Mini App API share `PORT` (default `10000`); `/healthz` is the health-check endpoint.
5. In BotFather, configure the bot's menu button to open the HTTPS Mini App URL. Users can also send `/app` to receive an inline Mini App button.

The frontend loads `https://telegram.org/js/telegram-web-app.js`, calls `Telegram.WebApp.ready()` and `expand()`, and sends `Telegram.WebApp.initData` in the `X-Telegram-Init-Data` header. The backend verifies its HMAC using the bot token and rejects missing, tampered, or older-than-24-hour data. Never trust `initDataUnsafe` for authentication and never put the bot token or OpenRouter key in frontend code.

The JSON store is appropriate for a single bot instance with a persistent disk. For multiple replicas or horizontally scaled production deployments, replace `user-store.js` with a shared database-backed store.

## API overview

- `GET /api/me`, `PUT /api/profile`: authenticated profile, track, native-language, and target-level preferences.
- `POST /api/practice`: generate a passage at the learner's target CEFR level.
- `POST /api/analyze`: word count, CEFR estimate, approximate IELTS vocabulary band, vocabulary, and Telegram-spoiler HTML; three successful analyses advance the target level.
- `GET /api/daily`: today's selected track's 10 curated words and lock status.
- `POST /api/test/start`, `/api/test/synonym`, `/api/test/cloze`, `/api/test/matching`, `/api/test/bonus`: persisted staged test and cooldown.
- `POST /api/review`: record a review-card reveal.
