/* ==========================================================================
   data/stepup.js
   トロッコアドベンチャー：単位マスター
   ステップアップクラス専用データ＆類題自動作問エンジン
   - 初級・中級・上級の3コース（全級共通：Step 1〜4 各5問＝連続20問）
   - 間違えた問題と同じ変換ルールで必ず別の数値を出す類題ジェネレーター搭載
   ※絵文字完全禁止・浮動小数誤差ゼロ
   ========================================================================== */

(function (global) {
  "use strict";

  function roundClean(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return 0;
    return Number(n.toFixed(8));
  }

  function fmtNum(num) {
    const n = roundClean(num);
    if (Object.is(n, -0) || n === 0) return "0";
    let s = n.toFixed(8);
    if (s.indexOf(".") !== -1) {
      s = s.replace(/0+$/, "").replace(/\.$/, "");
    }
    return s;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  let seq = 0;
  function nextId(prefix) {
    seq += 1;
    return (prefix || "su") + "_" + Date.now().toString(36) + "_" + seq;
  }

  /* ----------------------------------------------------------------------
     コース定義（初級・中級・上級）＆ 共通4ステップ導入カード定義
     ---------------------------------------------------------------------- */
  const TIERS = [
    {
      id: "basic",
      name: "初級コース（入門編）",
      shortName: "初級",
      badgeClass: "badge-green",
      desc: "整数と1000倍の基本から、単位の土台をじっくり固める全20問",
      rewardCoins: 60
    },
    {
      id: "standard",
      name: "中級コース（基礎編）",
      shortName: "中級",
      badgeClass: "badge-blue",
      desc: "小数点移動・cm・dL・a・ha・m³まで標準変換を身につける全20問",
      rewardCoins: 80
    },
    {
      id: "advanced",
      name: "上級コース（応用編）",
      shortName: "上級",
      badgeClass: "badge-orange",
      desc: "0またぎ小数・複名数・正方形や水そうの応用まで制覇する全20問",
      rewardCoins: 100
    }
  ];

  const STEPS = [
    {
      step: 1,
      title: "Step 1：小数点の移動（準備運動）",
      shortTitle: "Step 1 小数点",
      lead: "単位を使う前の準備運動！ 右へ動かす（×10・×100・×1000）と左へ動かす（÷10・÷100・÷1000）の感覚をつかもう。",
      diagramType: "step1_decimal",
      rules: [
        "×10 は右へ1ケタ、×100 は右へ2ケタ、×1000 は右へ3ケタ動かす（空いたマスには 0 を入れる）",
        "÷10 は左へ1ケタ、÷100 は左へ2ケタ、÷1000 は左へ3ケタ動かす（整数の右端に隠れた小数点から出発！）",
        "この『右へ×10・左へ÷10』だけで、次の Step 2〜4 の単位も全部解けるようになる！"
      ]
    },
    {
      step: 2,
      title: "Step 2：1次元（重さ・長さ・かさ）",
      shortTitle: "Step 2 1次元",
      lead: "Step 1 の小数点移動をそのまま使って、重さ（g・kg・t）・長さ（mm・cm・m・km）・かさ（mL・dL・L）を変換しよう。",
      diagramType: "step2_1d",
      rules: [
        "頭文字の約束：k（キロ）＝1000倍、c（センチ）＝1/100、d（デシ）＝1/10、m（ミリ）＝1/1000",
        "重さはぜんぶ3マス（1000倍）ずつ：1t＝1000kg、1kg＝1000g、1g＝1000mg",
        "10倍ドット目盛りで『右へ何マス＝×10を何回』『左へ何マス＝÷10を何回』と数えるのがコツ"
      ]
    },
    {
      step: 3,
      title: "Step 3：2次元（面積：正方形の理屈）",
      shortTitle: "Step 3 面積",
      lead: "面積は『たて×よこ』の2次元！ 1辺が10倍になると、面積は 10×10＝100倍（0が2つずつ）増える理由を正方形の図で納得しよう。",
      diagramType: "step3_2d",
      rules: [
        "1m＝100cm だから、1m² ＝ 100cm × 100cm ＝ 10000cm²（0が2個＋2個＝4個！）",
        "土地の面積は1辺が10倍ごとに100倍階段：1a（10m四方）＝100m²、1ha（100m四方）＝100a＝10000m²",
        "1km²（1000m四方）＝ 100ha ＝ 10000a（ドット目盛りで空き丸○も数えよう）"
      ]
    },
    {
      step: 4,
      title: "Step 4：3次元（体積と容積の合体）",
      shortTitle: "Step 4 体積",
      lead: "いよいよ仕上げの3次元！ 体積（cm³・m³）と水のかさ（mL・dL・L）をつなぐ2つの架け橋を軸に完全整理しよう。",
      diagramType: "step4_3d",
      rules: [
        "架け橋①：1cm³ ＝ 1mL（1辺1cmのサイコロ1個と1mLはまったく同じ大きさ！）",
        "架け橋②：1L ＝ 1000cm³（1辺10cmの立方体 10×10×10 ＝ 牛乳パック1本！）",
        "1m³ ＝ 1000L ＝ 1kL ＝ 1000000cm³（100×100×100 で0が6つ！）"
      ]
    }
  ];

  const ANALOGIES = {
    decimal: "整数の右はじ（例：50.）には見えない小数点が隠れています。×10で右へ1つ、÷10で左へ1つ飛びます。",
    length: "1mmは1円玉のあつさ、1cmは小指のはば、1mは両手を広げたくらい、1kmは歩いて約12〜15分です。",
    volume: "1dLは紙コップ半分、1Lは牛乳パック1本（1000mL）、1kLは1m³の大きなタンク1つ分です。",
    weight: "1gは1円玉1枚、1kgは1Lの牛乳パック1本、1tは軽自動車1台くらいの重さです。",
    area: "1a（100m²）は教室より少し広く、1ha（10000m²）は小学校の校庭くらい、1km²はテーマパークほどです。",
    cubic_speed: "1cm³＝1mL（サイコロ1個）、1000cm³＝1L（牛乳パック1本）、1m³＝1000L（牛乳パック1000本）です。"
  };

  /* ----------------------------------------------------------------------
     共通問題ビルダー（Step 1 純粋小数点移動 ／ Step 2〜4 単位変換）
     ---------------------------------------------------------------------- */
  function buildPureDecimalQ(opts) {
    const src = roundClean(opts.sourceVal);
    const factor = opts.factor;
    const isMul = opts.op === "mul";
    const ans = isMul ? roundClean(src * factor) : roundClean(src / factor);
    const shiftAbs = Math.round(Math.log10(factor));
    const shiftSteps = isMul ? shiftAbs : -shiftAbs;
    const srcStr = fmtNum(src);
    const ansStr = fmtNum(ans);

    const ruleText = isMul
      ? "×" + fmtNum(factor) + " は、小数点を「右へ " + shiftAbs + " ケタ」動かします。空いたマスには 0 を入れます。"
      : "÷" + fmtNum(factor) + " は、小数点を「左へ " + shiftAbs + " ケタ」動かします。整数のときは右はじの隠れた小数点から数えます。";

    const stepSummary = srcStr + (isMul ? " × " : " ÷ ") + fmtNum(factor) + " ＝ " + ansStr;

    return {
      id: nextId("su_s1"),
      patternId: "SU_" + opts.tierId + "_S1_" + opts.slot,
      isStepUp: true,
      isChallenge: false,
      stepTier: opts.tierId,
      stepNum: 1,
      stepSlot: opts.slot,
      level: opts.tierId === "basic" ? 1 : opts.tierId === "standard" ? 3 : 6,
      domain: "length",
      direction: isMul ? "down" : "up",
      promptSub: "Step 1（小数点の移動・準備運動）",
      promptMain: srcStr + (isMul ? " × " : " ÷ ") + fmtNum(factor) + " ＝ ？",
      hintShort: isMul ? "小数点を右へ " + shiftAbs + " ケタ動かす" : "小数点を左へ " + shiftAbs + " ケタ動かす",
      correctDisplay: ansStr,
      distractorDisplay: fmtNum(isMul ? ans * 10 : ans / 10),
      inputType: "number",
      fields: [{ kind: "number", answer: ans, suffix: "" }],
      unitOptions: [],
      explain: {
        diagramType: "step1_decimal",
        fromUnit: "",
        toUnit: "",
        factor: factor,
        op: opts.op,
        sourceVal: src,
        targetVal: ans,
        shiftSteps: shiftSteps,
        ruleText: ruleText,
        stepSummary: stepSummary,
        analogy: ANALOGIES.decimal,
        hints: [
          isMul ? "×" + fmtNum(factor) + " なので数は大きくなるよ。" : "÷" + fmtNum(factor) + " なので数は小さくなるよ。",
          ruleText,
          "式：" + stepSummary
        ]
      }
    };
  }

  function buildUnitStepQ(opts) {
    const src = roundClean(opts.sourceVal);
    const factor = opts.factor;
    const isMul = opts.op === "mul";
    const ans = factor === 1 ? src : isMul ? roundClean(src * factor) : roundClean(src / factor);
    const shiftAbs = factor === 1 ? 0 : Math.round(Math.log10(factor));
    const shiftSteps = factor === 1 ? 0 : isMul ? shiftAbs : -shiftAbs;
    const srcStr = fmtNum(src);
    const ansStr = fmtNum(ans);

    const defaultRule =
      factor === 1
        ? "1 " + opts.fromUnit + " と 1 " + opts.toUnit + " はまったく同じ大きさ（1倍）です。数字はそのまま変えずに答えます。"
        : isMul
        ? "1 " + opts.fromUnit + " ＝ " + fmtNum(factor) + " " + opts.toUnit + " なので、小数点を右へ " + shiftAbs + " ケタ（×" + fmtNum(factor) + "）動かします。"
        : fmtNum(factor) + " " + opts.fromUnit + " ＝ 1 " + opts.toUnit + " なので、小数点を左へ " + shiftAbs + " ケタ（÷" + fmtNum(factor) + "）動かします。";

    const stepSummary =
      factor === 1
        ? srcStr + " " + opts.fromUnit + " ＝ " + ansStr + " " + opts.toUnit
        : srcStr + (isMul ? " × " : " ÷ ") + fmtNum(factor) + " ＝ " + ansStr + " " + opts.toUnit;

    return {
      id: nextId("su_s" + opts.stepNum),
      patternId: "SU_" + opts.tierId + "_S" + opts.stepNum + "_" + opts.slot,
      isStepUp: true,
      isChallenge: false,
      stepTier: opts.tierId,
      stepNum: opts.stepNum,
      stepSlot: opts.slot,
      level: opts.tierId === "basic" ? 1 : opts.tierId === "standard" ? 3 : 5,
      domain: opts.domain,
      direction: factor === 1 ? "mixed" : isMul ? "down" : "up",
      promptSub: opts.promptSub || ("Step " + opts.stepNum + " の単位変換"),
      promptMain: opts.promptMain || (srcStr + " " + opts.fromUnit + " ＝ ？ " + opts.toUnit),
      hintShort:
        factor === 1
          ? "1" + opts.fromUnit + "＝1" + opts.toUnit + "（まったく同じ大きさ）"
          : isMul
          ? "右へ " + shiftAbs + " ケタ動かす（×" + fmtNum(factor) + "）"
          : "左へ " + shiftAbs + " ケタ動かす（÷" + fmtNum(factor) + "）",
      correctDisplay: ansStr + " " + opts.toUnit,
      distractorDisplay: fmtNum(ans * 10) + " " + opts.toUnit,
      inputType: "number",
      fields: [{ kind: "number", answer: ans, suffix: opts.toUnit }],
      unitOptions: [],
      explain: {
        diagramType: opts.diagramType,
        fromUnit: opts.fromUnit,
        toUnit: opts.toUnit,
        factor: factor,
        op: factor === 1 ? "custom" : opts.op,
        sourceVal: src,
        targetVal: ans,
        shiftSteps: shiftSteps,
        ruleText: opts.customRuleText || defaultRule,
        stepSummary: stepSummary,
        analogy: ANALOGIES[opts.domain] || "",
        hints: [opts.customRuleText || defaultRule, "式：" + stepSummary]
      }
    };
  }

  /* ----------------------------------------------------------------------
     3難易度 × 4ステップ × 各5スロット（計60個の精密ジェネレーター）
     ---------------------------------------------------------------------- */
  const GENERATORS = {
    /* =========================== 初級（入門編） =========================== */
    basic: {
      1: [
        /* 0: 整数 × 10 */
        function () { return buildPureDecimalQ({ tierId: "basic", slot: 0, sourceVal: pick([3, 4, 5, 7, 8, 9, 12, 15, 24]), factor: 10, op: "mul" }); },
        /* 1: 整数 × 100 */
        function () { return buildPureDecimalQ({ tierId: "basic", slot: 1, sourceVal: pick([2, 3, 4, 5, 6, 8, 9, 12, 15]), factor: 100, op: "mul" }); },
        /* 2: 整数 × 1000 */
        function () { return buildPureDecimalQ({ tierId: "basic", slot: 2, sourceVal: pick([2, 3, 4, 5, 6, 7, 8, 9]), factor: 1000, op: "mul" }); },
        /* 3: 整数 ÷ 10・÷ 100 */
        function () {
          const f = pick([10, 100]);
          const ans = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 25]);
          return buildPureDecimalQ({ tierId: "basic", slot: 3, sourceVal: ans * f, factor: f, op: "div" });
        },
        /* 4: 整数 ÷ 1000 */
        function () {
          const ans = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]);
          return buildPureDecimalQ({ tierId: "basic", slot: 4, sourceVal: ans * 1000, factor: 1000, op: "div" });
        }
      ],
      2: [
        /* 初級Step 2は「×1000・÷1000」のきれいな3ケタリズムに限定 */
        function () { return buildUnitStepQ({ tierId: "basic", stepNum: 2, slot: 0, domain: "weight", diagramType: "stairs_weight", fromUnit: "kg", toUnit: "g", factor: 1000, op: "mul", sourceVal: pick([2, 3, 4, 5, 6, 7, 8, 9]) }); },
        function () {
          const ans = pick([2, 3, 4, 5, 6, 7, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 2, slot: 1, domain: "weight", diagramType: "stairs_weight", fromUnit: "g", toUnit: "kg", factor: 1000, op: "div", sourceVal: ans * 1000 });
        },
        function () {
          const isMul = Math.random() < 0.5;
          const b = pick([2, 3, 4, 5, 6, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 2, slot: 2, domain: "weight", diagramType: "stairs_weight", fromUnit: isMul ? "t" : "kg", toUnit: isMul ? "kg" : "t", factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? b : b * 1000 });
        },
        function () {
          const isMul = Math.random() < 0.5;
          const b = pick([2, 3, 4, 5, 6, 7, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 2, slot: 3, domain: "length", diagramType: "stairs_length", fromUnit: isMul ? "km" : "m", toUnit: isMul ? "m" : "km", factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? b : b * 1000 });
        },
        function () {
          const isMul = Math.random() < 0.5;
          const b = pick([2, 3, 4, 5, 6, 7, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 2, slot: 4, domain: "volume", diagramType: "stairs_volume", fromUnit: isMul ? "L" : "mL", toUnit: isMul ? "mL" : "L", factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? b : b * 1000 });
        }
      ],
      3: [
        /* 初級Step 3：1m²＝100×100＝10000cm² と a⇔m²、ha⇔a の整数 */
        function () {
          return buildUnitStepQ({
            tierId: "basic", stepNum: 3, slot: 0, domain: "area", diagramType: "area_squares",
            fromUnit: "m²", toUnit: "cm²", factor: 10000, op: "mul", sourceVal: pick([1, 2, 3, 4, 5, 6, 8]),
            customRuleText: "1m ＝ 100cm なので、1m² ＝ 100cm × 100cm ＝ 10000cm²（0が4つ）です。右へ4ケタ動かします。"
          });
        },
        function () {
          const ans = pick([2, 3, 4, 5, 6, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 3, slot: 1, domain: "area", diagramType: "area_squares", fromUnit: "cm²", toUnit: "m²", factor: 10000, op: "div", sourceVal: ans * 10000 });
        },
        function () { return buildUnitStepQ({ tierId: "basic", stepNum: 3, slot: 2, domain: "area", diagramType: "area_squares", fromUnit: "a", toUnit: "m²", factor: 100, op: "mul", sourceVal: pick([2, 3, 4, 5, 6, 7, 8, 9, 12]) }); },
        function () {
          const ans = pick([2, 3, 4, 5, 6, 7, 8, 9, 15]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 3, slot: 3, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "a", factor: 100, op: "div", sourceVal: ans * 100 });
        },
        function () {
          const isMul = Math.random() < 0.5;
          const b = pick([2, 3, 4, 5, 6, 7, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 3, slot: 4, domain: "area", diagramType: "area_squares", fromUnit: isMul ? "ha" : "a", toUnit: isMul ? "a" : "ha", factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? b : b * 100 });
        }
      ],
      4: [
        /* 初級Step 4：2つの架け橋（1mL＝1cm³、1L＝1000cm³）だけを徹底反復 */
        function () { return buildUnitStepQ({ tierId: "basic", stepNum: 4, slot: 0, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "mL", toUnit: "cm³", factor: 1, op: "mul", sourceVal: pick([50, 100, 150, 200, 250, 350, 500, 750]) }); },
        function () { return buildUnitStepQ({ tierId: "basic", stepNum: 4, slot: 1, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "cm³", toUnit: "mL", factor: 1, op: "mul", sourceVal: pick([30, 80, 120, 250, 400, 600, 850]) }); },
        function () {
          return buildUnitStepQ({
            tierId: "basic", stepNum: 4, slot: 2, domain: "cubic_speed", diagramType: "cube_liter",
            fromUnit: "L", toUnit: "cm³", factor: 1000, op: "mul", sourceVal: pick([1, 2, 3, 4, 5, 6, 7, 8]),
            customRuleText: "1辺10cmの立方体（10×10×10＝1000cm³）がちょうど 1L です。右へ3ケタ（×1000）動かします。"
          });
        },
        function () {
          const ans = pick([2, 3, 4, 5, 6, 7, 8, 9]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 4, slot: 3, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "div", sourceVal: ans * 1000 });
        },
        function () {
          const isMul = Math.random() < 0.5;
          const b = pick([2, 3, 4, 5, 6, 9, 12]);
          return buildUnitStepQ({ tierId: "basic", stepNum: 4, slot: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: isMul ? "L" : "cm³", toUnit: isMul ? "cm³" : "L", factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? b : b * 1000 });
        }
      ]
    },

    /* =========================== 中級（基礎編） =========================== */
    standard: {
      1: [
        function () { return buildPureDecimalQ({ tierId: "standard", slot: 0, sourceVal: pick([1.2, 1.5, 2.3, 2.5, 3.4, 4.8, 0.6, 0.9]), factor: 10, op: "mul" }); },
        function () { return buildPureDecimalQ({ tierId: "standard", slot: 1, sourceVal: pick([0.4, 0.7, 1.2, 1.5, 2.4, 3.6, 1.25, 2.35]), factor: 100, op: "mul" }); },
        function () { return buildPureDecimalQ({ tierId: "standard", slot: 2, sourceVal: pick([0.5, 0.8, 1.2, 1.5, 2.4, 2.5, 0.75, 1.25]), factor: 1000, op: "mul" }); },
        function () { return buildPureDecimalQ({ tierId: "standard", slot: 3, sourceVal: pick([15, 25, 35, 48, 65, 120, 240, 350]), factor: 100, op: "div" }); },
        function () { return buildPureDecimalQ({ tierId: "standard", slot: 4, sourceVal: pick([200, 350, 480, 600, 750, 1200, 1500, 2400]), factor: 1000, op: "div" }); }
      ],
      2: [
        /* 中級Step 2：m⇔cm⇔mm、L⇔dL⇔mL、小数1桁 */
        function () {
          const isMul = Math.random() < 0.5;
          return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 0, domain: "length", diagramType: "stairs_length", fromUnit: isMul ? "m" : "cm", toUnit: isMul ? "cm" : "m", factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? pick([0.4, 0.8, 1.2, 1.5, 2.3, 3.6]) : pick([40, 75, 120, 150, 240, 350]) });
        },
        function () {
          const isMul = Math.random() < 0.5;
          return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 1, domain: "length", diagramType: "stairs_length", fromUnit: isMul ? "cm" : "mm", toUnit: isMul ? "mm" : "cm", factor: 10, op: isMul ? "mul" : "div", sourceVal: isMul ? pick([1.5, 2.4, 3.8, 4.5, 6.2, 0.8]) : pick([15, 24, 38, 45, 65, 125]) });
        },
        function () {
          const isMul = Math.random() < 0.5;
          return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 2, domain: "volume", diagramType: "stairs_volume", fromUnit: isMul ? "L" : "dL", toUnit: isMul ? "dL" : "L", factor: 10, op: isMul ? "mul" : "div", sourceVal: isMul ? pick([0.4, 0.8, 1.2, 1.5, 2.3, 3.6]) : pick([5, 8, 12, 15, 24, 35]) });
        },
        function () {
          const isMul = Math.random() < 0.5;
          return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: isMul ? "dL" : "mL", toUnit: isMul ? "mL" : "dL", factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? pick([1.5, 2.5, 3, 4, 4.5, 6, 7.5]) : pick([150, 200, 350, 450, 600, 750]) });
        },
        function () {
          const kind = pick(["km", "kg", "L"]);
          if (kind === "km") return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 4, domain: "length", diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "mul", sourceVal: pick([0.6, 1.2, 1.5, 2.4, 3.2, 0.75]) });
          if (kind === "kg") return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 4, domain: "weight", diagramType: "stairs_weight", fromUnit: "g", toUnit: "kg", factor: 1000, op: "div", sourceVal: pick([300, 450, 600, 800, 1200, 1750]) });
          return buildUnitStepQ({ tierId: "standard", stepNum: 2, slot: 4, domain: "volume", diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "mul", sourceVal: pick([0.4, 0.75, 1.2, 1.5, 2.5, 3.4]) });
        }
      ],
      3: [
        /* 中級Step 3：ha⇔m²、km²⇔ha、小数変換 */
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 3, slot: 0, domain: "area", diagramType: "area_squares", fromUnit: "ha", toUnit: "m²", factor: 10000, op: "mul", sourceVal: pick([0.2, 0.3, 0.5, 0.8, 1.2, 1.5, 2.5]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 3, slot: 1, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "ha", factor: 10000, op: "div", sourceVal: pick([5000, 8000, 12000, 15000, 25000, 35000]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 3, slot: 2, domain: "area", diagramType: "area_squares", fromUnit: "km²", toUnit: "ha", factor: 100, op: "mul", sourceVal: pick([0.3, 0.5, 0.8, 1.2, 1.5, 2.4, 3.5]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 3, slot: 3, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "a", factor: 100, op: "div", sourceVal: pick([50, 80, 120, 150, 240, 360, 450]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 3, slot: 4, domain: "area", diagramType: "area_squares", fromUnit: "a", toUnit: "ha", factor: 100, op: "div", sourceVal: pick([40, 60, 75, 120, 150, 250, 380]) }); }
      ],
      4: [
        /* 中級Step 4：1m³＝1000L、dL⇔cm³、小数変換 */
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 4, slot: 0, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "L", factor: 1000, op: "mul", sourceVal: pick([0.5, 0.8, 1.2, 1.5, 2.4, 3.5, 4]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 4, slot: 1, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "L", toUnit: "m³", factor: 1000, op: "div", sourceVal: pick([500, 800, 1200, 1500, 2400, 3500]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 4, slot: 2, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "dL", toUnit: "cm³", factor: 100, op: "mul", sourceVal: pick([2, 3, 4, 5, 1.5, 2.5, 3.6, 7.5]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 4, slot: 3, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "L", toUnit: "cm³", factor: 1000, op: "mul", sourceVal: pick([0.4, 0.75, 1.2, 1.5, 2.5, 3.2]) }); },
        function () { return buildUnitStepQ({ tierId: "standard", stepNum: 4, slot: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "div", sourceVal: pick([400, 600, 750, 1200, 1800, 2500, 3400]) }); }
      ]
    },

    /* =========================== 上級（応用編） =========================== */
    advanced: {
      1: [
        function () { return buildPureDecimalQ({ tierId: "advanced", slot: 0, sourceVal: pick([0.02, 0.04, 0.06, 0.08, 0.035, 0.075]), factor: 1000, op: "mul" }); },
        function () { return buildPureDecimalQ({ tierId: "advanced", slot: 1, sourceVal: pick([0.003, 0.005, 0.008, 0.012, 0.025, 0.045]), factor: 10000, op: "mul" }); },
        function () { return buildPureDecimalQ({ tierId: "advanced", slot: 2, sourceVal: pick([3, 4, 5, 7, 8, 12, 25, 45]), factor: 1000, op: "div" }); },
        function () { return buildPureDecimalQ({ tierId: "advanced", slot: 3, sourceVal: pick([20, 35, 50, 75, 80, 125]), factor: 10000, op: "div" }); },
        function () { return buildPureDecimalQ({ tierId: "advanced", slot: 4, sourceVal: pick([0.002, 0.004, 0.006, 0.009, 0.015]), factor: 1000000, op: "mul" }); }
      ],
      2: [
        /* 上級Step 2：0またぎ小数＆複名数 */
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 2, slot: 0, domain: "length", diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "mul", sourceVal: pick([0.02, 0.05, 0.08, 0.035, 0.006, 0.045]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 2, slot: 1, domain: "volume", diagramType: "stairs_volume", fromUnit: "mL", toUnit: "dL", factor: 100, op: "div", sourceVal: pick([15, 25, 45, 65, 80, 5, 35]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 2, slot: 2, domain: "weight", diagramType: "stairs_weight", fromUnit: "t", toUnit: "kg", factor: 1000, op: "mul", sourceVal: pick([0.03, 0.04, 0.06, 0.075, 0.008, 0.025]) }); },
        function () {
          const m = pick([1, 2, 3, 4, 5]);
          const cm = pick([3, 4, 5, 6, 7, 8, 9]);
          const ans = m * 100 + cm;
          return {
            id: nextId("su_s2"), patternId: "SU_advanced_S2_3", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 2, stepSlot: 3, level: 5, domain: "length", direction: "down",
            promptSub: "Step 2（複名数トラップ：十の位の0に注意）",
            promptMain: m + "m " + cm + "cm ＝ ？ cm",
            hintShort: m + "m ＝ " + (m * 100) + "cm に " + cm + "cm をたす",
            correctDisplay: ans + " cm", distractorDisplay: (m * 10 + cm) + " cm",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "cm" }], unitOptions: [],
            explain: {
              diagramType: "stairs_length", fromUnit: "m", toUnit: "cm", factor: 100, op: "custom",
              sourceVal: m, targetVal: ans, shiftSteps: null,
              ruleText: "1m＝100cm なので、" + m + "m＝" + (m * 100) + "cm にしてから " + cm + "cm をたします（十の位の 0 を抜かさないように注意！）。",
              stepSummary: (m * 100) + "cm ＋ " + cm + "cm ＝ " + ans + "cm",
              analogy: ANALOGIES.length, hints: []
            }
          };
        },
        function () {
          const L = pick([1, 2, 3, 4]);
          const mL = pick([30, 50, 70, 80, 90, 45]);
          const ans = L * 1000 + mL;
          return {
            id: nextId("su_s2"), patternId: "SU_advanced_S2_4", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 2, stepSlot: 4, level: 5, domain: "volume", direction: "down",
            promptSub: "Step 2（複名数トラップ：百の位の0に注意）",
            promptMain: L + "L " + mL + "mL ＝ ？ mL",
            hintShort: L + "L ＝ " + (L * 1000) + "mL に " + mL + "mL をたす",
            correctDisplay: ans + " mL", distractorDisplay: (L * 100 + mL) + " mL",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "mL" }], unitOptions: [],
            explain: {
              diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "custom",
              sourceVal: L, targetVal: ans, shiftSteps: null,
              ruleText: "1L＝1000mL なので、" + L + "L＝" + (L * 1000) + "mL に " + mL + "mL をたします（百の位の 0 に注意！）。",
              stepSummary: (L * 1000) + "mL ＋ " + mL + "mL ＝ " + ans + "mL",
              analogy: ANALOGIES.volume, hints: []
            }
          };
        }
      ],
      3: [
        /* 上級Step 3：2段階またぎ＋正方形の1辺から面積 */
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 3, slot: 0, domain: "area", diagramType: "area_squares", fromUnit: "km²", toUnit: "a", factor: 10000, op: "mul", sourceVal: pick([0.02, 0.03, 0.05, 0.08, 0.12, 0.25]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 3, slot: 1, domain: "area", diagramType: "area_squares", fromUnit: "ha", toUnit: "m²", factor: 10000, op: "mul", sourceVal: pick([0.02, 0.03, 0.05, 0.075, 0.008, 0.045]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 3, slot: 2, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "ha", factor: 10000, op: "div", sourceVal: pick([400, 600, 800, 1200, 2500, 3500]) }); },
        function () {
          const side = pick([20, 30, 40, 50, 60, 80]);
          const areaM2 = side * side;
          const areaA = roundClean(areaM2 / 100);
          return {
            id: nextId("su_s3"), patternId: "SU_advanced_S3_3", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 3, stepSlot: 3, level: 5, domain: "area", direction: "up",
            promptSub: "Step 3（正方形の面積 → a）",
            promptMain: "1辺が " + side + "m の正方形の面積は何 a？",
            hintShort: "まず m² を出して（" + side + "×" + side + "）、÷100 で a にする",
            correctDisplay: areaA + " a", distractorDisplay: areaM2 + " a",
            inputType: "number", fields: [{ kind: "number", answer: areaA, suffix: "a" }], unitOptions: [],
            explain: {
              diagramType: "area_squares", fromUnit: "m²", toUnit: "a", factor: 100, op: "div",
              sourceVal: areaM2, targetVal: areaA, shiftSteps: -2,
              ruleText: "まず正方形の面積を m² で出し、100m² ＝ 1a なので左へ2ケタ（÷100）動かします。",
              stepSummary: side + " × " + side + " ＝ " + areaM2 + "m² → ÷100 ＝ " + areaA + "a",
              analogy: ANALOGIES.area, hints: []
            }
          };
        },
        function () {
          const side = pick([200, 300, 400, 500, 600]);
          const areaM2 = side * side;
          const areaHa = roundClean(areaM2 / 10000);
          return {
            id: nextId("su_s3"), patternId: "SU_advanced_S3_4", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 3, stepSlot: 4, level: 5, domain: "area", direction: "up",
            promptSub: "Step 3（正方形の面積 → ha）",
            promptMain: "1辺が " + side + "m の正方形の面積は何 ha？",
            hintShort: "まず m² を出して、÷10000（左へ4ケタ）で ha にする",
            correctDisplay: areaHa + " ha", distractorDisplay: (areaHa * 10) + " ha",
            inputType: "number", fields: [{ kind: "number", answer: areaHa, suffix: "ha" }], unitOptions: [],
            explain: {
              diagramType: "area_squares", fromUnit: "m²", toUnit: "ha", factor: 10000, op: "div",
              sourceVal: areaM2, targetVal: areaHa, shiftSteps: -4,
              ruleText: "まず m² で面積を出し、1ha ＝ 10000m² なので左へ4ケタ（÷10000）動かします。",
              stepSummary: side + " × " + side + " ＝ " + areaM2 + "m² → ÷10000 ＝ " + areaHa + "ha",
              analogy: ANALOGIES.area, hints: []
            }
          };
        }
      ],
      4: [
        /* 上級Step 4：m³⇔cm³(0が6つ)、0またぎm³→L、直方体3辺から容積L */
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 4, slot: 0, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "cm³", factor: 1000000, op: "mul", sourceVal: pick([0.002, 0.004, 0.005, 0.008, 0.015, 0.025]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 4, slot: 1, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "L", factor: 1000, op: "mul", sourceVal: pick([0.02, 0.04, 0.05, 0.075, 0.008, 0.035]) }); },
        function () { return buildUnitStepQ({ tierId: "advanced", stepNum: 4, slot: 2, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "dL", factor: 10000, op: "mul", sourceVal: pick([0.02, 0.03, 0.05, 0.08, 0.12, 0.045]) }); },
        function () {
          const w = pick([10, 20, 25, 40]);
          const d = pick([20, 30, 40, 50]);
          const h = pick([10, 20, 30, 50]);
          const volCm3 = w * d * h;
          const volL = roundClean(volCm3 / 1000);
          return {
            id: nextId("su_s4"), patternId: "SU_advanced_S4_3", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 4, stepSlot: 3, level: 5, domain: "cubic_speed", direction: "up",
            promptSub: "Step 4（直方体の水そうの容積）",
            promptMain: "内のりが たて" + w + "cm・よこ" + d + "cm・高さ" + h + "cm の水そうは何 L？",
            hintShort: "たて×よこ×高さで cm³ を出し、÷1000（左へ3ケタ）で L",
            correctDisplay: fmtNum(volL) + " L", distractorDisplay: fmtNum(volL * 10) + " L",
            inputType: "number", fields: [{ kind: "number", answer: volL, suffix: "L" }], unitOptions: [],
            explain: {
              diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "div",
              sourceVal: volCm3, targetVal: volL, shiftSteps: -3,
              ruleText: "まず cm³ で体積を求め、1000cm³ ＝ 1L なので左へ3ケタ（÷1000）動かして L にします。",
              stepSummary: w + " × " + d + " × " + h + " ＝ " + volCm3 + "cm³ → ÷1000 ＝ " + fmtNum(volL) + "L",
              analogy: ANALOGIES.cubic_speed, hints: []
            }
          };
        },
        function () {
          const sideCm = pick([20, 30, 40, 50]);
          const volCm3 = sideCm * sideCm * sideCm;
          const volL = roundClean(volCm3 / 1000);
          return {
            id: nextId("su_s4"), patternId: "SU_advanced_S4_4", isStepUp: true, isChallenge: false,
            stepTier: "advanced", stepNum: 4, stepSlot: 4, level: 5, domain: "cubic_speed", direction: "up",
            promptSub: "Step 4（立方体の容器の容積）",
            promptMain: "内のりの1辺が " + sideCm + "cm の立方体の水そうは何 L？",
            hintShort: sideCm + "×" + sideCm + "×" + sideCm + " で cm³ を出し、÷1000 で L",
            correctDisplay: fmtNum(volL) + " L", distractorDisplay: fmtNum(volL * 10) + " L",
            inputType: "number", fields: [{ kind: "number", answer: volL, suffix: "L" }], unitOptions: [],
            explain: {
              diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "div",
              sourceVal: volCm3, targetVal: volL, shiftSteps: -3,
              ruleText: "1辺10cmの立方体が1Lなので、まず cm³ を計算してから ÷1000 で L に直します。",
              stepSummary: sideCm + " × " + sideCm + " × " + sideCm + " ＝ " + volCm3 + "cm³ → ÷1000 ＝ " + fmtNum(volL) + "L",
              analogy: ANALOGIES.cubic_speed, hints: []
            }
          };
        }
      ]
    }
  };

  /* ----------------------------------------------------------------------
     公開API：問題生成 ＆ 数値替え類題生成（元問題と必ず違う問題文を保証）
     ---------------------------------------------------------------------- */
  function getTierById(tierId) {
    return TIERS.find(function (t) { return t.id === tierId; }) || TIERS[0];
  }

  function getStepInfo(stepNum) {
    const n = Number(stepNum);
    return STEPS.find(function (s) { return s.step === n; }) || STEPS[0];
  }

  function generateQuestion(tierId, stepNum, slotIndex, excludePromptMain) {
    const tierObj = GENERATORS[tierId] || GENERATORS.basic;
    const stepList = tierObj[Number(stepNum)] || tierObj[1];
    const safeSlot = Math.max(0, Math.min(stepList.length - 1, Number(slotIndex) || 0));
    const genFn = stepList[safeSlot];

    let q = genFn();
    if (excludePromptMain) {
      for (let tries = 0; tries < 20; tries++) {
        if (q.promptMain !== excludePromptMain) break;
        q = genFn();
      }
    }
    return q;
  }

  /* 間違えた問題と同じ変換パターンの「数値だけ変えた類題」を生成 */
  function generateSimilarQuestion(prevQuestion) {
    if (!prevQuestion) return generateQuestion("basic", 1, 0, null);
    const nextQ = generateQuestion(
      prevQuestion.stepTier || "basic",
      prevQuestion.stepNum || 1,
      prevQuestion.stepSlot || 0,
      prevQuestion.promptMain
    );
    nextQ.isSimilarRetry = true;
    nextQ.promptSub = "類題チャレンジ（さっきの解き方で解いてみよう！）";
    return nextQ;
  }

  global.StepUpData = {
    TIERS: TIERS,
    STEPS: STEPS,
    QUESTIONS_PER_STEP: 5,
    getTierById: getTierById,
    getStepInfo: getStepInfo,
    generateQuestion: generateQuestion,
    generateSimilarQuestion: generateSimilarQuestion
  };
})(window);
