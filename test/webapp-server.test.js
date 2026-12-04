const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const { recordImprovement } = require("../cefr-progress");
const botToken = "test-token";
const storePath = path.join(os.tmpdir(), `languageflow-test-${process.pid}.json`);
process.env.MINI_APP_STORE_PATH = storePath;
const {
  createApp,
  locallyMatches,
  recordLevelAnalysis,
  verifyInitData
} = require("../webapp-server");
const dailyContent = require("../data/daily-content.json");

function signedInitData(authDate = Math.floor(Date.now() / 1000)) {
  const params = new URLSearchParams();
  params.set("auth_date", String(authDate));
  params.set("query_id", "test-query");
  params.set("user", JSON.stringify({ id: 12345, first_name: "Test" }));
  const dataCheckString = Array.from(params.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const hash = crypto.createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");
  params.set("hash", hash);
  return params.toString();
}

test("accepts valid and recent Telegram initData", () => {
  const user = verifyInitData(signedInitData(), botToken);
  assert.equal(user.id, 12345);
});

test("rejects modified Telegram initData", () => {
  const tampered = signedInitData().replace("test-query", "other-query");
  assert.throws(() => verifyInitData(tampered, botToken), /invalid/i);
});

test("rejects expired Telegram initData", () => {
  const expired = signedInitData(Math.floor(Date.now() / 1000) - 86401);
  assert.throws(() => verifyInitData(expired, botToken), /expired/i);
});

test("accepts exact and close pre-approved synonyms locally", () => {
  assert.equal(locallyMatches("work out", ["work out", "understand"]), true);
  assert.equal(locallyMatches("worke out", ["work out"]), true);
  assert.equal(locallyMatches("blue car", ["work out"]), false);
});

test("advances the target level after three analyses and stops at C2", () => {
  let user = { targetLevel: "B1", levelAnalyses: 0 };
  user = recordLevelAnalysis(user, "B1").user;
  assert.equal(user.levelAnalyses, 1);
  user = recordLevelAnalysis(user, "B1").user;
  assert.equal(user.levelAnalyses, 2);

  const promotion = recordLevelAnalysis(user, "B1");
  assert.equal(promotion.promoted, true);
  assert.equal(promotion.user.targetLevel, "B2");
  assert.equal(promotion.user.levelAnalyses, 0);

  const capped = recordLevelAnalysis({ targetLevel: "C2", levelAnalyses: 2 }, "C2");
  assert.equal(capped.promoted, false);
  assert.equal(capped.user.targetLevel, "C2");
  assert.equal(capped.user.levelAnalyses, 3);
});

test("bot improvement progress advances every three improvements", () => {
  let targetLevel = "A2";
  let improvementsAtLevel = 0;
  for (let count = 0; count < 2; count += 1) {
    const progress = recordImprovement(targetLevel, improvementsAtLevel);
    targetLevel = progress.targetLevel;
    improvementsAtLevel = progress.improvementsAtLevel;
    assert.equal(progress.levelUpTo, null);
  }

  const promotion = recordImprovement(targetLevel, improvementsAtLevel);
  assert.equal(promotion.levelUpFrom, "A2");
  assert.equal(promotion.levelUpTo, "B1");
  assert.equal(promotion.targetLevel, "B1");
  assert.equal(promotion.improvementsAtLevel, 0);

  const capped = recordImprovement("C2", 2);
  assert.equal(capped.targetLevel, "C2");
  assert.equal(capped.improvementsAtLevel, 3);
  assert.equal(capped.levelUpTo, null);
});

test("serves the Mini App and stores authenticated profile preferences", async () => {
  const server = createApp({
    botToken,
    openRouterApiKey: "test-openrouter-key"
  }).listen(0, "127.0.0.1");

  try {
    await new Promise(resolve => server.once("listening", resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const page = await fetch(`${baseUrl}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /telegram-web-app\.js/);

    const headers = {
      "Content-Type": "application/json",
      "X-Telegram-Init-Data": signedInitData()
    };
    const saveResponse = await fetch(`${baseUrl}/api/profile`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        track: "ielts-academic",
        nativeLanguage: "Uzbek",
        targetLevel: "B1"
      })
    });
    assert.equal(saveResponse.status, 200);
    const savedProfile = await saveResponse.json();
    assert.equal(savedProfile.targetLevel, "B1");
    assert.equal(savedProfile.levelAnalyses, 0);

    const profileResponse = await fetch(`${baseUrl}/api/me`, { headers });
    const profile = await profileResponse.json();
    assert.equal(profile.track, "ielts-academic");
    assert.equal(profile.nativeLanguage, "Uzbek");
    assert.equal(profile.targetLevel, "B1");

    const invalidProfileResponse = await fetch(`${baseUrl}/api/profile`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        track: "ielts-academic",
        nativeLanguage: "Uzbek",
        targetLevel: "C3"
      })
    });
    assert.equal(invalidProfileResponse.status, 400);

    const dailyResponse = await fetch(`${baseUrl}/api/daily`, { headers });
    const daily = await dailyResponse.json();
    assert.equal(daily.words.length, 10);

    let question = await (await fetch(`${baseUrl}/api/test/start`, {
      method: "POST",
      headers,
      body: "{}"
    })).json();
    const pack = dailyContent["ielts-academic"];
    for (let index = 0; index < pack.words.length; index += 1) {
      assert.equal(question.stage, 1);
      const answerResponse = await fetch(`${baseUrl}/api/test/synonym`, {
        method: "POST",
        headers,
        body: JSON.stringify({ answer: pack.words[index].synonyms[0] })
      });
      const answer = await answerResponse.json();
      assert.equal(answer.correct, true);
      question = answer.next;
    }

    assert.equal(question.stage, 2);
    const clozeResponse = await fetch(`${baseUrl}/api/test/cloze`, {
      method: "POST",
      headers,
      body: JSON.stringify({ answers: pack.cloze.answers })
    });
    question = (await clozeResponse.json()).next;
    assert.equal(question.stage, 3);

    const matchingResponse = await fetch(`${baseUrl}/api/test/matching`, {
      method: "POST",
      headers,
      body: JSON.stringify({ pairs: pack.matches })
    });
    question = (await matchingResponse.json()).next;
    assert.equal(question.stage, 4);

    const finishResponse = await fetch(`${baseUrl}/api/test/bonus`, {
      method: "POST",
      headers,
      body: JSON.stringify({ skip: true })
    });
    const finished = await finishResponse.json();
    assert.equal(finished.completed, true);
    assert.ok(
      new Date(finished.lockUntil).getTime() - Date.now() > 21 * 60 * 60 * 1000
    );

    const lockedResponse = await fetch(`${baseUrl}/api/test/start`, {
      method: "POST",
      headers,
      body: "{}"
    });
    assert.equal(lockedResponse.status, 423);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
    await fs.rm(storePath, { force: true });
  }
});
