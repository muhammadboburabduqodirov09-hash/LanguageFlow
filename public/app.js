(() => {
  const telegram = window.Telegram?.WebApp;
  const state = { profile: null, daily: null, testQuestion: null, toastTimer: null };
  const byId = id => document.getElementById(id);
  const initData = telegram?.initData || "";

  if (telegram) {
    telegram.ready();
    telegram.expand();
    if (telegram.isVersionAtLeast?.("6.1")) {
      telegram.setHeaderColor("secondary_bg_color");
      telegram.setBackgroundColor("bg_color");
    }
  }

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.add("hidden"), 3200);
  }

  async function api(path, options = {}) {
    const response = await fetch(`/api${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Telegram-Init-Data": initData
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || "The request failed.");
      error.status = response.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  function activateTab(name) {
    document.querySelectorAll(".tab").forEach(button => {
      button.classList.toggle("active", button.dataset.tab === name);
    });
    document.querySelectorAll(".tab-panel").forEach(panel => {
      panel.classList.toggle("active", panel.id === `panel-${name}`);
    });
  }

  function setProfileControls(profile) {
    const track = document.querySelector(`input[name="track"][value="${profile.track}"]`);
    if (track) track.checked = true;
    byId("native-language").value = profile.nativeLanguage;
    byId("target-level").value = profile.targetLevel || "A1";
    renderLevelProgress(profile);
  }

  function renderLevelProgress(profile) {
    const levelIndex = ["A1", "A2", "B1", "B2", "C1", "C2"].indexOf(profile.targetLevel || "A1");
    const count = profile.levelAnalyses || 0;
    byId("level-progress").textContent = levelIndex === 5
      ? `${profile.targetLevel} target · highest CEFR level`
      : `${profile.targetLevel || "A1"} target · ${count}/3 text analyses to the next level`;
  }

  async function loadProfile() {
    state.profile = await api("/me");
    setProfileControls(state.profile);
    const firstName = state.profile.telegramUser.firstName;
    byId("avatar").textContent = firstName
      ? firstName.trim().slice(0, 1).toUpperCase()
      : "LF";
    await loadDaily();
  }

  async function saveProfile() {
    const selectedTrack = document.querySelector('input[name="track"]:checked');
    if (!selectedTrack) return showToast("Choose a learning track.");
    state.profile = await api("/profile", {
      method: "PUT",
      body: {
        track: selectedTrack.value,
        nativeLanguage: byId("native-language").value,
        targetLevel: byId("target-level").value
      }
    });
    setProfileControls(state.profile);
    showToast("Preferences saved.");
    await loadDaily();
  }

  function renderAnalysis(result) {
    const container = byId("analysis-result");
    container.replaceChildren();
    container.classList.remove("hidden");

    const heading = document.createElement("div");
    heading.className = "section-heading";
    const title = document.createElement("div");
    title.innerHTML = '<p class="eyebrow">YOUR RESULTS</p><h2>Vocabulary map</h2>';
    const level = document.createElement("span");
    level.className = "pill";
    level.textContent = result.cefrLevel;
    heading.append(title, level);

    const stats = document.createElement("div");
    stats.className = "result-stats";
    stats.append(
      makeStat(result.wordCount, "Word count"),
      makeStat(result.cefrLevel, "Text CEFR"),
      makeStat(result.ieltsLexicalBand, "Est. IELTS vocabulary band")
    );
    const list = document.createElement("div");
    list.className = "vocab-list";
    if (!result.vocabulary.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No useful English vocabulary was found in that text.";
      list.append(empty);
    }

    result.vocabulary.forEach(item => {
      const card = document.createElement("div");
      card.className = "vocab-item";
      const spoiler = document.createElement("button");
      spoiler.type = "button";
      spoiler.className = "spoiler-button";
      spoiler.setAttribute("aria-label", `Reveal ${item.word}`);
      const hiddenContent = document.createElement("span");
      hiddenContent.className = "spoiler-content";
      const word = document.createElement("strong");
      word.textContent = item.word;
      const meaning = document.createElement("span");
      meaning.textContent = `: ${item.synonym} / ${item.translation}`;
      hiddenContent.append(word, meaning);
      spoiler.append(hiddenContent);
      spoiler.addEventListener("click", () => {
        hiddenContent.classList.toggle("revealed");
      });
      card.append(spoiler);
      list.append(card);
    });

    container.append(heading, stats, list);
    container.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function makeStat(value, label) {
    const element = document.createElement("div");
    element.className = "stat";
    const strong = document.createElement("strong");
    strong.textContent = String(value);
    const caption = document.createElement("span");
    caption.textContent = label;
    element.append(strong, caption);
    return element;
  }

  async function analyzeText() {
    const button = byId("analyze-button");
    const text = byId("source-text").value.trim();
    if (!text) return showToast("Paste or type some text first.");
    button.disabled = true;
    button.textContent = "Analyzing…";
    try {
      const result = await api("/analyze", { method: "POST", body: { text } });
      renderAnalysis(result);
      state.profile.targetLevel = result.targetLevel;
      state.profile.levelAnalyses = result.levelAnalyses;
      setProfileControls(state.profile);
      if (result.promoted) {
        showToast(`Level up! Your new target is ${result.targetLevel}.`);
      }
    } finally {
      button.disabled = false;
      button.textContent = "Analyze text";
    }
  }

  async function createPracticePassage() {
    const button = byId("practice-button");
    button.disabled = true;
    button.textContent = "Creating…";
    try {
      const result = await api("/practice", { method: "POST", body: {} });
      byId("source-text").value = result.text;
      byId("character-count").textContent = `${result.text.length.toLocaleString()} / 12,000`;
      showToast(`Created a ${result.targetLevel} practice passage. Analyze it when ready.`);
    } finally {
      button.disabled = false;
      button.textContent = "Create practice passage";
    }
  }

  function renderDaily(data) {
    state.daily = data;
    byId("daily-date").textContent = `${data.date} · ${data.track === "ielts-academic" ? "IELTS ACADEMIC" : "GENERAL DIALOGUE"}`;
    byId("daily-title").textContent = data.track === "ielts-academic"
      ? "IELTS Academic Drop"
      : "General Dialogue Drop";
    byId("daily-count").textContent = `${data.words.length} curated words`;
    const locked = Boolean(data.lockUntil && new Date(data.lockUntil).getTime() > Date.now());
    byId("start-test").disabled = locked;
    byId("test-start").disabled = locked;
    byId("lock-message").textContent = locked
      ? "Your test cooldown is active. Review today’s cards while you wait."
      : "Tap a card to reveal its meaning and example.";
    byId("countdown").classList.toggle("hidden", !locked);
    if (locked) startCountdown(data.lockUntil);
    renderReviewCards(data.words);
  }

  function renderReviewCards(words) {
    const container = byId("daily-cards");
    container.replaceChildren();
    words.forEach(item => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "review-card";
      const word = document.createElement("strong");
      word.textContent = item.word;
      const details = document.createElement("span");
      details.textContent = "Tap to reveal";
      card.append(word, details);
      let revealed = false;
      card.addEventListener("click", async () => {
        revealed = !revealed;
        details.textContent = revealed
          ? `${item.definition}. Example: ${item.example}`
          : "Tap to reveal";
        if (revealed) {
          try { await api("/review", { method: "POST", body: { wordId: item.id } }); }
          catch (error) { showToast(error.message); }
        }
      });
      container.append(card);
    });
  }

  function startCountdown(lockUntil) {
    const deadline = new Date(lockUntil).getTime();
    const tick = () => {
      const remaining = Math.max(0, deadline - Date.now());
      if (!remaining) {
        byId("countdown").classList.add("hidden");
        byId("lock-message").textContent = "Your review period is complete. You can start a new test.";
        byId("start-test").disabled = false;
        byId("test-start").disabled = false;
        return;
      }
      const hours = Math.floor(remaining / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      byId("countdown").textContent =
        `Review mode · ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      window.setTimeout(tick, 1000);
    };
    tick();
  }

  function levenshtein(left, right) {
    const row = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let i = 1; i <= left.length; i += 1) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= right.length; j += 1) {
        const old = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (left[i - 1] === right[j - 1] ? 0 : 1));
        previous = old;
      }
    }
    return row[right.length];
  }

  function localSynonymMatch(answer, choices) {
    const clean = value => value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
      .toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
    const candidate = clean(answer);
    return Boolean(candidate) && choices.some(choice => {
      const expected = clean(choice);
      return candidate === expected ||
        1 - levenshtein(candidate, expected) / Math.max(candidate.length, expected.length) >= 0.84;
    });
  }

  function feedback(message, correct) {
    const element = document.createElement("p");
    element.className = `answer-feedback ${correct ? "good" : "bad"}`;
    element.textContent = message;
    return element;
  }

  async function startTest() {
    try {
      state.testQuestion = await api("/test/start", { method: "POST", body: {} });
      activateTab("test");
      renderTest(state.testQuestion);
    } catch (error) {
      if (error.status === 423) {
        showToast(`Review mode is active until ${new Date(error.payload.lockUntil).toLocaleTimeString()}.`);
        await loadDaily();
      } else {
        showToast(error.message);
      }
    }
  }

  function renderTest(question) {
    state.testQuestion = question;
    const content = byId("test-content");
    content.replaceChildren();
    byId("test-start").classList.add("hidden");
    if (question.stage === 1) return renderSynonymStage(content, question);
    if (question.stage === 2) return renderClozeStage(content, question);
    if (question.stage === 3) return renderMatchingStage(content, question);
    renderBonusStage(content, question);
  }

  function stageHeader(stage, title, description) {
    const wrapper = document.createElement("div");
    const label = document.createElement("p");
    label.className = "stage-label";
    label.textContent = `STAGE ${stage} OF 4`;
    const heading = document.createElement("h3");
    heading.textContent = title;
    const copy = document.createElement("p");
    copy.className = "muted";
    copy.textContent = description;
    wrapper.append(label, heading, copy);
    return wrapper;
  }

  function renderSynonymStage(container, question) {
    container.append(stageHeader(1, "Produce a synonym", `Word ${question.index + 1} of ${question.total}`));
    const target = document.createElement("h2");
    target.textContent = question.word;
    target.style.margin = "12px 0";
    const form = document.createElement("form");
    form.className = "answer-row";
    const input = document.createElement("input");
    input.className = "answer-input";
    input.autocomplete = "off";
    input.placeholder = "Type a synonym";
    input.required = true;
    const submit = document.createElement("button");
    submit.className = "button button-primary";
    submit.textContent = "Check synonym";
    form.append(input, submit);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const matchedLocally = localSynonymMatch(input.value, question.acceptedSynonyms);
        const result = await api("/test/synonym", {
          method: "POST",
          body: { answer: input.value, matchedLocally }
        });
        container.append(feedback(
          `${result.correct ? "Accepted" : "Not accepted"} — ${result.feedback}`,
          result.correct
        ));
        window.setTimeout(() => renderTest(result.next), 850);
      } catch (error) {
        showToast(error.message);
        submit.disabled = false;
      }
    });
    container.append(target, form);
  }

  function renderClozeStage(container, question) {
    container.append(stageHeader(2, "Passage cloze", "Complete each blank with the correct word form."));
    const passage = document.createElement("div");
    passage.className = "test-passage";
    passage.textContent = question.passage;
    const form = document.createElement("form");
    form.className = "answer-row";
    const inputs = [];
    for (let index = 0; index < question.blankCount; index += 1) {
      const input = document.createElement("input");
      input.className = "answer-input";
      input.placeholder = `Answer ${index + 1}`;
      input.autocomplete = "off";
      input.required = true;
      inputs.push(input);
      form.append(input);
    }
    const submit = document.createElement("button");
    submit.className = "button button-primary";
    submit.textContent = "Submit passage";
    form.append(submit);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const result = await api("/test/cloze", {
          method: "POST",
          body: { answers: inputs.map(input => input.value) }
        });
        const score = result.results.filter(Boolean).length;
        container.append(feedback(`${score} of ${result.results.length} blanks correct.`, score > 0));
        window.setTimeout(() => renderTest(result.next), 900);
      } catch (error) {
        showToast(error.message);
        submit.disabled = false;
      }
    });
    container.append(passage, form);
  }

  function renderMatchingStage(container, question) {
    container.append(stageHeader(3, "Collocation & register", "Match each expression to the noun or phrase it naturally goes with."));
    const form = document.createElement("form");
    form.className = "answer-row";
    const selects = [];
    question.leftItems.forEach(left => {
      const row = document.createElement("div");
      row.className = "answer-row";
      const label = document.createElement("label");
      label.textContent = left;
      const select = document.createElement("select");
      select.required = true;
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choose a match…";
      select.append(placeholder);
      question.rightItems.forEach(right => {
        const option = document.createElement("option");
        option.value = right;
        option.textContent = right;
        select.append(option);
      });
      selects.push({ left, select });
      row.append(label, select);
      form.append(row);
    });
    const submit = document.createElement("button");
    submit.className = "button button-primary";
    submit.textContent = "Check pairs";
    form.append(submit);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const result = await api("/test/matching", {
          method: "POST",
          body: { pairs: selects.map(item => ({ left: item.left, right: item.select.value })) }
        });
        container.append(feedback(`${result.correctCount} of ${result.total} pairs correct.`, result.correctCount > 0));
        window.setTimeout(() => renderTest(result.next), 900);
      } catch (error) {
        showToast(error.message);
        submit.disabled = false;
      }
    });
    container.append(form);
  }

  function renderBonusStage(container, question) {
    container.append(stageHeader(4, "Spot the unnatural word", "Rewrite the sentence with the natural collocation."));
    const sentence = document.createElement("div");
    sentence.className = "test-passage";
    sentence.textContent = question.sentence;
    const form = document.createElement("form");
    form.className = "answer-row";
    const input = document.createElement("input");
    input.className = "answer-input";
    input.placeholder = "Type the corrected expression";
    input.autocomplete = "off";
    const submit = document.createElement("button");
    submit.className = "button button-primary";
    submit.textContent = "Finish test";
    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "button button-secondary";
    skip.textContent = "Skip bonus";
    form.append(input, submit, skip);
    const finish = async skipped => {
      submit.disabled = true;
      skip.disabled = true;
      try {
        const result = await api("/test/bonus", {
          method: "POST",
          body: { answer: input.value, skip: skipped }
        });
        container.replaceChildren(
          stageHeader(4, "Test complete", result.correct ? "Correct collocation. Great work!" : "Your review cards are ready."),
          feedback(`Your next test unlocks in 22 hours.`, result.correct)
        );
        await loadDaily();
      } catch (error) {
        showToast(error.message);
        submit.disabled = false;
        skip.disabled = false;
      }
    };
    form.addEventListener("submit", event => {
      event.preventDefault();
      finish(false);
    });
    skip.addEventListener("click", () => finish(true));
    container.append(sentence, form);
  }

  document.querySelectorAll(".tab").forEach(button => {
    button.addEventListener("click", () => activateTab(button.dataset.tab));
  });
  byId("save-profile").addEventListener("click", () => {
    saveProfile().catch(error => showToast(error.message));
  });
  byId("source-text").addEventListener("input", event => {
    byId("character-count").textContent = `${event.target.value.length.toLocaleString()} / 12,000`;
  });
  byId("analyze-button").addEventListener("click", () => {
    analyzeText().catch(error => showToast(error.message));
  });
  byId("practice-button").addEventListener("click", () => {
    createPracticePassage().catch(error => showToast(error.message));
  });
  byId("start-test").addEventListener("click", startTest);
  byId("test-start").addEventListener("click", startTest);

  if (!telegram?.initData) {
    showToast("Open this page from the Telegram bot to sign in securely.");
  }
  loadProfile().catch(error => showToast(error.message));
})();
