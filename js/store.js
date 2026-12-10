/* ==========================================================================
   js/store.js
   トロッコアドベンチャー：単位マスター（v11：24色グラデ＆キラキラ・大増量パーツ・文字ゼッケン）
   - 「いまの学年」と「挑戦する上限」の個別管理＆1学年アップ昇格提案
   - 挑戦上限に応じた「今日のレッスン便」自動生成（入門レクチャー案内含む）
   - 入門レクチャー（全7講）受講済管理・3D改造スタジオ・保護者管理
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "unit_master_trocco_save_v1";
  const PARENT_PIN = "1192296";

  const GRADE_LABELS = {
    2: "2年生まで",
    3: "3年生まで",
    4: "4年生まで",
    5: "5年生まで",
    6: "6年・受験まで"
  };

  const STUDIO_CATALOG = {
    tone: [
      { id: "one", name: "ONE TONE（単色・全体）", price: 0, desc: "車体全体を1つの塗装で統一" },
      { id: "two", name: "TWO TONE（ツートン）", price: 150, desc: "車体の上下・ウイングを2色で塗り分け" }
    ],
    finish: [
      { id: "matte", name: "マット", price: 0, desc: "落ち着いたツヤ消し塗装" },
      { id: "gloss", name: "ツヤあり", price: 80, desc: "光を反射するピカピカ塗装" },
      { id: "metallic", name: "メタリック", price: 250, desc: "金属の輝きが際立つ高級塗装" }
    ],
    colors: [
      /* 単色カラー（14種） */
      { id: "red", group: "solid", name: "レッド", hex: "#c62828", price: 0 },
      { id: "slate", group: "solid", name: "スレート", hex: "#546e7a", price: 0 },
      { id: "ivory", group: "solid", name: "アイボリー", hex: "#ece7d8", price: 0 },
      { id: "blue", group: "solid", name: "ブルー", hex: "#1565c0", price: 80 },
      { id: "emerald", group: "solid", name: "グリーン", hex: "#047857", price: 80 },
      { id: "yellow", group: "solid", name: "イエロー", hex: "#eab308", price: 100 },
      { id: "orange", group: "solid", name: "オレンジ", hex: "#ea580c", price: 100 },
      { id: "sky", group: "solid", name: "スカイ", hex: "#0284c7", price: 100 },
      { id: "pink", group: "solid", name: "ピンク", hex: "#ec4899", price: 120 },
      { id: "mint", group: "solid", name: "ミント", hex: "#10b981", price: 120 },
      { id: "lime", group: "solid", name: "ライム", hex: "#84cc16", price: 120 },
      { id: "purple", group: "solid", name: "パープル", hex: "#6d28d9", price: 150 },
      { id: "navy", group: "solid", name: "ネイビー", hex: "#1e3a8a", price: 150 },
      { id: "black", group: "solid", name: "ブラック", hex: "#1e293b", price: 180 },

      /* グラデーション塗装（6種：1000〜1400コイン） */
      {
        id: "grad_sunset", group: "grad", name: "サンセット",
        gradStops: ["#b91c1c", "#ea580c", "#facc15"],
        hex: "linear-gradient(135deg,#b91c1c,#ea580c,#facc15)", price: 1000
      },
      {
        id: "grad_ocean", group: "grad", name: "オーシャン",
        gradStops: ["#38bdf8", "#0284c7", "#1e3a8a"],
        hex: "linear-gradient(135deg,#38bdf8,#0284c7,#1e3a8a)", price: 1000
      },
      {
        id: "grad_forest", group: "grad", name: "フォレスト",
        gradStops: ["#a3e635", "#16a34a", "#064e3b"],
        hex: "linear-gradient(135deg,#a3e635,#16a34a,#064e3b)", price: 1100
      },
      {
        id: "grad_pastel", group: "grad", name: "パステル",
        gradStops: ["#7dd3fc", "#f9a8d4", "#fde047"],
        hex: "linear-gradient(135deg,#7dd3fc,#f9a8d4,#fde047)", price: 1200
      },
      {
        id: "grad_galaxy", group: "grad", name: "ギャラクシー",
        gradStops: ["#311042", "#7e22ce", "#ec4899"],
        hex: "linear-gradient(135deg,#311042,#7e22ce,#ec4899)", price: 1300
      },
      {
        id: "grad_magma", group: "grad", name: "マグマ",
        gradStops: ["#18181b", "#dc2626", "#f59e0b"],
        hex: "linear-gradient(135deg,#18181b,#dc2626,#f59e0b)", price: 1400
      },

      /* キラキラ＆特殊レア塗装（4種：1200〜2500コイン） */
      {
        id: "glitter_gold", group: "sparkle", name: "星屑ゴールド",
        baseHex: "#d97706", glitterType: "gold",
        hex: "radial-gradient(circle at 30% 30%,#fef08a,#d97706 65%,#92400e)", price: 1200
      },
      {
        id: "glitter_ruby", group: "sparkle", name: "ラメ・ルビー",
        baseHex: "#be123c", glitterType: "ruby",
        hex: "radial-gradient(circle at 30% 30%,#fecdd3,#e11d48 60%,#881337)", price: 1500
      },
      {
        id: "aurora_holo", group: "sparkle", name: "オーロラホロ",
        glitterType: "aurora",
        hex: "linear-gradient(135deg,#67e8f9,#c084fc,#f472b6,#fde047)", price: 2000
      },
      {
        id: "rainbow", group: "sparkle", name: "七色レインボー",
        glitterType: "rainbow",
        hex: "linear-gradient(135deg,#ef4444,#eab308,#22c55e,#3b82f6,#a855f7)", price: 2500
      }
    ],
    wheel: [
      { id: "steel", name: "標準スチール車輪", price: 0, desc: "鉱山トロッコの定番鉄車輪" },
      { id: "gold_spoke", name: "ゴールドスポーク", price: 180, desc: "金色のスポークが回転して映える" },
      { id: "offroad", name: "極太オフロード", price: 260, desc: "迫力のワイド車輪＆強化ハブ" },
      { id: "gear_wheel", name: "歯車ギアホイール", price: 450, desc: "メカニカルな巨大歯車が回転" },
      { id: "neon_rim", name: "発光ネオンリム", price: 650, desc: "暗闇の洞窟で青白く光るリム" },
      { id: "magma_wheel", name: "マグマ発光ホイール", price: 1100, desc: "赤く燃える溶岩コア内蔵ホイール" },
      { id: "crystal_wheel", name: "クリスタル氷結車輪", price: 1400, desc: "透き通る氷の結晶が輝くレア車輪" },
      { id: "monster_wheel", name: "超巨大モンスタータイヤ", price: 1800, desc: "車体を高く持ち上げる超大型タイヤ" }
    ],
    front: [
      { id: "single", name: "標準1灯ライト", price: 0, desc: "クラシカルな丸目シングルライト" },
      { id: "twin_rally", name: "2連丸目ラリーライト", price: 150, desc: "冒険感あふれるツインヘッドライト" },
      { id: "led_bar", name: "横長LEDライトバー", price: 280, desc: "白く明るく照らす最新ワイドバー" },
      { id: "cowcatcher", name: "鉄骨バンパー＆排障器", price: 420, desc: "機関車風の重厚なフロントガード" },
      { id: "propeller", name: "回転プロペラノーズ", price: 680, desc: "走行中に高速回転する飛行プロペラ" },
      { id: "quad_laser", name: "レーザー4連フォグ", price: 1100, desc: "4つの高輝度ビームを放つ最強ライト" },
      { id: "gold_emblem", name: "黄金エンブレム＆角", price: 1450, desc: "金色の翼と角が輝く王者フロント" },
      { id: "drill_bumper", name: "回転鉱山ドリル", price: 1900, desc: "岩盤を砕く巨大ドリルが正面で回転！" }
    ],
    back: [
      { id: "none", name: "標準リア", price: 0, desc: "すっきりシンプルな標準後部" },
      { id: "wing", name: "レーシング・リアウイング", price: 220, desc: "高速走行で映える大型スポイラー" },
      { id: "muffler", name: "ツイン・ジェットマフラー", price: 280, desc: "迫力の2本出しリアマフラー" },
      { id: "carrier", name: "ルーフキャリア＆宝箱", price: 420, desc: "荷台ラックに冒険ギアを搭載" },
      { id: "patrol_lamp", name: "回転パトランプ警告灯", price: 650, desc: "走行中に赤色灯がくるくる回転" },
      { id: "full_aero", name: "フルカスタム（ウイング＋マフラー）", price: 850, desc: "ウイングと2本出しマフラーの最強仕様" },
      { id: "double_gt", name: "超大型2段GTウイング", price: 1200, desc: "2枚羽のレーシング巨大ウイング" },
      { id: "gold_treasure", name: "金の延べ棒＆宝石山積み", price: 1600, desc: "後部に金塊と宝石がぎっしり！" },
      { id: "rocket_booster", name: "双発ロケットブースター", price: 2200, desc: "青いジェット炎を噴射する伝説エンジン" }
    ],
    plateStyle: [
      { id: "white", name: "ホワイト（黒枠）", price: 0 },
      { id: "black", name: "ブラック（金文字）", price: 120 },
      { id: "gold", name: "ゴールド（王者枠）", price: 1000 }
    ]
  };

  let store = null;

  function clampGrade(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback || 3;
    return Math.max(2, Math.min(6, Math.round(n)));
  }

  function sanitizePlateText(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[\r\n\t]/g, "")
      .trim()
      .slice(0, 4);
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function getTodayDisplayDate() {
    const d = new Date();
    return (d.getMonth() + 1) + "月" + d.getDate() + "日";
  }

  function createDailyState(dateKey, boxCountNow) {
    return {
      date: dateKey,
      stampsEarnedToday: 0,
      missionStampsToday: 0,
      testBonusClaimed: false,
      boxClearClaimed: false,
      mailBonusClaimed: false,
      boxPeakCount: boxCountNow || 0,
      lessonMail: null,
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
      number: "01",
      plateStyle: "white"
    };
  }

  function createDefaultStudioOwned() {
    return {
      tone: ["one"],
      finish: ["matte"],
      colors: ["red", "slate", "ivory"],
      wheel: ["steel"],
      front: ["single"],
      back: ["none"],
      plateStyle: ["white"]
    };
  }

  function createMember(id, name, grade) {
    const g = clampGrade(grade, 3);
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
      grade: g,
      targetGrade: g,
      completedLectures: [],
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
        rubyMode: g <= 2 ? "all" : "hard",
        gyroEnabled: false,
        quality: "medium"
      }
    };
  }

  function createDefaultStore() {
    const m1 = createMember("member_1", "プレイヤー1", 3);
    return {
      version: 4,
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
      ["tone", "finish", "colors", "wheel", "front", "back", "plateStyle"].forEach(function (k) {
        if (Array.isArray(rawGarage.owned[k])) {
          owned[k] = uniqueList(owned[k].concat(rawGarage.owned[k]));
        }
      });
    }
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
      if (eq.plateStyle) equipped.plateStyle = eq.plateStyle;
      if (typeof eq.number === "string") equipped.number = sanitizePlateText(eq.number);
    }

    return { owned: owned, equipped: equipped };
  }

  /* ----------------------------------------------------------------------
     挑戦上限（◯年生まで）に応じた「今日のレッスン便」自動生成
     ---------------------------------------------------------------------- */
  const STEP_SHORT_NAMES = {
    1: "Step 1（小数点移動）",
    2: "Step 2（長さ・重さ・かさ）",
    3: "Step 3（面積：平米・a・ha）",
    4: "Step 4（体積と容積：立方）"
  };

  function getGradeScope(targetGrade) {
    const tg = clampGrade(targetGrade, 3);
    if (tg === 2) {
      return {
        maxLv: 1,
        allowedSteps: [1, 2],
        allowedDomains: ["length", "volume", "time"],
        testDiff: "basic",
        allowStandardStepUp: false,
        allowAdvancedStepUp: false,
        allowChallenge: false
      };
    }
    if (tg === 3) {
      return {
        maxLv: 2,
        allowedSteps: [1, 2],
        allowedDomains: ["length", "volume", "weight", "time"],
        testDiff: "basic",
        allowStandardStepUp: false,
        allowAdvancedStepUp: false,
        allowChallenge: false
      };
    }
    if (tg === 4) {
      return {
        maxLv: 3,
        allowedSteps: [1, 2, 3],
        allowedDomains: ["length", "volume", "weight", "time", "area"],
        testDiff: "standard",
        allowStandardStepUp: true,
        allowAdvancedStepUp: false,
        allowChallenge: false
      };
    }
    if (tg === 5) {
      return {
        maxLv: 4,
        allowedSteps: [1, 2, 3, 4],
        allowedDomains: ["length", "volume", "weight", "time", "area", "cubic_speed"],
        testDiff: "standard",
        allowStandardStepUp: true,
        allowAdvancedStepUp: false,
        allowChallenge: false
      };
    }
    return {
      maxLv: 6,
      allowedSteps: [1, 2, 3, 4],
      allowedDomains: ["length", "volume", "weight", "time", "area", "cubic_speed"],
      testDiff: "advanced",
      allowStandardStepUp: true,
      allowAdvancedStepUp: true,
      allowChallenge: true
    };
  }

  function actionSignature(act) {
    if (!act) return "";
    return [act.type, act.lectureId || "", act.tierId || "", act.stepNum || "", act.levelId || "", act.domain || ""].join(":");
  }

  function findUnfinishedLecture(member, targetGrade, preferredDomain) {
    if (!global.LectureData) return null;
    const done = Array.isArray(member.completedLectures) ? member.completedLectures : [];
    const inScope = global.LectureData.LECTURES.filter(function (l) {
      return l.minGrade <= targetGrade && done.indexOf(l.id) === -1;
    });
    if (inScope.length === 0) return null;
    if (preferredDomain) {
      const domMatch = inScope.find(function (l) { return l.domain === preferredDomain; });
      if (domMatch) return domMatch;
    }
    const sameGradeMatch = inScope.find(function (l) { return l.minGrade === targetGrade; });
    return sameGradeMatch || inScope[0];
  }

  function generateDailyLessonMail(member, dateKey) {
    const tg = clampGrade(member.targetGrade, member.grade || 3);
    const scope = getGradeScope(tg);
    const rangeLabel = GRADE_LABELS[tg] || "3年生まで";
    const boxCount = (member.retryBox || []).length;

    const summary = computeDomainSummary(member).filter(function (d) {
      return scope.allowedDomains.indexOf(d.id) !== -1;
    });
    const attemptedDomains = summary.filter(function (d) { return d.attempts > 0; });
    attemptedDomains.sort(function (a, b) { return (a.accuracy || 0) - (b.accuracy || 0); });
    const weakDom = attemptedDomains.length > 0 ? attemptedDomains[0] : null;

    const basicProg = getStepUpProgress("basic", member);
    const stdProg = getStepUpProgress("standard", member);
    const advProg = getStepUpProgress("advanced", member);

    const basicNextUnfinished = scope.allowedSteps.find(function (n) {
      return !(basicProg.completedSteps && basicProg.completedSteps[n - 1]);
    });
    const stdNextUnfinished = scope.allowStandardStepUp
      ? scope.allowedSteps.find(function (n) { return !(stdProg.completedSteps && stdProg.completedSteps[n - 1]); })
      : null;

    let readyTroccoLv = null;
    let readyBasicLv = null;
    for (let lv = 1; lv <= scope.maxLv; lv++) {
      const acc = getLevelAccess(member, lv);
      if (acc.troccoUnlocked && !acc.troccoCleared && readyTroccoLv === null) readyTroccoLv = lv;
      if (acc.basicUnlocked && !acc.basicCleared && readyBasicLv === null) readyBasicLv = lv;
    }

    let task1 = null;
    let analysisText = "";

    const weakUnseenLec = weakDom && weakDom.accuracy !== null && weakDom.accuracy < 80
      ? findUnfinishedLecture(member, tg, weakDom.id)
      : null;
    const nextUnseenLec = findUnfinishedLecture(member, tg, null);

    if (boxCount >= 2) {
      task1 = {
        id: "t1",
        role: "メニュー1：ウォームアップ",
        title: "間違いやり直しBOX（" + boxCount + "件）",
        sub: "前に間違えた問題を撤去してウォーミングアップ",
        action: { type: "retry_box" },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】やり直しBOXに " + boxCount + "件 たまっています。まずはここで苦手を撤去しよう！";
    } else if (weakUnseenLec) {
      task1 = {
        id: "t1",
        role: "メニュー1：2分の入門レクチャー",
        title: "第" + weakUnseenLec.num + "講：" + weakUnseenLec.shortTitle + "のしくみ",
        sub: "4枚の図解スライド＋確認2問で理屈をスッキリ理解",
        action: { type: "lecture", lectureId: weakUnseenLec.id },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】「" + weakDom.name + "」（正答率 " + weakDom.accuracy + "%）をのばすチャンス！まず2分の図解授業でコツをつかもう。";
    } else if (
      !basicProg.cleared &&
      scope.allowedSteps.indexOf(basicProg.currentStep) !== -1 &&
      basicProg.currentIndexInStep > 0
    ) {
      const rem = 5 - (basicProg.currentIndexInStep || 0);
      task1 = {
        id: "t1",
        role: "メニュー1：つづきから",
        title: "初級 " + STEP_SHORT_NAMES[basicProg.currentStep],
        sub: "あと " + rem + "問 でステップ突破（図解ヒントつき）",
        action: { type: "stepup", tierId: "basic", stepNum: basicProg.currentStep },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】初級の " + STEP_SHORT_NAMES[basicProg.currentStep] + " があと " + rem + "問 です。図解を見ながら一気にクリアしよう！";
    } else if (nextUnseenLec && (attemptedDomains.length === 0 || nextUnseenLec.minGrade === tg)) {
      task1 = {
        id: "t1",
        role: "メニュー1：はじめての入門レクチャー",
        title: "第" + nextUnseenLec.num + "講：" + nextUnseenLec.shortTitle + "（2分）",
        sub: nextUnseenLec.summary,
        action: { type: "lecture", lectureId: nextUnseenLec.id },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】はじめての単元は、まず2分の図解スライドでイメージをつかむのが一番の近道だよ！";
    } else if (weakDom && weakDom.accuracy !== null && weakDom.accuracy < 80) {
      if (weakDom.id === "area" && scope.allowedSteps.indexOf(3) !== -1) {
        task1 = {
          id: "t1",
          role: "メニュー1：弱点トレーニング",
          title: "初級 Step 3（面積：平米・a・ha）",
          sub: "正方形の図解ヒントを見ながら5問反復",
          action: { type: "stepup", tierId: "basic", stepNum: 3 },
          done: false
        };
      } else if (weakDom.id === "cubic_speed" && scope.allowedSteps.indexOf(4) !== -1) {
        task1 = {
          id: "t1",
          role: "メニュー1：弱点トレーニング",
          title: "初級 Step 4（体積と容積：立方）",
          sub: "3兄弟イラストを見ながら5問反復",
          action: { type: "stepup", tierId: "basic", stepNum: 4 },
          done: false
        };
      } else if (weakDom.id === "time") {
        task1 = {
          id: "t1",
          role: "メニュー1：弱点トレーニング",
          title: "実力テスト（時間集中・10問）",
          sub: "60進法の時間変換を自力入力でチェック",
          action: { type: "balance_test", domain: "time", count: 10, difficulty: scope.testDiff },
          done: false
        };
      } else {
        task1 = {
          id: "t1",
          role: "メニュー1：弱点トレーニング",
          title: "初級 Step 2（長さ・重さ・かさ）",
          sub: "k＝1000倍定規を見ながら5問反復",
          action: { type: "stepup", tierId: "basic", stepNum: 2 },
          done: false
        };
      }
      analysisText =
        "【" + rangeLabel + "】のびしろが大きい「" + weakDom.name + "」（正答率 " + weakDom.accuracy + "%）を図解ヒントで固めよう！";
    } else if (basicNextUnfinished) {
      task1 = {
        id: "t1",
        role: "メニュー1：基礎固め",
        title: "初級 " + STEP_SHORT_NAMES[basicNextUnfinished],
        sub: "常時ヒントつきで5問クリアを目指そう",
        action: { type: "stepup", tierId: "basic", stepNum: basicNextUnfinished },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】いい調子！まずは未クリアの初級 " + STEP_SHORT_NAMES[basicNextUnfinished] + " で土台を固めよう。";
    } else if (stdNextUnfinished) {
      task1 = {
        id: "t1",
        role: "メニュー1：レベルアップ",
        title: "中級 " + STEP_SHORT_NAMES[stdNextUnfinished],
        sub: "図解なしで小数や標準変換にチャレンジ",
        action: { type: "stepup", tierId: "standard", stepNum: stdNextUnfinished },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】初級クリア済み！次はヒントなしの中級コースで実力を試そう。";
    } else if (scope.allowAdvancedStepUp) {
      const advStep = advProg.currentStep || 1;
      task1 = {
        id: "t1",
        role: "メニュー1：応用トレーニング",
        title: "上級 " + STEP_SHORT_NAMES[advStep],
        sub: "0またぎ小数・複名数・水そう応用に挑戦",
        action: { type: "stepup", tierId: "advanced", stepNum: advStep },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】素晴らしい実力！上級ステップと実戦チャレンジで総仕上げしよう。";
    } else {
      const reviewStep = scope.allowedSteps[scope.allowedSteps.length - 1];
      task1 = {
        id: "t1",
        role: "メニュー1：復習トレーニング",
        title: "初級 " + STEP_SHORT_NAMES[reviewStep],
        sub: "スピードと正確さを磨く5問反復",
        action: { type: "stepup", tierId: "basic", stepNum: reviewStep },
        done: false
      };
      analysisText =
        "【" + rangeLabel + "】今の範囲はバッチリ！復習で固めつつ、よければ上の学年へ先取りしてみよう。";
    }

    const sig1 = actionSignature(task1.action);
    const candidates2 = [];

    if (task1.action.type === "lecture" && global.LectureData) {
      const lecObj = global.LectureData.getLectureById(task1.action.lectureId);
      if (lecObj && lecObj.nextAction) {
        const na = lecObj.nextAction;
        if (na.type === "stepup" && scope.allowedSteps.indexOf(na.stepNum) !== -1) {
          candidates2.push({
            id: "t2",
            role: "メニュー2：すぐ練習！",
            title: "初級 " + STEP_SHORT_NAMES[na.stepNum],
            sub: "入門レクチャーの内容をすぐ5問で実践しよう",
            action: { type: "stepup", tierId: na.tierId || "basic", stepNum: na.stepNum },
            done: false
          });
        } else if (na.type === "balance_test") {
          candidates2.push({
            id: "t2",
            role: "メニュー2：すぐ練習！",
            title: na.label || "確認実力テスト（10問）",
            sub: "入門レクチャーの内容を10問テストで定着",
            action: { type: "balance_test", domain: na.domain || "auto", count: 10, difficulty: scope.testDiff },
            done: false
          });
        }
      }
    }

    if (readyTroccoLv !== null) {
      candidates2.push({
        id: "t2",
        role: "メニュー2：今日の本番",
        title: "Lv." + readyTroccoLv + " トロッコステージに挑戦",
        sub: "解放済みのトロッコ本番で線路を開通しよう",
        action: { type: "trocco", levelId: readyTroccoLv },
        done: false
      });
    }
    if (readyBasicLv !== null) {
      candidates2.push({
        id: "t2",
        role: "メニュー2：今日の本番",
        title: "Lv." + readyBasicLv + " 基礎トレーニング",
        sub: "90点以上でトロッコステージが解放されるよ",
        action: { type: "basic", levelId: readyBasicLv },
        done: false
      });
    }
    if (weakDom && weakDom.accuracy !== null && weakDom.accuracy < 85) {
      candidates2.push({
        id: "t2",
        role: "メニュー2：力だめし",
        title: "実力テスト（" + weakDom.name + "集中・10問）",
        sub: "ヒントなしでどこまで解けるかテスト",
        action: { type: "balance_test", domain: weakDom.id, count: 10, difficulty: scope.testDiff },
        done: false
      });
    }
    candidates2.push({
      id: "t2",
      role: "メニュー2：力だめし",
      title: "実力テスト（" + rangeLabel + "・10問）",
      sub: "自力入力で今の実力をチェック",
      action: { type: "balance_test", domain: "auto", count: 10, difficulty: scope.testDiff },
      done: false
    });
    if (scope.allowChallenge) {
      candidates2.push({
        id: "t2",
        role: "メニュー2：腕試し",
        title: "最難関ステージ（1問チャレンジ）",
        sub: "ヒント3段階つきで受験レベルの応用に挑戦",
        action: { type: "challenge", category: "random" },
        done: false
      });
    }

    const task2 =
      candidates2.find(function (c) { return actionSignature(c.action) !== sig1; }) ||
      candidates2[candidates2.length - 1];

    return {
      date: dateKey,
      targetGrade: tg,
      rangeLabel: rangeLabel,
      subject: getTodayDisplayDate() + "のレッスン便（" + member.name + " さん宛）",
      analysis: analysisText,
      opened: false,
      allDone: false,
      tasks: [task1, task2]
    };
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
    if (!member.daily.lessonMail || member.daily.lessonMail.date !== today) {
      member.daily.lessonMail = generateDailyLessonMail(member, today);
    }
  }

  function getLessonMail(member) {
    const m = member || getActiveMember();
    ensureDailyForMember(m);
    return m.daily.lessonMail;
  }

  function markLessonMailOpened() {
    const m = getActiveMember();
    const mail = getLessonMail(m);
    if (!mail.opened) {
      mail.opened = true;
      save();
    }
    return mail;
  }

  function isEventMatchingTask(taskAction, ev) {
    if (!taskAction || !ev || taskAction.type !== ev.type) return false;
    if (taskAction.type === "lecture") {
      return !taskAction.lectureId || taskAction.lectureId === ev.lectureId;
    }
    if (taskAction.type === "stepup") {
      if (taskAction.tierId && ev.tierId && taskAction.tierId !== ev.tierId) return false;
      if (taskAction.stepNum && ev.stepNum && Number(taskAction.stepNum) !== Number(ev.stepNum)) return false;
      return true;
    }
    if (taskAction.type === "basic" || taskAction.type === "trocco") {
      return Number(taskAction.levelId) === Number(ev.levelId);
    }
    if (taskAction.type === "balance_test") {
      if (!taskAction.domain || taskAction.domain === "auto") return true;
      return !ev.domain || ev.domain === "auto" || ev.domain === taskAction.domain;
    }
    return true;
  }

  function checkLessonMailCompletion(eventInfo) {
    const m = getActiveMember();
    const mail = getLessonMail(m);
    if (!mail || !Array.isArray(mail.tasks)) {
      return { taskCompleted: false, allCompleted: false, bonusCoins: 0, message: "" };
    }

    let newlyDoneTask = null;
    mail.tasks.forEach(function (t) {
      if (!t.done && isEventMatchingTask(t.action, eventInfo)) {
        t.done = true;
        newlyDoneTask = t;
      }
    });

    if (!newlyDoneTask) {
      return { taskCompleted: false, allCompleted: false, bonusCoins: 0, message: "" };
    }

    const allDoneNow = mail.tasks.every(function (t) { return t.done; });
    let bonusCoins = 0;
    let msg = "今日のレッスン便「" + newlyDoneTask.title + "」クリア！";

    if (allDoneNow) {
      mail.allDone = true;
      if (!m.daily.mailBonusClaimed) {
        m.daily.mailBonusClaimed = true;
        bonusCoins = 20;
        m.coins = (m.coins || 0) + bonusCoins;
        msg = "今日のレッスン便コンプリート！完了スタンプ＆+20コイン獲得！";
      }
    }

    save();
    return {
      taskCompleted: true,
      allCompleted: allDoneNow,
      bonusCoins: bonusCoins,
      message: msg
    };
  }

  function getLevelUpSuggestion(member) {
    const m = member || getActiveMember();
    const tg = clampGrade(m.targetGrade, m.grade || 3);
    if (tg >= 6) return null;

    const scope = getGradeScope(tg);
    const basicProg = getStepUpProgress("basic", m);
    const allBasicStepsDone = scope.allowedSteps.every(function (n) {
      return Boolean(basicProg.completedSteps && basicProg.completedSteps[n - 1]);
    });

    const maxLvAcc = getLevelAccess(m, scope.maxLv);
    const mail = getLessonMail(m);

    const domSummary = computeDomainSummary(m).filter(function (d) {
      return scope.allowedDomains.indexOf(d.id) !== -1;
    });
    let totalAtt = 0;
    let totalCor = 0;
    domSummary.forEach(function (d) {
      totalAtt += d.attempts || 0;
      totalCor += d.correct || 0;
    });
    const highAcc = totalAtt >= 8 && Math.round((totalCor / totalAtt) * 100) >= 85;

    if (allBasicStepsDone || maxLvAcc.basicCleared || highAcc || (mail && mail.allDone)) {
      const nextG = tg + 1;
      const nextHint =
        nextG === 3 ? "重さ（kg・t）や km にチャレンジ！" :
        nextG === 4 ? "面積（m²・a・ha）や小数にチャレンジ！" :
        nextG === 5 ? "体積と容積（cm³・m³・L）にチャレンジ！" :
        "速さ・縮尺・最難関ステージまで全解放！";
      return {
        nextGrade: nextG,
        nextLabel: GRADE_LABELS[nextG],
        title: "余裕が出てきたね！「" + GRADE_LABELS[nextG] + "」へ先取りする？",
        sub: nextHint + "（いつでも元に戻せるよ）"
      };
    }
    return null;
  }

  function promoteTargetGrade() {
    const m = getActiveMember();
    const nextG = Math.min(6, clampGrade(m.targetGrade, m.grade || 3) + 1);
    m.targetGrade = nextG;
    ensureDailyForMember(m);
    m.daily.lessonMail = generateDailyLessonMail(m, getTodayKey());
    m.daily.lessonMail.opened = true;
    save();
    return { nextGrade: nextG, label: GRADE_LABELS[nextG] };
  }

  function updateGradeSettings(newGrade, newTargetGrade) {
    const m = getActiveMember();
    if (newGrade != null) {
      m.grade = clampGrade(newGrade, m.grade || 3);
    }
    if (newTargetGrade != null) {
      m.targetGrade = clampGrade(newTargetGrade, m.targetGrade || m.grade);
    }
    ensureDailyForMember(m);
    if (!m.daily.lessonMail || !m.daily.lessonMail.allDone) {
      m.daily.lessonMail = generateDailyLessonMail(m, getTodayKey());
    } else {
      m.daily.lessonMail.targetGrade = m.targetGrade;
      m.daily.lessonMail.rangeLabel = GRADE_LABELS[m.targetGrade];
    }
    save();
    return { grade: m.grade, targetGrade: m.targetGrade, label: GRADE_LABELS[m.targetGrade] };
  }

  function markLectureCompleted(lectureId) {
    const m = getActiveMember();
    if (!Array.isArray(m.completedLectures)) m.completedLectures = [];
    let coinsGained = 0;
    let isFirst = false;

    if (m.completedLectures.indexOf(lectureId) === -1) {
      m.completedLectures.push(lectureId);
      isFirst = true;
      coinsGained = 15;
      m.coins = (m.coins || 0) + coinsGained;
    }
    save();
    return { isFirst: isFirst, coinsGained: coinsGained };
  }

  function normalizeMember(raw, idx) {
    const base = createMember(raw.id || "member_" + idx, raw.name || "プレイヤー" + (idx + 1), raw.grade || 3);
    const merged = Object.assign({}, base, raw);
    merged.grade = clampGrade(raw.grade, 3);
    merged.targetGrade = clampGrade(raw.targetGrade, merged.grade);
    merged.completedLectures = Array.isArray(raw.completedLectures) ? uniqueList(raw.completedLectures) : [];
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
      /* ignore */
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

  function addMember(name, grade) {
    const clean = String(name || "").trim().slice(0, 12);
    if (!clean) return null;
    const st = getStore();
    const m = createMember("member_" + Date.now(), clean, grade || 3);
    ensureDailyForMember(m);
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
    if (m.daily && m.daily.lessonMail) {
      m.daily.lessonMail.subject = getTodayDisplayDate() + "のレッスン便（" + m.name + " さん宛）";
    }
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
     3D改造スタジオ：仮装着コスト計算＆一括購入保存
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
    if (draft.tone === "two") checkItem("colors", draft.subColor);
    checkItem("wheel", draft.wheel);
    checkItem("front", draft.front);
    checkItem("back", draft.back);
    if (sanitizePlateText(draft.number)) {
      checkItem("plateStyle", draft.plateStyle || "white");
    }

    const totalCost = toBuy.reduce(function (sum, it) { return sum + it.price; }, 0);
    return { totalCost: totalCost, items: toBuy, canAfford: (m.coins || 0) >= totalCost };
  }

  function commitStudioDraft(draft) {
    const m = getActiveMember();
    const calc = calcStudioDraftCost(draft, m);
    if (!calc.canAfford) {
      return { ok: false, message: "コインが " + (calc.totalCost - (m.coins || 0)) + " 足りません。" };
    }

    m.coins = (m.coins || 0) - calc.totalCost;
    calc.items.forEach(function (it) {
      if (!Array.isArray(m.garage.owned[it.catKey])) m.garage.owned[it.catKey] = [];
      if (m.garage.owned[it.catKey].indexOf(it.id) === -1) {
        m.garage.owned[it.catKey].push(it.id);
      }
    });

    const cleanNum = sanitizePlateText(draft.number);

    m.garage.equipped = {
      tone: draft.tone || "one",
      mainColor: draft.mainColor || "red",
      subColor: draft.subColor || "ivory",
      finish: draft.finish || "matte",
      wheel: draft.wheel || "steel",
      front: draft.front || "single",
      back: draft.back || "none",
      number: cleanNum,
      plateStyle: draft.plateStyle || "white"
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
     ステップアップ途中セーブ・完走管理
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
    GRADE_LABELS: GRADE_LABELS,
    STUDIO_CATALOG: STUDIO_CATALOG,
    sanitizePlateText: sanitizePlateText,
    getStore: getStore,
    getActiveMember: getActiveMember,
    setActiveMember: setActiveMember,
    addMember: addMember,
    renameActiveMember: renameActiveMember,
    deleteActiveMember: deleteActiveMember,
    setMuted: setMuted,
    updateSettings: updateSettings,
    updateGradeSettings: updateGradeSettings,
    markLectureCompleted: markLectureCompleted,
    getLessonMail: getLessonMail,
    markLessonMailOpened: markLessonMailOpened,
    checkLessonMailCompletion: checkLessonMailCompletion,
    getLevelUpSuggestion: getLevelUpSuggestion,
    promoteTargetGrade: promoteTargetGrade,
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
