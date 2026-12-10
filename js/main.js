/* ==========================================================================
   js/main.js
   トロッコアドベンチャー：単位マスター
   メインアプリケーション統括コントローラ（v9：入門7講・学年設定・封筒SVG版）
   ========================================================================== */

(function (global) {
  "use strict";

  const RUBY_LABELS = {
    all: "すべてルビ（低学年）",
    hard: "むずかしい言葉だけ",
    none: "ルビなし（大人）"
  };

  const RUBY_SHORT = {
    all: "全ルビ",
    hard: "難ルビ",
    none: "ルビ無"
  };

  let activeHomeTab = "stepup";
  let stepupFilterTier = "all";
  let troccoSubView = "levels";

  let activeSession = null;
  let lastLaunchAction = null;
  let stepUpRun = null;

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
  let inputAwaitingAction = false;
  let basicAlwaysHintCollapsed = false;

  /* モーダル・確認ボード制御 */
  let pinBuffer = "";
  let pinSuccessCallback = null;
  let briefingAction = null;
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

  /* 画面切替：プレイ中＆改造スタジオはフル画面化＋3Dモード自動切替 */
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(function (sec) {
      sec.hidden = sec.id !== id;
    });
    const isPlaying = id === "screen-play-trocco" || id === "screen-play-input";
    const isStudio = id === "screen-garage";
    const is3D = id === "screen-play-trocco" || isStudio;

    document.body.classList.toggle("is-playing", isPlaying);
    document.body.classList.toggle("is-garage-studio", isStudio);
    document.body.classList.toggle("is-3d-active", is3D);

    if (global.TroccoScene3D) {
      if (isStudio) {
        global.TroccoScene3D.setMode("studio");
      } else if (id === "screen-play-trocco") {
        global.TroccoScene3D.setMode("play");
      }
      if (typeof global.TroccoScene3D.setPaused === "function") {
        global.TroccoScene3D.setPaused(!is3D);
      }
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
    const rubyShort = document.getElementById("topbar-ruby-short");
    const rubyRes = document.getElementById("result-ruby-label");
    const muteBtn = document.getElementById("btn-topbar-mute");
    const mailDot = document.getElementById("topbar-mail-dot");
    const mailSvgClosed = document.getElementById("topbar-mail-svg-closed");
    const mailSvgOpened = document.getElementById("topbar-mail-svg-opened");

    if (nameEl) nameEl.textContent = m.name;
    if (coinEl) coinEl.textContent = String(m.coins || 0);
    if (stampEl) stampEl.textContent = String(m.stamps || 0);

    const rm = m.settings.rubyMode || "hard";
    if (rubyShort) rubyShort.textContent = RUBY_SHORT[rm] || "難ルビ";
    if (rubyRes) rubyRes.textContent = RUBY_LABELS[rm] || RUBY_LABELS.hard;

    if (muteBtn) {
      muteBtn.setAttribute("aria-pressed", st.muted ? "true" : "false");
      const sp = muteBtn.querySelector(".mute-text");
      if (sp) sp.textContent = st.muted ? "消音" : "音ON";
    }

    if (global.UnitStore.getLessonMail) {
      const mail = global.UnitStore.getLessonMail(m);
      const isDone = Boolean(mail && mail.allDone);
      const showUnread = Boolean(mail && !mail.opened && !isDone);
      if (mailDot) {
        mailDot.hidden = !showUnread;
        mailDot.textContent = "1";
      }
      if (mailSvgClosed) mailSvgClosed.hidden = isDone;
      if (mailSvgOpened) mailSvgOpened.hidden = !isDone;
    }
  }

  /* ----------------------------------------------------------------------
     今日のレッスン便（線画封筒SVG・受信モーダル・1学年アップ昇格提案）
     ---------------------------------------------------------------------- */
  function renderLessonMailBanner(member) {
    const banner = document.getElementById("btn-home-lesson-mail");
    if (!banner || !global.UnitStore.getLessonMail) return;

    const mail = global.UnitStore.getLessonMail(member);
    if (!mail) {
      banner.hidden = true;
      return;
    }
    const isDone = Boolean(mail.allDone);
    banner.hidden = false;
    banner.classList.toggle("is-completed", isDone);

    const svgClosed = document.getElementById("home-mail-svg-closed");
    const svgOpened = document.getElementById("home-mail-svg-opened");
    const badgeEl = document.getElementById("home-mail-badge");
    const subjEl = document.getElementById("home-mail-subject");
    const prevEl = document.getElementById("home-mail-preview");

    if (svgClosed) svgClosed.hidden = isDone;
    if (svgOpened) svgOpened.hidden = !isDone;

    const doneCount = (mail.tasks || []).filter(function (t) { return t.done; }).length;
    const totalCount = (mail.tasks || []).length;
    const remainCount = Math.max(0, totalCount - doneCount);

    if (badgeEl) {
      badgeEl.classList.remove("is-unread", "is-progress", "is-done");
      if (isDone) {
        badgeEl.classList.add("is-done");
        badgeEl.textContent = "完了";
      } else if (!mail.opened) {
        badgeEl.classList.add("is-unread");
        badgeEl.textContent = "未読 1";
      } else {
        badgeEl.classList.add("is-progress");
        badgeEl.textContent = "残り " + remainCount;
      }
    }

    if (subjEl) subjEl.textContent = mail.subject;
    if (prevEl) {
      prevEl.textContent = isDone
        ? "今日の2メニューをクリア！完了スタンプ獲得済み"
        : mail.analysis;
    }
  }

  function executeMailTaskAction(action) {
    if (!action) return;
    const modal = document.getElementById("modal-lesson-mail");
    if (modal) modal.hidden = true;

    if (action.type === "lecture") {
      openLectureScreen(action.lectureId || "lec_length");
    } else if (action.type === "retry_box") {
      startRetryBox();
    } else if (action.type === "stepup") {
      startStepUpCourse(action.tierId || "basic", action.stepNum || 1, true);
    } else if (action.type === "basic" || action.type === "trocco") {
      launchLevelWithBriefing(action.type, Number(action.levelId) || 1, false);
    } else if (action.type === "balance_test") {
      startBalanceTest({
        count: action.count || 10,
        domain: action.domain || "auto",
        difficulty: action.difficulty || "standard"
      });
    } else if (action.type === "challenge") {
      startChallengeStage(action.category || "random");
    }
  }

  function openLessonMailModal() {
    if (global.TroccoAudio) global.TroccoAudio.playClick();
    const mail = global.UnitStore.markLessonMailOpened();
    const m = global.UnitStore.getActiveMember();
    const modal = document.getElementById("modal-lesson-mail");
    if (!modal || !mail) return;

    const senderEl = document.getElementById("mail-sender-range");
    const subjEl = document.getElementById("mail-modal-subject");
    const stampEl = document.getElementById("mail-done-stamp");
    const analysisEl = document.getElementById("mail-modal-analysis");
    const listEl = document.getElementById("mail-task-list");
    const levelupBox = document.getElementById("mail-levelup-box");
    const levelupTitle = document.getElementById("mail-levelup-title");
    const levelupSub = document.getElementById("mail-levelup-sub");
    const levelupBtn = document.getElementById("btn-mail-levelup");
    const bonusEl = document.getElementById("mail-bonus-note");

    if (senderEl) {
      const rangeLbl = mail.rangeLabel || (global.UnitStore.GRADE_LABELS && global.UnitStore.GRADE_LABELS[m.targetGrade]) || "3年生まで";
      senderEl.textContent = "単位マスター指令室 ｜ 出題範囲：" + rangeLbl;
    }
    if (subjEl) subjEl.textContent = mail.subject;
    if (stampEl) stampEl.hidden = !mail.allDone;
    if (analysisEl) analysisEl.textContent = mail.analysis;
    if (bonusEl) {
      bonusEl.textContent = mail.allDone
        ? "完了スタンプ獲得済み（+20コイン受け取り済み）"
        : "2つともクリアで完了スタンプ＆+20コイン";
    }

    if (listEl) {
      listEl.innerHTML = (mail.tasks || [])
        .map(function (t, idx) {
          return (
            '<div class="mail-task-row ' + (t.done ? "is-done" : "") + '">' +
            '<div class="mail-task-info">' +
            '<span class="mail-task-role">' + esc(t.role) + "</span>" +
            '<span class="mail-task-title">' + esc(t.title) + "</span>" +
            '<span class="mail-task-sub">' + esc(t.sub) + "</span>" +
            "</div>" +
            (t.done
              ? '<span class="mail-task-done-badge">済</span>'
              : '<button type="button" class="mail-task-go" data-mail-task-idx="' + idx + '">はじめる</button>') +
            "</div>"
          );
        })
        .join("");

      listEl.onclick = function (ev) {
        const btn = ev.target.closest("button[data-mail-task-idx]");
        if (!btn) return;
        const idx = Number(btn.getAttribute("data-mail-task-idx"));
        const target = mail.tasks && mail.tasks[idx];
        if (target && target.action) {
          executeMailTaskAction(target.action);
        }
      };
    }

    /* 1学年アップ先取り提案ボックス */
    const suggestion = global.UnitStore.getLevelUpSuggestion ? global.UnitStore.getLevelUpSuggestion(m) : null;
    if (levelupBox) {
      if (suggestion) {
        levelupBox.hidden = false;
        if (levelupTitle) levelupTitle.textContent = suggestion.title;
        if (levelupSub) levelupSub.textContent = suggestion.sub;
        if (levelupBtn) {
          levelupBtn.textContent = suggestion.nextLabel + "にする";
          levelupBtn.onclick = function () {
            if (global.TroccoAudio) global.TroccoAudio.playUnlock();
            const res = global.UnitStore.promoteTargetGrade();
            renderHomeScreen();
            openLessonMailModal();
            showToast("挑戦上限を「" + res.label + "」にアップしました！");
          };
        }
      } else {
        levelupBox.hidden = true;
      }
    }

    modal.hidden = false;
    updateTopbarUI();
    renderLessonMailBanner(m);
  }

  function notifyLessonMailEvent(eventInfo) {
    if (!global.UnitStore.checkLessonMailCompletion) return null;
    const res = global.UnitStore.checkLessonMailCompletion(eventInfo);
    if (res && res.taskCompleted) {
      if (res.allCompleted && global.TroccoAudio) {
        global.TroccoAudio.playClearFanfare();
      }
      updateTopbarUI();
      showToast(res.message);
    }
    return res;
  }

  /* ----------------------------------------------------------------------
     ステップ0：はじめての単位（全7講・4枚スライド授業画面）
     ---------------------------------------------------------------------- */
  function openLectureScreen(lectureId) {
    if (!global.UnitLecture) return;
    if (global.TroccoAudio) {
      global.TroccoAudio.unlock();
      global.TroccoAudio.playClick();
    }
    const m = global.UnitStore.getActiveMember();
    showScreen("screen-lecture");
    global.UnitLecture.openLecture(lectureId, m, {
      onComplete: function (lec) {
        const res = global.UnitStore.markLectureCompleted(lec.id);
        const mailRes = notifyLessonMailEvent({ type: "lecture", lectureId: lec.id });
        updateTopbarUI();
        if (mailRes && mailRes.taskCompleted) {
          showToast(mailRes.message);
        } else if (res.isFirst && res.coinsGained > 0) {
          showToast("「" + lec.shortTitle + "」受講完了！初回ボーナス +" + res.coinsGained + "コイン");
        } else {
          showToast("「" + lec.shortTitle + "」の確認チェックをクリアしました！");
        }
      },
      onLaunchNext: function (nextAction) {
        if (nextAction) {
          executeMailTaskAction(nextAction);
        } else {
          showScreen("screen-home");
          renderHomeScreen();
        }
      },
      onExit: function () {
        showScreen("screen-home");
        renderHomeScreen();
      }
    });
  }

  /* ----------------------------------------------------------------------
     ホーム画面 4タブ切替＆レンダリング
     ---------------------------------------------------------------------- */
  function switchHomeTab(tabName) {
    activeHomeTab = tabName || "stepup";
    ["stepup", "trocco", "test", "mypage"].forEach(function (t) {
      const pane = document.getElementById("home-pane-" + t);
      if (pane) pane.hidden = t !== activeHomeTab;
    });
    document.querySelectorAll(".bnav-btn[data-home-tab]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-home-tab") === activeHomeTab);
    });
    global.scrollTo(0, 0);
  }

  function renderStepUpCards(member) {
    const introSec = document.getElementById("stepup-intro-section");
    const wrap = document.getElementById("stepup-course-cards");
    const roadmapSec = document.getElementById("stepup-roadmap-section");

    const showIntro = stepupFilterTier === "all" || stepupFilterTier === "intro";
    const showCourses = stepupFilterTier !== "intro";

    if (introSec) {
      introSec.hidden = !showIntro;
      if (showIntro && global.UnitLecture) {
        global.UnitLecture.renderHomeList(member, openLectureScreen);
      }
    }
    if (roadmapSec) roadmapSec.hidden = !showCourses;
    if (!wrap || !global.StepUpData) return;

    wrap.hidden = !showCourses;
    if (!showCourses) return;

    const list = global.StepUpData.TIERS.filter(function (t) {
      return stepupFilterTier === "all" || t.id === stepupFilterTier;
    });

    wrap.innerHTML = list
      .map(function (tier) {
        const prog = global.UnitStore.getStepUpProgress(tier.id, member);
        const isBasicTier = tier.id === "basic";
        const inProgress = !prog.cleared && (prog.currentStep > 1 || prog.currentIndexInStep > 0);

        let subLine = "";
        if (prog.cleared) {
          subLine = "全4ステップ完走済み（" + (prog.clearCount || 1) + "回） ｜ 好きなStepから復習できます";
        } else if (inProgress) {
          subLine = "途中セーブあり：Step " + prog.currentStep + " の " + (prog.currentIndexInStep + 1) + "問目から再開";
        } else if (isBasicTier) {
          subLine = "全Step初期解放・王道図解ヒント常時つき ｜ 好きなStepから練習OK";
        } else {
          subLine = "Step 1〜4 各5問（全20問） ｜ 初回完走 +" + tier.rewardCoins + "コイン";
        }

        const ctaLabel = prog.cleared ? "もう1周" : inProgress ? "つづきから" : "はじめる";
        const ctaCls = prog.cleared ? "is-green" : "";

        const chipsHtml = [1, 2, 3, 4]
          .map(function (sNum) {
            const done = Boolean(prog.completedSteps && prog.completedSteps[sNum - 1]);
            const isCur = !prog.cleared && prog.currentStep === sNum;
            const cls = done ? "is-done" : isCur ? "is-current" : "";
            const clickable = isBasicTier || prog.cleared || done || sNum === 1;
            return (
              '<button type="button" class="step-chip ' + cls + '" data-su-tier="' + tier.id + '" data-su-step="' + sNum + '" ' +
              (clickable ? "" : "disabled") + ">Step " + sNum + (done ? " 済" : "") + "</button>"
            );
          })
          .join("");

        return (
          '<article class="clean-card">' +
          '<div class="card-row-layout">' +
          '<div class="circle-badge ' + tier.badgeClass + '">' + esc(tier.shortName) + "</div>" +
          '<div class="card-row-text">' +
          '<h2 class="card-row-title">' + esc(tier.name) + "</h2>" +
          '<p class="card-row-sub">' + esc(subLine) + "</p>" +
          "</div>" +
          '<button type="button" class="row-cta-btn ' + ctaCls + '" data-su-launch="' + tier.id + '">' + esc(ctaLabel) + "</button>" +
          "</div>" +
          '<div class="stepup-card-footer">' +
          '<div class="stepup-mini-pills">' + chipsHtml + "</div>" +
          (inProgress
            ? '<button type="button" class="pill-btn" data-su-restart="' + tier.id + '">Step 1から</button>'
            : '<span class="caption-note">' + esc(tier.desc) + "</span>") +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    wrap.onclick = function (ev) {
      const launchBtn = ev.target.closest("[data-su-launch]");
      if (launchBtn) {
        startStepUpCourse(launchBtn.getAttribute("data-su-launch"), null, false);
        return;
      }
      const restartBtn = ev.target.closest("[data-su-restart]");
      if (restartBtn) {
        const tid = restartBtn.getAttribute("data-su-restart");
        global.UnitStore.resetStepUpPosition(tid, 1);
        startStepUpCourse(tid, 1, false);
        return;
      }
      const chipBtn = ev.target.closest("button[data-su-step]");
      if (chipBtn && !chipBtn.disabled) {
        startStepUpCourse(chipBtn.getAttribute("data-su-tier"), Number(chipBtn.getAttribute("data-su-step")), false);
      }
    };
  }

  function renderHomeScreen() {
    const st = global.UnitStore.getStore();
    const m = global.UnitStore.getActiveMember();
    updateTopbarUI();
    renderLessonMailBanner(m);

    /* 学年＆挑戦上限クイックバーの現在値を同期 */
    const homeGradeSel = document.getElementById("home-grade-select");
    const homeTargetSel = document.getElementById("home-target-grade-select");
    if (homeGradeSel) homeGradeSel.value = String(m.grade || 3);
    if (homeTargetSel) homeTargetSel.value = String(m.targetGrade || m.grade || 3);

    renderStepUpCards(m);

    const levelListEl = document.getElementById("home-level-list");
    if (levelListEl && global.UnitData) {
      levelListEl.innerHTML = global.UnitData.LEVELS.map(function (lv) {
        const acc = global.UnitStore.getLevelAccess(m, lv.id);
        const badgeCls = acc.troccoCleared ? "badge-green" : acc.basicUnlocked ? "badge-blue" : "badge-gray";
        let subText = "";
        if (!acc.basicUnlocked) {
          subText = "Lv." + (lv.id - 1) + " トロッコクリアで解放";
        } else if (acc.troccoCleared) {
          subText = "基礎 " + acc.basicBestScore + "点 ｜ トロッコ開通済（" + acc.troccoBestScore + "点）";
        } else if (acc.troccoUnlocked) {
          subText = "トロッコ解放済（基礎 " + acc.basicBestScore + "点）";
        } else {
          subText = "基礎トレーニング 90点以上でトロッコ解除";
        }

        return (
          '<article class="clean-card">' +
          '<div class="card-row-layout level-card-row">' +
          '<div class="circle-badge ' + badgeCls + '">Lv.' + lv.id + "</div>" +
          '<div class="card-row-text">' +
          '<h3 class="card-row-title">' + esc(lv.name) +
          (acc.overridden ? '<span class="override-badge">テスト対策解放</span>' : "") + "</h3>" +
          '<p class="card-row-sub">' + esc(subText) + "</p>" +
          "</div>" +
          '<div class="card-row-actions">' +
          '<button type="button" class="row-cta-btn" data-launch-mode="basic" data-level-id="' + lv.id + '" ' +
          (acc.basicUnlocked ? "" : "disabled") + ">" + (acc.basicUnlocked ? "基礎" : "ロック") + "</button>" +
          '<button type="button" class="row-cta-btn is-orange" data-launch-mode="trocco" data-level-id="' + lv.id + '" ' +
          (acc.troccoUnlocked ? "" : "disabled") + ">" + (acc.troccoUnlocked ? "トロッコ" : "未解放") + "</button>" +
          "</div>" +
          "</div></article>"
        );
      }).join("");

      levelListEl.onclick = function (ev) {
        const btn = ev.target.closest("button[data-launch-mode]");
        if (!btn || btn.disabled) return;
        launchLevelWithBriefing(btn.getAttribute("data-launch-mode"), Number(btn.getAttribute("data-level-id")), false);
      };
    }

    if (global.UnitGarage) {
      global.UnitGarage.renderRouteMap(document.getElementById("home-route-map"), m);
    }

    const boxCount = (m.retryBox || []).length;
    const retrySub = document.getElementById("home-retry-sub");
    const navBadge = document.getElementById("bnav-retry-badge");
    if (retrySub) {
      retrySub.textContent = boxCount === 0
        ? "障害物 0件（全線オールグリーン）"
        : "障害物 " + boxCount + "件 ｜ 自力入力で撤去しよう";
    }
    if (navBadge) {
      navBadge.hidden = boxCount === 0;
      navBadge.textContent = String(boxCount);
    }

    const chCountEl = document.getElementById("home-challenge-clear-count");
    if (chCountEl) {
      const cleared = Object.keys(m.challengeStats || {}).filter(function (k) {
        return m.challengeStats[k] && m.challengeStats[k].noHintClear > 0;
      }).length;
      chCountEl.textContent = "ノーヒント制覇 " + cleared + " / 8 ｜ 手ほどきヒント3段階";
    }

    const pillsEl = document.getElementById("home-member-pills");
    if (pillsEl) {
      pillsEl.innerHTML = st.members
        .map(function (mem) {
          return (
            '<button type="button" class="member-pill ' + (mem.id === m.id ? "is-active" : "") +
            '" data-member-id="' + esc(mem.id) + '">' + esc(mem.name) + "（小" + (mem.grade || 3) + "）</button>"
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
    const lecCount = Array.isArray(m.completedLectures) ? m.completedLectures.length : 0;
    const summaryEl = document.getElementById("home-summary-line");
    if (summaryEl) {
      summaryEl.textContent =
        "入門 " + lecCount + "/7 ｜ 基礎 " + basicClearCount + "/6 ｜ トロッコ " + troccoClearCount + "/6 ｜ BOX " + boxCount + "件";
    }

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
              "<span><strong>ごほうび目標：</strong>" + esc(tk.title) + "（" + (m.stamps || 0) + " / " + tk.targetStamps + " スタンプ）</span>" +
              (ready
                ? '<button type="button" class="pill-btn accent-pill" data-redeem-id="' + esc(tk.id) + '">引換券をひらく</button>'
                : '<span class="caption-note">あと ' + (tk.targetStamps - (m.stamps || 0)) + " スタンプ</span>") +
              "</div>"
            );
          })
          .join("");
        ticketBar.onclick = function (ev) {
          const btn = ev.target.closest("[data-redeem-id]");
          if (btn) openTicketRedeemModal(btn.getAttribute("data-redeem-id"));
        };
      } else {
        ticketBar.hidden = true;
      }
    }

    switchHomeTab(activeHomeTab);
  }

  /* ----------------------------------------------------------------------
     ステップアップクラス（10秒図解カード＋初級常時ヒント＋類題再チャレンジ）
     ---------------------------------------------------------------------- */
  function startStepUpCourse(tierId, forcedStepNum, keepIfSameStep) {
    if (global.TroccoAudio) {
      global.TroccoAudio.unlock();
      global.TroccoAudio.playClick();
    }
    const m = global.UnitStore.getActiveMember();
    const prog = global.UnitStore.getStepUpProgress(tierId, m);
    const tierDef = global.StepUpData.getTierById(tierId);

    let startStep = forcedStepNum || prog.currentStep || 1;
    let startSlot = 0;

    if (!forcedStepNum) {
      startSlot = prog.currentIndexInStep || 0;
    } else if (keepIfSameStep && !prog.cleared && Number(prog.currentStep) === Number(forcedStepNum)) {
      startSlot = prog.currentIndexInStep || 0;
    }

    if (prog.cleared && !forcedStepNum) {
      startStep = 1;
      startSlot = 0;
      global.UnitStore.resetStepUpPosition(tierId, 1);
    }

    basicAlwaysHintCollapsed = false;

    stepUpRun = {
      tierId: tierId,
      tierName: tierDef.name,
      stepNum: startStep,
      slotIndex: startSlot,
      records: [],
      retryCount: 0
    };

    lastLaunchAction = function () { startStepUpCourse(tierId, forcedStepNum || 1, false); };
    showStepUpBridgeCard(stepUpRun.stepNum, startSlot === 0 ? "start" : "resume");
  }

  function showStepUpBridgeCard(stepNum, reason) {
    const stepInfo = global.StepUpData.getStepInfo(stepNum);
    const tierDef = global.StepUpData.getTierById(stepUpRun.tierId);
    const descEl = document.getElementById("briefing-desc");
    const rulesEl = document.getElementById("briefing-rules-list");

    document.getElementById("briefing-badge").textContent =
      tierDef.shortName + " ｜ " + (reason === "next" ? "Step " + (stepNum - 1) + " 突破！つぎへ" : "10秒確認カード");
    document.getElementById("briefing-title").textContent = stepInfo.title;

    if (descEl) { descEl.textContent = ""; descEl.hidden = true; }
    if (rulesEl) { rulesEl.innerHTML = ""; rulesEl.hidden = true; }

    document.getElementById("briefing-svg-wrap").innerHTML =
      global.UnitExplainer.renderStepUpBridgeHtml(stepNum, stepUpRun.tierId);

    document.getElementById("btn-briefing-start").textContent =
      stepUpRun.tierId === "basic"
        ? "図解ヒントを見ながら Step " + stepNum + "（全5問）へ"
        : "Step " + stepNum + "（全5問）をスタート";

    briefingAction = function () {
      const q = global.StepUpData.generateQuestion(stepUpRun.tierId, stepUpRun.stepNum, stepUpRun.slotIndex, null);
      openInputWorkspace("stepup", q);
    };

    showScreen("screen-briefing");
  }

  function renderBasicAlwaysHintBox(stepNum) {
    const hintBox = document.getElementById("input-hint-box");
    if (!hintBox || !global.UnitExplainer) return;

    const svgHtml = global.UnitExplainer.renderStepUpAlwaysHintHtml(stepNum);
    hintBox.hidden = false;
    hintBox.innerHTML =
      '<div class="always-hint-head">' +
      '<span class="always-hint-title">初級編・常時ヒント（図を見ながら解こう！）</span>' +
      '<button type="button" id="btn-toggle-always-hint" class="always-hint-toggle">' +
      (basicAlwaysHintCollapsed ? "図をひらく" : "図をかくす") + "</button>" +
      "</div>" +
      '<div id="always-hint-body" class="always-hint-body"' + (basicAlwaysHintCollapsed ? " hidden" : "") + ">" +
      svgHtml +
      "</div>";

    const tgl = document.getElementById("btn-toggle-always-hint");
    if (tgl) {
      tgl.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        basicAlwaysHintCollapsed = !basicAlwaysHintCollapsed;
        const body = document.getElementById("always-hint-body");
        if (body) body.hidden = basicAlwaysHintCollapsed;
        tgl.textContent = basicAlwaysHintCollapsed ? "図をひらく" : "図をかくす";
      };
    }
  }

  function advanceStepUpAfterCorrect(clearedQuestion, userAnswerText) {
    stepUpRun.records.push({
      questionIndex: stepUpRun.records.length,
      question: clearedQuestion,
      isCorrect: true,
      userAnswerText: userAnswerText,
      correctAnswerText: clearedQuestion.correctDisplay
    });

    stepUpRun.slotIndex += 1;

    if (stepUpRun.slotIndex >= global.StepUpData.QUESTIONS_PER_STEP) {
      const clearedStepNum = stepUpRun.stepNum;
      global.UnitStore.markStepUpStepCleared(stepUpRun.tierId, clearedStepNum);
      const mailRes = notifyLessonMailEvent({
        type: "stepup",
        tierId: stepUpRun.tierId,
        stepNum: clearedStepNum
      });
      if (global.TroccoAudio) global.TroccoAudio.playUnlock();

      if (stepUpRun.stepNum < 4) {
        stepUpRun.stepNum += 1;
        stepUpRun.slotIndex = 0;
        global.UnitStore.saveStepUpPosition(stepUpRun.tierId, stepUpRun.stepNum, 0);
        inputSessionActive = false;
        showStepUpBridgeCard(stepUpRun.stepNum, "next");
      } else {
        inputSessionActive = false;
        const reward = global.UnitStore.recordStepUpCourseClear(stepUpRun.tierId);
        if (mailRes && mailRes.taskCompleted && mailRes.message) {
          reward.notes.push(mailRes.message);
          reward.coinsGained += mailRes.bonusCoins || 0;
        }
        const total = stepUpRun.records.length;
        activeSession = {
          mode: "stepup",
          tierId: stepUpRun.tierId,
          subtitle: "ステップアップクラス：" + stepUpRun.tierName,
          totalCount: total,
          correctCount: total,
          maxCombo: total,
          retryCount: stepUpRun.retryCount,
          records: stepUpRun.records,
          fellOut: false
        };
        if (global.TroccoAudio) global.TroccoAudio.playClearFanfare();
        updateTopbarUI();
        showScreen("screen-result");
        global.UnitExplainer.renderResultScreen(activeSession, {
          scorePct: 100,
          coinsGained: reward.coinsGained,
          stampsGained: reward.stampsGained,
          newlyUnlockedLabel: stepUpRun.tierName + "（Step 1〜4）完全修了！",
          notes: reward.notes
        }, {
          onGoNext: function (nextMode, nextTierId) {
            if (nextMode === "stepup") startStepUpCourse(nextTierId, 1, false);
          }
        });
        bindResultShareButton();
      }
      return;
    }

    global.UnitStore.saveStepUpPosition(stepUpRun.tierId, stepUpRun.stepNum, stepUpRun.slotIndex);
    const nextQ = global.StepUpData.generateQuestion(stepUpRun.tierId, stepUpRun.stepNum, stepUpRun.slotIndex, null);
    presentInputQuestion(nextQ);
  }

  /* ----------------------------------------------------------------------
     トロッコ用・出発前確認ボード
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
      const descEl = document.getElementById("briefing-desc");
      const rulesEl = document.getElementById("briefing-rules-list");

      document.getElementById("briefing-badge").textContent = "出発前の確認ボード";
      document.getElementById("briefing-title").textContent = lv.name;
      if (descEl) { descEl.textContent = "下の計算表を確認して出発しよう。"; descEl.hidden = false; }
      document.getElementById("briefing-svg-wrap").innerHTML = global.UnitExplainer.renderBriefingTableHtml(levelId);
      if (rulesEl) {
        rulesEl.hidden = false;
        rulesEl.innerHTML = lv.briefingRules
          .map(function (r) { return "<li>" + global.GlossaryHelper.renderRuby(r) + "</li>"; })
          .join("");
      }
      document.getElementById("btn-briefing-start").textContent = "わかった！出発する";

      briefingAction = function () {
        global.UnitStore.markBriefingSeen(levelId);
        startTroccoSession(mode, levelId);
      };
      showScreen("screen-briefing");
      return;
    }

    startTroccoSession(mode, levelId);
  }

  /* ----------------------------------------------------------------------
     2択トロッコ画面の進行制御（後方TPS視点で改造トロッコを表示）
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
      global.TroccoScene3D.applyCustomization(m.garage.equipped);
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
    document.getElementById("hud-combo").textContent = "連続：" + activeSession.combo;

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
    document.getElementById("btn-trocco-commit").hidden = totalTime > 0;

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

/* js/main.js 内の commitTroccoChoice を以下に差し替え */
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
      if (global.TroccoScene3D) {
        global.TroccoScene3D.triggerSparkBurst(selectedSide);
        /* 3コンボ・5コンボ・8コンボ達成で前方回り込みカメラ演出 */
        if (evalRes.combo === 3 || evalRes.combo === 5 || evalRes.combo === 8) {
          global.TroccoScene3D.triggerFrontShowcase(2.6);
        }
      }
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
          ? "残りライフ：" + evalRes.livesLeft + "（次は落下アウト！）"
          : "ポイント：" + (evalRes.record.question.hintShort || "仮設迂回レールを通過中"));

      global.setTimeout(function () {
        flash.hidden = true;
        banner.hidden = true;
        if (global.TroccoAudio) global.TroccoAudio.setDetourRattle(false);
        if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("running");
        if (evalRes.isCompleted) finishSession();
        else presentTroccoQuestion(evalRes.nextQuestion);
      }, 1650);
    } else {
      if (global.TroccoAudio) global.TroccoAudio.playFall();
      if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("falling");
      flash.hidden = false;
      global.setTimeout(function () {
        flash.hidden = true;
        finishSession();
      }, 1550);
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
     自力入力ワーク画面（ステップアップ・実力テスト・やり直しBOX・最難関）
     ---------------------------------------------------------------------- */
  function startBalanceTest(overrideOpts) {
    if (global.TroccoAudio) { global.TroccoAudio.unlock(); global.TroccoAudio.playClick(); }
    const count = (overrideOpts && overrideOpts.count) || Number(document.getElementById("test-count-select").value) || 10;
    const domain = (overrideOpts && overrideOpts.domain) || document.getElementById("test-domain-select").value || "auto";
    const diff = (overrideOpts && overrideOpts.difficulty) || document.getElementById("test-diff-select").value || "standard";
    const m = global.UnitStore.getActiveMember();

    lastLaunchAction = function () {
      startBalanceTest({ count: count, domain: domain, difficulty: diff });
    };
    activeSession = global.UnitQuiz.createBalanceTestSession({ count: count, domain: domain, difficulty: diff }, m);
    activeSession.testDomain = domain;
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
    inputAwaitingAction = false;

    const fieldCount = q.inputType === "compound" ? q.fields.length : 1;
    inputState = { slots: new Array(fieldCount).fill(""), unit: "" };
    focusedSlotIndex = 0;

    const dockEl = document.getElementById("input-dock");
    if (dockEl) dockEl.hidden = false;

    const modeBadge = document.getElementById("input-mode-badge");
    const progBadge = document.getElementById("input-progress-badge");
    const extraEl = document.getElementById("input-status-extra");
    const chTools = document.getElementById("input-challenge-tools");
    const chHintBtn = document.getElementById("btn-challenge-hint");
    const hintBox = document.getElementById("input-hint-box");
    const fbBox = document.getElementById("input-inline-feedback");

    if (hintBox) { hintBox.hidden = true; hintBox.innerHTML = ""; }
    if (fbBox) { fbBox.hidden = true; fbBox.innerHTML = ""; fbBox.className = "input-inline-feedback"; }

    if (inputMode === "stepup" && stepUpRun) {
      chTools.hidden = true;
      const tierDef = global.StepUpData.getTierById(stepUpRun.tierId);
      modeBadge.textContent = "ステップアップ・" + tierDef.shortName;
      progBadge.textContent = "Step " + stepUpRun.stepNum + "（" + (stepUpRun.slotIndex + 1) + "/5）";
      extraEl.textContent = q.isSimilarRetry ? "類題チャレンジ中" : "";

      if (stepUpRun.tierId === "basic") {
        renderBasicAlwaysHintBox(stepUpRun.stepNum);
      }
    } else if (inputMode === "challenge") {
      modeBadge.textContent = "最難関ステージ";
      const cat = global.UnitData.getChallengeCategoryById(q.challengeCategory);
      progBadge.textContent = cat ? cat.name : "ランダム難問";
      extraEl.textContent = "";
      chTools.hidden = false;
      if (chHintBtn) {
        chHintBtn.disabled = false;
        chHintBtn.textContent = "ヒント（0/3）";
      }
    } else {
      chTools.hidden = true;
      modeBadge.textContent =
        inputMode === "balance_test" ? "バランス実力テスト" :
        inputMode === "retry_box" ? "やり直しBOX" : "間違いやり直し";
      progBadge.textContent = "第" + (activeSession.currentIndex + 1) + "問 ／ 全" + activeSession.totalCount + "問";
      extraEl.textContent = "";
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
    if (!inputSessionActive || !currentInputQuestion || inputAwaitingAction) return;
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
      hintBtn.textContent = "ヒント（" + challengeHintStep + "/" + hints.length + "）";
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

    if (inputMode === "stepup" && stepUpRun) {
      const check = global.UnitQuiz.checkInputValues(q, inputState);
      if (check.isCorrect) {
        if (global.TroccoAudio) global.TroccoAudio.playCorrect(stepUpRun.slotIndex + 1);
        global.UnitStore.recordQuestionAnswer(q, true, "stepup");
        updateTopbarUI();
        showToast(q.isSimilarRetry ? "類題クリア！しっかり理解できたね！" : "正解！");
        advanceStepUpAfterCorrect(q, check.userAnswerText);
      } else {
        stepUpRun.retryCount += 1;
        inputAwaitingAction = true;
        if (global.TroccoAudio) global.TroccoAudio.playWrong();
        const dockEl = document.getElementById("input-dock");
        if (dockEl) dockEl.hidden = true;

        const hintBox = document.getElementById("input-hint-box");
        if (hintBox) hintBox.hidden = true;

        const fbBox = document.getElementById("input-inline-feedback");
        fbBox.hidden = false;
        fbBox.className = "input-inline-feedback is-ng";
        fbBox.innerHTML =
          "<strong>おしい！解き方を読んでから、数字だけ変えた「類題」に挑戦しよう</strong>" +
          global.UnitExplainer.renderExplainCardHtml({
            questionIndex: stepUpRun.slotIndex,
            question: q,
            isCorrect: false,
            userAnswerText: check.userAnswerText,
            userNumericVal: check.numericVal,
            correctAnswerText: q.correctDisplay
          }) +
          '<button type="button" id="btn-stepup-retry-similar" class="primary-launch-btn">解説を閉じて類題にチャレンジ</button>';

        document.getElementById("btn-stepup-retry-similar").onclick = function () {
          if (global.TroccoAudio) global.TroccoAudio.playClick();
          const similarQ = global.StepUpData.generateSimilarQuestion(q);
          presentInputQuestion(similarQ);
        };
      }
      return;
    }

    if (inputMode === "challenge") {
      const check = global.UnitQuiz.checkInputValues(q, inputState);
      const usedHint = challengeHintStep > 0;
      const fbBox = document.getElementById("input-inline-feedback");

      if (check.isCorrect) {
        inputAwaitingAction = true;
        document.getElementById("input-dock").hidden = true;
        if (global.TroccoAudio) global.TroccoAudio.playCorrect(3);
        const recInfo = global.UnitStore.recordChallengeResult(q.challengeCategory, true, usedHint);
        const mailRes = notifyLessonMailEvent({ type: "challenge" });
        if (mailRes && mailRes.taskCompleted && mailRes.message) {
          recInfo.notes.push(mailRes.message);
        }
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
          showToast("おしい！ヒントを見て、もう1回考えてみよう。");
        } else {
          inputAwaitingAction = true;
          document.getElementById("input-dock").hidden = true;
          global.UnitStore.recordChallengeResult(q.challengeCategory, false, true);
          notifyLessonMailEvent({ type: "challenge" });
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
        showToast("図を見て、もう1回入力してみよう！");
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
  function bindResultShareButton() {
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

    /* 今日のレッスン便の該当メニューを自動完了チェック */
    let mailRes = null;
    if (activeSession.mode === "basic" || activeSession.mode === "trocco") {
      mailRes = notifyLessonMailEvent({ type: activeSession.mode, levelId: activeSession.levelId });
    } else if (activeSession.mode === "balance_test") {
      mailRes = notifyLessonMailEvent({ type: "balance_test", domain: activeSession.testDomain || "auto" });
    } else if (activeSession.mode === "retry_box") {
      mailRes = notifyLessonMailEvent({ type: "retry_box" });
    }

    if (mailRes && mailRes.taskCompleted) {
      finishInfo.coinsGained += mailRes.bonusCoins || 0;
      if (mailRes.message) finishInfo.notes.push(mailRes.message);
    }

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
        onGoNext: function (nextMode, nextId) {
          if (nextMode === "stepup") startStepUpCourse(nextId, 1, false);
          else launchLevelWithBriefing(nextMode, nextId, false);
        }
      });
    }
    bindResultShareButton();
  }

  /* ----------------------------------------------------------------------
     3Dトロッコ改造スタジオ・図鑑・設定・保護者管理・モーダル
     ---------------------------------------------------------------------- */
  function openGarageScreen() {
    showScreen("screen-garage");
    const m = global.UnitStore.getActiveMember();
    global.UnitGarage.openStudio(m, {
      onSaved: function () {
        applyProfileSettings();
      },
      onExit: function () {
        showScreen("screen-home");
        renderHomeScreen();
      },
      onNotify: showToast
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
    const gSel = document.getElementById("settings-grade-select");
    const tgSel = document.getElementById("settings-target-grade-select");
    if (gSel) gSel.value = String(m.grade || 3);
    if (tgSel) tgSel.value = String(m.targetGrade || m.grade || 3);
    document.getElementById("settings-rename-input").value = m.name;
    document.getElementById("settings-ruby-select").value = m.settings.rubyMode || "hard";
    document.getElementById("settings-quality-select").value = m.settings.quality || "medium";
    document.getElementById("settings-gyro-checkbox").checked = Boolean(m.settings.gyroEnabled);
    document.getElementById("btn-delete-member").disabled = st.members.length <= 1;
  }

  function handleGradeChange(newGrade, newTargetGrade, source) {
    const m = global.UnitStore.getActiveMember();
    let nextG = newGrade != null ? Number(newGrade) : m.grade;
    let nextTG = newTargetGrade != null ? Number(newTargetGrade) : m.targetGrade;

    /* 「いまの学年」を上げた際、挑戦上限がそれより下なら自動で合わせる */
    if (source === "grade" && nextTG < nextG) {
      nextTG = nextG;
    }

    const res = global.UnitStore.updateGradeSettings(nextG, nextTG);
    updateTopbarUI();
    renderHomeScreen();

    const sGrade = document.getElementById("settings-grade-select");
    const sTarget = document.getElementById("settings-target-grade-select");
    if (sGrade) sGrade.value = String(res.grade);
    if (sTarget) sTarget.value = String(res.targetGrade);

    showToast("出題範囲を「" + res.label + "」に更新し、今日のレッスン便を作り直しました。");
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
      showScreen("screen-home");
      switchHomeTab("mypage");
      renderHomeScreen();
    };
    const mailBtnTop = document.getElementById("btn-topbar-mail");
    if (mailBtnTop) mailBtnTop.onclick = openLessonMailModal;
    const mailBtnHome = document.getElementById("btn-home-lesson-mail");
    if (mailBtnHome) mailBtnHome.onclick = openLessonMailModal;
    const closeMailBtn = document.getElementById("btn-close-mail");
    if (closeMailBtn) {
      closeMailBtn.onclick = function () {
        document.getElementById("modal-lesson-mail").hidden = true;
      };
    }

    /* 学年＆挑戦上限セレクト（ホームクイックバー＆設定画面） */
    const homeGradeSel = document.getElementById("home-grade-select");
    if (homeGradeSel) {
      homeGradeSel.onchange = function (ev) {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        handleGradeChange(ev.target.value, null, "grade");
      };
    }
    const homeTargetSel = document.getElementById("home-target-grade-select");
    if (homeTargetSel) {
      homeTargetSel.onchange = function (ev) {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        handleGradeChange(null, ev.target.value, "target");
      };
    }
    const setGradeSel = document.getElementById("settings-grade-select");
    if (setGradeSel) {
      setGradeSel.onchange = function (ev) {
        handleGradeChange(ev.target.value, null, "grade");
      };
    }
    const setTargetSel = document.getElementById("settings-target-grade-select");
    if (setTargetSel) {
      setTargetSel.onchange = function (ev) {
        handleGradeChange(null, ev.target.value, "target");
      };
    }

    document.getElementById("btn-topbar-table").onclick = function () {
      openEncyclopediaScreen("table");
    };
    document.getElementById("btn-topbar-ruby").onclick = cycleRubyMode;
    document.getElementById("btn-result-ruby").onclick = cycleRubyMode;
    document.getElementById("btn-topbar-mute").onclick = function () {
      const next = !global.UnitStore.getStore().muted;
      global.UnitStore.setMuted(next);
      applyProfileSettings();
      showToast(next ? "音声を消音にしました。" : "音声をオンにしました。");
    };

    document.querySelectorAll(".bnav-btn[data-home-tab]").forEach(function (btn) {
      btn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        switchHomeTab(btn.getAttribute("data-home-tab"));
      };
    });

    const stepPills = document.getElementById("stepup-tier-pills");
    if (stepPills) {
      stepPills.onclick = function (ev) {
        const btn = ev.target.closest("[data-stepup-view]");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        stepupFilterTier = btn.getAttribute("data-stepup-view") || "all";
        stepPills.querySelectorAll(".subtab-pill").forEach(function (p) {
          p.classList.toggle("is-active", p === btn);
        });
        renderStepUpCards(global.UnitStore.getActiveMember());
      };
    }

    const troccoPills = document.getElementById("trocco-sub-pills");
    if (troccoPills) {
      troccoPills.onclick = function (ev) {
        const btn = ev.target.closest("[data-trocco-view]");
        if (!btn) return;
        troccoSubView = btn.getAttribute("data-trocco-view") || "levels";
        troccoPills.querySelectorAll(".subtab-pill").forEach(function (p) {
          p.classList.toggle("is-active", p === btn);
        });
        document.getElementById("trocco-view-levels").hidden = troccoSubView !== "levels";
        document.getElementById("trocco-view-map").hidden = troccoSubView !== "map";
      };
    }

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

    document.getElementById("btn-start-balance-test").onclick = function () { startBalanceTest(null); };
    document.getElementById("btn-start-retry-box").onclick = startRetryBox;
    document.getElementById("btn-start-challenge").onclick = function () {
      startChallengeStage(document.getElementById("challenge-cat-select").value || "random");
    };

    document.getElementById("btn-briefing-back").onclick = function () {
      briefingAction = null;
      showScreen("screen-home");
      renderHomeScreen();
    };
    document.getElementById("btn-briefing-start").onclick = function () {
      if (typeof briefingAction === "function") {
        const fn = briefingAction;
        briefingAction = null;
        fn();
      }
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
      if (inputMode === "stepup" && stepUpRun) {
        global.UnitStore.saveStepUpPosition(stepUpRun.tierId, stepUpRun.stepNum, stepUpRun.slotIndex);
        showToast("Step " + stepUpRun.stepNum + " の途中を保存しました。");
      }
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
      if (inputSessionActive && !inputAwaitingAction) {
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

    document.getElementById("btn-add-member").onclick = function () {
      const inp = document.getElementById("settings-new-member-input");
      const gradeSel = document.getElementById("settings-new-member-grade");
      const gVal = gradeSel ? Number(gradeSel.value) : 3;
      const m = global.UnitStore.addMember(inp.value, gVal);
      if (!m) { showToast("名前を入力してください。"); return; }
      inp.value = "";
      applyProfileSettings();
      openSettingsScreen();
      showToast("「" + m.name + "（小" + m.grade + "）」を追加しました。");
    };
    document.getElementById("btn-rename-member").onclick = function () {
      const inp = document.getElementById("settings-rename-input");
      if (!global.UnitStore.renameActiveMember(inp.value)) return;
      updateTopbarUI();
      showToast("名前を変更しました。");
    };
    document.getElementById("btn-delete-member").onclick = function () {
      const st = global.UnitStore.getStore();
      if (st.members.length <= 1) {
        showToast("メンバーが1人だけのため削除できません。");
        return;
      }
      const targetMember = global.UnitStore.getActiveMember();
      const targetName = targetMember ? targetMember.name : "メンバー";
      openPinModal("「" + targetName + "」を削除（保護者パス）", function () {
        if (!global.UnitStore.deleteActiveMember()) return;
        applyProfileSettings();
        openSettingsScreen();
        showToast("「" + targetName + "」を削除しました。");
      });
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
