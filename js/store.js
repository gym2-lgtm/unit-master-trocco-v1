/* ==========================================================================
   js/store.js
   トロッコアドベンチャー：単位マスター
   複数プロフィール・進捗ロック・ステップアップ途中セーブ・
   3D改造スタジオ（仮装着＆一括購入）・学習スタンプ・保護者管理（1192296）
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "unit_master_trocco_save_v1";
  const PARENT_PIN = "1192296";

  /* 3Dトロッコ改造スタジオ カタログ */
  const STUDIO_CATALOG = {
    tone: [
      { id: "one", name: "ONE TONE（単色）", price: 0, desc: "車体全体を1色でシンプルに塗装" },
      { id: "two", name: "TWO TONE（ツートン）", price: 100, desc: "車体の上下を2色で塗り分け" }
    ],
    finish: [
      { id: "matte", name: "マット", price: 0, desc: "落ち着いたツヤ消し塗装" },
      { id: "gloss", name: "ツヤあり", price: 60, desc: "光を反射するピカピカ塗装" },
      { id: "metallic", name: "メタリック", price: 120, desc: "金属の輝きが際立つ高級塗装" }
    ],
    colors: [
      { id: "red", name: "レッド", hex: "#c62828", price: 0 },
      { id: "slate", name: "スレート", hex: "#546e7a", price: 0 },
      { id: "ivory", name: "アイボリー", hex: "#ece7d8", price: 0 },
      { id: "blue", name: "ブルー", hex: "#1565c0", price: 80 },
      { id: "emerald", name: "グリーン", hex: "#047857", price: 80 },
      { id: "yellow", name: "イエロー", hex: "#eab308", price: 100 },
      { id: "black", name: "ブラック", hex: "#1e293b", price: 120 },
      { id: "orange", name: "オレンジ", hex: "#ea580c", price: 100 },
      { id: "purple", name: "パープル", hex: "#6d28d9", price: 120 },
      { id: "sky", name: "スカイ", hex: "#0284c7", price: 100 },
      { id: "gold", name: "ゴールド", hex: "#d4af37", price: 220 },
      { id: "rainbow", name: "レインボー", hex: "linear-gradient(135deg,#ef4444,#eab308,#22c55e,#3b82f6,#a855f7)", price: 350 }
    ],
    wheel: [
      { id: "steel", name: "標準スチール車輪", price: 0, desc: "鉱山トロッコの定番鉄車輪" },
      { id: "gold_spoke", name: "ゴールドスポーク", price: 120, desc: "金色のスポークが回転して映える" },
      { id: "offroad", name: "極太オフロード", price: 160, desc: "迫力のワイド車輪＆強化ハブ" },
      { id: "neon_rim", name: "発光ネオンリム", price: 220, desc: "暗闇の洞窟で青白く光るリム" }
    ],
    front: [
      { id: "single", name: "標準1灯ライト", price: 0, desc: "クラシカルな丸目シングルライト" },
      { id: "twin_rally", name: "2連丸目ラリーライト", price: 100, desc: "冒険感あふれるツインヘッドライト" },
      { id: "led_bar", name: "横長LEDライトバー", price: 150, desc: "白く明るく照らす最新ワイドバー" },
      { id: "cowcatcher", name: "鉄骨バンパー＆排障器", price: 200, desc: "機関車風の重厚なフロントガード" }
    ],
    back: [
      { id: "none", name: "標準リア", price: 0, desc: "すっきりシンプルな標準後部" },
      { id: "wing", name: "レーシング・リアウイング", price: 180, desc: "高速走行で映える大型スポイラー" },
      { id: "muffler", name: "ツイン・ジェットマフラー", price: 200, desc: "迫力の2本出しリアマフラー" },
      { id: "carrier", name: "ルーフキャリア＆宝箱", price: 220, desc: "荷台ラックに冒険ギアを搭載" },
      { id: "full_aero", name: "フルカスタム（ウイング＋マフラー）", price: 320, desc: "ウイングと2本出しマフラーの最強仕様" }
    ]
  };

  let store = null;

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function createDailyState(dateKey, boxCountNow) {
    return {
      date: dateKey,
      stampsEarnedToday: 0,
      missionStampsToday: 0,
      testBonusClaimed: false,
      boxClearClaimed: false,
      boxPeakCount: boxCountNow || 0,
      missions: [
        {
          id: "m_play_basic_or_trocco",
          title: "ステップアップまたはトロッコを1回プレイしよう",
          target: 1,
          progress: 0,
          rewardCoins: 25,
          done: false
        },
        {
          id: "m_weak_correct_3",
          title: "自力入力（ステップ・テスト・BOX）で3問正解しよう",
          target: 3,
          progress: 0,
          rewardCoins: 25,
          done: false
        },
        {
          id: "m_challenge_try_1",
          title: "最難関ステージに1問チャレンジしよう",
          target: 1,
          progress: 0,
          rewardCoins: 25,
          done: false
        }
      ]
    };
  }

  function createDefaultStepUpTier() {
    return {
      currentStep: 1,
      currentIndexInStep: 0,
      completedSteps: [false, false, false, false],
      cleared: false,
      coinAwarded: false,
      clearCount: 0
    };
  }

  function createDefaultStepUp() {
    return {
      basic: createDefaultStepUpTier(),
      standard: createDefaultStepUpTier(),
      advanced: createDefaultStepUpTier()
    };
  }

  function getDefaultStudioConfig() {
    return {
      tone: "one",
      mainColor: "red",
      subColor: "ivory",
      finish: "matte",
      wheel: "steel",
      front: "single",
      back: "none",
      number: "01"
    };
  }

  function createDefaultStudioOwned() {
    return {
      tone: ["one"],
      finish: ["matte"],
      colors: ["red", "slate", "ivory"],
      wheel: ["steel"],
      front: ["single"],
      back: ["none"]
    };
  }

  function createMember(id, name) {
    const levels = {};
    for (let lv = 1; lv <= 6; lv++) {
      levels[String(lv)] = {
        basicBestScore: 0,
        basicCleared: false,
        troccoBestScore: 0,
        troccoCleared: false,
        basicCoinAwarded: false,
        troccoCoinAwarded: false,
        briefingSeen: false
      };
    }
    return {
      id: id,
      name: name,
      coins: 0,
      stamps: 0,
      totalStampsEarned: 0,
      levels: levels,
      stepup: createDefaultStepUp(),
      parentOverrides: { "1": false, "2": false, "3": false, "4": false, "5": false, "6": false },
      patternStats: {},
      challengeStats: {},
      retryBox: [],
      garage: {
        owned: createDefaultStudioOwned(),
        equipped: getDefaultStudioConfig()
      },
      tickets: [],
      redeemedHistory: [],
      daily: createDailyState(getTodayKey(), 0),
      settings: {
        rubyMode: "hard",
        gyroEnabled: false,
        quality: "medium"
      }
    };
  }

  function createDefaultStore() {
    const m1 = createMember("member_1", "プレイヤー1");
    return {
      version: 2,
      activeMemberId: m1.id,
      muted: false,
      members: [m1]
    };
  }

  function uniqueList(arr) {
    const out = [];
    (arr || []).forEach(function (v) {
      if (v && out.indexOf(v) === -1) out.push(v);
    });
    return out;
  }

  function normalizeGarage(rawGarage) {
    const owned = createDefaultStudioOwned();
    const equipped = getDefaultStudioConfig();

    if (rawGarage && rawGarage.owned) {
      ["tone", "finish", "colors", "wheel", "front", "back"].forEach(function (k) {
        if (Array.isArray(rawGarage.owned[k])) {
          owned[k] = uniqueList(owned[k].concat(rawGarage.owned[k]));
        }
      });
    }

    /* 旧バージョン（ownedBodies / equipped.body）からの自動引き継ぎ */
    if (rawGarage && Array.isArray(rawGarage.ownedBodies)) {
      owned.colors = uniqueList(owned.colors.concat(rawGarage.ownedBodies));
    }
    if (rawGarage && rawGarage.equipped) {
      const eq = rawGarage.equipped;
      if (eq.body && !eq.mainColor) equipped.mainColor = eq.body;
      if (eq.tone) equipped.tone = eq.tone;
      if (eq.mainColor) equipped.mainColor = eq.mainColor;
      if (eq.subColor) equipped.subColor = eq.subColor;
      if (eq.finish) equipped.finish = eq.finish;
      if (eq.wheel) equipped.wheel = eq.wheel;
      if (eq.front) equipped.front = eq.front;
      if (eq.back) equipped.back = eq.back;
      if (typeof eq.number === "string") equipped.number = eq.number.slice(0, 3);
    }

    return { owned: owned, equipped: equipped };
  }

  function normalizeMember(raw, idx) {
    const base = createMember(raw.id || "member_" + idx, raw.name || "プレイヤー" + (idx + 1));
    const merged = Object.assign({}, base, raw);
    merged.levels = Object.assign({}, base.levels, raw.levels || {});
    for (let lv = 1; lv <= 6; lv++) {
      const key = String(lv);
      merged.levels[key] = Object.assign({}, base.levels[key], merged.levels[key] || {});
    }
    merged.stepup = createDefaultStepUp();
    ["basic", "standard", "advanced"].forEach(function (tid) {
      if (raw.stepup && raw.stepup[tid]) {
        merged.stepup[tid] = Object.assign({}, createDefaultStepUpTier(), raw.stepup[tid]);
        if (!Array.isArray(merged.stepup[tid].completedSteps) || merged.stepup[tid].completedSteps.length !== 4) {
          merged.stepup[tid].completedSteps = [false, false, false, false];
        }
      }
    });
    merged.parentOverrides = Object.assign({}, base.parentOverrides, raw.parentOverrides || {});
    merged.patternStats = raw.patternStats && typeof raw.patternStats === "object" ? raw.patternStats : {};
    merged.challengeStats = raw.challengeStats && typeof raw.challengeStats === "object" ? raw.challengeStats : {};
    merged.retryBox = Array.isArray(raw.retryBox) ? raw.retryBox : [];
    merged.garage = normalizeGarage(raw.garage);
    merged.tickets = Array.isArray(raw.tickets) ? raw.tickets : [];
    merged.redeemedHistory = Array.isArray(raw.redeemedHistory) ? raw.redeemedHistory : [];
    merged.settings = Object.assign({}, base.settings, raw.settings || {});
    ensureDailyForMember(merged);
    return merged;
  }

  function ensureDailyForMember(member) {
    const today = getTodayKey();
    if (!member.daily || member.daily.date !== today) {
      member.daily = createDailyState(today, (member.retryBox || []).length);
    } else {
      const curBox = (member.retryBox || []).length;
      if (curBox > (member.daily.boxPeakCount || 0)) {
        member.daily.boxPeakCount = curBox;
      }
    }
  }

  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        store = createDefaultStore();
        save();
        return store;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members) || parsed.members.length === 0) {
        store = createDefaultStore();
        save();
        return store;
      }
      parsed.members = parsed.members.map(normalizeMember);
      if (!parsed.members.some(function (m) { return m.id === parsed.activeMemberId; })) {
        parsed.activeMemberId = parsed.members[0].id;
      }
      store = parsed;
    } catch (e) {
      store = createDefaultStore();
    }
    save();
    return store;
  }

  function save() {
    if (!store) return;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      /* 容量制限等は無視 */
    }
  }

  function getStore() {
    if (!store) load();
    return store;
  }

  function getActiveMember() {
    const st = getStore();
    const found = st.members.find(function (m) { return m.id === st.activeMemberId; }) || st.members[0];
    ensureDailyForMember(found);
    return found;
  }

  function setActiveMember(id) {
    const st = getStore();
    if (st.members.some(function (m) { return m.id === id; })) {
      st.activeMemberId = id;
      save();
      return true;
    }
    return false;
  }

  function addMember(name) {
    const clean = String(name || "").trim().slice(0, 12);
    if (!clean) return null;
    const st = getStore();
    const m = createMember("member_" + Date.now(), clean);
    st.members.push(m);
    st.activeMemberId = m.id;
    save();
    return m;
  }

  function renameActiveMember(name) {
    const clean = String(name || "").trim().slice(0, 12);
    if (!clean) return false;
    const m = getActiveMember();
    m.name = clean;
    save();
    return true;
  }

  function deleteActiveMember() {
    const st = getStore();
    if (st.members.length <= 1) return false;
    const cur = getActiveMember();
    st.members = st.members.filter(function (m) { return m.id !== cur.id; });
    st.activeMemberId = st.members[0].id;
    save();
    return true;
  }

  function setMuted(val) {
    const st = getStore();
    st.muted = Boolean(val);
    save();
  }

  function updateSettings(patch) {
    const m = getActiveMember();
    Object.assign(m.settings, patch || {});
    save();
  }

  /* ----------------------------------------------------------------------
     3D改造スタジオ：仮装着（ドラフト）の未購入コイン計算＆一括購入保存
     ---------------------------------------------------------------------- */
  function findCatalogItem(catKey, itemId) {
    const list = STUDIO_CATALOG[catKey] || [];
    return list.find(function (x) { return x.id === itemId; }) || null;
  }

  function calcStudioDraftCost(draft, member) {
    const m = member || getActiveMember();
    const owned = m.garage.owned;
    const toBuy = [];
    const seen = {};

    function checkItem(catKey, itemId) {
      if (!itemId) return;
      const key = catKey + ":" + itemId;
      if (seen[key]) return;
      seen[key] = true;
      const ownList = owned[catKey] || [];
      if (ownList.indexOf(itemId) !== -1) return;
      const item = findCatalogItem(catKey, itemId);
      if (item && item.price > 0) {
        toBuy.push({ catKey: catKey, id: item.id, name: item.name, price: item.price });
      }
    }

    checkItem("tone", draft.tone);
    checkItem("finish", draft.finish);
    checkItem("colors", draft.mainColor);
    if (draft.tone === "two") {
      checkItem("colors", draft.subColor);
    }
    checkItem("wheel", draft.wheel);
    checkItem("front", draft.front);
    checkItem("back", draft.back);

    const totalCost = toBuy.reduce(function (sum, it) { return sum + it.price; }, 0);
    return {
      totalCost: totalCost,
      items: toBuy,
      canAfford: (m.coins || 0) >= totalCost
    };
  }

  function commitStudioDraft(draft) {
    const m = getActiveMember();
    const calc = calcStudioDraftCost(draft, m);
    if (!calc.canAfford) {
      return {
        ok: false,
        message: "コインが " + (calc.totalCost - (m.coins || 0)) + " 足りません。"
      };
    }

    m.coins = (m.coins || 0) - calc.totalCost;
    calc.items.forEach(function (it) {
      if (!Array.isArray(m.garage.owned[it.catKey])) m.garage.owned[it.catKey] = [];
      if (m.garage.owned[it.catKey].indexOf(it.id) === -1) {
        m.garage.owned[it.catKey].push(it.id);
      }
    });

    const cleanNum = String(draft.number == null ? "" : draft.number)
      .replace(/[^0-9A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 3);

    m.garage.equipped = {
      tone: draft.tone || "one",
      mainColor: draft.mainColor || "red",
      subColor: draft.subColor || "ivory",
      finish: draft.finish || "matte",
      wheel: draft.wheel || "steel",
      front: draft.front || "single",
      back: draft.back || "none",
      number: cleanNum
    };

    save();
    return {
      ok: true,
      spent: calc.totalCost,
      message: calc.totalCost > 0
        ? calc.totalCost + "コインで改造パーツを購入し、マイトロッコを保存しました！"
        : "マイトロッコのカスタムを保存しました！"
    };
  }

  /* ----------------------------------------------------------------------
     ステップアップクラス途中セーブ・完走管理
     ---------------------------------------------------------------------- */
  function getStepUpProgress(tierId, member) {
    const m = member || getActiveMember();
    if (!m.stepup) m.stepup = createDefaultStepUp();
    if (!m.stepup[tierId]) m.stepup[tierId] = createDefaultStepUpTier();
    return m.stepup[tierId];
  }

  function saveStepUpPosition(tierId, stepNum, indexInStep) {
    const m = getActiveMember();
    const p = getStepUpProgress(tierId, m);
    p.currentStep = Math.max(1, Math.min(4, Number(stepNum) || 1));
    p.currentIndexInStep = Math.max(0, Math.min(4, Number(indexInStep) || 0));
    save();
  }

  function markStepUpStepCleared(tierId, stepNum) {
    const m = getActiveMember();
    const p = getStepUpProgress(tierId, m);
    const idx = Math.max(0, Math.min(3, (Number(stepNum) || 1) - 1));
    p.completedSteps[idx] = true;
    const mr = progressMission(m, "m_play_basic_or_trocco", 1);
    save();
    return { coinsGained: mr.coins, stampsGained: mr.stamps, missionDone: mr.newlyDone };
  }

  function recordStepUpCourseClear(tierId) {
    const m = getActiveMember();
    const p = getStepUpProgress(tierId, m);
    p.completedSteps = [true, true, true, true];
    p.cleared = true;
    p.clearCount = (p.clearCount || 0) + 1;
    p.currentStep = 1;
    p.currentIndexInStep = 0;

    let coinsGained = 0;
    let stampsGained = 0;
    const notes = [];

    const tierDef = global.StepUpData ? global.StepUpData.getTierById(tierId) : { name: tierId, rewardCoins: 60 };
    if (!p.coinAwarded) {
      p.coinAwarded = true;
      const rw = tierDef.rewardCoins || 60;
      m.coins = (m.coins || 0) + rw;
      coinsGained += rw;
      notes.push("ステップアップ「" + tierDef.name + "」初回完走ボーナス：+" + rw + "コイン");
    }

    const mr = progressMission(m, "m_play_basic_or_trocco", 1);
    coinsGained += mr.coins;
    stampsGained += mr.stamps;
    if (mr.newlyDone) notes.push("今日のミッション達成：+" + mr.coins + "コイン");

    save();
    return { coinsGained: coinsGained, stampsGained: stampsGained, notes: notes };
  }

  function resetStepUpPosition(tierId, startStep) {
    const m = getActiveMember();
    const p = getStepUpProgress(tierId, m);
    p.currentStep = Math.max(1, Math.min(4, Number(startStep) || 1));
    p.currentIndexInStep = 0;
    save();
  }

  /* ----------------------------------------------------------------------
     レベル解放判定・苦手スコア・やり直しBOX・デイリー・保護者管理
     ---------------------------------------------------------------------- */
  function getLevelAccess(member, levelId) {
    const m = member || getActiveMember();
    const id = Number(levelId);
    const key = String(id);
    const prevKey = String(id - 1);
    const cur = m.levels[key];
    const prev = id > 1 ? m.levels[prevKey] : null;
    const overridden = Boolean(m.parentOverrides && m.parentOverrides[key]);

    const basicUnlocked = id === 1 || Boolean(prev && prev.troccoCleared) || overridden;
    const troccoUnlocked = Boolean(cur && cur.basicCleared) || overridden;

    return {
      levelId: id,
      basicUnlocked: basicUnlocked,
      troccoUnlocked: troccoUnlocked,
      overridden: overridden,
      basicCleared: Boolean(cur && cur.basicCleared),
      troccoCleared: Boolean(cur && cur.troccoCleared),
      basicBestScore: cur ? cur.basicBestScore || 0 : 0,
      troccoBestScore: cur ? cur.troccoBestScore || 0 : 0,
      briefingSeen: Boolean(cur && cur.briefingSeen)
    };
  }

  function markBriefingSeen(levelId) {
    const m = getActiveMember();
    const key = String(levelId);
    if (m.levels[key]) {
      m.levels[key].briefingSeen = true;
      save();
    }
  }

  function getPatternStat(member, patternId) {
    if (!member.patternStats[patternId]) {
      member.patternStats[patternId] = {
        attempts: 0,
        correct: 0,
        wrong: 0,
        streak: 0,
        twoChoiceWrongCount: 0,
        coinAwarded: false,
        stamps: { basic: false, trocco: false, input: false }
      };
    }
    return member.patternStats[patternId];
  }

  function addToRetryBox(member, question, sourceMode) {
    if (!question || !question.promptMain) return false;
    const exists = member.retryBox.some(function (item) {
      return item.question && item.question.promptMain === question.promptMain;
    });
    if (exists) return false;

    member.retryBox.unshift({
      boxId: "box_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 9999),
      addedAt: Date.now(),
      sourceMode: sourceMode || "test",
      question: JSON.parse(JSON.stringify(question))
    });
    if (member.retryBox.length > 40) {
      member.retryBox = member.retryBox.slice(0, 40);
    }
    ensureDailyForMember(member);
    if (member.retryBox.length > (member.daily.boxPeakCount || 0)) {
      member.daily.boxPeakCount = member.retryBox.length;
    }
    return true;
  }

  function removeFromRetryBox(boxId) {
    const m = getActiveMember();
    const before = m.retryBox.length;
    m.retryBox = m.retryBox.filter(function (item) { return item.boxId !== boxId; });
    const removed = before !== m.retryBox.length;

    let allClearBonusStamp = 0;
    if (removed && m.retryBox.length === 0) {
      ensureDailyForMember(m);
      if (!m.daily.boxClearClaimed && (m.daily.boxPeakCount || 0) >= 3) {
        const added = awardDailyStamp(m, 1);
        if (added > 0) {
          m.daily.boxClearClaimed = true;
          allClearBonusStamp = added;
        }
      }
    }
    save();
    return { removed: removed, remaining: m.retryBox.length, allClearBonusStamp: allClearBonusStamp };
  }

  function awardDailyStamp(member, count) {
    ensureDailyForMember(member);
    const remain = Math.max(0, 3 - (member.daily.stampsEarnedToday || 0));
    const add = Math.min(remain, count || 1);
    if (add > 0) {
      member.daily.stampsEarnedToday = (member.daily.stampsEarnedToday || 0) + add;
      member.stamps = (member.stamps || 0) + add;
      member.totalStampsEarned = (member.totalStampsEarned || 0) + add;
    }
    return add;
  }

  function progressMission(member, missionId, inc) {
    ensureDailyForMember(member);
    const list = member.daily.missions || [];
    const target = list.find(function (ms) { return ms.id === missionId; });
    if (!target || target.done) return { coins: 0, stamps: 0, newlyDone: false };

    target.progress = Math.min(target.target, (target.progress || 0) + (inc || 1));
    if (target.progress >= target.target) {
      target.done = true;
      member.coins = (member.coins || 0) + target.rewardCoins;
      let stampAdded = 0;
      if ((member.daily.missionStampsToday || 0) < 2) {
        stampAdded = awardDailyStamp(member, 1);
        member.daily.missionStampsToday = (member.daily.missionStampsToday || 0) + stampAdded;
      }
      return { coins: target.rewardCoins, stamps: stampAdded, newlyDone: true, missionTitle: target.title };
    }
    return { coins: 0, stamps: 0, newlyDone: false };
  }

  function recordQuestionAnswer(question, isCorrect, mode) {
    const m = getActiveMember();
    let coinsGained = 0;
    let stampsGained = 0;
    let addedToBox = false;
    const notes = [];

    if (question && question.patternId && !question.isChallenge && !question.isStepUp) {
      const st = getPatternStat(m, question.patternId);
      st.attempts += 1;
      if (isCorrect) {
        st.correct += 1;
        st.streak += 1;
        if (mode === "basic") st.stamps.basic = true;
        if (mode === "trocco") st.stamps.trocco = true;
        if (mode === "balance_test" || mode === "retry_box" || mode === "retry_immediate") {
          st.stamps.input = true;
        }
        if (!st.coinAwarded && (st.stamps.trocco || st.stamps.input || st.streak >= 2)) {
          st.coinAwarded = true;
          m.coins += 10;
          coinsGained += 10;
        }
      } else {
        st.wrong += 1;
        st.streak = 0;
        if (mode === "balance_test") {
          addedToBox = addToRetryBox(m, question, "balance_test");
        } else if (mode === "basic" || mode === "trocco") {
          st.twoChoiceWrongCount = (st.twoChoiceWrongCount || 0) + 1;
          if (st.twoChoiceWrongCount >= 2) {
            st.twoChoiceWrongCount = 0;
            addedToBox = addToRetryBox(m, question, mode);
          }
        }
      }
    }

    if (isCorrect && (mode === "balance_test" || mode === "retry_box" || mode === "retry_immediate" || mode === "stepup")) {
      const mr = progressMission(m, "m_weak_correct_3", 1);
      coinsGained += mr.coins;
      stampsGained += mr.stamps;
      if (mr.newlyDone) notes.push("ミッション達成：「" + mr.missionTitle + "」（+" + mr.coins + "コイン）");
    }

    save();
    return { coinsGained: coinsGained, stampsGained: stampsGained, addedToBox: addedToBox, notes: notes };
  }

  function recordSessionFinish(session) {
    const m = getActiveMember();
    const total = Math.max(1, session.totalCount || 1);
    const correct = session.correctCount || 0;
    const scorePct = Math.round((correct / total) * 100);

    let coinsGained = 0;
    let stampsGained = 0;
    let newlyUnlockedLabel = "";
    const notes = [];

    if (session.mode === "basic" && session.levelId) {
      const lvKey = String(session.levelId);
      const lv = m.levels[lvKey];
      if (scorePct > (lv.basicBestScore || 0)) lv.basicBestScore = scorePct;

      const mr = progressMission(m, "m_play_basic_or_trocco", 1);
      coinsGained += mr.coins;
      stampsGained += mr.stamps;
      if (mr.newlyDone) notes.push("今日のミッション達成：+" + mr.coins + "コイン");

      if (scorePct >= 90) {
        const wasCleared = lv.basicCleared;
        lv.basicCleared = true;
        if (!wasCleared) {
          newlyUnlockedLabel = "Lv." + session.levelId + " トロッコステージがロック解除されました！";
        }
        if (!lv.basicCoinAwarded) {
          lv.basicCoinAwarded = true;
          m.coins += 60;
          coinsGained += 60;
          notes.push("Lv." + session.levelId + " 基礎 初回90点以上ボーナス：+60コイン");
        }
      }
    } else if (session.mode === "trocco" && session.levelId) {
      const lvKey = String(session.levelId);
      const lv = m.levels[lvKey];
      if (scorePct > (lv.troccoBestScore || 0)) lv.troccoBestScore = scorePct;

      const mr = progressMission(m, "m_play_basic_or_trocco", 1);
      coinsGained += mr.coins;
      stampsGained += mr.stamps;
      if (mr.newlyDone) notes.push("今日のミッション達成：+" + mr.coins + "コイン");

      if (!session.fellOut && scorePct >= 90) {
        const wasCleared = lv.troccoCleared;
        lv.troccoCleared = true;
        if (!wasCleared && session.levelId < 6) {
          newlyUnlockedLabel = "Lv." + (session.levelId + 1) + " の基礎ステージがロック解除されました！";
        } else if (!wasCleared && session.levelId === 6) {
          newlyUnlockedLabel = "全6レベルのトロッコ線路が完全開通しました！";
        }
        if (!lv.troccoCoinAwarded) {
          lv.troccoCoinAwarded = true;
          m.coins += 90;
          coinsGained += 90;
          notes.push("Lv." + session.levelId + " トロッコ 初回クリアボーナス：+90コイン");
        }
      }
    } else if (session.mode === "balance_test") {
      if (scorePct >= 80 && !m.daily.testBonusClaimed) {
        const added = awardDailyStamp(m, 1);
        if (added > 0) {
          m.daily.testBonusClaimed = true;
          stampsGained += added;
          notes.push("バランス実力テスト80点以上達成：学習スタンプ +" + added);
        }
      }
    }

    save();
    return {
      scorePct: scorePct,
      coinsGained: coinsGained,
      stampsGained: stampsGained,
      newlyUnlockedLabel: newlyUnlockedLabel,
      notes: notes
    };
  }

  function recordChallengeResult(categoryId, isCorrect, usedHint) {
    const m = getActiveMember();
    let coinsGained = 0;
    let stampsGained = 0;
    const notes = [];

    const mr = progressMission(m, "m_challenge_try_1", 1);
    coinsGained += mr.coins;
    stampsGained += mr.stamps;
    if (mr.newlyDone) notes.push("今日のミッション達成：+" + mr.coins + "コイン");

    if (categoryId) {
      if (!m.challengeStats[categoryId]) {
        m.challengeStats[categoryId] = { noHintClear: 0, hintClear: 0, coinAwarded: false };
      }
      const cs = m.challengeStats[categoryId];
      if (isCorrect) {
        if (!usedHint) {
          cs.noHintClear += 1;
          if (!cs.coinAwarded) {
            cs.coinAwarded = true;
            m.coins += 50;
            coinsGained += 50;
            notes.push("最難関カテゴリ ノーヒント初制覇ボーナス：+50コイン");
          }
        } else {
          cs.hintClear += 1;
        }
      }
    }

    save();
    return { coinsGained: coinsGained, stampsGained: stampsGained, notes: notes };
  }

  function verifyParentPin(pinStr) {
    return String(pinStr || "") === PARENT_PIN;
  }

  function setParentLevelOverride(levelId, enabled) {
    const m = getActiveMember();
    m.parentOverrides[String(levelId)] = Boolean(enabled);
    save();
  }

  function setAllParentOverrides(enabled) {
    const m = getActiveMember();
    for (let lv = 1; lv <= 6; lv++) {
      m.parentOverrides[String(lv)] = Boolean(enabled);
    }
    save();
  }

  function addTicketGoal(title, targetStamps) {
    const m = getActiveMember();
    const clean = String(title || "").trim().slice(0, 24);
    const target = Math.max(3, Math.min(100, Number(targetStamps) || 15));
    if (!clean) return { ok: false, message: "ごほうびの内容を入力してください。" };
    if (m.tickets.length >= 3) {
      return { ok: false, message: "ごほうび目標は最大3件まで登録できます。" };
    }
    m.tickets.push({
      id: "tk_" + Date.now().toString(36),
      title: clean,
      targetStamps: target,
      createdAt: Date.now()
    });
    save();
    return { ok: true, message: "ごほうび目標「" + clean + "」を登録しました。" };
  }

  function deleteTicketGoal(ticketId) {
    const m = getActiveMember();
    m.tickets = m.tickets.filter(function (t) { return t.id !== ticketId; });
    save();
  }

  function redeemTicketGoal(ticketId) {
    const m = getActiveMember();
    const tk = m.tickets.find(function (t) { return t.id === ticketId; });
    if (!tk) return { ok: false, message: "目標が見つかりません。" };
    if ((m.stamps || 0) < tk.targetStamps) {
      return { ok: false, message: "スタンプがまだ足りません。" };
    }
    m.stamps -= tk.targetStamps;
    m.redeemedHistory.unshift({
      title: tk.title,
      targetStamps: tk.targetStamps,
      redeemedAt: getTodayKey()
    });
    if (m.redeemedHistory.length > 30) {
      m.redeemedHistory = m.redeemedHistory.slice(0, 30);
    }
    save();
    return { ok: true, message: "「" + tk.title + "」を引き換えました！" };
  }

  function exportJson() {
    return JSON.stringify(getStore(), null, 2);
  }

  function importJson(text) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.members) || parsed.members.length === 0) {
        return { ok: false, message: "セーブデータの形式が正しくありません。" };
      }
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      load();
      return { ok: true, message: "セーブデータを復元しました。" };
    } catch (e) {
      return { ok: false, message: "JSONの読み込みに失敗しました。" };
    }
  }

  function computeDomainSummary(member) {
    const m = member || getActiveMember();
    const domains = global.UnitData ? global.UnitData.DOMAINS : [];
    const patterns = global.UnitData ? global.UnitData.PATTERNS : [];

    return domains.map(function (dom) {
      const domPatterns = patterns.filter(function (p) { return p.domain === dom.id; });
      let attempts = 0;
      let correct = 0;
      let wrong = 0;
      let mastered = 0;

      domPatterns.forEach(function (p) {
        const st = m.patternStats[p.id];
        if (!st) return;
        attempts += st.attempts || 0;
        correct += st.correct || 0;
        wrong += st.wrong || 0;
        if (st.stamps && (st.stamps.trocco || st.stamps.input)) {
          mastered += 1;
        }
      });

      const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
      return {
        id: dom.id,
        name: dom.name,
        color: dom.color,
        attempts: attempts,
        correct: correct,
        wrong: wrong,
        accuracy: accuracy,
        masteredCount: mastered,
        totalPatterns: domPatterns.length
      };
    });
  }

  load();

  global.UnitStore = {
    STUDIO_CATALOG: STUDIO_CATALOG,
    getStore: getStore,
    getActiveMember: getActiveMember,
    setActiveMember: setActiveMember,
    addMember: addMember,
    renameActiveMember: renameActiveMember,
    deleteActiveMember: deleteActiveMember,
    setMuted: setMuted,
    updateSettings: updateSettings,
    getDefaultStudioConfig: getDefaultStudioConfig,
    calcStudioDraftCost: calcStudioDraftCost,
    commitStudioDraft: commitStudioDraft,
    getStepUpProgress: getStepUpProgress,
    saveStepUpPosition: saveStepUpPosition,
    markStepUpStepCleared: markStepUpStepCleared,
    recordStepUpCourseClear: recordStepUpCourseClear,
    resetStepUpPosition: resetStepUpPosition,
    getLevelAccess: getLevelAccess,
    markBriefingSeen: markBriefingSeen,
    getPatternStat: getPatternStat,
    addToRetryBox: addToRetryBox,
    removeFromRetryBox: removeFromRetryBox,
    recordQuestionAnswer: recordQuestionAnswer,
    recordSessionFinish: recordSessionFinish,
    recordChallengeResult: recordChallengeResult,
    verifyParentPin: verifyParentPin,
    setParentLevelOverride: setParentLevelOverride,
    setAllParentOverrides: setAllParentOverrides,
    addTicketGoal: addTicketGoal,
    deleteTicketGoal: deleteTicketGoal,
    redeemTicketGoal: redeemTicketGoal,
    exportJson: exportJson,
    importJson: importJson,
    computeDomainSummary: computeDomainSummary
  };
})(window);
