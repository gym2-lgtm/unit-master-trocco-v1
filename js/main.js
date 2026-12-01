/* ==========================================================================
   js/main.js
   トロッコアドベンチャー：単位マスター
   メインアプリケーション統括コントローラ（UI刷新・単位の計算表連動版）
   ========================================================================== */

(function (global) {
  "use strict";

  const RUBY_LABELS = {
    all: "すべてルビ（低学年）",
    hard: "むずかしい言葉だけ",
    none: "ルビなし（大人）"
  };

  let activeSession = null;
  let lastLaunchAction = null;

  /* 2択トロッコ制御状態 */
  let troccoActive = false;
  let troccoLocked = false;
  let selectedSide = "center";
  let remainingTime = 0;
  let totalTime = 0;
  let lastWarnSec = 99;
  let timerFrameId = null;
  let lastFrameNow = 0;
  let gyroBaseline = null;
  let lastRawGamma = null;

  /* 自力入力ワーク制御状態 */
  let inputSessionActive = false;
  let inputMode = "";
  let currentInputQuestion = null;
  let inputState = { slots: [""], unit: "" };
  let focusedSlotIndex = 0;
  let inputAttemptCount = 0;
  let challengeHintStep = 0;
  let challengeAwaitingNext = false;

  /* 保護者PINモーダル制御 */
  let pinBuffer = "";
  let pinSuccessCallback = null;
  let pendingBriefingLaunch = null;
  let toastTimerId = null;

  function esc(str) {
    return global.GlossaryHelper ? global.GlossaryHelper.escapeHtml(str) : String(str || "");
  }

  function showToast(msg) {
    const el = document.getElementById("toast-banner");
    if (!el) return;
    el.textContent = String(msg || "");
    el.hidden = false;
    if (toastTimerId) global.clearTimeout(toastTimerId);
    toastTimerId = global.setTimeout(function () { el.hidden = true; }, 2800);
  }

  /* 画面切替：トロッコプレイ中＆ガレージ画面のみ3D背景を稼働し、他画面のチカチカを完全に排除 */
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(function (sec) {
      sec.hidden = sec.id !== id;
    });
    const is3D = id === "screen-play-trocco" || id === "screen-garage";
    document.body.classList.toggle("is-3d-active", is3D);
    if (global.TroccoScene3D && typeof global.TroccoScene3D.setPaused === "function") {
      global.TroccoScene3D.setPaused(!is3D);
    }
    global.scrollTo(0, 0);
  }

  function applyProfileSettings() {
    const st = global.UnitStore.getStore();
    const m = global.UnitStore.getActiveMember();
    document.body.setAttribute("data-ruby-mode", m.settings.rubyMode || "hard");

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setQuality(m.settings.quality || "medium");
      global.TroccoScene3D.applyCustomization(m.garage.equipped);
    }
    if (global.TroccoAudio) {
      global.TroccoAudio.setMuted(Boolean(st.muted));
    }
    updateTopbarUI();
  }

  function updateTopbarUI() {
    const st = global.UnitStore.getStore();
    const m = global.UnitStore.getActiveMember();
    const nameEl = document.getElementById("topbar-member-name");
    const coinEl = document.getElementById("topbar-coins");
    const stampEl = document.getElementById("topbar-stamps");
    const rubyTop = document.getElementById("topbar-ruby-label");
    const rubyRes = document.getElementById("result-ruby-label");
    const muteBtn = document.getElementById("btn-topbar-mute");

    if (nameEl) nameEl.textContent = m.name;
    if (coinEl) coinEl.textContent = String(m.coins || 0);
    if (stampEl) stampEl.textContent = String(m.stamps || 0);

    const rLabel = RUBY_LABELS[m.settings.rubyMode] || RUBY_LABELS.hard;
    if (rubyTop) rubyTop.textContent = rLabel;
    if (rubyRes) rubyRes.textContent = rLabel;

    if (muteBtn) {
      muteBtn.setAttribute("aria-pressed", st.muted ? "true" : "false");
      const sp = muteBtn.querySelector(".mute-text");
      if (sp) sp.textContent = st.muted ? "消音中" : "音声ON";
    }
  }

  /* ----------------------------------------------------------------------
     ホーム画面レンダリング（縦1列スッキリ型レベルリスト）
     ---------------------------------------------------------------------- */
  function renderHomeScreen() {
    const st = global.UnitStore.getStore();
    const m = global.UnitStore.getActiveMember();
    updateTopbarUI();

    const pillsEl = document.getElementById("home-member-pills");
    if (pillsEl) {
      pillsEl.innerHTML = st.members
        .map(function (mem) {
          return (
            '<button type="button" class="member-pill ' +
            (mem.id === m.id ? "is-active" : "") +
            '" data-member-id="' + esc(mem.id) + '">' + esc(mem.name) + "</button>"
          );
        })
        .join("");

      pillsEl.onclick = function (ev) {
        const btn = ev.target.closest(".member-pill");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        global.UnitStore.setActiveMember(btn.getAttribute("data-member-id"));
        applyProfileSettings();
        renderHomeScreen();
        showToast("プレイヤーを「" + global.UnitStore.getActiveMember().name + "」に切り替えました。");
      };
    }

    let basicClearCount = 0;
    let troccoClearCount = 0;
    for (let lv = 1; lv <= 6; lv++) {
      const acc = global.UnitStore.getLevelAccess(m, lv);
      if (acc.basicCleared) basicClearCount++;
      if (acc.troccoCleared) troccoClearCount++;
    }
    const boxCount = (m.retryBox || []).length;
    const summaryEl = document.getElementById("home-summary-line");
    if (summaryEl) {
      summaryEl.textContent =
        m.name + "の記録：基礎クリア " + basicClearCount + " / 6 ｜ トロッコ開通 " + troccoClearCount + " / 6 ｜ やり直しBOX " + boxCount + "件";
    }

    if (global.UnitGarage) {
      global.UnitGarage.renderRouteMap(document.getElementById("home-route-map"), m);
    }

    /* すっきり縦1列レベルリスト（丸型アイコン＋2行見出し＋折り返さない2ボタン） */
    const levelListEl = document.getElementById("home-level-list");
    if (levelListEl && global.UnitData) {
      levelListEl.innerHTML = global.UnitData.LEVELS.map(function (lv) {
        const acc = global.UnitStore.getLevelAccess(m, lv.id);
        const iconCls = acc.troccoCleared ? "is-cleared" : acc.basicUnlocked ? "is-active" : "";

        let subText = "";
        if (!acc.basicUnlocked) {
          subText = "Lv." + (lv.id - 1) + " トロッコクリアで解放";
        } else if (acc.troccoCleared) {
          subText = "基礎 " + acc.basicBestScore + "点 ｜ トロッコ " + acc.troccoBestScore + "点（開通済）";
        } else if (acc.troccoUnlocked) {
          subText = "トロッコ解放済（基礎 " + acc.basicBestScore + "点）";
        } else {
          subText = "基礎トレーニング 90点以上でトロッコ解除" + (acc.basicBestScore > 0 ? "（最高 " + acc.basicBestScore + "点）" : "");
        }

        return (
          '<div class="level-row ' + (acc.basicUnlocked ? "" : "is-locked") + '">' +
          '<div class="level-circle-icon ' + iconCls + '">Lv.' + lv.id + "</div>" +
          '<div class="level-row-info">' +
          '<div class="level-row-title-line">' +
          '<h3 class="level-row-title">' + esc(lv.name) + "</h3>" +
          (acc.overridden ? '<span class="override-badge">テスト対策解放中</span>' : "") +
          "</div>" +
          '<p class="level-row-sub">' + esc(subText) + "</p>" +
          "</div>" +
          '<div class="level-row-actions">' +
          '<button type="button" class="level-btn is-basic" data-launch-mode="basic" data-level-id="' + lv.id + '" ' +
          (acc.basicUnlocked ? "" : "disabled") + ">" + (acc.basicUnlocked ? "基礎" : "ロック中") + "</button>" +
          '<button type="button" class="level-btn is-trocco" data-launch-mode="trocco" data-level-id="' + lv.id + '" ' +
          (acc.troccoUnlocked ? "" : "disabled") + ">" + (acc.troccoUnlocked ? "トロッコ" : "未解放") + "</button>" +
          "</div>" +
          "</div>"
        );
      }).join("");

      levelListEl.onclick = function (ev) {
        const btn = ev.target.closest("button[data-launch-mode]");
        if (!btn || btn.disabled) return;
        launchLevelWithBriefing(btn.getAttribute("data-launch-mode"), Number(btn.getAttribute("data-level-id")), false);
      };
    }

    /* 今日の3分ミッション＆チケット */
    const stampTag = document.getElementById("daily-stamp-status");
    if (stampTag) stampTag.textContent = "今日のスタンプ " + (m.daily.stampsEarnedToday || 0) + " / 3";

    const missionEl = document.getElementById("home-daily-missions");
    if (missionEl) {
      missionEl.innerHTML = (m.daily.missions || [])
        .map(function (ms) {
          return (
            '<div class="mission-item ' + (ms.done ? "is-done" : "") + '">' +
            '<span class="mission-title">' + esc(ms.title) + "</span>" +
            '<span class="mission-meta">' +
            (ms.done ? "達成済み（+" + ms.rewardCoins + "コイン獲得）" : "進捗：" + ms.progress + " / " + ms.target + "（+" + ms.rewardCoins + "コイン）") +
            "</span></div>"
          );
        })
        .join("");
    }

    const ticketBar = document.getElementById("home-tickets-bar");
    if (ticketBar) {
      if (m.tickets && m.tickets.length > 0) {
        ticketBar.hidden = false;
        ticketBar.innerHTML = m.tickets
          .map(function (tk) {
            const ready = (m.stamps || 0) >= tk.targetStamps;
            return (
              '<div class="ticket-row">' +
              "<span><strong>ごほうび目標：</strong>" + esc(tk.title) + "（現在 " + (m.stamps || 0) + " / " + tk.targetStamps + " スタンプ）</span>" +
              (ready
                ? '<button type="button" class="pill-btn accent-pill" data-redeem-id="' + esc(tk.id) + '">引換券をひらく</button>'
                : '<span class="caption-note">あと ' + (tk.targetStamps - (m.stamps || 0)) + " スタンプ</span>") +
              "</div>"
            );
          })
          .join("");

        ticketBar.onclick = function (ev) {
          const btn = ev.target.closest("[data-redeem-id]");
          if (!btn) return;
          openTicketRedeemModal(btn.getAttribute("data-redeem-id"));
        };
      } else {
        ticketBar.hidden = true;
      }
    }

    const retryBadge = document.getElementById("home-retry-badge");
    const retryBtn = document.getElementById("btn-start-retry-box");
    if (retryBadge) {
      retryBadge.textContent = boxCount === 0 ? "全線オールグリーン（0件）" : "障害物 " + boxCount + "件";
      retryBadge.classList.toggle("is-clear", boxCount === 0);
    }
    if (retryBtn) {
      retryBtn.textContent = boxCount === 0 ? "やり直しBOX（現在0件）" : "やり直しBOXを開く（残り" + boxCount + "件）";
    }

    const chCountEl = document.getElementById("home-challenge-clear-count");
    if (chCountEl) {
      const cleared = Object.keys(m.challengeStats || {}).filter(function (k) {
        return m.challengeStats[k] && m.challengeStats[k].noHintClear > 0;
      }).length;
      chCountEl.textContent = "ノーヒント制覇 " + cleared + " / 8";
    }
  }

  /* ----------------------------------------------------------------------
     出発前30秒確認ボード（単位の計算表マトリクスを表示）
     ---------------------------------------------------------------------- */
  function launchLevelWithBriefing(mode, levelId, skipBriefing) {
    if (global.TroccoAudio) {
      global.TroccoAudio.unlock();
      global.TroccoAudio.playClick();
    }
    const m = global.UnitStore.getActiveMember();
    const acc = global.UnitStore.getLevelAccess(m, levelId);

    if (!skipBriefing && mode === "basic" && !acc.briefingSeen) {
      const lv = global.UnitData.getLevelById(levelId);
      pendingBriefingLaunch = { mode: mode, levelId: levelId };

      const titleEl = document.getElementById("briefing-title");
      const svgWrap = document.getElementById("briefing-svg-wrap");
      const rulesList = document.getElementById("briefing-rules-list");

      if (titleEl) titleEl.textContent = lv.name + "：出発前の3つの約束";
      if (svgWrap && global.UnitExplainer) {
        svgWrap.innerHTML = global.UnitExplainer.renderBriefingTableHtml(levelId);
      }
      if (rulesList) {
        rulesList.innerHTML = lv.briefingRules
          .map(function (r) { return "<li>" + global.GlossaryHelper.renderRuby(r) + "</li>"; })
          .join("");
      }
      showScreen("screen-briefing");
      return;
    }

    startTroccoSession(mode, levelId);
  }

  /* ----------------------------------------------------------------------
     2択トロッコ画面の進行制御
     ---------------------------------------------------------------------- */
  function startTroccoSession(mode, levelId) {
    const m = global.UnitStore.getActiveMember();
    lastLaunchAction = function () { startTroccoSession(mode, levelId); };

    activeSession =
      mode === "basic"
        ? global.UnitQuiz.createBasicSession(levelId, m)
        : global.UnitQuiz.createTroccoSession(levelId, m);

    troccoActive = false;
    troccoLocked = false;
    showScreen("screen-play-trocco");

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setSelectedSide("center", false);
      global.TroccoScene3D.resetPosition();
      global.TroccoScene3D.setRunningState("running");
    }
    if (global.TroccoAudio) {
      global.TroccoAudio.setDetourRattle(false);
      global.TroccoAudio.setRailSpeed(mode === "basic" ? 0.85 : 1.05);
      global.TroccoAudio.startRailLoop();
    }

    presentTroccoQuestion(activeSession.questions[0]);
    startTroccoTimer();
  }

  function presentTroccoQuestion(q) {
    troccoActive = true;
    troccoLocked = false;
    lastWarnSec = 99;
    gyroBaseline = lastRawGamma;

    totalTime = activeSession.timeLimit;
    remainingTime = totalTime;

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setArea(q.area.id);
      global.TroccoScene3D.setRunningState("running");
    }

    document.getElementById("hud-progress").textContent = "第" + (q.index + 1) + "問 ／ 全" + activeSession.totalCount + "問";
    document.getElementById("hud-area").textContent = q.area.badgeText;
    document.getElementById("hud-combo").textContent = "連続正解：" + activeSession.combo;

    const livesEl = document.getElementById("hud-lives");
    if (activeSession.isNonStopDetour) {
      livesEl.hidden = true;
    } else {
      livesEl.hidden = false;
      let html = "";
      for (let i = 0; i < activeSession.maxLives; i++) {
        html += '<span class="life-pip ' + (i < activeSession.lives ? "is-active" : "") + '"></span>';
      }
      livesEl.innerHTML = html;
    }

    document.getElementById("detour-status-banner").hidden = true;
    document.getElementById("trocco-prompt-sub").textContent = q.promptSub;
    document.getElementById("trocco-prompt-main").textContent = q.promptMain;

    const hintEl = document.getElementById("trocco-prompt-hint");
    if (q.showHint && q.hintShort) {
      hintEl.hidden = false;
      hintEl.textContent = "ヒント：" + q.hintShort;
    } else {
      hintEl.hidden = true;
    }

    document.getElementById("route-left-label").textContent = q.leftLabel;
    document.getElementById("route-right-label").textContent = q.rightLabel;

    const commitBtn = document.getElementById("btn-trocco-commit");
    if (commitBtn) commitBtn.hidden = totalTime > 0;

    switchTroccoSide("center", false);
    updateTroccoTimerUI();
  }

  function switchTroccoSide(side, playFx) {
    const next = side === "left" ? "left" : side === "right" ? "right" : "center";
    const changed = selectedSide !== next;
    selectedSide = next;

    document.getElementById("btn-route-left").classList.toggle("is-selected", selectedSide === "left");
    document.getElementById("btn-route-right").classList.toggle("is-selected", selectedSide === "right");

    if (global.TroccoScene3D) global.TroccoScene3D.setSelectedSide(selectedSide, changed && playFx !== false);
    if (changed && playFx !== false && global.TroccoAudio) global.TroccoAudio.playSwitch();
  }

  function updateTroccoTimerUI() {
    const fill = document.getElementById("hud-timer-fill");
    const txt = document.getElementById("hud-timer-text");
    if (totalTime <= 0) {
      fill.style.width = "100%";
      fill.classList.remove("is-warning");
      txt.textContent = "無制限";
      return;
    }
    const ratio = Math.max(0, Math.min(1, remainingTime / totalTime));
    fill.style.width = (ratio * 100).toFixed(1) + "%";
    fill.classList.toggle("is-warning", remainingTime <= 3.0);
    txt.textContent = Math.max(0, remainingTime).toFixed(1) + "秒";
  }

  function startTroccoTimer() {
    stopTroccoTimer();
    lastFrameNow = performance.now();

    function tick(now) {
      timerFrameId = global.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameNow) / 1000));
      lastFrameNow = now;
      if (!troccoActive || troccoLocked || totalTime <= 0) return;

      remainingTime -= dt;
      const ceilSec = Math.ceil(remainingTime);
      if (ceilSec <= 3 && ceilSec >= 1 && ceilSec < lastWarnSec) {
        lastWarnSec = ceilSec;
        if (global.TroccoAudio) global.TroccoAudio.playTickWarning(ceilSec);
      }
      updateTroccoTimerUI();
      if (remainingTime <= 0) {
        remainingTime = 0;
        updateTroccoTimerUI();
        commitTroccoChoice();
      }
    }
    timerFrameId = global.requestAnimationFrame(tick);
  }

  function stopTroccoTimer() {
    if (timerFrameId !== null) {
      global.cancelAnimationFrame(timerFrameId);
      timerFrameId = null;
    }
  }

  function commitTroccoChoice() {
    if (!troccoActive || troccoLocked || !activeSession) return;
    if (totalTime <= 0 && selectedSide === "center") {
      showToast("ひだり・みぎのどちらかを選んでから決定してください。");
      return;
    }

    troccoActive = false;
    troccoLocked = true;

    const evalRes = global.UnitQuiz.evaluateTroccoAnswer(activeSession, selectedSide);
    global.UnitStore.recordQuestionAnswer(evalRes.record.question, evalRes.isCorrect, activeSession.mode);

    const flash = document.getElementById("detour-flash-overlay");
    const banner = document.getElementById("detour-status-banner");

    if (evalRes.outcome === "correct") {
      if (global.TroccoAudio) global.TroccoAudio.playCorrect(evalRes.combo);
      if (global.TroccoScene3D) global.TroccoScene3D.triggerSparkBurst(selectedSide);
      global.setTimeout(function () {
        if (evalRes.isCompleted) finishSession();
        else presentTroccoQuestion(evalRes.nextQuestion);
      }, 600);
    } else if (evalRes.outcome === "detour" || evalRes.outcome === "life_lost") {
      if (global.TroccoAudio) {
        if (evalRes.outcome === "life_lost") global.TroccoAudio.playLifeLost();
        else global.TroccoAudio.playWrong();
        global.TroccoAudio.setDetourRattle(true);
      }
      if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("detour");
      flash.hidden = false;
      banner.hidden = false;
      banner.textContent =
        "不正解（正解：" + evalRes.record.correctAnswerText + "）｜ " +
        (evalRes.outcome === "life_lost"
          ? "残りライフ：" + evalRes.livesLeft + "（次は落下アウト！気をつけて）"
          : "ポイント：" + (evalRes.record.question.hintShort || "仮設迂回レールを通過中"));

      global.setTimeout(function () {
        flash.hidden = true;
        banner.hidden = true;
        if (global.TroccoAudio) global.TroccoAudio.setDetourRattle(false);
        if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("running");
        if (evalRes.isCompleted) finishSession();
        else presentTroccoQuestion(evalRes.nextQuestion);
      }, 1700);
    } else {
      if (global.TroccoAudio) global.TroccoAudio.playFall();
      if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("falling");
      flash.hidden = false;
      global.setTimeout(function () {
        flash.hidden = true;
        finishSession();
      }, 1600);
    }
  }

  function quitTroccoGame() {
    stopTroccoTimer();
    troccoActive = false;
    troccoLocked = false;
    document.getElementById("detour-flash-overlay").hidden = true;
    if (global.TroccoAudio) {
      global.TroccoAudio.stopRailLoop();
      global.TroccoAudio.setDetourRattle(false);
    }
    if (global.TroccoScene3D) {
      global.TroccoScene3D.setRunningState("idle");
      global.TroccoScene3D.resetPosition();
      global.TroccoScene3D.setArea(1);
    }
    showScreen("screen-home");
    renderHomeScreen();
  }

  /* ----------------------------------------------------------------------
     自力入力ワーク画面（バランス実力テスト・やり直しBOX・最難関ステージ）
     ---------------------------------------------------------------------- */
  function startBalanceTest() {
    if (global.TroccoAudio) { global.TroccoAudio.unlock(); global.TroccoAudio.playClick(); }
    const count = Number(document.getElementById("test-count-select").value) || 10;
    const domain = document.getElementById("test-domain-select").value || "auto";
    const diff = document.getElementById("test-diff-select").value || "standard";
    const m = global.UnitStore.getActiveMember();

    lastLaunchAction = startBalanceTest;
    activeSession = global.UnitQuiz.createBalanceTestSession({ count: count, domain: domain, difficulty: diff }, m);
    openInputWorkspace("balance_test", activeSession.questions[0]);
  }

  function startRetryBox() {
    if (global.TroccoAudio) { global.TroccoAudio.unlock(); global.TroccoAudio.playClick(); }
    const m = global.UnitStore.getActiveMember();
    if (!m.retryBox || m.retryBox.length === 0) {
      showToast("やり直しBOXは0件（全線オールグリーン）です！");
      return;
    }
    lastLaunchAction = startRetryBox;
    activeSession = global.UnitQuiz.createRetryBoxSession(m);
    openInputWorkspace("retry_box", activeSession.questions[0]);
  }

  function startImmediateRetry(wrongRecords) {
    if (global.TroccoAudio) { global.TroccoAudio.unlock(); global.TroccoAudio.playClick(); }
    activeSession = global.UnitQuiz.createImmediateRetrySession(wrongRecords);
    openInputWorkspace("retry_immediate", activeSession.questions[0]);
  }

  function startChallengeStage(catId) {
    if (global.TroccoAudio) { global.TroccoAudio.unlock(); global.TroccoAudio.playClick(); }
    const sel = document.getElementById("challenge-category-inline");
    if (sel) sel.value = catId || "random";
    activeSession = null;
    const q = global.UnitData.generateChallenge(catId || "random");
    openInputWorkspace("challenge", q);
  }

  function openInputWorkspace(mode, question) {
    inputMode = mode;
    inputSessionActive = true;
    showScreen("screen-play-input");
    presentInputQuestion(question);
  }

  function presentInputQuestion(q) {
    currentInputQuestion = q;
    inputAttemptCount = 0;
    challengeHintStep = 0;
    challengeAwaitingNext = false;

    const fieldCount = q.inputType === "compound" ? q.fields.length : 1;
    inputState = { slots: new Array(fieldCount).fill(""), unit: "" };
    focusedSlotIndex = 0;

    const modeBadge = document.getElementById("input-mode-badge");
    const progBadge = document.getElementById("input-progress-badge");
    const extraEl = document.getElementById("input-status-extra");
    const chTools = document.getElementById("input-challenge-tools");
    const chHintBtn = document.getElementById("btn-challenge-hint");
    const hintBox = document.getElementById("input-hint-box");
    const fbBox = document.getElementById("input-inline-feedback");

    if (hintBox) { hintBox.hidden = true; hintBox.innerHTML = ""; }
    if (fbBox) { fbBox.hidden = true; fbBox.innerHTML = ""; fbBox.className = "input-inline-feedback"; }

    if (inputMode === "challenge") {
      modeBadge.textContent = "最難関ステージ（塾・受験）";
      const cat = global.UnitData.getChallengeCategoryById(q.challengeCategory);
      progBadge.textContent = cat ? cat.name : "ランダム難問";
      extraEl.textContent = "自力入力・手ほどきヒント3段階";
      chTools.hidden = false;
      if (chHintBtn) {
        chHintBtn.disabled = false;
        chHintBtn.textContent = "手ほどきヒント（0/3）";
      }
    } else {
      chTools.hidden = true;
      modeBadge.textContent =
        inputMode === "balance_test" ? "バランス実力テスト" :
        inputMode === "retry_box" ? "間違いやり直しBOX" : "間違えた問題のやり直し";
      progBadge.textContent = "第" + (activeSession.currentIndex + 1) + "問 ／ 全" + activeSession.totalCount + "問";
      extraEl.textContent = inputMode === "retry_box" ? "自力で正解すると障害物を撤去！" : "";
    }

    document.getElementById("input-question-sub").textContent = q.promptSub;
    document.getElementById("input-question-main").textContent = q.promptMain;

    renderInputFieldsAndUnits();
    const sc = document.getElementById("input-work-scroll");
    if (sc) sc.scrollTop = 0;
  }

  function renderInputFieldsAndUnits() {
    const q = currentInputQuestion;
    const area = document.getElementById("input-fields-area");
    const unitRow = document.getElementById("input-unit-buttons");
    const keypad = document.getElementById("input-keypad");
    if (!q || !area) return;

    let html = "";
    if (q.inputType === "unit") {
      html = '<span class="input-unit-slot">' + esc(inputState.unit || "単位を下から選択") + "</span>";
    } else if (q.inputType === "number_unit") {
      html =
        '<button type="button" class="input-slot-btn is-focused" data-slot-idx="0">' + esc(inputState.slots[0] || "？") + "</button>" +
        '<span class="input-unit-slot">' + esc(inputState.unit || "単位を選択") + "</span>";
    } else if (q.inputType === "compound") {
      html = q.fields
        .map(function (f, idx) {
          return (
            '<button type="button" class="input-slot-btn ' + (focusedSlotIndex === idx ? "is-focused" : "") + '" data-slot-idx="' + idx + '">' +
            esc(inputState.slots[idx] || "？") + "</button>" +
            '<span class="input-unit-fixed">' + esc(f.suffix || "") + "</span>"
          );
        })
        .join("");
    } else {
      const suf = q.fields && q.fields[0] ? q.fields[0].suffix || "" : "";
      html =
        '<button type="button" class="input-slot-btn is-focused" data-slot-idx="0">' + esc(inputState.slots[0] || "？") + "</button>" +
        (suf ? '<span class="input-unit-fixed">' + esc(suf) + "</span>" : "");
    }
    area.innerHTML = html;

    area.onclick = function (ev) {
      const btn = ev.target.closest(".input-slot-btn");
      if (!btn) return;
      focusedSlotIndex = Number(btn.getAttribute("data-slot-idx")) || 0;
      renderInputFieldsAndUnits();
    };

    if (q.unitOptions && q.unitOptions.length > 0) {
      unitRow.hidden = false;
      unitRow.innerHTML = q.unitOptions
        .map(function (u) {
          return (
            '<button type="button" class="unit-pick-btn ' + (inputState.unit === u ? "is-selected" : "") + '" data-unit="' + esc(u) + '">' + esc(u) + "</button>"
          );
        })
        .join("");
      unitRow.onclick = function (ev) {
        const btn = ev.target.closest(".unit-pick-btn");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playKeyTap();
        inputState.unit = btn.getAttribute("data-unit") || "";
        renderInputFieldsAndUnits();
      };
    } else {
      unitRow.hidden = true;
      unitRow.innerHTML = "";
    }

    if (keypad) {
      keypad.querySelectorAll(".key-btn:not(.key-submit)").forEach(function (btn) {
        btn.disabled = q.inputType === "unit";
      });
    }
  }

  function handleKeypadInput(key) {
    if (!inputSessionActive || !currentInputQuestion || challengeAwaitingNext) return;
    if (global.TroccoAudio) global.TroccoAudio.playKeyTap();

    if (key === "ENTER") {
      submitCurrentInputAnswer();
      return;
    }
    if (currentInputQuestion.inputType === "unit") return;

    let cur = inputState.slots[focusedSlotIndex] || "";
    if (key === "BS") cur = cur.slice(0, -1);
    else if (key === "C") cur = "";
    else if (key === ".") {
      if (cur.indexOf(".") === -1) cur = cur ? cur + "." : "0.";
    } else {
      if (cur.length < 10) cur = cur === "0" ? key : cur + key;
    }
    inputState.slots[focusedSlotIndex] = cur;
    renderInputFieldsAndUnits();
  }

  function revealNextChallengeHint() {
    if (inputMode !== "challenge" || !currentInputQuestion) return;
    const hints = (currentInputQuestion.explain && currentInputQuestion.explain.hints) || [];
    if (challengeHintStep >= hints.length) return;

    challengeHintStep += 1;
    if (global.TroccoAudio) global.TroccoAudio.playClick();

    const hintBtn = document.getElementById("btn-challenge-hint");
    if (hintBtn) {
      hintBtn.textContent = "手ほどきヒント（" + challengeHintStep + "/" + hints.length + "）";
      if (challengeHintStep >= hints.length) hintBtn.disabled = true;
    }

    const hintBox = document.getElementById("input-hint-box");
    if (hintBox) {
      hintBox.hidden = false;
      let html = hints
        .slice(0, challengeHintStep)
        .map(function (h) {
          return '<div class="hint-step-item">' + global.GlossaryHelper.renderRuby(h) + "</div>";
        })
        .join("");
      if (challengeHintStep >= 2 && global.UnitExplainer) {
        html += global.UnitExplainer.buildDiagramSvg(
          currentInputQuestion.explain.diagramType,
          currentInputQuestion.explain,
          currentInputQuestion.domain
        );
      }
      hintBox.innerHTML = html;
    }
  }

  function submitCurrentInputAnswer() {
    if (!currentInputQuestion) return;
    const q = currentInputQuestion;

    if (q.inputType === "unit" && !inputState.unit) {
      showToast("下から単位を選んでください。");
      return;
    }
    if (q.inputType === "number_unit" && (!inputState.slots[0] || !inputState.unit)) {
      showToast("数字と単位の両方を入力してください。");
      return;
    }
    if ((q.inputType === "number" || q.inputType === "compound") && inputState.slots.some(function (s) { return !s; })) {
      showToast("すべての枠に数字を入力してください。");
      return;
    }

    if (inputMode === "challenge") {
      const check = global.UnitQuiz.checkInputValues(q, inputState);
      const usedHint = challengeHintStep > 0;
      const fbBox = document.getElementById("input-inline-feedback");

      if (check.isCorrect) {
        challengeAwaitingNext = true;
        if (global.TroccoAudio) global.TroccoAudio.playCorrect(3);
        const recInfo = global.UnitStore.recordChallengeResult(q.challengeCategory, true, usedHint);
        updateTopbarUI();

        fbBox.hidden = false;
        fbBox.className = "input-inline-feedback is-ok";
        fbBox.innerHTML =
          "<strong>" + (usedHint ? "ヒントありで正解！" : "すばらしい！ノーヒント自力正解！") + "</strong>" +
          (recInfo.notes.length ? "<div>" + esc(recInfo.notes.join(" ／ ")) + "</div>" : "") +
          global.UnitExplainer.renderExplainCardHtml({
            questionIndex: 0, question: q, isCorrect: true,
            userAnswerText: check.userAnswerText, correctAnswerText: q.correctDisplay, equivalentNote: check.equivalentNote
          }) +
          '<div class="inline-form-row">' +
          (usedHint
            ? '<button type="button" id="btn-ch-same-nohint" class="primary-launch-btn">同じパターンの別問題にノーヒントで挑戦！</button>'
            : '<button type="button" id="btn-ch-next-rand" class="primary-launch-btn">次の新しい難問を作問する</button>') +
          "</div>";

        const b1 = document.getElementById("btn-ch-same-nohint");
        if (b1) b1.onclick = function () { presentInputQuestion(global.UnitData.generateChallenge(q.challengeCategory)); };
        const b2 = document.getElementById("btn-ch-next-rand");
        if (b2) b2.onclick = function () {
          const cat = document.getElementById("challenge-category-inline").value || "random";
          presentInputQuestion(global.UnitData.generateChallenge(cat));
        };
      } else {
        inputAttemptCount += 1;
        if (global.TroccoAudio) global.TroccoAudio.playWrong();
        if (inputAttemptCount === 1 && challengeHintStep < 3) {
          revealNextChallengeHint();
          showToast("おしい！手ほどきヒントを見て、もう1回考えてみよう。");
        } else {
          challengeAwaitingNext = true;
          global.UnitStore.recordChallengeResult(q.challengeCategory, false, true);
          fbBox.hidden = false;
          fbBox.className = "input-inline-feedback is-ng";
          fbBox.innerHTML =
            "<strong>今回の解き方をしっかり確認しよう</strong>" +
            global.UnitExplainer.renderExplainCardHtml({
              questionIndex: 0, question: q, isCorrect: false,
              userAnswerText: check.userAnswerText, userNumericVal: check.numericVal, correctAnswerText: q.correctDisplay
            }) +
            '<button type="button" id="btn-ch-retry-new" class="primary-launch-btn">同じパターンの別問題に再挑戦</button>';
          document.getElementById("btn-ch-retry-new").onclick = function () {
            presentInputQuestion(global.UnitData.generateChallenge(q.challengeCategory));
          };
        }
      }
      return;
    }

    if ((inputMode === "retry_box" || inputMode === "retry_immediate") && inputAttemptCount === 0) {
      const preCheck = global.UnitQuiz.checkInputValues(q, inputState);
      if (!preCheck.isCorrect) {
        inputAttemptCount = 1;
        if (global.TroccoAudio) global.TroccoAudio.playWrong();
        const hintBox = document.getElementById("input-hint-box");
        hintBox.hidden = false;
        hintBox.innerHTML =
          '<div class="hint-step-item"><strong>おしい！もう1回チャレンジしよう（ヒント）</strong><br />' +
          global.GlossaryHelper.renderRuby((q.explain && q.explain.ruleText) || q.hintShort || "") + "</div>" +
          global.UnitExplainer.buildDiagramSvg(q.explain.diagramType, q.explain, q.domain);
        inputState.slots = inputState.slots.map(function () { return ""; });
        inputState.unit = "";
        renderInputFieldsAndUnits();
        showToast("ドット図を見て、もう1回入力してみよう！");
        return;
      }
    }

    const res = global.UnitQuiz.commitInputAnswer(activeSession, inputState);
    global.UnitStore.recordQuestionAnswer(res.record.question, res.isCorrect, activeSession.mode);

    if (res.isCorrect) {
      if (global.TroccoAudio) global.TroccoAudio.playCorrect(activeSession.combo);
      if (inputMode === "retry_box" && q.boxId) {
        const rem = global.UnitStore.removeFromRetryBox(q.boxId);
        if (rem.allClearBonusStamp > 0) {
          showToast("やり直しBOX全撤去！学習スタンプ +" + rem.allClearBonusStamp + " 獲得！");
        } else {
          showToast("障害物を撤去しました！（残り " + rem.remaining + " 件）");
        }
      } else if (res.record.equivalentNote) {
        showToast(res.record.equivalentNote);
      }
    } else {
      if (global.TroccoAudio) global.TroccoAudio.playWrong();
      if (inputMode === "balance_test") {
        showToast("不正解（正解：" + res.record.correctAnswerText + "）やり直しBOXへ登録しました。");
      }
    }

    updateTopbarUI();

    if (res.isCompleted) {
      inputSessionActive = false;
      finishSession();
    } else {
      presentInputQuestion(res.nextQuestion);
    }
  }

  /* ----------------------------------------------------------------------
     セッション終了 → リザルト画面
     ---------------------------------------------------------------------- */
  function finishSession() {
    stopTroccoTimer();
    troccoActive = false;
    troccoLocked = false;
    inputSessionActive = false;

    if (global.TroccoAudio) {
      global.TroccoAudio.stopRailLoop();
      global.TroccoAudio.setDetourRattle(false);
    }
    if (global.TroccoScene3D) {
      global.TroccoScene3D.setRunningState("idle");
      global.TroccoScene3D.resetPosition();
    }

    const finishInfo = global.UnitStore.recordSessionFinish(activeSession);
    if (finishInfo.newlyUnlockedLabel && global.TroccoAudio) {
      global.TroccoAudio.playUnlock();
    } else if (!activeSession.fellOut && finishInfo.scorePct >= 80 && global.TroccoAudio) {
      global.TroccoAudio.playClearFanfare();
    }

    updateTopbarUI();
    showScreen("screen-result");

    if (global.UnitExplainer) {
      global.UnitExplainer.renderResultScreen(activeSession, finishInfo, {
        onRetryWrong: function (wrongRecords) { startImmediateRetry(wrongRecords); },
        onGoNext: function (nextMode, nextLevelId) { launchLevelWithBriefing(nextMode, nextLevelId, false); }
      });
    }

    const shareBtn = document.getElementById("btn-result-share");
    if (shareBtn && global.UnitShare) {
      shareBtn.onclick = function () {
        const m = global.UnitStore.getActiveMember();
        global.UnitShare.openShareModal(
          { session: activeSession, member: m, domainSummary: global.UnitStore.computeDomainSummary(m) },
          showToast
        );
      };
    }
  }

  /* ----------------------------------------------------------------------
     ガレージ・計算表図鑑・設定・保護者管理・モーダル
     ---------------------------------------------------------------------- */
  function openGarageScreen() {
    showScreen("screen-garage");
    if (global.TroccoScene3D) {
      global.TroccoScene3D.setRunningState("idle");
      global.TroccoScene3D.setSelectedSide("center", false);
    }
    const m = global.UnitStore.getActiveMember();
    global.UnitGarage.renderGarageScreen(m, function (slot, itemId) {
      const res = global.UnitStore.buyOrEquipGarageItem(slot, itemId);
      if (res.ok) {
        if (global.TroccoAudio) global.TroccoAudio.playUnlock();
        applyProfileSettings();
        if (slot === "spark" && global.TroccoScene3D) global.TroccoScene3D.triggerSparkBurst("center");
        openGarageScreen();
      }
      showToast(res.message);
    });
  }

  function openEncyclopediaScreen(initialTab) {
    showScreen("screen-encyclopedia");
    global.UnitGarage.renderEncyclopediaScreen(global.UnitStore.getActiveMember(), openGlossaryModal, initialTab || "table");
  }

  function openSettingsScreen() {
    showScreen("screen-settings");
    const st = global.UnitStore.getStore();
    const m = global.UnitStore.getActiveMember();
    document.getElementById("settings-rename-input").value = m.name;
    document.getElementById("settings-ruby-select").value = m.settings.rubyMode || "hard";
    document.getElementById("settings-quality-select").value = m.settings.quality || "medium";
    document.getElementById("settings-gyro-checkbox").checked = Boolean(m.settings.gyroEnabled);
    document.getElementById("btn-delete-member").disabled = st.members.length <= 1;
  }

  function openPinModal(titleText, onVerified) {
    pinBuffer = "";
    pinSuccessCallback = onVerified;
    document.getElementById("pin-modal-title").textContent = titleText || "保護者用 暗証番号";
    document.getElementById("pin-display").textContent = "-------";
    document.getElementById("pin-error").hidden = true;
    document.getElementById("modal-pin").hidden = false;
  }

  function handlePinKey(key) {
    if (global.TroccoAudio) global.TroccoAudio.playKeyTap();
    const errEl = document.getElementById("pin-error");
    errEl.hidden = true;

    if (key === "C") pinBuffer = "";
    else if (key === "BS") pinBuffer = pinBuffer.slice(0, -1);
    else if (pinBuffer.length < 7) pinBuffer += key;

    document.getElementById("pin-display").textContent = "*".repeat(pinBuffer.length) + "-".repeat(7 - pinBuffer.length);

    if (pinBuffer.length === 7) {
      if (global.UnitStore.verifyParentPin(pinBuffer)) {
        document.getElementById("modal-pin").hidden = true;
        if (typeof pinSuccessCallback === "function") pinSuccessCallback();
      } else {
        if (global.TroccoAudio) global.TroccoAudio.playWrong();
        errEl.hidden = false;
        pinBuffer = "";
        document.getElementById("pin-display").textContent = "-------";
      }
    }
  }

  function renderParentScreen() {
    const m = global.UnitStore.getActiveMember();
    document.getElementById("parent-active-member-name").textContent = m.name;

    const swWrap = document.getElementById("parent-level-switches");
    swWrap.innerHTML = global.UnitData.LEVELS.map(function (lv) {
      const checked = Boolean(m.parentOverrides && m.parentOverrides[String(lv.id)]);
      return (
        '<label class="parent-switch-item">' +
        '<input type="checkbox" data-override-lv="' + lv.id + '" ' + (checked ? "checked" : "") + " />" +
        "<span>Lv." + lv.id + "：" + esc(lv.grade) + "</span></label>"
      );
    }).join("");

    swWrap.onchange = function (ev) {
      const chk = ev.target.closest("input[data-override-lv]");
      if (!chk) return;
      global.UnitStore.setParentLevelOverride(chk.getAttribute("data-override-lv"), chk.checked);
      showToast("Lv." + chk.getAttribute("data-override-lv") + " の解放設定を更新しました。");
    };

    const tkList = document.getElementById("parent-ticket-list");
    if (!m.tickets || m.tickets.length === 0) {
      tkList.innerHTML = '<p class="caption-note">まだ登録されたごほうび目標はありません。</p>';
    } else {
      tkList.innerHTML = m.tickets
        .map(function (tk) {
          return (
            '<div class="ticket-admin-card">' +
            "<div><strong>" + esc(tk.title) + "</strong>（目標 " + tk.targetStamps + " スタンプ ／ 現在 " + (m.stamps || 0) + "）</div>" +
            '<button type="button" class="pill-btn danger-btn" data-del-ticket="' + esc(tk.id) + '">削除</button></div>'
          );
        })
        .join("");
      tkList.onclick = function (ev) {
        const btn = ev.target.closest("[data-del-ticket]");
        if (!btn) return;
        global.UnitStore.deleteTicketGoal(btn.getAttribute("data-del-ticket"));
        renderParentScreen();
        showToast("ごほうび目標を削除しました。");
      };
    }
  }

  function openTicketRedeemModal(ticketId) {
    const m = global.UnitStore.getActiveMember();
    const tk = (m.tickets || []).find(function (t) { return t.id === ticketId; });
    if (!tk) return;

    document.getElementById("redeem-ticket-title").textContent = "ごほうび：「" + tk.title + "」";
    document.getElementById("redeem-ticket-desc").textContent =
      "学習スタンプ " + tk.targetStamps + "個 を達成しました！保護者の方にこの画面を見せて、暗証番号で引き換えてもらいましょう。";
    document.getElementById("modal-ticket-redeem").hidden = false;

    document.getElementById("btn-redeem-confirm").onclick = function () {
      document.getElementById("modal-ticket-redeem").hidden = true;
      openPinModal("保護者確認（引換確定）", function () {
        const res = global.UnitStore.redeemTicketGoal(ticketId);
        if (res.ok && global.TroccoAudio) global.TroccoAudio.playClearFanfare();
        renderHomeScreen();
        showToast(res.message);
      });
    };
  }

  function openGlossaryModal(termId) {
    const t = global.GlossaryHelper ? global.GlossaryHelper.getTermById(termId) : null;
    if (!t) return;
    document.getElementById("glossary-modal-category").textContent = t.category;
    document.getElementById("glossary-modal-title").textContent = t.term;
    document.getElementById("glossary-modal-reading").textContent = "よみかた：" + t.reading;
    document.getElementById("glossary-modal-desc").innerHTML = global.GlossaryHelper.renderRuby(t.desc);
    document.getElementById("glossary-modal-example").textContent = t.example;
    document.getElementById("modal-glossary").hidden = false;
  }

  function cycleRubyMode() {
    const m = global.UnitStore.getActiveMember();
    const order = ["all", "hard", "none"];
    const next = order[(order.indexOf(m.settings.rubyMode || "hard") + 1) % order.length];
    global.UnitStore.updateSettings({ rubyMode: next });
    applyProfileSettings();
    showToast("ふりがなを「" + RUBY_LABELS[next] + "」に変更しました。");
  }

  /* ----------------------------------------------------------------------
     イベント結線
     ---------------------------------------------------------------------- */
  function bindEvents() {
    document.getElementById("btn-topbar-profile").onclick = function () {
      if (troccoActive || inputSessionActive) return;
      openSettingsScreen();
    };
    document.getElementById("btn-topbar-ruby").onclick = cycleRubyMode;
    document.getElementById("btn-result-ruby").onclick = cycleRubyMode;
    document.getElementById("btn-topbar-mute").onclick = function () {
      const next = !global.UnitStore.getStore().muted;
      global.UnitStore.setMuted(next);
      applyProfileSettings();
      showToast(next ? "音声を消音にしました。" : "音声をオンにしました。");
    };

    const heroTableBtn = document.getElementById("btn-hero-unit-table");
    if (heroTableBtn) heroTableBtn.onclick = function () { openEncyclopediaScreen("table"); };

    document.getElementById("btn-home-manage-members").onclick = openSettingsScreen;
    document.getElementById("btn-open-garage-shortcut").onclick = openGarageScreen;
    document.getElementById("btn-open-garage").onclick = openGarageScreen;
    document.getElementById("btn-open-encyclopedia").onclick = function () { openEncyclopediaScreen("table"); };
    document.getElementById("btn-open-settings").onclick = openSettingsScreen;
    document.getElementById("btn-open-parent").onclick = function () {
      openPinModal("保護者管理 暗証番号", function () {
        showScreen("screen-parent");
        renderParentScreen();
      });
    };

    document.getElementById("btn-start-balance-test").onclick = startBalanceTest;
    document.getElementById("btn-start-retry-box").onclick = startRetryBox;
    document.getElementById("btn-start-challenge").onclick = function () {
      startChallengeStage(document.getElementById("challenge-cat-select").value || "random");
    };

    document.getElementById("btn-briefing-back").onclick = function () { showScreen("screen-home"); renderHomeScreen(); };
    document.getElementById("btn-briefing-start").onclick = function () {
      if (!pendingBriefingLaunch) return;
      global.UnitStore.markBriefingSeen(pendingBriefingLaunch.levelId);
      const launch = pendingBriefingLaunch;
      pendingBriefingLaunch = null;
      startTroccoSession(launch.mode, launch.levelId);
    };

    document.getElementById("btn-route-left").onclick = function () { if (troccoActive) switchTroccoSide("left", true); };
    document.getElementById("btn-route-right").onclick = function () { if (troccoActive) switchTroccoSide("right", true); };
    document.getElementById("btn-trocco-commit").onclick = commitTroccoChoice;
    document.getElementById("btn-trocco-quit").onclick = quitTroccoGame;
    document.getElementById("btn-gyro-reset").onclick = function () {
      gyroBaseline = lastRawGamma;
      showToast("傾きの基準点をリセットしました。");
    };
    document.getElementById("screen-play-trocco").addEventListener("click", function (ev) {
      if (!troccoActive || ev.target.closest("button")) return;
      switchTroccoSide(ev.clientX >= global.innerWidth * 0.5 ? "right" : "left", true);
    });

    document.getElementById("btn-input-quit").onclick = function () {
      inputSessionActive = false;
      showScreen("screen-home");
      renderHomeScreen();
    };
    document.getElementById("btn-challenge-new").onclick = function () {
      const cat = document.getElementById("challenge-category-inline").value || "random";
      presentInputQuestion(global.UnitData.generateChallenge(cat));
    };
    document.getElementById("btn-challenge-hint").onclick = revealNextChallengeHint;
    document.getElementById("input-keypad").onclick = function (ev) {
      const btn = ev.target.closest("button[data-key]");
      if (!btn || btn.disabled) return;
      handleKeypadInput(btn.getAttribute("data-key"));
    };

    global.addEventListener("keydown", function (ev) {
      const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (troccoActive) {
        if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") { ev.preventDefault(); switchTroccoSide("left", true); }
        else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") { ev.preventDefault(); switchTroccoSide("right", true); }
        else if (totalTime <= 0 && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); commitTroccoChoice(); }
        return;
      }
      if (inputSessionActive) {
        if (/^[0-9]$/.test(ev.key)) { ev.preventDefault(); handleKeypadInput(ev.key); }
        else if (ev.key === ".") { ev.preventDefault(); handleKeypadInput("."); }
        else if (ev.key === "Backspace") { ev.preventDefault(); handleKeypadInput("BS"); }
        else if (ev.key === "Escape") { ev.preventDefault(); handleKeypadInput("C"); }
        else if (ev.key === "Enter") { ev.preventDefault(); handleKeypadInput("ENTER"); }
      }
    });

    global.addEventListener("deviceorientation", function (ev) {
      if (typeof ev.gamma !== "number") return;
      lastRawGamma = ev.gamma;
      const m = global.UnitStore.getActiveMember();
      if (!m.settings.gyroEnabled || !troccoActive) return;
      if (gyroBaseline === null) { gyroBaseline = ev.gamma; return; }
      const delta = ev.gamma - gyroBaseline;
      if (delta <= -12 && selectedSide !== "left") switchTroccoSide("left", true);
      else if (delta >= 12 && selectedSide !== "right") switchTroccoSide("right", true);
    });

    document.getElementById("btn-result-again").onclick = function () {
      if (typeof lastLaunchAction === "function") lastLaunchAction();
      else { showScreen("screen-home"); renderHomeScreen(); }
    };
    document.getElementById("btn-result-home").onclick = function () { showScreen("screen-home"); renderHomeScreen(); };
    document.querySelectorAll(".btn-back-home").forEach(function (b) {
      b.onclick = function () { showScreen("screen-home"); renderHomeScreen(); };
    });

    document.getElementById("btn-garage-test-spark").onclick = function () {
      if (global.TroccoAudio) global.TroccoAudio.playSwitch();
      if (global.TroccoScene3D) global.TroccoScene3D.triggerSparkBurst("center");
    };

    document.getElementById("btn-add-member").onclick = function () {
      const inp = document.getElementById("settings-new-member-input");
      const m = global.UnitStore.addMember(inp.value);
      if (!m) { showToast("名前を入力してください。"); return; }
      inp.value = "";
      applyProfileSettings();
      openSettingsScreen();
      showToast("「" + m.name + "」を追加しました。");
    };
    document.getElementById("btn-rename-member").onclick = function () {
      const inp = document.getElementById("settings-rename-input");
      if (!global.UnitStore.renameActiveMember(inp.value)) return;
      updateTopbarUI();
      showToast("名前を変更しました。");
    };
    document.getElementById("btn-delete-member").onclick = function () {
      if (!global.UnitStore.deleteActiveMember()) return;
      applyProfileSettings();
      openSettingsScreen();
      showToast("メンバーを削除しました。");
    };
    document.getElementById("settings-ruby-select").onchange = function (ev) {
      global.UnitStore.updateSettings({ rubyMode: ev.target.value });
      applyProfileSettings();
    };
    document.getElementById("settings-quality-select").onchange = function (ev) {
      global.UnitStore.updateSettings({ quality: ev.target.value });
      applyProfileSettings();
    };
    document.getElementById("settings-gyro-checkbox").onchange = async function (ev) {
      const chk = ev.target;
      if (chk.checked && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        try {
          const r = await DeviceOrientationEvent.requestPermission();
          if (r !== "granted") { chk.checked = false; showToast("傾きセンサーの許可が得られませんでした。"); return; }
        } catch (e) { chk.checked = false; return; }
      }
      global.UnitStore.updateSettings({ gyroEnabled: chk.checked });
      showToast(chk.checked ? "傾き操作をオンにしました。" : "傾き操作をオフにしました。");
    };

    document.getElementById("btn-parent-unlock-all").onclick = function () {
      global.UnitStore.setAllParentOverrides(true);
      renderParentScreen();
      showToast("全トロッコステージをテスト対策解放しました。");
    };
    document.getElementById("btn-parent-reset-overrides").onclick = function () {
      global.UnitStore.setAllParentOverrides(false);
      renderParentScreen();
      showToast("通常ロック状態に戻しました。");
    };
    document.getElementById("btn-parent-add-ticket").onclick = function () {
      const titleInp = document.getElementById("parent-ticket-title");
      const targetInp = document.getElementById("parent-ticket-target");
      const res = global.UnitStore.addTicketGoal(titleInp.value, targetInp.value);
      if (res.ok) { titleInp.value = ""; renderParentScreen(); }
      showToast(res.message);
    };
    document.getElementById("btn-parent-export").onclick = function () {
      document.getElementById("parent-import-area").value = global.UnitStore.exportJson();
      showToast("下のテキスト欄へセーブデータを出力しました。");
    };
    document.getElementById("btn-parent-import").onclick = function () {
      const res = global.UnitStore.importJson(document.getElementById("parent-import-area").value);
      if (res.ok) { applyProfileSettings(); renderParentScreen(); }
      showToast(res.message);
    };

    document.getElementById("pin-keypad").onclick = function (ev) {
      const btn = ev.target.closest("button[data-pin]");
      if (!btn) return;
      handlePinKey(btn.getAttribute("data-pin"));
    };
    document.getElementById("btn-close-pin").onclick = function () { document.getElementById("modal-pin").hidden = true; };
    document.getElementById("btn-close-glossary").onclick = function () { document.getElementById("modal-glossary").hidden = true; };
    document.getElementById("btn-close-share").onclick = function () { document.getElementById("modal-share").hidden = true; };
    document.getElementById("btn-close-redeem").onclick = function () { document.getElementById("modal-ticket-redeem").hidden = true; };

    if (global.UnitExplainer) {
      global.UnitExplainer.bindGlossaryDelegation(document.getElementById("report-cards-list"), openGlossaryModal);
      global.UnitExplainer.bindGlossaryDelegation(document.getElementById("input-hint-box"), openGlossaryModal);
      global.UnitExplainer.bindGlossaryDelegation(document.getElementById("input-inline-feedback"), openGlossaryModal);
    }
  }

  function bootstrap() {
    if (global.TroccoScene3D) {
      global.TroccoScene3D.init(document.getElementById("trocco-canvas"));
      global.TroccoScene3D.setPaused(true);
    }
    applyProfileSettings();
    showScreen("screen-home");
    renderHomeScreen();
    bindEvents();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
