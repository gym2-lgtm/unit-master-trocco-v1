/* ==========================================================================
   data/units.js
   トロッコアドベンチャー：単位マスター
   全6レベル×8パターン（48パターン）＋ 最難関8カテゴリ（逆算作問エンジン）
   ※絵文字完全禁止・浮動小数誤差ゼロ・割り切れる数値保証
   ========================================================================== */

(function (global) {
  "use strict";

  /* ----------------------------------------------------------------------
     数値フォーマット・乱数ヘルパー
     ---------------------------------------------------------------------- */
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

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  let qSeq = 0;
  function nextQId(prefix) {
    qSeq += 1;
    return (prefix || "q") + "_" + Date.now().toString(36) + "_" + qSeq;
  }

  /* ----------------------------------------------------------------------
     6分野定義・単位換算マスター（等価別解判定用）
     ---------------------------------------------------------------------- */
  const DOMAINS = [
    { id: "length", name: "長さ", shortName: "長さ", color: "#2563eb" },
    { id: "volume", name: "かさ", shortName: "かさ", color: "#0284c7" },
    { id: "weight", name: "重さ", shortName: "重さ", color: "#d97706" },
    { id: "time", name: "時間", shortName: "時間", color: "#7c3aed" },
    { id: "area", name: "面積", shortName: "面積", color: "#15803d" },
    { id: "cubic_speed", name: "体積・容積・速さ", shortName: "体積・速さ", color: "#dc2626" }
  ];

  /* 各単位の基準単位に対する倍率（等価別解チェック用） */
  const UNIT_FAMILIES = {
    length: { base: "mm", map: { mm: 1, cm: 10, m: 1000, km: 1000000 } },
    volume: { base: "mL", map: { mL: 1, dL: 100, L: 1000, kL: 1000000, "cm³": 1, "m³": 1000000 } },
    weight: { base: "mg", map: { mg: 1, g: 1000, kg: 1000000, t: 1000000000 } },
    area: { base: "cm²", map: { "cm²": 1, "m²": 10000, a: 1000000, ha: 100000000, "km²": 10000000000 } },
    cubic: { base: "cm³", map: { "cm³": 1, mL: 1, dL: 100, L: 1000, kL: 1000000, "m³": 1000000 } },
    time: { base: "秒", map: { "秒": 1, "分": 60, "時間": 3600, "日": 86400 } }
  };

  function normalizeUnit(u) {
    return String(u || "")
      .trim()
      .replace(/cm2/gi, "cm²")
      .replace(/m2/gi, "m²")
      .replace(/km2/gi, "km²")
      .replace(/cm3/gi, "cm³")
      .replace(/m3/gi, "m³")
      .replace(/^ml$/i, "mL")
      .replace(/^dl$/i, "dL")
      .replace(/^l$/i, "L")
      .replace(/^kl$/i, "kL");
  }

  /* ----------------------------------------------------------------------
     身近なもののたとえ辞書
     ---------------------------------------------------------------------- */
  const ANALOGIES = {
    length: "1mmは1円玉のあつさ、1cmは小指のはば、1mは両手を広げたくらい、1kmは歩いて約12〜15分の距離です。",
    volume: "1mLはスポイト十数滴、1dLは紙コップ半分、1Lは牛乳パック1本分、1kLは25mプールの水より少ない大きなタンク1つ分です。",
    weight: "1gは1円玉1枚、1kgは1Lの牛乳パック1本分、1tは軽自動車1台くらいの重さです。",
    time: "時計の針は1周60分・1分60秒の60進法です。15分＝0.25時間、30分＝0.5時間、45分＝0.75時間と覚えると便利です。",
    area: "1a（100m²）は学校の教室より少し広い広さ、1ha（10000m²）は小学校の校庭1つ分、1km²はテーマパークほどの広さです。",
    cubic_speed: "1辺10cmの立方体（1000cm³）は牛乳パック1Lとぴったり同じ。1m³の立方体には牛乳パックが1000本（1000L）入ります。"
  };

  /* ----------------------------------------------------------------------
     ひっかけ（桁ずれ）数値生成ヘルパー
     ---------------------------------------------------------------------- */
  function makePower10Distractor(correctVal, shiftSteps, op) {
    const candidates = [];
    if (correctVal > 0) {
      candidates.push(roundClean(correctVal * 10));
      candidates.push(roundClean(correctVal / 10));
      if (Math.abs(shiftSteps) >= 2) {
        candidates.push(roundClean(correctVal * 100));
        candidates.push(roundClean(correctVal / 100));
      }
    }
    const valid = candidates.filter(function (v) {
      return v > 0 && v !== correctVal && fmtNum(v).length <= 10;
    });
    if (valid.length > 0) {
      /* もっとも引っかかりやすい ×10 か ÷10 を優先 */
      return valid[Math.floor(Math.random() * Math.min(2, valid.length))];
    }
    return roundClean(correctVal * 10 || 10);
  }

  /* 汎用10進法単一変換ビルダー */
  function buildDecimalConversion(opts) {
    const sourceVal = roundClean(opts.sourceVal);
    const factor = opts.factor;
    const isMul = opts.op === "mul";
    const answerVal = isMul ? roundClean(sourceVal * factor) : roundClean(sourceVal / factor);
    const shiftAbs = Math.round(Math.log10(factor));
    const shiftSteps = isMul ? shiftAbs : -shiftAbs;

    const distractorVal =
      typeof opts.customDistractor === "number" && opts.customDistractor !== answerVal
        ? roundClean(opts.customDistractor)
        : makePower10Distractor(answerVal, shiftSteps, opts.op);

    const ansStr = fmtNum(answerVal);
    const distStr = fmtNum(distractorVal);
    const srcStr = fmtNum(sourceVal);

    const ruleText = isMul
      ? "1 " + opts.fromUnit + " ＝ " + fmtNum(factor) + " " + opts.toUnit + " なので、" + fmtNum(factor) + "倍（小数点を右へ" + shiftAbs + "ケタ移動）します。"
      : fmtNum(factor) + " " + opts.fromUnit + " ＝ 1 " + opts.toUnit + " なので、" + fmtNum(factor) + "でわる（小数点を左へ" + shiftAbs + "ケタ移動）します。";

    const stepSummary = isMul
      ? srcStr + " × " + fmtNum(factor) + " ＝ " + ansStr + " " + opts.toUnit
      : srcStr + " ÷ " + fmtNum(factor) + " ＝ " + ansStr + " " + opts.toUnit;

    return {
      id: nextQId(opts.patternId),
      patternId: opts.patternId,
      level: opts.level,
      domain: opts.domain,
      direction: isMul ? "down" : "up",
      isChallenge: Boolean(opts.isChallenge),
      challengeCategory: opts.challengeCategory || null,
      promptSub: opts.promptSub || "正しい単位変換を選ぼう",
      promptMain: srcStr + " " + opts.fromUnit + " ＝ ？ " + opts.toUnit,
      hintShort: isMul
        ? "1" + opts.fromUnit + "＝" + fmtNum(factor) + opts.toUnit + "（右へ" + shiftAbs + "ケタ）"
        : fmtNum(factor) + opts.fromUnit + "＝1" + opts.toUnit + "（左へ" + shiftAbs + "ケタ）",
      correctDisplay: ansStr + " " + opts.toUnit,
      distractorDisplay: distStr + " " + opts.toUnit,
      inputType: "number",
      fields: [{ kind: "number", answer: answerVal, suffix: opts.toUnit }],
      unitOptions: [],
      explain: {
        diagramType: opts.diagramType,
        fromUnit: opts.fromUnit,
        toUnit: opts.toUnit,
        factor: factor,
        op: opts.op,
        sourceVal: sourceVal,
        targetVal: answerVal,
        shiftSteps: shiftSteps,
        ruleText: ruleText,
        stepSummary: stepSummary,
        analogy: ANALOGIES[opts.domain] || "",
        hints: opts.hints || [
          "まず、" + opts.fromUnit + " と " + opts.toUnit + " の関係を思い出そう。",
          ruleText,
          "計算の式：" + srcStr + (isMul ? " × " : " ÷ ") + fmtNum(factor)
        ]
      }
    };
  }

  /* ----------------------------------------------------------------------
     全6レベル定義（出発前30秒確認ボードの内容つき）
     ---------------------------------------------------------------------- */
  const LEVELS = [
    {
      id: 1,
      name: "Lv.1 長さ・かさの基本",
      grade: "小3基礎",
      subtitle: "整数で mm・cm・m・km と mL・dL・L をマスター",
      timeLimit: 8,
      diagramType: "stairs_length_volume",
      briefingRules: [
        "1cm ＝ 10mm、1m ＝ 100cm、1km ＝ 1000m（キロは1000倍！）",
        "1L ＝ 10dL ＝ 1000mL（1dL ＝ 100mL に要注意！）",
        "大きい単位 → 小さい単位は「かけ算（0が増える）」、逆は「わり算（0が減る）」"
      ]
    },
    {
      id: 2,
      name: "Lv.2 重さ・時間・複名数",
      grade: "小3〜4標準",
      subtitle: "mg・g・kg・t、60進法の時間、1m 5cmなどの複名数",
      timeLimit: 8,
      diagramType: "stairs_weight_time",
      briefingRules: [
        "重さはぜんぶ1000倍ずつ：1t ＝ 1000kg、1kg ＝ 1000g、1g ＝ 1000mg",
        "時間は60進法：1時間 ＝ 60分、1分 ＝ 60秒、1日 ＝ 24時間",
        "複名数のワナに注意：1m 5cm は 15cm ではなく 105cm（十の位の0を忘れない）"
      ]
    },
    {
      id: 3,
      name: "Lv.3 小数変換と面積",
      grade: "小4必須",
      subtitle: "小数の小数点移動と cm²・m²・a・ha・km² の階段",
      timeLimit: 7,
      diagramType: "area_squares",
      briefingRules: [
        "小数を10・100・1000倍するときは、小数点を右へ1・2・3ケタ動かす",
        "1m² ＝ 100cm × 100cm ＝ 10000cm²（0が4つ！）",
        "土地の面積は100倍階段：1a ＝ 100m²、1ha ＝ 100a ＝ 10000m²、1km² ＝ 100ha"
      ]
    },
    {
      id: 4,
      name: "Lv.4 体積と容積の橋渡し",
      grade: "小5必須",
      subtitle: "cm³・m³ と mL・dL・L・kL のつながりを完全理解",
      timeLimit: 7,
      diagramType: "cube_liter",
      briefingRules: [
        "1cm³ ＝ 1mL（まったく同じ大きさ！）、1dL ＝ 100cm³",
        "1L ＝ 1000cm³（10cm × 10cm × 10cm の立方体）",
        "1m³ ＝ 1000L ＝ 1kL ＝ 1000000cm³（0が6つ！）"
      ]
    },
    {
      id: 5,
      name: "Lv.5 時間小数・速さ・単位量",
      grade: "小5発展",
      subtitle: "0.25時間＝15分、時速⇔分速⇔秒速、人口密度の基礎",
      timeLimit: 6,
      diagramType: "clock",
      briefingRules: [
        "小数の時間 → 分は「×60」（0.25時間＝15分、0.5時間＝30分、0.75時間＝45分）",
        "分数時間 → 分も「×60」（例：2/3時間 ＝ 60 × 2/3 ＝ 40分）",
        "速さの変換：時速 → 分速は ÷60、分速 → 秒速も ÷60（逆は ×60）"
      ]
    },
    {
      id: 6,
      name: "Lv.6 全分野ミックス総合",
      grade: "総仕上げ上級",
      subtitle: "0をまたぐ小数・dL混同・時速⇔秒速など激似トラップ8系統",
      timeLimit: 5,
      diagramType: "speed_36",
      briefingRules: [
        "0.05km ＝ 50m、0.04t ＝ 40kg など「0をまたぐ小数点移動」を落ち着いて数える",
        "時速（km/時） ÷ 3.6 ＝ 秒速（m/秒）、秒速 × 3.6 ＝ 時速（km/時）",
        "正方形の1辺が 10m→1a、100m→1ha、1000m→1km² の対応を瞬時に引き出す"
      ]
    }
  ];

  /* ----------------------------------------------------------------------
     全48パターン定義（6レベル × 8パターン）
     ---------------------------------------------------------------------- */
  const PATTERNS = [
    /* ==================== Lv.1 長さ・かさの基本 ==================== */
    {
      id: "L1_P1", level: 1, domain: "length",
      title: "cm → mm（×10）", shortFormula: "1cm ＝ 10mm",
      generate: function () {
        const v = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 24, 35]);
        return buildDecimalConversion({
          patternId: "L1_P1", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "cm", toUnit: "mm", factor: 10, op: "mul", sourceVal: v
        });
      }
    },
    {
      id: "L1_P2", level: 1, domain: "length",
      title: "mm → cm（÷10）", shortFormula: "10mm ＝ 1cm",
      generate: function () {
        const ans = pick([2, 3, 4, 5, 6, 8, 9, 12, 15, 25, 30, 48]);
        return buildDecimalConversion({
          patternId: "L1_P2", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "mm", toUnit: "cm", factor: 10, op: "div", sourceVal: ans * 10
        });
      }
    },
    {
      id: "L1_P3", level: 1, domain: "length",
      title: "m → cm（×100）", shortFormula: "1m ＝ 100cm",
      generate: function () {
        const v = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 20]);
        return buildDecimalConversion({
          patternId: "L1_P3", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "m", toUnit: "cm", factor: 100, op: "mul", sourceVal: v
        });
      }
    },
    {
      id: "L1_P4", level: 1, domain: "length",
      title: "cm → m（÷100）", shortFormula: "100cm ＝ 1m",
      generate: function () {
        const ans = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 25]);
        return buildDecimalConversion({
          patternId: "L1_P4", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "cm", toUnit: "m", factor: 100, op: "div", sourceVal: ans * 100
        });
      }
    },
    {
      id: "L1_P5", level: 1, domain: "length",
      title: "km → m（×1000）", shortFormula: "1km ＝ 1000m",
      generate: function () {
        const v = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15]);
        return buildDecimalConversion({
          patternId: "L1_P5", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "km", toUnit: "m", factor: 1000, op: "mul", sourceVal: v
        });
      }
    },
    {
      id: "L1_P6", level: 1, domain: "length",
      title: "m → km（÷1000）", shortFormula: "1000m ＝ 1km",
      generate: function () {
        const ans = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 20]);
        return buildDecimalConversion({
          patternId: "L1_P6", level: 1, domain: "length", diagramType: "stairs_length",
          fromUnit: "m", toUnit: "km", factor: 1000, op: "div", sourceVal: ans * 1000
        });
      }
    },
    {
      id: "L1_P7", level: 1, domain: "volume",
      title: "L ⇔ dL（×10・÷10）", shortFormula: "1L ＝ 10dL",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 20]);
        return buildDecimalConversion({
          patternId: "L1_P7", level: 1, domain: "volume", diagramType: "stairs_volume",
          fromUnit: isMul ? "L" : "dL", toUnit: isMul ? "dL" : "L",
          factor: 10, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 10
        });
      }
    },
    {
      id: "L1_P8", level: 1, domain: "volume",
      title: "L ⇔ mL（×1000・÷1000）", shortFormula: "1L ＝ 1000mL",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]);
        return buildDecimalConversion({
          patternId: "L1_P8", level: 1, domain: "volume", diagramType: "stairs_volume",
          fromUnit: isMul ? "L" : "mL", toUnit: isMul ? "mL" : "L",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 1000
        });
      }
    },

    /* ==================== Lv.2 重さ・時間・複名数 ==================== */
    {
      id: "L2_P1", level: 2, domain: "weight",
      title: "kg ⇔ g（×1000・÷1000）", shortFormula: "1kg ＝ 1000g",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 15]);
        return buildDecimalConversion({
          patternId: "L2_P1", level: 2, domain: "weight", diagramType: "stairs_weight",
          fromUnit: isMul ? "kg" : "g", toUnit: isMul ? "g" : "kg",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 1000
        });
      }
    },
    {
      id: "L2_P2", level: 2, domain: "weight",
      title: "t ⇔ kg（×1000・÷1000）", shortFormula: "1t ＝ 1000kg",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 10, 12]);
        return buildDecimalConversion({
          patternId: "L2_P2", level: 2, domain: "weight", diagramType: "stairs_weight",
          fromUnit: isMul ? "t" : "kg", toUnit: isMul ? "kg" : "t",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 1000
        });
      }
    },
    {
      id: "L2_P3", level: 2, domain: "weight",
      title: "g ⇔ mg（×1000・÷1000）", shortFormula: "1g ＝ 1000mg",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 9, 15]);
        return buildDecimalConversion({
          patternId: "L2_P3", level: 2, domain: "weight", diagramType: "stairs_weight",
          fromUnit: isMul ? "g" : "mg", toUnit: isMul ? "mg" : "g",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 1000
        });
      }
    },
    {
      id: "L2_P4", level: 2, domain: "time",
      title: "分 ⇔ 秒（60進法）", shortFormula: "1分 ＝ 60秒",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const mins = pick([2, 3, 4, 5, 6, 7, 8, 9, 10]);
        const secs = mins * 60;
        const ans = isMul ? secs : mins;
        const dist = isMul ? mins * 100 : mins + pick([1, 2]);
        return {
          id: nextQId("L2_P4"), patternId: "L2_P4", level: 2, domain: "time",
          direction: isMul ? "down" : "up", isChallenge: false, challengeCategory: null,
          promptSub: "時間の変換（1分＝60秒）",
          promptMain: isMul ? mins + " 分 ＝ ？ 秒" : secs + " 秒 ＝ ？ 分",
          hintShort: isMul ? "1分＝60秒 なので ×60" : "60秒＝1分 なので ÷60",
          correctDisplay: ans + (isMul ? " 秒" : " 分"),
          distractorDisplay: dist + (isMul ? " 秒" : " 分"),
          inputType: "number",
          fields: [{ kind: "number", answer: ans, suffix: isMul ? "秒" : "分" }],
          unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: isMul ? "分" : "秒", toUnit: isMul ? "秒" : "分",
            factor: 60, op: isMul ? "mul" : "div", sourceVal: isMul ? mins : secs, targetVal: ans, shiftSteps: null,
            ruleText: "時間は100ではなく60でくり上がる60進法です。1分＝60秒を使います。",
            stepSummary: isMul ? mins + " × 60 ＝ " + secs + " 秒" : secs + " ÷ 60 ＝ " + mins + " 分",
            analogy: ANALOGIES.time,
            hints: ["1分は何秒かな？（100ではないよ）", "1分＝60秒です。", isMul ? mins + " × 60 を計算しよう。" : secs + " ÷ 60 を計算しよう。"]
          }
        };
      }
    },
    {
      id: "L2_P5", level: 2, domain: "time",
      title: "時間 ⇔ 分（60進法）", shortFormula: "1時間 ＝ 60分",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const hrs = pick([2, 3, 4, 5, 6, 7, 8]);
        const mins = hrs * 60;
        const ans = isMul ? mins : hrs;
        const dist = isMul ? hrs * 100 : hrs + 1;
        return {
          id: nextQId("L2_P5"), patternId: "L2_P5", level: 2, domain: "time",
          direction: isMul ? "down" : "up", isChallenge: false, challengeCategory: null,
          promptSub: "時間の変換（1時間＝60分）",
          promptMain: isMul ? hrs + " 時間 ＝ ？ 分" : mins + " 分 ＝ ？ 時間",
          hintShort: isMul ? "1時間＝60分 なので ×60" : "60分＝1時間 なので ÷60",
          correctDisplay: ans + (isMul ? " 分" : " 時間"),
          distractorDisplay: dist + (isMul ? " 分" : " 時間"),
          inputType: "number",
          fields: [{ kind: "number", answer: ans, suffix: isMul ? "分" : "時間" }],
          unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: isMul ? "時間" : "分", toUnit: isMul ? "分" : "時間",
            factor: 60, op: isMul ? "mul" : "div", sourceVal: isMul ? hrs : mins, targetVal: ans, shiftSteps: null,
            ruleText: "時計の長い針が1周すると1時間＝60分です（60進法）。",
            stepSummary: isMul ? hrs + " × 60 ＝ " + mins + " 分" : mins + " ÷ 60 ＝ " + hrs + " 時間",
            analogy: ANALOGIES.time,
            hints: ["1時間は何分かな？", "1時間＝60分です。", isMul ? hrs + " × 60 を計算しよう。" : mins + " ÷ 60 を計算しよう。"]
          }
        };
      }
    },
    {
      id: "L2_P6", level: 2, domain: "time",
      title: "日 ⇔ 時間（×24・÷24）", shortFormula: "1日 ＝ 24時間",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const days = pick([2, 3, 4, 5, 7]);
        const hrs = days * 24;
        const ans = isMul ? hrs : days;
        const dist = isMul ? days * 12 : days * 2;
        return {
          id: nextQId("L2_P6"), patternId: "L2_P6", level: 2, domain: "time",
          direction: isMul ? "down" : "up", isChallenge: false, challengeCategory: null,
          promptSub: "日と時間の変換（1日＝24時間）",
          promptMain: isMul ? days + " 日 ＝ ？ 時間" : hrs + " 時間 ＝ ？ 日",
          hintShort: "1日 ＝ 24時間（午前12時間＋午後12時間）",
          correctDisplay: ans + (isMul ? " 時間" : " 日"),
          distractorDisplay: dist + (isMul ? " 時間" : " 日"),
          inputType: "number",
          fields: [{ kind: "number", answer: ans, suffix: isMul ? "時間" : "日" }],
          unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: isMul ? "日" : "時間", toUnit: isMul ? "時間" : "日",
            factor: 24, op: isMul ? "mul" : "div", sourceVal: isMul ? days : hrs, targetVal: ans, shiftSteps: null,
            ruleText: "1日は午前12時間＋午後12時間で、ちょうど24時間です。",
            stepSummary: isMul ? days + " × 24 ＝ " + hrs + " 時間" : hrs + " ÷ 24 ＝ " + days + " 日",
            analogy: "時計の短い針が2周すると1日（24時間）になります。",
            hints: ["1日は何時間かな？", "1日＝24時間です。", isMul ? days + " × 24 を計算しよう。" : hrs + " ÷ 24 を計算しよう。"]
          }
        };
      }
    },
    {
      id: "L2_P7", level: 2, domain: "length",
      title: "長さ・かさの複名数", shortFormula: "1m 5cm ＝ 105cm",
      generate: function () {
        const kind = pick(["m_cm", "km_m", "L_dL", "L_mL"]);
        if (kind === "m_cm") {
          const m = randInt(1, 5);
          const cm = pick([3, 5, 7, 8, 9, 15, 25]);
          const ans = m * 100 + cm;
          const trap = cm < 10 ? m * 10 + cm : m * 1000 + cm;
          return {
            id: nextQId("L2_P7"), patternId: "L2_P7", level: 2, domain: "length",
            direction: "down", isChallenge: false, challengeCategory: null,
            promptSub: "複名数をひとつの単位に直そう",
            promptMain: m + "m " + cm + "cm ＝ ？ cm",
            hintShort: m + "m ＝ " + (m * 100) + "cm に " + cm + "cm をたす",
            correctDisplay: ans + " cm", distractorDisplay: trap + " cm",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "cm" }], unitOptions: [],
            explain: {
              diagramType: "stairs_length", fromUnit: "m", toUnit: "cm", factor: 100, op: "custom",
              sourceVal: m, targetVal: ans, shiftSteps: null,
              ruleText: "複名数を直すときは、大きい単位を先にそろえてからたし算します。" + m + "m＝" + (m * 100) + "cm です。",
              stepSummary: (m * 100) + "cm ＋ " + cm + "cm ＝ " + ans + "cm",
              analogy: ANALOGIES.length,
              hints: ["まず " + m + "m を cm に直そう。", m + "m ＝ " + (m * 100) + "cm だよ。", (m * 100) + " ＋ " + cm + " を計算しよう。"]
            }
          };
        }
        if (kind === "km_m") {
          const km = randInt(1, 4);
          const m = pick([40, 50, 80, 250, 300]);
          const ans = km * 1000 + m;
          const trap = m < 100 ? km * 100 + m : km * 10000 + m;
          return {
            id: nextQId("L2_P7"), patternId: "L2_P7", level: 2, domain: "length",
            direction: "down", isChallenge: false, challengeCategory: null,
            promptSub: "複名数をひとつの単位に直そう",
            promptMain: km + "km " + m + "m ＝ ？ m",
            hintShort: km + "km ＝ " + (km * 1000) + "m に " + m + "m をたす",
            correctDisplay: ans + " m", distractorDisplay: trap + " m",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "m" }], unitOptions: [],
            explain: {
              diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "custom",
              sourceVal: km, targetVal: ans, shiftSteps: null,
              ruleText: "1km＝1000m なので、千の位に " + km + " を置いて、残りの " + m + "m をたします（百の位の0に注意）。",
              stepSummary: (km * 1000) + "m ＋ " + m + "m ＝ " + ans + "m",
              analogy: ANALOGIES.length,
              hints: ["まず " + km + "km を m に直そう。", km + "km ＝ " + (km * 1000) + "m だよ。", (km * 1000) + " ＋ " + m + " を計算しよう。"]
            }
          };
        }
        if (kind === "L_dL") {
          const L = randInt(1, 6);
          const dL = randInt(2, 8);
          const ans = L * 10 + dL;
          const trap = L * 100 + dL;
          return {
            id: nextQId("L2_P7"), patternId: "L2_P7", level: 2, domain: "volume",
            direction: "down", isChallenge: false, challengeCategory: null,
            promptSub: "複名数をひとつの単位に直そう",
            promptMain: L + "L " + dL + "dL ＝ ？ dL",
            hintShort: "1L ＝ 10dL なので " + (L * 10) + "dL ＋ " + dL + "dL",
            correctDisplay: ans + " dL", distractorDisplay: trap + " dL",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "dL" }], unitOptions: [],
            explain: {
              diagramType: "stairs_volume", fromUnit: "L", toUnit: "dL", factor: 10, op: "custom",
              sourceVal: L, targetVal: ans, shiftSteps: null,
              ruleText: "1L ＝ 10dL なので、" + L + "L は " + (L * 10) + "dL です。",
              stepSummary: (L * 10) + "dL ＋ " + dL + "dL ＝ " + ans + "dL",
              analogy: ANALOGIES.volume,
              hints: ["1L は何 dL かな？", L + "L ＝ " + (L * 10) + "dL だよ。", (L * 10) + " ＋ " + dL + " を計算しよう。"]
            }
          };
        }
        const L2 = randInt(1, 4);
        const mL2 = pick([50, 80, 200, 350, 500]);
        const ans2 = L2 * 1000 + mL2;
        const trap2 = mL2 < 100 ? L2 * 100 + mL2 : L2 * 10000 + mL2;
        return {
          id: nextQId("L2_P7"), patternId: "L2_P7", level: 2, domain: "volume",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "複名数をひとつの単位に直そう",
          promptMain: L2 + "L " + mL2 + "mL ＝ ？ mL",
          hintShort: "1L ＝ 1000mL なので " + (L2 * 1000) + "mL ＋ " + mL2 + "mL",
          correctDisplay: ans2 + " mL", distractorDisplay: trap2 + " mL",
          inputType: "number", fields: [{ kind: "number", answer: ans2, suffix: "mL" }], unitOptions: [],
          explain: {
            diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "custom",
            sourceVal: L2, targetVal: ans2, shiftSteps: null,
            ruleText: "1L ＝ 1000mL なので、" + L2 + "L ＝ " + (L2 * 1000) + "mL に " + mL2 + "mL をたします。",
            stepSummary: (L2 * 1000) + "mL ＋ " + mL2 + "mL ＝ " + ans2 + "mL",
            analogy: ANALOGIES.volume,
            hints: ["1L ＝ 1000mL だよ。", L2 + "L ＝ " + (L2 * 1000) + "mL になるね。", (L2 * 1000) + " ＋ " + mL2 + " を計算しよう。"]
          }
        };
      }
    },
    {
      id: "L2_P8", level: 2, domain: "weight",
      title: "身近なものの適切な単位", shortFormula: "牛乳パック1本 ＝ 1L",
      generate: function () {
        const items = [
          { text: "ふつうの牛乳パック1本のかさは 1 [ ？ ]", ans: "L", dist: "mL", opts: ["mL", "dL", "L", "kL"], dom: "volume", note: "牛乳パック1本は 1L（＝1000mL）です。1mLはたった数滴の量です。" },
          { text: "ペットボトル1本のかさは 500 [ ？ ]", ans: "mL", dist: "dL", opts: ["mL", "dL", "L", "kL"], dom: "volume", note: "500mLはちょうど 0.5L（5dL）です。500dLだと50L（浴そう並み）になってしまいます。" },
          { text: "新しいえんぴつ1本の長さは 17 [ ？ ]", ans: "cm", dist: "mm", opts: ["mm", "cm", "m", "km"], dom: "length", note: "えんぴつの長さは約17cm（170mm）です。17mmだと2cm未満の超ミニサイズです。" },
          { text: "1円玉1枚のあつさは 約 1.5 [ ？ ]", ans: "mm", dist: "cm", opts: ["mm", "cm", "m", "km"], dom: "length", note: "1円玉のあつさは約1.5mm（直径が2cm）です。" },
          { text: "小学校の25mプールの長さは 25 [ ？ ]", ans: "m", dist: "km", opts: ["mm", "cm", "m", "km"], dom: "length", note: "25kmだとフルマラソンの半分以上になってしまいます。プールは 25m です。" },
          { text: "1円玉1枚の重さは ちょうど 1 [ ？ ]", ans: "g", dist: "kg", opts: ["mg", "g", "kg", "t"], dom: "weight", note: "1円玉はぴったり 1g です。1kgは1円玉1000枚分の重さです。" },
          { text: "ランドセルと教科書の重さは 約 4 [ ？ ]", ans: "kg", dist: "g", opts: ["mg", "g", "kg", "t"], dom: "weight", note: "ランドセルは約4kg（4000g）です。4gだと1円玉4枚分しかありません。" },
          { text: "大人のアフリカゾウ1頭の重さは 約 5 [ ？ ]", ans: "t", dist: "kg", opts: ["mg", "g", "kg", "t"], dom: "weight", note: "ゾウは5000kg＝5t もあります。5kgだと小さめの犬や猫くらいです。" }
        ];
        const it = pick(items);
        return {
          id: nextQId("L2_P8"), patternId: "L2_P8", level: 2, domain: it.dom,
          direction: "mixed", isChallenge: false, challengeCategory: null,
          promptSub: "あてはまる単位を選ぼう",
          promptMain: it.text,
          hintShort: "身近な大きさを頭の中でイメージしてみよう",
          correctDisplay: it.ans, distractorDisplay: it.dist,
          inputType: "unit",
          fields: [{ kind: "unit", answer: it.ans }],
          unitOptions: it.opts,
          explain: {
            diagramType: it.dom === "length" ? "stairs_length" : it.dom === "volume" ? "stairs_volume" : "stairs_weight",
            fromUnit: it.ans, toUnit: it.ans, factor: 1, op: "custom", sourceVal: 1, targetVal: 1, shiftSteps: null,
            ruleText: it.note,
            stepSummary: "正解の単位：" + it.ans,
            analogy: ANALOGIES[it.dom] || "",
            hints: ["大きすぎたり小さすぎたりしない単位を思い浮かべよう。", it.note, "正解は " + it.ans + " だよ。"]
          }
        };
      }
    },

    /* ==================== Lv.3 小数変換と面積 ==================== */
    {
      id: "L3_P1", level: 3, domain: "length",
      title: "長さの小数変換（km・m・cm）", shortFormula: "1.2km ＝ 1200m",
      generate: function () {
        const type = pick(["km_m_mul", "m_km_div", "m_cm_mul", "cm_m_div"]);
        if (type === "km_m_mul") {
          const v = pick([0.5, 0.8, 1.2, 1.5, 2.4, 3.6, 0.25, 1.75]);
          return buildDecimalConversion({ patternId: "L3_P1", level: 3, domain: "length", diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "mul", sourceVal: v });
        }
        if (type === "m_km_div") {
          const v = pick([300, 500, 750, 1200, 1500, 2400, 3250, 450]);
          return buildDecimalConversion({ patternId: "L3_P1", level: 3, domain: "length", diagramType: "stairs_length", fromUnit: "m", toUnit: "km", factor: 1000, op: "div", sourceVal: v });
        }
        if (type === "m_cm_mul") {
          const v = pick([0.4, 0.7, 1.2, 1.5, 2.3, 3.8, 0.25, 1.45]);
          return buildDecimalConversion({ patternId: "L3_P1", level: 3, domain: "length", diagramType: "stairs_length", fromUnit: "m", toUnit: "cm", factor: 100, op: "mul", sourceVal: v });
        }
        const v2 = pick([40, 75, 120, 150, 230, 385, 65]);
        return buildDecimalConversion({ patternId: "L3_P1", level: 3, domain: "length", diagramType: "stairs_length", fromUnit: "cm", toUnit: "m", factor: 100, op: "div", sourceVal: v2 });
      }
    },
    {
      id: "L3_P2", level: 3, domain: "volume",
      title: "かさの小数変換（L・dL・mL）", shortFormula: "2.5L ＝ 2500mL / 1dL ＝ 100mL",
      generate: function () {
        const type = pick(["L_mL_mul", "mL_L_div", "dL_mL_mul", "mL_dL_div", "L_dL_mul"]);
        if (type === "L_mL_mul") {
          return buildDecimalConversion({ patternId: "L3_P2", level: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "mul", sourceVal: pick([0.3, 0.5, 1.2, 1.5, 2.4, 2.5, 0.75, 1.25]) });
        }
        if (type === "mL_L_div") {
          return buildDecimalConversion({ patternId: "L3_P2", level: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: "mL", toUnit: "L", factor: 1000, op: "div", sourceVal: pick([200, 500, 750, 1200, 1500, 2500, 3400]) });
        }
        if (type === "dL_mL_mul") {
          return buildDecimalConversion({ patternId: "L3_P2", level: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: "dL", toUnit: "mL", factor: 100, op: "mul", sourceVal: pick([2, 3, 4, 5, 7, 1.5, 2.5, 3.6]) });
        }
        if (type === "mL_dL_div") {
          return buildDecimalConversion({ patternId: "L3_P2", level: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: "mL", toUnit: "dL", factor: 100, op: "div", sourceVal: pick([200, 300, 450, 600, 750, 1200]) });
        }
        return buildDecimalConversion({ patternId: "L3_P2", level: 3, domain: "volume", diagramType: "stairs_volume", fromUnit: "L", toUnit: "dL", factor: 10, op: "mul", sourceVal: pick([0.4, 0.8, 1.5, 2.3, 3.7]) });
      }
    },
    {
      id: "L3_P3", level: 3, domain: "weight",
      title: "重さの小数変換（t・kg・g）", shortFormula: "0.45kg ＝ 450g",
      generate: function () {
        const type = pick(["kg_g_mul", "g_kg_div", "t_kg_mul", "kg_t_div"]);
        if (type === "kg_g_mul") {
          return buildDecimalConversion({ patternId: "L3_P3", level: 3, domain: "weight", diagramType: "stairs_weight", fromUnit: "kg", toUnit: "g", factor: 1000, op: "mul", sourceVal: pick([0.3, 0.45, 0.8, 1.2, 1.5, 2.35, 3.4]) });
        }
        if (type === "g_kg_div") {
          return buildDecimalConversion({ patternId: "L3_P3", level: 3, domain: "weight", diagramType: "stairs_weight", fromUnit: "g", toUnit: "kg", factor: 1000, op: "div", sourceVal: pick([250, 450, 600, 800, 1200, 1750, 2500]) });
        }
        if (type === "t_kg_mul") {
          return buildDecimalConversion({ patternId: "L3_P3", level: 3, domain: "weight", diagramType: "stairs_weight", fromUnit: "t", toUnit: "kg", factor: 1000, op: "mul", sourceVal: pick([0.5, 0.8, 1.2, 1.5, 2.4, 3.5]) });
        }
        return buildDecimalConversion({ patternId: "L3_P3", level: 3, domain: "weight", diagramType: "stairs_weight", fromUnit: "kg", toUnit: "t", factor: 1000, op: "div", sourceVal: pick([500, 800, 1200, 1500, 2500, 3600]) });
      }
    },
    {
      id: "L3_P4", level: 3, domain: "area",
      title: "m² ⇔ cm²（0が4つ・×10000）", shortFormula: "1m² ＝ 10000cm²",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 0.5, 1.5]);
        return buildDecimalConversion({
          patternId: "L3_P4", level: 3, domain: "area", diagramType: "area_squares",
          fromUnit: isMul ? "m²" : "cm²", toUnit: isMul ? "cm²" : "m²",
          factor: 10000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 10000),
          customDistractor: isMul ? roundClean(base * 100) : roundClean(base * 100)
        });
      }
    },
    {
      id: "L3_P5", level: 3, domain: "area",
      title: "a ⇔ m²（×100・÷100）", shortFormula: "1a ＝ 100m²",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 12, 15, 25]);
        return buildDecimalConversion({
          patternId: "L3_P5", level: 3, domain: "area", diagramType: "area_squares",
          fromUnit: isMul ? "a" : "m²", toUnit: isMul ? "m²" : "a",
          factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? base : base * 100
        });
      }
    },
    {
      id: "L3_P6", level: 3, domain: "area",
      title: "ha ⇔ a（×100・÷100）", shortFormula: "1ha ＝ 100a",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 12, 1.5, 2.5]);
        return buildDecimalConversion({
          patternId: "L3_P6", level: 3, domain: "area", diagramType: "area_squares",
          fromUnit: isMul ? "ha" : "a", toUnit: isMul ? "a" : "ha",
          factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 100)
        });
      }
    },
    {
      id: "L3_P7", level: 3, domain: "area",
      title: "ha ⇔ m²（×10000・÷10000）", shortFormula: "1ha ＝ 10000m²",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 1.5]);
        return buildDecimalConversion({
          patternId: "L3_P7", level: 3, domain: "area", diagramType: "area_squares",
          fromUnit: isMul ? "ha" : "m²", toUnit: isMul ? "m²" : "ha",
          factor: 10000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 10000),
          customDistractor: isMul ? roundClean(base * 1000) : roundClean(base * 10)
        });
      }
    },
    {
      id: "L3_P8", level: 3, domain: "area",
      title: "km² ⇔ ha（×100・÷100）", shortFormula: "1km² ＝ 100ha",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 12, 0.5, 1.5]);
        return buildDecimalConversion({
          patternId: "L3_P8", level: 3, domain: "area", diagramType: "area_squares",
          fromUnit: isMul ? "km²" : "ha", toUnit: isMul ? "ha" : "km²",
          factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 100)
        });
      }
    },

    /* ==================== Lv.4 体積と容積の橋渡し ==================== */
    {
      id: "L4_P1", level: 4, domain: "cubic_speed",
      title: "m³ ⇔ cm³（0が6つ・×1000000）", shortFormula: "1m³ ＝ 1000000cm³",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([1, 2, 3, 4, 5, 6, 0.5]);
        return buildDecimalConversion({
          patternId: "L4_P1", level: 4, domain: "cubic_speed", diagramType: "cube_liter",
          fromUnit: isMul ? "m³" : "cm³", toUnit: isMul ? "cm³" : "m³",
          factor: 1000000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 1000000),
          customDistractor: isMul ? roundClean(base * 10000) : roundClean(base * 100)
        });
      }
    },
    {
      id: "L4_P2", level: 4, domain: "cubic_speed",
      title: "L ⇔ cm³（×1000・÷1000）", shortFormula: "1L ＝ 1000cm³",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 12, 1.5, 2.5]);
        return buildDecimalConversion({
          patternId: "L4_P2", level: 4, domain: "cubic_speed", diagramType: "cube_liter",
          fromUnit: isMul ? "L" : "cm³", toUnit: isMul ? "cm³" : "L",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 1000)
        });
      }
    },
    {
      id: "L4_P3", level: 4, domain: "cubic_speed",
      title: "mL ⇔ cm³（まったく同じ！）", shortFormula: "1mL ＝ 1cm³",
      generate: function () {
        const toCm3 = Math.random() < 0.5;
        const v = pick([50, 120, 250, 350, 500, 750, 1200]);
        const fromU = toCm3 ? "mL" : "cm³";
        const toU = toCm3 ? "cm³" : "mL";
        return {
          id: nextQId("L4_P3"), patternId: "L4_P3", level: 4, domain: "cubic_speed",
          direction: "mixed", isChallenge: false, challengeCategory: null,
          promptSub: "体積と容積の変換（1cm³＝1mL）",
          promptMain: v + " " + fromU + " ＝ ？ " + toU,
          hintShort: "1cm³ と 1mL はまったく同じ大きさ（1倍）！",
          correctDisplay: v + " " + toU,
          distractorDisplay: (Math.random() < 0.5 ? v * 10 : v / 10) + " " + toU,
          inputType: "number", fields: [{ kind: "number", answer: v, suffix: toU }], unitOptions: [],
          explain: {
            diagramType: "cube_liter", fromUnit: fromU, toUnit: toU, factor: 1, op: "custom",
            sourceVal: v, targetVal: v, shiftSteps: 0,
            ruleText: "1cm³ と 1mL はまったく同じ大きさです。数字は変えずにそのまま答えます。",
            stepSummary: v + " " + fromU + " ＝ " + v + " " + toU,
            analogy: ANALOGIES.cubic_speed,
            hints: ["1L＝1000cm³、1L＝1000mL だから…", "1cm³ と 1mL はぴったり同じ大きさだよ。", "数字をそのまま書こう。"]
          }
        };
      }
    },
    {
      id: "L4_P4", level: 4, domain: "cubic_speed",
      title: "dL ⇔ cm³（×100・÷100）", shortFormula: "1dL ＝ 100cm³",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 12, 1.5, 2.5]);
        return buildDecimalConversion({
          patternId: "L4_P4", level: 4, domain: "cubic_speed", diagramType: "cube_liter",
          fromUnit: isMul ? "dL" : "cm³", toUnit: isMul ? "cm³" : "dL",
          factor: 100, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 100)
        });
      }
    },
    {
      id: "L4_P5", level: 4, domain: "cubic_speed",
      title: "m³ ⇔ L（×1000・÷1000）", shortFormula: "1m³ ＝ 1000L",
      generate: function () {
        const isMul = Math.random() < 0.5;
        const base = pick([2, 3, 4, 5, 6, 8, 1.5, 2.4]);
        return buildDecimalConversion({
          patternId: "L4_P5", level: 4, domain: "cubic_speed", diagramType: "cube_liter",
          fromUnit: isMul ? "m³" : "L", toUnit: isMul ? "L" : "m³",
          factor: 1000, op: isMul ? "mul" : "div", sourceVal: isMul ? base : roundClean(base * 1000)
        });
      }
    },
    {
      id: "L4_P6", level: 4, domain: "cubic_speed",
      title: "kL ⇔ L ⇔ m³", shortFormula: "1kL ＝ 1000L ＝ 1m³",
      generate: function () {
        const mode = pick(["kL_L_mul", "L_kL_div", "kL_m3"]);
        if (mode === "kL_L_mul") {
          return buildDecimalConversion({ patternId: "L4_P6", level: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "kL", toUnit: "L", factor: 1000, op: "mul", sourceVal: pick([2, 3, 4, 5, 1.5, 2.5, 0.8]) });
        }
        if (mode === "L_kL_div") {
          return buildDecimalConversion({ patternId: "L4_P6", level: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "L", toUnit: "kL", factor: 1000, op: "div", sourceVal: pick([2000, 3500, 4000, 500, 1200, 6000]) });
        }
        const v = pick([2, 3.5, 4, 6, 8.5, 12]);
        return {
          id: nextQId("L4_P6"), patternId: "L4_P6", level: 4, domain: "cubic_speed",
          direction: "mixed", isChallenge: false, challengeCategory: null,
          promptSub: "kL と m³ の関係（1kL＝1m³）",
          promptMain: fmtNum(v) + " kL ＝ ？ m³",
          hintShort: "1kL ＝ 1000L、1m³ ＝ 1000L だから同じ大きさ！",
          correctDisplay: fmtNum(v) + " m³",
          distractorDisplay: fmtNum(v * 1000) + " m³",
          inputType: "number", fields: [{ kind: "number", answer: v, suffix: "m³" }], unitOptions: [],
          explain: {
            diagramType: "cube_liter", fromUnit: "kL", toUnit: "m³", factor: 1, op: "custom",
            sourceVal: v, targetVal: v, shiftSteps: 0,
            ruleText: "1kL＝1000L、1m³＝1000L なので、1kL と 1m³ はまったく同じ大きさです。",
            stepSummary: fmtNum(v) + " kL ＝ " + fmtNum(v) + " m³",
            analogy: ANALOGIES.cubic_speed,
            hints: ["1kLは何Lかな？", "1m³も1000Lだから、1kL＝1m³だよ。", "数字をそのまま書こう。"]
          }
        };
      }
    },
    {
      id: "L4_P7", level: 4, domain: "area",
      title: "小数の面積広域変換（ha・a・m²）", shortFormula: "0.3ha ＝ 3000m²",
      generate: function () {
        const mode = pick(["ha_m2", "a_ha", "km2_ha", "m2_a"]);
        if (mode === "ha_m2") {
          return buildDecimalConversion({ patternId: "L4_P7", level: 4, domain: "area", diagramType: "area_squares", fromUnit: "ha", toUnit: "m²", factor: 10000, op: "mul", sourceVal: pick([0.2, 0.3, 0.45, 0.75, 1.2, 2.5]) });
        }
        if (mode === "a_ha") {
          return buildDecimalConversion({ patternId: "L4_P7", level: 4, domain: "area", diagramType: "area_squares", fromUnit: "a", toUnit: "ha", factor: 100, op: "div", sourceVal: pick([50, 80, 150, 240, 350, 75]) });
        }
        if (mode === "km2_ha") {
          return buildDecimalConversion({ patternId: "L4_P7", level: 4, domain: "area", diagramType: "area_squares", fromUnit: "km²", toUnit: "ha", factor: 100, op: "mul", sourceVal: pick([0.05, 0.12, 0.35, 0.8, 1.4, 2.5]) });
        }
        return buildDecimalConversion({ patternId: "L4_P7", level: 4, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "a", factor: 100, op: "div", sourceVal: pick([45, 80, 150, 240, 360, 50]) });
      }
    },
    {
      id: "L4_P8", level: 4, domain: "cubic_speed",
      title: "小数の体積・容積変換", shortFormula: "0.6m³ ＝ 600L",
      generate: function () {
        const mode = pick(["m3_L", "L_m3", "cm3_L"]);
        if (mode === "m3_L") {
          return buildDecimalConversion({ patternId: "L4_P8", level: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "L", factor: 1000, op: "mul", sourceVal: pick([0.2, 0.45, 0.6, 0.8, 1.25, 2.5]) });
        }
        if (mode === "L_m3") {
          return buildDecimalConversion({ patternId: "L4_P8", level: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "L", toUnit: "m³", factor: 1000, op: "div", sourceVal: pick([250, 500, 750, 1200, 1800, 2400]) });
        }
        return buildDecimalConversion({ patternId: "L4_P8", level: 4, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "div", sourceVal: pick([250, 500, 750, 1200, 2400, 3500]) });
      }
    },

    /* ==================== Lv.5 時間小数・速さ・単位量 ==================== */
    {
      id: "L5_P1", level: 5, domain: "time",
      title: "小数の時間 → 分（×60）", shortFormula: "0.25時間 ＝ 15分",
      generate: function () {
        const pairs = [
          [0.1, 6, 10], [0.2, 12, 20], [0.25, 15, 25], [0.3, 18, 30], [0.4, 24, 40],
          [0.5, 30, 50], [0.6, 36, 60], [0.75, 45, 75], [0.8, 48, 80], [1.2, 72, 120], [1.5, 90, 150]
        ];
        const p = pick(pairs);
        return {
          id: nextQId("L5_P1"), patternId: "L5_P1", level: 5, domain: "time",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "小数の時間を「分」に直そう",
          promptMain: fmtNum(p[0]) + " 時間 ＝ ？ 分",
          hintShort: "1時間＝60分 なので、小数 × 60 で計算！",
          correctDisplay: p[1] + " 分", distractorDisplay: p[2] + " 分",
          inputType: "number", fields: [{ kind: "number", answer: p[1], suffix: "分" }], unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "時間", toUnit: "分", factor: 60, op: "mul",
            sourceVal: p[0], targetVal: p[1], shiftSteps: null,
            ruleText: "小数の時間を分に直すときは、100倍ではなく60倍します（60進法）。",
            stepSummary: fmtNum(p[0]) + " × 60 ＝ " + p[1] + " 分",
            analogy: ANALOGIES.time,
            hints: ["1時間は60分だよ（100分ではないよ）。", fmtNum(p[0]) + " に 60 をかけよう。", "計算の式：" + fmtNum(p[0]) + " × 60"]
          }
        };
      }
    },
    {
      id: "L5_P2", level: 5, domain: "time",
      title: "分 → 小数の時間（÷60）", shortFormula: "45分 ＝ 0.75時間",
      generate: function () {
        const pairs = [
          [6, 0.1, 0.6], [12, 0.2, 0.12], [15, 0.25, 0.15], [18, 0.3, 0.18], [24, 0.4, 0.24],
          [30, 0.5, 0.3], [36, 0.6, 0.36], [45, 0.75, 0.45], [48, 0.8, 0.48], [90, 1.5, 0.9]
        ];
        const p = pick(pairs);
        return {
          id: nextQId("L5_P2"), patternId: "L5_P2", level: 5, domain: "time",
          direction: "up", isChallenge: false, challengeCategory: null,
          promptSub: "「分」を小数の時間に直そう",
          promptMain: p[0] + " 分 ＝ ？ 時間",
          hintShort: "60分＝1時間 なので、分 ÷ 60 で計算！",
          correctDisplay: fmtNum(p[1]) + " 時間", distractorDisplay: fmtNum(p[2]) + " 時間",
          inputType: "number", fields: [{ kind: "number", answer: p[1], suffix: "時間" }], unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "分", toUnit: "時間", factor: 60, op: "div",
            sourceVal: p[0], targetVal: p[1], shiftSteps: null,
            ruleText: "分を小数の時間に直すときは、100ではなく60でわります（60進法）。",
            stepSummary: p[0] + " ÷ 60 ＝ " + fmtNum(p[1]) + " 時間",
            analogy: ANALOGIES.time,
            hints: ["60分がちょうど1時間だよ。", p[0] + " を 60 でわろう。", "計算の式：" + p[0] + " ÷ 60"]
          }
        };
      }
    },
    {
      id: "L5_P3", level: 5, domain: "time",
      title: "小数時間 → 複名数（◯時間◯分）", shortFormula: "1.4時間 ＝ 1時間24分",
      generate: function () {
        const hrs = randInt(1, 3);
        const decs = [
          [0.2, 12, 20], [0.25, 15, 25], [0.3, 18, 30], [0.4, 24, 40],
          [0.5, 30, 50], [0.6, 36, 60], [0.75, 45, 45 + 10], [0.8, 48, 80]
        ];
        const d = pick(decs);
        const src = roundClean(hrs + d[0]);
        const trapMin = d[2] >= 60 ? d[2] - 20 : d[2];
        return {
          id: nextQId("L5_P3"), patternId: "L5_P3", level: 5, domain: "time",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "小数の時間を「時間と分」に分けよう",
          promptMain: fmtNum(src) + " 時間 ＝ ？ 時間 ？ 分",
          hintShort: "整数はそのまま時間、小数部分だけ ×60 で分にする！",
          correctDisplay: hrs + "時間" + d[1] + "分",
          distractorDisplay: hrs + "時間" + (trapMin === d[1] ? d[1] + 10 : trapMin) + "分",
          inputType: "compound",
          fields: [
            { kind: "number", answer: hrs, suffix: "時間" },
            { kind: "number", answer: d[1], suffix: "分" }
          ],
          unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "時間", toUnit: "分", factor: 60, op: "custom",
            sourceVal: d[0], targetVal: d[1], shiftSteps: null,
            ruleText: "整数部分の " + hrs + " はそのまま「" + hrs + "時間」。小数部分の " + fmtNum(d[0]) + "時間 だけ ×60 して分にします。",
            stepSummary: fmtNum(d[0]) + " × 60 ＝ " + d[1] + "分 → 合わせて " + hrs + "時間" + d[1] + "分",
            analogy: ANALOGIES.time,
            hints: ["整数部分と小数部分に分けよう。", "整数は " + hrs + "時間。小数の " + fmtNum(d[0]) + " に 60 をかけよう。", fmtNum(d[0]) + " × 60 ＝ " + d[1] + "分 だよ。"]
          }
        };
      }
    },
    {
      id: "L5_P4", level: 5, domain: "time",
      title: "分数の時間 → 分", shortFormula: "2/3時間 ＝ 40分",
      generate: function () {
        const list = [
          ["1/2", 30, 50], ["1/3", 20, 30], ["2/3", 40, 20], ["1/4", 15, 25],
          ["3/4", 45, 35], ["1/5", 12, 20], ["2/5", 24, 40], ["3/5", 36, 30],
          ["1/6", 10, 15], ["5/6", 50, 45], ["5/12", 25, 35], ["7/12", 35, 25]
        ];
        const f = pick(list);
        return {
          id: nextQId("L5_P4"), patternId: "L5_P4", level: 5, domain: "time",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "分数の時間を「分」に直そう",
          promptMain: f[0] + " 時間 ＝ ？ 分",
          hintShort: "60分 × 分数（60を分母でわってから分子をかける）",
          correctDisplay: f[1] + " 分", distractorDisplay: f[2] + " 分",
          inputType: "number", fields: [{ kind: "number", answer: f[1], suffix: "分" }], unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "時間", toUnit: "分", factor: 60, op: "custom",
            sourceVal: f[1] / 60, targetVal: f[1], shiftSteps: null,
            ruleText: "1時間＝60分なので、分数の時間に 60 をかけると分になります（60を分母でわって分子をかけます）。",
            stepSummary: "60 × " + f[0] + " ＝ " + f[1] + " 分",
            analogy: ANALOGIES.time,
            hints: ["1時間は60分だよ。", "60を分母でわって、分子をかけよう。", "計算の式：60 × " + f[0]]
          }
        };
      }
    },
    {
      id: "L5_P5", level: 5, domain: "cubic_speed",
      title: "時速 → 分速（×1000 ÷60）", shortFormula: "時速6km ＝ 分速100m",
      generate: function () {
        /* 分速(m)から逆算して時速(km)をきれいに作る */
        const vMin = pick([50, 60, 75, 80, 100, 120, 150, 200, 250, 300, 400, 500]);
        const vHourKm = roundClean((vMin * 60) / 1000);
        const dist = vMin * 10 > 3000 ? roundClean(vMin / 10) : vMin * 10;
        return {
          id: nextQId("L5_P5"), patternId: "L5_P5", level: 5, domain: "cubic_speed",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "時速を分速に直そう",
          promptMain: "時速 " + fmtNum(vHourKm) + " km ＝ 分速 ？ m",
          hintShort: "kmをmに直して（×1000）、60分でわる（÷60）",
          correctDisplay: "分速 " + vMin + " m", distractorDisplay: "分速 " + dist + " m",
          inputType: "number", fields: [{ kind: "number", answer: vMin, suffix: "m/分" }], unitOptions: [],
          explain: {
            diagramType: "speed_36", fromUnit: "km/時", toUnit: "m/分", factor: 60, op: "custom",
            sourceVal: vHourKm, targetVal: vMin, shiftSteps: null,
            ruleText: "まず km を m に直し（×1000）、1時間＝60分なので60でわります（速さの単位変換）。",
            stepSummary: fmtNum(vHourKm) + "km ＝ " + fmtNum(vHourKm * 1000) + "m → " + fmtNum(vHourKm * 1000) + " ÷ 60 ＝ 分速 " + vMin + "m",
            analogy: "徒歩はおよそ分速80m（時速4.8km）、自転車は分速200〜250mくらいです。",
            hints: ["まず " + fmtNum(vHourKm) + "km を m に直そう。", fmtNum(vHourKm) + "km ＝ " + fmtNum(vHourKm * 1000) + "m だよ。", "1時間＝60分だから、" + fmtNum(vHourKm * 1000) + " ÷ 60 を計算しよう。"]
          }
        };
      }
    },
    {
      id: "L5_P6", level: 5, domain: "cubic_speed",
      title: "分速 → 秒速（÷60）", shortFormula: "分速300m ＝ 秒速5m",
      generate: function () {
        const vSec = pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]);
        const vMin = vSec * 60;
        const dist = vSec * 10;
        return {
          id: nextQId("L5_P6"), patternId: "L5_P6", level: 5, domain: "cubic_speed",
          direction: "down", isChallenge: false, challengeCategory: null,
          promptSub: "分速を秒速に直そう",
          promptMain: "分速 " + vMin + " m ＝ 秒速 ？ m",
          hintShort: "1分＝60秒 なので、分速 ÷ 60 ＝ 秒速",
          correctDisplay: "秒速 " + vSec + " m", distractorDisplay: "秒速 " + dist + " m",
          inputType: "number", fields: [{ kind: "number", answer: vSec, suffix: "m/秒" }], unitOptions: [],
          explain: {
            diagramType: "speed_36", fromUnit: "m/分", toUnit: "m/秒", factor: 60, op: "div",
            sourceVal: vMin, targetVal: vSec, shiftSteps: null,
            ruleText: "1分＝60秒なので、1分間に進む距離を60でわると1秒あたり（秒速）になります。",
            stepSummary: vMin + " ÷ 60 ＝ 秒速 " + vSec + " m",
            analogy: "小学生が全力で走ると秒速6〜7m（分速360〜420m）くらいです。",
            hints: ["1分は60秒だよ。", "1秒あたりに進む距離だから60でわろう。", "計算の式：" + vMin + " ÷ 60"]
          }
        };
      }
    },
    {
      id: "L5_P7", level: 5, domain: "cubic_speed",
      title: "分速・秒速 → 時速", shortFormula: "分速100m ＝ 時速6km",
      generate: function () {
        const fromSec = Math.random() < 0.5;
        if (fromSec) {
          const vSec = pick([5, 10, 15, 20, 25, 30]);
          const vHour = roundClean(vSec * 3.6);
          const dist = roundClean(vSec * 6);
          return {
            id: nextQId("L5_P7"), patternId: "L5_P7", level: 5, domain: "cubic_speed",
            direction: "up", isChallenge: false, challengeCategory: null,
            promptSub: "秒速を時速に直そう",
            promptMain: "秒速 " + vSec + " m ＝ 時速 ？ km",
            hintShort: "秒速 × 3600 ÷ 1000（つまり × 3.6）＝ 時速",
            correctDisplay: "時速 " + fmtNum(vHour) + " km", distractorDisplay: "時速 " + fmtNum(dist) + " km",
            inputType: "number", fields: [{ kind: "number", answer: vHour, suffix: "km/時" }], unitOptions: [],
            explain: {
              diagramType: "speed_36", fromUnit: "m/秒", toUnit: "km/時", factor: 3.6, op: "custom",
              sourceVal: vSec, targetVal: vHour, shiftSteps: null,
              ruleText: "1時間＝3600秒なので ×3600 で m にし、÷1000 で km にします。まとめて「秒速 × 3.6 ＝ 時速」です。",
              stepSummary: vSec + " × 3600 ＝ " + (vSec * 3600) + "m ＝ 時速 " + fmtNum(vHour) + "km",
              analogy: "秒速10m（100mを10秒で走る速さ）は、ちょうど自動車の時速36kmと同じです。",
              hints: ["1時間は何秒かな？（60×60＝3600秒）", vSec + " × 3600 ＝ " + (vSec * 3600) + "m 進むよ。", "m を km に直す（÷1000）と答えが出るよ。"]
            }
          };
        }
        const vMin = pick([50, 100, 150, 200, 250, 300, 400, 500]);
        const vHour2 = roundClean((vMin * 60) / 1000);
        const dist2 = roundClean(vHour2 * 10);
        return {
          id: nextQId("L5_P7"), patternId: "L5_P7", level: 5, domain: "cubic_speed",
          direction: "up", isChallenge: false, challengeCategory: null,
          promptSub: "分速を時速に直そう",
          promptMain: "分速 " + vMin + " m ＝ 時速 ？ km",
          hintShort: "60倍して1時間のmを求め、÷1000 で km にする",
          correctDisplay: "時速 " + fmtNum(vHour2) + " km", distractorDisplay: "時速 " + fmtNum(dist2) + " km",
          inputType: "number", fields: [{ kind: "number", answer: vHour2, suffix: "km/時" }], unitOptions: [],
          explain: {
            diagramType: "speed_36", fromUnit: "m/分", toUnit: "km/時", factor: 60, op: "custom",
            sourceVal: vMin, targetVal: vHour2, shiftSteps: null,
            ruleText: "1時間＝60分なので60倍して1時間に進む m を求め、最後に ÷1000 で km に直します。",
            stepSummary: vMin + " × 60 ＝ " + (vMin * 60) + "m ＝ 時速 " + fmtNum(vHour2) + "km",
            analogy: "分速100mは時速6km（早歩きくらい）の速さです。",
            hints: ["1時間は60分だから、まず ×60 しよう。", vMin + " × 60 ＝ " + (vMin * 60) + "m だよ。", "m を km に直す（÷1000）と答えが出るよ。"]
          }
        };
      }
    },
    {
      id: "L5_P8", level: 5, domain: "cubic_speed",
      title: "人口密度・単位量あたりの基礎", shortFormula: "人口 ÷ 面積(km²) ＝ 人口密度",
      generate: function () {
        const area = pick([2, 3, 4, 5, 8, 10]);
        const density = pick([150, 200, 250, 300, 400, 500, 600, 800]);
        const pop = area * density;
        const dist = density * 10;
        return {
          id: nextQId("L5_P8"), patternId: "L5_P8", level: 5, domain: "cubic_speed",
          direction: "up", isChallenge: false, challengeCategory: null,
          promptSub: "人口密度（1km²あたりの人数）を求めよう",
          promptMain: "面積 " + area + "km² に " + pop + "人。人口密度は？",
          hintShort: "人口密度 ＝ 人口 ÷ 面積（km²）",
          correctDisplay: density + " 人/km²", distractorDisplay: dist + " 人/km²",
          inputType: "number", fields: [{ kind: "number", answer: density, suffix: "人/km²" }], unitOptions: [],
          explain: {
            diagramType: "area_squares", fromUnit: "km²", toUnit: "人/km²", factor: area, op: "div",
            sourceVal: pop, targetVal: density, shiftSteps: null,
            ruleText: "人口密度は「1km²あたり何人か」なので、人数を面積（km²）でわります（単位量あたりの大きさ）。",
            stepSummary: pop + " ÷ " + area + " ＝ " + density + " 人/km²",
            analogy: "日本の平均人口密度は約330人/km²です。",
            hints: ["人口密度の公式は「人口 ÷ 面積」だよ。", "人数は " + pop + "人、面積は " + area + "km²。", "計算の式：" + pop + " ÷ " + area]
          }
        };
      }
    },

    /* ==================== Lv.6 全分野ミックス総合（上級トラップ8系統） ==================== */
    {
      id: "L6_P1", level: 6, domain: "length",
      title: "0をまたぐ長さ小数トラップ", shortFormula: "0.05km ＝ 50m",
      generate: function () {
        const isMul = Math.random() < 0.5;
        if (isMul) {
          return buildDecimalConversion({ patternId: "L6_P1", level: 6, domain: "length", diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "mul", sourceVal: pick([0.02, 0.05, 0.08, 0.004, 0.007, 0.035]) });
        }
        return buildDecimalConversion({ patternId: "L6_P1", level: 6, domain: "length", diagramType: "stairs_length", fromUnit: "m", toUnit: "km", factor: 1000, op: "div", sourceVal: pick([20, 40, 50, 75, 8, 5]) });
      }
    },
    {
      id: "L6_P2", level: 6, domain: "volume",
      title: "dL・mL・L 激似トラップ", shortFormula: "0.06L ＝ 60mL / 45mL ＝ 0.45dL",
      generate: function () {
        const kind = pick(["L_mL", "mL_dL", "dL_L"]);
        if (kind === "L_mL") {
          return buildDecimalConversion({ patternId: "L6_P2", level: 6, domain: "volume", diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "mul", sourceVal: pick([0.04, 0.06, 0.08, 0.025, 0.005]) });
        }
        if (kind === "mL_dL") {
          return buildDecimalConversion({ patternId: "L6_P2", level: 6, domain: "volume", diagramType: "stairs_volume", fromUnit: "mL", toUnit: "dL", factor: 100, op: "div", sourceVal: pick([25, 45, 60, 80, 15, 5]) });
        }
        return buildDecimalConversion({ patternId: "L6_P2", level: 6, domain: "volume", diagramType: "stairs_volume", fromUnit: "dL", toUnit: "L", factor: 10, op: "div", sourceVal: pick([0.5, 0.8, 2.5, 4.2, 0.3]) });
      }
    },
    {
      id: "L6_P3", level: 6, domain: "weight",
      title: "0をまたぐ重さ小数トラップ", shortFormula: "0.04t ＝ 40kg",
      generate: function () {
        const isMul = Math.random() < 0.5;
        if (isMul) {
          return buildDecimalConversion({ patternId: "L6_P3", level: 6, domain: "weight", diagramType: "stairs_weight", fromUnit: "t", toUnit: "kg", factor: 1000, op: "mul", sourceVal: pick([0.03, 0.04, 0.075, 0.008, 0.06]) });
        }
        return buildDecimalConversion({ patternId: "L6_P3", level: 6, domain: "weight", diagramType: "stairs_weight", fromUnit: "kg", toUnit: "t", factor: 1000, op: "div", sourceVal: pick([30, 50, 80, 125, 40]) });
      }
    },
    {
      id: "L6_P4", level: 6, domain: "area",
      title: "土地面積の2段階またぎ", shortFormula: "0.02km² ＝ 200a",
      generate: function () {
        const kind = pick(["km2_a", "ha_m2", "m2_ha"]);
        if (kind === "km2_a") {
          return buildDecimalConversion({ patternId: "L6_P4", level: 6, domain: "area", diagramType: "area_squares", fromUnit: "km²", toUnit: "a", factor: 10000, op: "mul", sourceVal: pick([0.02, 0.03, 0.05, 0.12, 0.005]) });
        }
        if (kind === "ha_m2") {
          return buildDecimalConversion({ patternId: "L6_P4", level: 6, domain: "area", diagramType: "area_squares", fromUnit: "ha", toUnit: "m²", factor: 10000, op: "mul", sourceVal: pick([0.04, 0.05, 0.08, 0.025, 0.006]) });
        }
        return buildDecimalConversion({ patternId: "L6_P4", level: 6, domain: "area", diagramType: "area_squares", fromUnit: "m²", toUnit: "ha", factor: 10000, op: "div", sourceVal: pick([2500, 3500, 5000, 800, 1200]) });
      }
    },
    {
      id: "L6_P5", level: 6, domain: "cubic_speed",
      title: "体積・容積の2段階またぎ", shortFormula: "0.04m³ ＝ 40L",
      generate: function () {
        const kind = pick(["m3_L", "m3_cm3", "m3_dL"]);
        if (kind === "m3_L") {
          return buildDecimalConversion({ patternId: "L6_P5", level: 6, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "L", factor: 1000, op: "mul", sourceVal: pick([0.02, 0.04, 0.065, 0.008, 0.05]) });
        }
        if (kind === "m3_cm3") {
          return buildDecimalConversion({ patternId: "L6_P5", level: 6, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "cm³", factor: 1000000, op: "mul", sourceVal: pick([0.002, 0.005, 0.008, 0.015, 0.02]) });
        }
        return buildDecimalConversion({ patternId: "L6_P5", level: 6, domain: "cubic_speed", diagramType: "cube_liter", fromUnit: "m³", toUnit: "dL", factor: 10000, op: "mul", sourceVal: pick([0.03, 0.05, 0.12, 0.004]) });
      }
    },
    {
      id: "L6_P6", level: 6, domain: "time",
      title: "60進法・時間小数の上級トラップ", shortFormula: "1時間12分 ＝ 1.2時間",
      generate: function () {
        const items = [
          { q: "1時間 12分 ＝ ？ 時間", ans: 1.2, dist: 1.12, suf: "時間", step: "12 ÷ 60 ＝ 0.2時間 → 1 ＋ 0.2 ＝ 1.2時間" },
          { q: "1時間 15分 ＝ ？ 時間", ans: 1.25, dist: 1.15, suf: "時間", step: "15 ÷ 60 ＝ 0.25時間 → 1 ＋ 0.25 ＝ 1.25時間" },
          { q: "2時間 24分 ＝ ？ 時間", ans: 2.4, dist: 2.24, suf: "時間", step: "24 ÷ 60 ＝ 0.4時間 → 2 ＋ 0.4 ＝ 2.4時間" },
          { q: "2時間 45分 ＝ ？ 時間", ans: 2.75, dist: 2.45, suf: "時間", step: "45 ÷ 60 ＝ 0.75時間 → 2 ＋ 0.75 ＝ 2.75時間" },
          { q: "1.25 時間 ＝ ？ 分", ans: 75, dist: 125, suf: "分", step: "1.25 × 60 ＝ 75分" },
          { q: "1.35 時間 ＝ ？ 分", ans: 81, dist: 135, suf: "分", step: "1.35 × 60 ＝ 81分" }
        ];
        const it = pick(items);
        return {
          id: nextQId("L6_P6"), patternId: "L6_P6", level: 6, domain: "time",
          direction: "mixed", isChallenge: false, challengeCategory: null,
          promptSub: "60進法トラップを見抜こう",
          promptMain: it.q,
          hintShort: "時間は100ではなく60で計算する！",
          correctDisplay: fmtNum(it.ans) + " " + it.suf, distractorDisplay: fmtNum(it.dist) + " " + it.suf,
          inputType: "number", fields: [{ kind: "number", answer: it.ans, suffix: it.suf }], unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "時間", toUnit: it.suf, factor: 60, op: "custom",
            sourceVal: it.ans, targetVal: it.ans, shiftSteps: null,
            ruleText: "60進法なので、12分は0.12時間ではなく 12÷60＝0.2時間 です。",
            stepSummary: it.step, analogy: ANALOGIES.time,
            hints: ["100ではなく60を使おう。", it.step, "答えは " + fmtNum(it.ans) + " " + it.suf + " だよ。"]
          }
        };
      }
    },
    {
      id: "L6_P7", level: 6, domain: "cubic_speed",
      title: "時速 ⇔ 秒速ダイレクト変換", shortFormula: "時速54km ＝ 秒速15m",
      generate: function () {
        const toSec = Math.random() < 0.5;
        const vSec = pick([5, 10, 12, 15, 20, 25, 30]);
        const vHour = roundClean(vSec * 3.6);
        const ans = toSec ? vSec : vHour;
        const dist = toSec ? roundClean(vHour / 6) : roundClean(vSec * 6);
        return {
          id: nextQId("L6_P7"), patternId: "L6_P7", level: 6, domain: "cubic_speed",
          direction: toSec ? "down" : "up", isChallenge: false, challengeCategory: null,
          promptSub: "時速と秒速のダイレクト変換（3.6倍の法則）",
          promptMain: toSec ? "時速 " + fmtNum(vHour) + " km ＝ 秒速 ？ m" : "秒速 " + vSec + " m ＝ 時速 ？ km",
          hintShort: toSec ? "時速 ÷ 3.6 ＝ 秒速" : "秒速 × 3.6 ＝ 時速",
          correctDisplay: (toSec ? "秒速 " : "時速 ") + fmtNum(ans) + (toSec ? " m" : " km"),
          distractorDisplay: (toSec ? "秒速 " : "時速 ") + fmtNum(dist) + (toSec ? " m" : " km"),
          inputType: "number", fields: [{ kind: "number", answer: ans, suffix: toSec ? "m/秒" : "km/時" }], unitOptions: [],
          explain: {
            diagramType: "speed_36", fromUnit: toSec ? "km/時" : "m/秒", toUnit: toSec ? "m/秒" : "km/時",
            factor: 3.6, op: toSec ? "div" : "mul", sourceVal: toSec ? vHour : vSec, targetVal: ans, shiftSteps: null,
            ruleText: "1時間＝3600秒、1km＝1000m なので、3600 ÷ 1000 ＝ 3.6 が変換のカギになります。",
            stepSummary: toSec ? fmtNum(vHour) + " ÷ 3.6 ＝ 秒速 " + vSec + "m" : vSec + " × 3.6 ＝ 時速 " + fmtNum(vHour) + "km",
            analogy: "秒速10m＝時速36km を基準に覚えると、その半分（秒速5m＝時速18km）や1.5倍（秒速15m＝時速54km）もすぐ出せます。",
            hints: ["時速と秒速の変換のカギは「3.6」だよ。", toSec ? "時速を 3.6 でわろう。" : "秒速に 3.6 をかけよう。", toSec ? fmtNum(vHour) + " ÷ 3.6" : vSec + " × 3.6"]
          }
        };
      }
    },
    {
      id: "L6_P8", level: 6, domain: "area",
      title: "正方形の1辺と土地面積（等価別解対応）", shortFormula: "1辺100mの正方形 ＝ 1ha",
      generate: function () {
        const cases = [
          { side: 10, areaM2: 100, cNum: 1, cUnit: "a", dStr: "1 ha" },
          { side: 100, areaM2: 10000, cNum: 1, cUnit: "ha", dStr: "1 a" },
          { side: 1000, areaM2: 1000000, cNum: 1, cUnit: "km²", dStr: "10 ha" },
          { side: 200, areaM2: 40000, cNum: 4, cUnit: "ha", dStr: "40 ha" },
          { side: 50, areaM2: 2500, cNum: 25, cUnit: "a", dStr: "25 ha" },
          { side: 300, areaM2: 90000, cNum: 9, cUnit: "ha", dStr: "90 a" }
        ];
        const cs = pick(cases);
        return {
          id: nextQId("L6_P8"), patternId: "L6_P8", level: 6, domain: "area",
          direction: "up", isChallenge: false, challengeCategory: null,
          promptSub: "正方形の面積を数値と単位で答えよう（別解も正解）",
          promptMain: "1辺が " + cs.side + "m の正方形の面積は？",
          hintShort: "まず m² を出し、100m²＝1a、10000m²＝1ha で直す",
          correctDisplay: cs.cNum + " " + cs.cUnit,
          distractorDisplay: cs.dStr,
          inputType: "number_unit",
          fields: [{
            kind: "number_unit",
            answer: cs.cNum,
            unit: cs.cUnit,
            unitFamily: "area",
            baseValue: cs.areaM2 * 10000 /* in cm² */
          }],
          unitOptions: ["m²", "a", "ha", "km²"],
          explain: {
            diagramType: "area_squares", fromUnit: "m²", toUnit: cs.cUnit, factor: 100, op: "custom",
            sourceVal: cs.areaM2, targetVal: cs.cNum, shiftSteps: null,
            ruleText: cs.side + "m × " + cs.side + "m ＝ " + cs.areaM2.toLocaleString() + "m² です。1a＝100m²、1ha＝10000m² で表せます。",
            stepSummary: cs.areaM2 + "m² ＝ " + cs.cNum + " " + cs.cUnit + "（等価な単位表現もすべて正解！）",
            analogy: ANALOGIES.area,
            hints: ["まず " + cs.side + " × " + cs.side + " で m² を求めよう。", "面積は " + cs.areaM2 + " m² だよ。", "100m²＝1a、10000m²＝1ha を使ってスッキリ表そう（" + cs.areaM2 + " m² のままでも正解！）。"]
          }
        };
      }
    }
  ];

  /* ----------------------------------------------------------------------
     最難関ステージ：全8カテゴリ（答え側から逆算する無限作問ジェネレーター）
     ---------------------------------------------------------------------- */
  const CHALLENGE_CATEGORIES = [
    {
      id: "mixed_calc",
      name: "1. 異種単位の混合加減",
      desc: "L・dL・mL や ha・a・km² が混ざったたし算・ひき算",
      generate: function () {
        const sub = pick(["vol", "area", "len"]);
        if (sub === "vol") {
          const L = pick([1.5, 2.2, 2.4, 3.1, 3.5]);
          const mLSub = pick([450, 650, 750, 850]);
          const dLAdd = pick([2.5, 3.5, 4.5, 6]);
          const L_mL = roundClean(L * 1000);
          const dL_mL = roundClean(dLAdd * 100);
          const ans = roundClean(L_mL - mLSub + dL_mL);
          return {
            id: nextQId("CH_mix"), patternId: "CH_mixed_calc", level: 7, domain: "volume",
            direction: "mixed", isChallenge: true, challengeCategory: "mixed_calc",
            promptSub: "最難関1：異種単位の混合計算",
            promptMain: fmtNum(L) + "L − " + mLSub + "mL ＋ " + fmtNum(dLAdd) + "dL ＝ ？ mL",
            hintShort: "すべて mL にそろえてから計算しよう",
            correctDisplay: ans + " mL", distractorDisplay: (ans + 100) + " mL",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "mL" }], unitOptions: [],
            explain: {
              diagramType: "stairs_volume", fromUnit: "L", toUnit: "mL", factor: 1000, op: "custom",
              sourceVal: L, targetVal: ans, shiftSteps: null,
              ruleText: "異なる単位の計算は、最初に「答えの単位（mL）」へ全部そろえるのが鉄則です。",
              stepSummary: L_mL + "mL − " + mLSub + "mL ＋ " + dL_mL + "mL ＝ " + ans + "mL",
              analogy: ANALOGIES.volume,
              hints: [
                "【ステップ1：作戦】答えの単位は mL なので、L も dL もぜんぶ mL にそろえよう。",
                "【ステップ2：途中変換】" + fmtNum(L) + "L ＝ " + L_mL + "mL（×1000）、" + fmtNum(dLAdd) + "dL ＝ " + dL_mL + "mL（×100）になるよ。",
                "【ステップ3：仕上げの式】" + L_mL + " − " + mLSub + " ＋ " + dL_mL + " を計算しよう！"
              ]
            }
          };
        }
        if (sub === "area") {
          const ha = randInt(2, 5);
          const a = pick([20, 40, 50, 75]);
          const km2 = pick([0.02, 0.03, 0.05, 0.08]);
          const ha_a = ha * 100;
          const km2_a = roundClean(km2 * 10000);
          const ans = roundClean(ha_a + a + km2_a);
          return {
            id: nextQId("CH_mix"), patternId: "CH_mixed_calc", level: 7, domain: "area",
            direction: "mixed", isChallenge: true, challengeCategory: "mixed_calc",
            promptSub: "最難関1：土地面積の混合計算",
            promptMain: ha + "ha " + a + "a ＋ " + fmtNum(km2) + "km² ＝ ？ a",
            hintShort: "すべて a（アール）にそろえてたし算しよう",
            correctDisplay: ans + " a", distractorDisplay: (ans + 100) + " a",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "a" }], unitOptions: [],
            explain: {
              diagramType: "area_squares", fromUnit: "km²", toUnit: "a", factor: 10000, op: "custom",
              sourceVal: km2, targetVal: ans, shiftSteps: null,
              ruleText: "1ha＝100a、1km²＝100ha＝10000a です。すべて a にそろえてからたします。",
              stepSummary: ha_a + "a ＋ " + a + "a ＋ " + km2_a + "a ＝ " + ans + "a",
              analogy: ANALOGIES.area,
              hints: [
                "【ステップ1：作戦】答えの単位は a なので、ha と km² をどちらも a に直そう。",
                "【ステップ2：途中変換】" + ha + "ha ＝ " + ha_a + "a（×100）、" + fmtNum(km2) + "km² ＝ " + km2_a + "a（×10000）になるよ。",
                "【ステップ3：仕上げの式】" + ha_a + " ＋ " + a + " ＋ " + km2_a + " を計算しよう！"
              ]
            }
          };
        }
        const km = pick([1.4, 1.8, 2.3, 2.6]);
        const mSub = pick([450, 650, 750, 850]);
        const cmAdd = pick([1500, 2500, 3500, 4000]);
        const km_m = roundClean(km * 1000);
        const cm_m = roundClean(cmAdd / 100);
        const ansLen = roundClean(km_m - mSub + cm_m);
        return {
          id: nextQId("CH_mix"), patternId: "CH_mixed_calc", level: 7, domain: "length",
          direction: "mixed", isChallenge: true, challengeCategory: "mixed_calc",
          promptSub: "最難関1：長さの混合計算",
          promptMain: fmtNum(km) + "km − " + mSub + "m ＋ " + cmAdd + "cm ＝ ？ m",
          hintShort: "すべて m にそろえて計算しよう",
          correctDisplay: ansLen + " m", distractorDisplay: (ansLen + 10) + " m",
          inputType: "number", fields: [{ kind: "number", answer: ansLen, suffix: "m" }], unitOptions: [],
          explain: {
            diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "custom",
            sourceVal: km, targetVal: ansLen, shiftSteps: null,
            ruleText: "1km＝1000m、100cm＝1m を使ってすべて m にそろえてから計算します。",
            stepSummary: km_m + "m − " + mSub + "m ＋ " + cm_m + "m ＝ " + ansLen + "m",
            analogy: ANALOGIES.length,
            hints: [
              "【ステップ1：作戦】答えの単位は m なので、km と cm を m に直そう。",
              "【ステップ2：途中変換】" + fmtNum(km) + "km ＝ " + km_m + "m、" + cmAdd + "cm ＝ " + cm_m + "m だよ。",
              "【ステップ3：仕上げの式】" + km_m + " − " + mSub + " ＋ " + cm_m + " を計算しよう！"
            ]
          }
        };
      }
    },
    {
      id: "time_adv",
      name: "2. 小数・分数の時間変換",
      desc: "0.05時間刻みの複名数や、分数＋小数の時間計算",
      generate: function () {
        const sub = pick(["dec_to_hm", "hm_to_dec", "frac_plus_dec"]);
        if (sub === "dec_to_hm") {
          const h = randInt(1, 4);
          /* 0.05時間 = 3分なので必ず整数分になる */
          const k = pick([3, 4, 5, 7, 8, 9, 11, 13, 14, 15, 17, 19]);
          const dec = roundClean(k * 0.05);
          const mins = k * 3;
          const totalH = roundClean(h + dec);
          return {
            id: nextQId("CH_time"), patternId: "CH_time_adv", level: 7, domain: "time",
            direction: "down", isChallenge: true, challengeCategory: "time_adv",
            promptSub: "最難関2：細かい小数の時間変換",
            promptMain: fmtNum(totalH) + " 時間 ＝ ？ 時間 ？ 分",
            hintShort: "小数部分だけ ×60 する",
            correctDisplay: h + "時間" + mins + "分", distractorDisplay: h + "時間" + Math.round(dec * 100) + "分",
            inputType: "compound",
            fields: [
              { kind: "number", answer: h, suffix: "時間" },
              { kind: "number", answer: mins, suffix: "分" }
            ],
            unitOptions: [],
            explain: {
              diagramType: "clock", fromUnit: "時間", toUnit: "分", factor: 60, op: "custom",
              sourceVal: dec, targetVal: mins, shiftSteps: null,
              ruleText: "整数部分はそのまま「" + h + "時間」。残りの " + fmtNum(dec) + "時間 に60をかけると分になります。",
              stepSummary: fmtNum(dec) + " × 60 ＝ " + mins + "分 → " + h + "時間" + mins + "分",
              analogy: ANALOGIES.time,
              hints: [
                "【ステップ1：作戦】整数（" + h + "時間）と小数（" + fmtNum(dec) + "時間）に分けて考えよう。",
                "【ステップ2：途中変換】1時間＝60分だから、" + fmtNum(dec) + " × 60 を計算すれば分になるよ。",
                "【ステップ3：仕上げの式】" + h + "時間 と、" + fmtNum(dec) + " × 60 の答えの分をそれぞれ入れよう！"
              ]
            }
          };
        }
        if (sub === "hm_to_dec") {
          const h = randInt(1, 4);
          const mins = pick([9, 12, 15, 18, 21, 24, 27, 36, 42, 45, 48, 51, 54]);
          const dec = roundClean(mins / 60);
          const ans = roundClean(h + dec);
          return {
            id: nextQId("CH_time"), patternId: "CH_time_adv", level: 7, domain: "time",
            direction: "up", isChallenge: true, challengeCategory: "time_adv",
            promptSub: "最難関2：複名数を小数の時間に直す",
            promptMain: h + "時間 " + mins + "分 ＝ ？ 時間",
            hintShort: "分を60でわって小数にし、時間にたす",
            correctDisplay: fmtNum(ans) + " 時間", distractorDisplay: fmtNum(h + mins / 100) + " 時間",
            inputType: "number", fields: [{ kind: "number", answer: ans, suffix: "時間" }], unitOptions: [],
            explain: {
              diagramType: "clock", fromUnit: "分", toUnit: "時間", factor: 60, op: "div",
              sourceVal: mins, targetVal: ans, shiftSteps: null,
              ruleText: "「分」を「時間」に直すには ÷60 を使います。" + mins + " ÷ 60 ＝ " + fmtNum(dec) + "時間 です。",
              stepSummary: h + " ＋ (" + mins + " ÷ 60) ＝ " + h + " ＋ " + fmtNum(dec) + " ＝ " + fmtNum(ans) + "時間",
              analogy: ANALOGIES.time,
              hints: [
                "【ステップ1：作戦】" + mins + "分 を小数の「時間」に直してから " + h + "時間 にたそう。",
                "【ステップ2：途中変換】分 → 時間は ÷60 だから、" + mins + " ÷ 60 ＝ " + fmtNum(dec) + "時間 になるよ。",
                "【ステップ3：仕上げの式】" + h + " ＋ " + fmtNum(dec) + " を計算しよう！"
              ]
            }
          };
        }
        const fracs = [
          { str: "5/12", mins: 25 }, { str: "7/12", mins: 35 },
          { str: "2/3", mins: 40 }, { str: "5/6", mins: 50 }, { str: "3/4", mins: 45 }
        ];
        const f = pick(fracs);
        const dH = pick([0.2, 0.3, 0.4, 0.6, 0.8]);
        const dMins = roundClean(dH * 60);
        const ansF = f.mins + dMins;
        return {
          id: nextQId("CH_time"), patternId: "CH_time_adv", level: 7, domain: "time",
          direction: "down", isChallenge: true, challengeCategory: "time_adv",
          promptSub: "最難関2：分数と小数の時間たし算",
          promptMain: f.str + " 時間 ＋ " + fmtNum(dH) + " 時間 ＝ ？ 分",
          hintShort: "それぞれ ×60 で分に直してからたそう",
          correctDisplay: ansF + " 分", distractorDisplay: (ansF + 10) + " 分",
          inputType: "number", fields: [{ kind: "number", answer: ansF, suffix: "分" }], unitOptions: [],
          explain: {
            diagramType: "clock", fromUnit: "時間", toUnit: "分", factor: 60, op: "custom",
            sourceVal: dH, targetVal: ansF, shiftSteps: null,
            ruleText: "分数も小数も、それぞれ 60 をかけて「分」に直すとスッキリたし算できます。",
            stepSummary: "(60 × " + f.str + ") ＋ (" + fmtNum(dH) + " × 60) ＝ " + f.mins + " ＋ " + dMins + " ＝ " + ansF + "分",
            analogy: ANALOGIES.time,
            hints: [
              "【ステップ1：作戦】分数と小数をそれぞれ「分」に直してからたそう。",
              "【ステップ2：途中変換】" + f.str + "時間 ＝ " + f.mins + "分、" + fmtNum(dH) + "時間 ＝ " + dMins + "分 になるよ。",
              "【ステップ3：仕上げの式】" + f.mins + " ＋ " + dMins + " を計算しよう！"
            ]
          }
        };
      }
    },
    {
      id: "area_inv",
      name: "3. 面積の超桁またぎ・辺の逆算",
      desc: "haやaから長方形の辺を逆算する中学受験定番",
      generate: function () {
        /* 答え(よこm)とたて(m)から逆算して面積をきれいなhaまたはaにする */
        const pairs = [
          { h: 80, w: 150 }, { h: 50, w: 240 }, { h: 40, w: 250 }, { h: 60, w: 200 },
          { h: 120, w: 150 }, { h: 75, w: 160 }, { h: 40, w: 150 }, { h: 25, w: 160 },
          { h: 60, w: 40 }, { h: 80, w: 50 }, { h: 125, w: 80 }
        ];
        const p = pick(pairs);
        const areaM2 = p.h * p.w;
        const useHa = areaM2 >= 10000;
        const areaDisp = useHa ? fmtNum(areaM2 / 10000) + " ha" : fmtNum(areaM2 / 100) + " a";
        return {
          id: nextQId("CH_area"), patternId: "CH_area_inv", level: 7, domain: "area",
          direction: "up", isChallenge: true, challengeCategory: "area_inv",
          promptSub: "最難関3：面積の単位変換＋辺の逆算",
          promptMain: "面積 " + areaDisp + "、たて " + p.h + "m の長方形のよこは何 m？",
          hintShort: "まず面積を m² に直してから、たてでわる",
          correctDisplay: p.w + " m", distractorDisplay: (p.w / 10) + " m",
          inputType: "number", fields: [{ kind: "number", answer: p.w, suffix: "m" }], unitOptions: [],
          explain: {
            diagramType: "area_squares", fromUnit: useHa ? "ha" : "a", toUnit: "m²",
            factor: useHa ? 10000 : 100, op: "custom", sourceVal: useHa ? areaM2 / 10000 : areaM2 / 100, targetVal: p.w, shiftSteps: null,
            ruleText: "たてが m なので、まず面積 " + areaDisp + " を m² にそろえてから「面積 ÷ たて」で逆算します。",
            stepSummary: areaDisp + " ＝ " + areaM2 + "m² → " + areaM2 + " ÷ " + p.h + " ＝ " + p.w + "m",
            analogy: ANALOGIES.area,
            hints: [
              "【ステップ1：作戦】たてが m なので、面積の " + areaDisp + " をまず m² に直そう。",
              "【ステップ2：途中変換】" + (useHa ? "1ha＝10000m²" : "1a＝100m²") + " だから、" + areaDisp + " ＝ " + areaM2 + "m² になるよ。",
              "【ステップ3：仕上げの式】長方形のよこ ＝ 面積 ÷ たて → " + areaM2 + " ÷ " + p.h + " を計算しよう！"
            ]
          }
        };
      }
    },
    {
      id: "water_tank",
      name: "4. 水そうの体積・容積・深さ逆算",
      desc: "単位混在の水そうのL計算、底面積からの深さ逆算",
      generate: function () {
        const sub = pick(["tank_L", "depth_cm"]);
        if (sub === "tank_L") {
          const wCm = pick([20, 25, 40, 50]);
          const lM = pick([0.6, 0.8, 1.2, 1.5, 2]);
          const hCm = pick([20, 30, 40, 50]);
          const lCm = roundClean(lM * 100);
          const volCm3 = roundClean(wCm * lCm * hCm);
          const volL = roundClean(volCm3 / 1000);
          return {
            id: nextQId("CH_tank"), patternId: "CH_water_tank", level: 7, domain: "cubic_speed",
            direction: "mixed", isChallenge: true, challengeCategory: "water_tank",
            promptSub: "最難関4：単位混在の水そうの容積",
            promptMain: "内のりが たて" + wCm + "cm・よこ" + fmtNum(lM) + "m・高さ" + hCm + "cm の水そうは何 L？",
            hintShort: "すべて cm にそろえて cm³ を出し、÷1000 で L にする",
            correctDisplay: fmtNum(volL) + " L", distractorDisplay: fmtNum(volL * 10) + " L",
            inputType: "number", fields: [{ kind: "number", answer: volL, suffix: "L" }], unitOptions: [],
            explain: {
              diagramType: "cube_liter", fromUnit: "cm³", toUnit: "L", factor: 1000, op: "custom",
              sourceVal: volCm3, targetVal: volL, shiftSteps: null,
              ruleText: "よこの " + fmtNum(lM) + "m を cm にそろえて体積（cm³）を求め、1000cm³＝1L でわり算します。",
              stepSummary: wCm + " × " + lCm + " × " + hCm + " ＝ " + volCm3 + "cm³ ＝ " + fmtNum(volL) + "L",
              analogy: ANALOGIES.cubic_speed,
              hints: [
                "【ステップ1：作戦】よこだけ m になっているよ！3辺すべてを cm にそろえよう。",
                "【ステップ2：途中変換】" + fmtNum(lM) + "m ＝ " + lCm + "cm。体積は " + wCm + " × " + lCm + " × " + hCm + " ＝ " + volCm3 + "cm³ だよ。",
                "【ステップ3：仕上げの式】1000cm³ ＝ 1L だから、" + volCm3 + " ÷ 1000 を計算しよう！"
              ]
            }
          };
        }
        /* 深さ(cm)と底面積(cm²)から逆算して水の量(L)をきれいに決める */
        const depth = pick([4, 5, 6, 8, 10, 12, 15, 16, 20]);
        const baseArea = pick([100, 200, 250, 400, 500]);
        const volCm3_2 = depth * baseArea;
        const volL_2 = roundClean(volCm3_2 / 1000);
        return {
          id: nextQId("CH_tank"), patternId: "CH_water_tank", level: 7, domain: "cubic_speed",
          direction: "mixed", isChallenge: true, challengeCategory: "water_tank",
          promptSub: "最難関4：容積から水の深さを逆算",
          promptMain: fmtNum(volL_2) + "L の水を底面積 " + baseArea + "cm² の容器に入れると、深さは何 cm？",
          hintShort: "L を cm³ に直してから、底面積でわる",
          correctDisplay: depth + " cm", distractorDisplay: (depth * 10) + " cm",
          inputType: "number", fields: [{ kind: "number", answer: depth, suffix: "cm" }], unitOptions: [],
          explain: {
            diagramType: "cube_liter", fromUnit: "L", toUnit: "cm³", factor: 1000, op: "custom",
            sourceVal: volL_2, targetVal: depth, shiftSteps: null,
            ruleText: "底面積が cm² なので、まず水の量 " + fmtNum(volL_2) + "L を cm³ に直してから「体積 ÷ 底面積」で深さを求めます。",
            stepSummary: fmtNum(volL_2) + "L ＝ " + volCm3_2 + "cm³ → " + volCm3_2 + " ÷ " + baseArea + " ＝ " + depth + "cm",
            analogy: ANALOGIES.cubic_speed,
            hints: [
              "【ステップ1：作戦】底面積が cm² なので、" + fmtNum(volL_2) + "L をまず cm³ に直そう。",
              "【ステップ2：途中変換】1L＝1000cm³ だから、" + fmtNum(volL_2) + "L ＝ " + volCm3_2 + "cm³ になるよ。",
              "【ステップ3：仕上げの式】深さ ＝ 体積 ÷ 底面積 → " + volCm3_2 + " ÷ " + baseArea + " を計算しよう！"
            ]
          }
        };
      }
    },
    {
      id: "speed_conv",
      name: "5. 速さの3単位変換",
      desc: "時速⇔分速⇔秒速の中学受験頻出パターン（必ず割り切れる値）",
      generate: function () {
        const sub = pick(["h_to_s", "s_to_h", "m_to_h"]);
        if (sub === "h_to_s") {
          const vSec = pick([5, 8, 10, 12, 15, 18, 20, 25, 30, 35]);
          const vHour = roundClean(vSec * 3.6);
          return {
            id: nextQId("CH_spd"), patternId: "CH_speed_conv", level: 7, domain: "cubic_speed",
            direction: "down", isChallenge: true, challengeCategory: "speed_conv",
            promptSub: "最難関5：時速 → 秒速",
            promptMain: "時速 " + fmtNum(vHour) + "km で走る電車は、秒速何 m？",
            hintShort: "kmをmにして3600秒でわる（つまり ÷3.6）",
            correctDisplay: vSec + " m/秒", distractorDisplay: (vSec * 2) + " m/秒",
            inputType: "number", fields: [{ kind: "number", answer: vSec, suffix: "m/秒" }], unitOptions: [],
            explain: {
              diagramType: "speed_36", fromUnit: "km/時", toUnit: "m/秒", factor: 3.6, op: "div",
              sourceVal: vHour, targetVal: vSec, shiftSteps: null,
              ruleText: "1km＝1000m、1時間＝3600秒なので、時速（km/時）を3.6でわると秒速（m/秒）になります。",
              stepSummary: fmtNum(vHour) + " × 1000 ÷ 3600 ＝ " + fmtNum(vHour) + " ÷ 3.6 ＝ 秒速 " + vSec + "m",
              analogy: "時速36km＝秒速10m、時速72km＝秒速20m を基準にすると検算も速くなります。",
              hints: [
                "【ステップ1：作戦】1時間＝3600秒、1km＝1000m を使って「1秒あたりのm」を出そう。",
                "【ステップ2：途中変換】" + fmtNum(vHour) + "km ＝ " + fmtNum(vHour * 1000) + "m。これを3600秒でわる（またはそのまま ÷3.6）よ。",
                "【ステップ3：仕上げの式】" + fmtNum(vHour * 1000) + " ÷ 3600（＝ " + fmtNum(vHour) + " ÷ 3.6）を計算しよう！"
              ]
            }
          };
        }
        if (sub === "s_to_h") {
          const vSec = pick([5, 8, 10, 12, 15, 20, 25, 30, 40]);
          const vHour = roundClean(vSec * 3.6);
          return {
            id: nextQId("CH_spd"), patternId: "CH_speed_conv", level: 7, domain: "cubic_speed",
            direction: "up", isChallenge: true, challengeCategory: "speed_conv",
            promptSub: "最難関5：秒速 → 時速",
            promptMain: "秒速 " + vSec + "m で飛ぶ鳥は、時速何 km？",
            hintShort: "3600倍してmを出し、÷1000でkm（つまり ×3.6）",
            correctDisplay: fmtNum(vHour) + " km/時", distractorDisplay: fmtNum(vSec * 6) + " km/時",
            inputType: "number", fields: [{ kind: "number", answer: vHour, suffix: "km/時" }], unitOptions: [],
            explain: {
              diagramType: "speed_36", fromUnit: "m/秒", toUnit: "km/時", factor: 3.6, op: "mul",
              sourceVal: vSec, targetVal: vHour, shiftSteps: null,
              ruleText: "秒速に3600秒をかけて1時間のmを出し、1000でわってkmにします（まとめて ×3.6）。",
              stepSummary: vSec + " × 3600 ＝ " + (vSec * 3600) + "m ＝ 時速 " + fmtNum(vHour) + "km",
              analogy: "秒速10mが時速36kmなので、秒速" + vSec + "mはその" + fmtNum(vSec / 10) + "倍です。",
              hints: [
                "【ステップ1：作戦】1時間は3600秒だから、まず1時間で何m進むか出そう。",
                "【ステップ2：途中変換】" + vSec + " × 3600 ＝ " + (vSec * 3600) + "m 進むよ。",
                "【ステップ3：仕上げの式】" + (vSec * 3600) + "m を km に直す（÷1000）と答えが出るよ！"
              ]
            }
          };
        }
        const vMin = pick([150, 250, 300, 450, 600, 750, 900]);
        const vHourM = roundClean((vMin * 60) / 1000);
        return {
          id: nextQId("CH_spd"), patternId: "CH_speed_conv", level: 7, domain: "cubic_speed",
          direction: "up", isChallenge: true, challengeCategory: "speed_conv",
          promptSub: "最難関5：分速 → 時速",
          promptMain: "分速 " + vMin + "m で走る自転車は、時速何 km？",
          hintShort: "×60 で1時間のmを出し、÷1000 で km にする",
          correctDisplay: fmtNum(vHourM) + " km/時", distractorDisplay: fmtNum(vHourM * 10) + " km/時",
          inputType: "number", fields: [{ kind: "number", answer: vHourM, suffix: "km/時" }], unitOptions: [],
          explain: {
            diagramType: "speed_36", fromUnit: "m/分", toUnit: "km/時", factor: 60, op: "custom",
            sourceVal: vMin, targetVal: vHourM, shiftSteps: null,
            ruleText: "1時間＝60分なので60倍してmを出し、最後に1000でわってkmに直します。",
            stepSummary: vMin + " × 60 ＝ " + (vMin * 60) + "m ＝ 時速 " + fmtNum(vHourM) + "km",
            analogy: "一般的な自転車は分速250m（時速15km）くらいです。",
            hints: [
              "【ステップ1：作戦】まず60倍して、1時間に何m進むかを求めよう。",
              "【ステップ2：途中変換】" + vMin + " × 60 ＝ " + (vMin * 60) + "m だよ。",
              "【ステップ3：仕上げの式】" + (vMin * 60) + "m ÷ 1000 で km に直そう！"
            ]
          }
        };
      }
    },
    {
      id: "unit_density",
      name: "6. 単位量・人口密度・重さ密度",
      desc: "面積の単位変換（a・ha・km²）と単位量あたりの融合問題",
      generate: function () {
        const sub = pick(["farm", "pop_ha"]);
        if (sub === "farm") {
          const gPerM2 = pick([200, 250, 300, 400, 500, 600]);
          const are = pick([2, 3, 4, 5, 6, 8]);
          const areaM2 = are * 100;
          const totalG = gPerM2 * areaM2;
          const totalKg = roundClean(totalG / 1000);
          return {
            id: nextQId("CH_den"), patternId: "CH_unit_density", level: 7, domain: "area",
            direction: "mixed", isChallenge: true, challengeCategory: "unit_density",
            promptSub: "最難関6：単位量あたり × 面積・重さ変換",
            promptMain: "1m² あたり " + gPerM2 + "g とれる畑が " + are + "a あります。全部で何 kg とれる？",
            hintShort: "a を m² に直し、g を求めてから kg に直す",
            correctDisplay: fmtNum(totalKg) + " kg", distractorDisplay: fmtNum(totalKg * 10) + " kg",
            inputType: "number", fields: [{ kind: "number", answer: totalKg, suffix: "kg" }], unitOptions: [],
            explain: {
              diagramType: "area_squares", fromUnit: "a", toUnit: "m²", factor: 100, op: "custom",
              sourceVal: are, targetVal: totalKg, shiftSteps: null,
              ruleText: "面積を m² にそろえて全体の g を出し、最後に ÷1000 で kg に変換する2段階問題です。",
              stepSummary: are + "a ＝ " + areaM2 + "m² → " + gPerM2 + " × " + areaM2 + " ＝ " + totalG + "g ＝ " + fmtNum(totalKg) + "kg",
              analogy: ANALOGIES.area,
              hints: [
                "【ステップ1：作戦】まず畑の広さ " + are + "a を m² に直そう。",
                "【ステップ2：途中変換】" + are + "a ＝ " + areaM2 + "m²。全部で " + gPerM2 + "g × " + areaM2 + " ＝ " + totalG + "g とれるよ。",
                "【ステップ3：仕上げの式】答えは kg だから、" + totalG + "g ÷ 1000 を計算しよう！"
              ]
            }
          };
        }
        /* ha で面積を与えて 1km² あたりの人口密度を求める */
        const areaKm2 = pick([0.5, 1.5, 2, 2.5, 4]);
        const areaHa = roundClean(areaKm2 * 100);
        const density = pick([400, 600, 800, 1200, 2000, 3200]);
        const pop = roundClean(areaKm2 * density);
        return {
          id: nextQId("CH_den"), patternId: "CH_unit_density", level: 7, domain: "area",
          direction: "up", isChallenge: true, challengeCategory: "unit_density",
          promptSub: "最難関6：ha を km² に直して人口密度を求める",
          promptMain: "面積 " + fmtNum(areaHa) + "ha の町に " + fmtNum(pop) + "人 住んでいます。人口密度（1km²あたり）は何人？",
          hintShort: "ha を km² に直して（÷100）から、人数 ÷ 面積(km²)",
          correctDisplay: density + " 人/km²", distractorDisplay: (density / 10) + " 人/km²",
          inputType: "number", fields: [{ kind: "number", answer: density, suffix: "人/km²" }], unitOptions: [],
          explain: {
            diagramType: "area_squares", fromUnit: "ha", toUnit: "km²", factor: 100, op: "custom",
            sourceVal: areaHa, targetVal: density, shiftSteps: null,
            ruleText: "人口密度は「1km²あたり」なので、まず " + fmtNum(areaHa) + "ha を ÷100 で km² に直します。",
            stepSummary: fmtNum(areaHa) + "ha ＝ " + fmtNum(areaKm2) + "km² → " + fmtNum(pop) + " ÷ " + fmtNum(areaKm2) + " ＝ " + density + "人/km²",
            analogy: "1km² ＝ 100ha です。単位を km² にそろえるのを忘れないのがポイントです。",
            hints: [
              "【ステップ1：作戦】人口密度は 1km² あたりだから、まず " + fmtNum(areaHa) + "ha を km² に直そう。",
              "【ステップ2：途中変換】1km²＝100ha だから、" + fmtNum(areaHa) + "ha ＝ " + fmtNum(areaKm2) + "km² になるよ。",
              "【ステップ3：仕上げの式】人口 ÷ 面積(km²) → " + fmtNum(pop) + " ÷ " + fmtNum(areaKm2) + " を計算しよう！"
            ]
          }
        };
      }
    },
   {
      id: "map_scale",
      name: "7. 縮尺（地図の距離・面積）",
      desc: "縮尺1/25000の距離変換と、縮尺地図上の土地面積（ha）",
      generate: function () {
        const sub = pick(["dist_km", "map_cm", "area_ha"]);
        if (sub === "dist_km") {
          const pairs = [
            { scale: 25000, cm: 2 }, { scale: 25000, cm: 4 }, { scale: 25000, cm: 6 }, { scale: 25000, cm: 8 }, { scale: 25000, cm: 12 },
            { scale: 50000, cm: 2 }, { scale: 50000, cm: 3 }, { scale: 50000, cm: 4 }, { scale: 50000, cm: 5 }, { scale: 50000, cm: 6 },
            { scale: 10000, cm: 5 }, { scale: 10000, cm: 8 }, { scale: 10000, cm: 15 }, { scale: 10000, cm: 25 }
          ];
          const p = pick(pairs);
          const actualCm = p.cm * p.scale;
          const actualM = roundClean(actualCm / 100);
          const actualKm = roundClean(actualM / 1000);
          return {
            id: nextQId("CH_map"), patternId: "CH_map_scale", level: 7, domain: "length",
            direction: "up", isChallenge: true, challengeCategory: "map_scale",
            promptSub: "最難関7：縮尺地図から実際の距離を求める",
            promptMain: "縮尺 1/" + p.scale + " の地図で " + p.cm + "cm の道は、実際は何 km？",
            hintShort: "cm × " + p.scale + " で実際の cm を出し、÷100 で m、÷1000 で km",
            correctDisplay: fmtNum(actualKm) + " km", distractorDisplay: fmtNum(actualKm * 10) + " km",
            inputType: "number", fields: [{ kind: "number", answer: actualKm, suffix: "km" }], unitOptions: [],
            explain: {
              diagramType: "scale_map", fromUnit: "cm", toUnit: "km", factor: p.scale, op: "custom",
              sourceVal: p.cm, targetVal: actualKm, shiftSteps: null,
              ruleText: "縮尺の分母（" + p.scale + "）をかけると実際の cm になります。1km＝100000cm（0が5つ）なので、最後に0を5つ減らします。",
              stepSummary: p.cm + " × " + p.scale + " ＝ " + actualCm + "cm ＝ " + actualM + "m ＝ " + fmtNum(actualKm) + "km",
              analogy: "縮尺1/25000の地図では、地図上の 4cm がちょうど実際の 1km になります。",
              hints: [
                "【ステップ1：作戦】縮尺 1/" + p.scale + " だから、地図の長さを " + p.scale + "倍して実際の cm を求めよう。",
                "【ステップ2：途中変換】" + p.cm + " × " + p.scale + " ＝ " + actualCm + "cm。これを m に直すと（÷100）" + actualM + "m だよ。",
                "【ステップ3：仕上げの式】" + actualM + "m を km に直す（÷1000）と答えが出るよ！"
              ]
            }
          };
        }
        if (sub === "map_cm") {
          const pairs = [
            { scale: 25000, cm: 4 }, { scale: 25000, cm: 6 }, { scale: 25000, cm: 8 }, { scale: 25000, cm: 10 },
            { scale: 50000, cm: 2 }, { scale: 50000, cm: 3 }, { scale: 50000, cm: 5 }, { scale: 50000, cm: 7 },
            { scale: 20000, cm: 5 }, { scale: 20000, cm: 10 }, { scale: 20000, cm: 15 }
          ];
          const p = pick(pairs);
          const actualCm = p.cm * p.scale;
          const actualKm = roundClean(actualCm / 100000);
          return {
            id: nextQId("CH_map"), patternId: "CH_map_scale", level: 7, domain: "length",
            direction: "down", isChallenge: true, challengeCategory: "map_scale",
            promptSub: "最難関7：実際の距離から地図上の長さを求める",
            promptMain: "実際は " + fmtNum(actualKm) + "km の道を、縮尺 1/" + p.scale + " の地図に描くと何 cm？",
            hintShort: "km を cm（×100000）に直してから、" + p.scale + " でわる",
            correctDisplay: p.cm + " cm", distractorDisplay: (p.cm * 10) + " cm",
            inputType: "number", fields: [{ kind: "number", answer: p.cm, suffix: "cm" }], unitOptions: [],
            explain: {
              diagramType: "scale_map", fromUnit: "km", toUnit: "cm", factor: p.scale, op: "custom",
              sourceVal: actualKm, targetVal: p.cm, shiftSteps: null,
              ruleText: "実際の距離を cm に直してから（1km＝1000m＝100000cm）、縮尺の分母 " + p.scale + " でわります。",
              stepSummary: fmtNum(actualKm) + "km ＝ " + actualCm + "cm → " + actualCm + " ÷ " + p.scale + " ＝ " + p.cm + "cm",
              analogy: "1km ＝ 1000m ＝ 100000cm（0が5つ）と覚えると、縮尺の問題が一気に速くなります。",
              hints: [
                "【ステップ1：作戦】答えは cm だから、まず " + fmtNum(actualKm) + "km を cm に直そう。",
                "【ステップ2：途中変換】1km＝100000cm だから、" + fmtNum(actualKm) + "km ＝ " + actualCm + "cm だよ。",
                "【ステップ3：仕上げの式】縮尺 1/" + p.scale + " だから、" + actualCm + " ÷ " + p.scale + " を計算しよう！"
              ]
            }
          };
        }
        /* 地図上の長方形の面積 → 実際の面積（ha） */
        const scale = pick([10000, 20000]);
        const wCm = pick([2, 3, 4, 5]);
        const hCm = pick([2, 3, 4, 6]);
        const realWM = roundClean((wCm * scale) / 100);
        const realHM = roundClean((hCm * scale) / 100);
        const realAreaM2 = roundClean(realWM * realHM);
        const realHa = roundClean(realAreaM2 / 10000);
        return {
          id: nextQId("CH_map"), patternId: "CH_map_scale", level: 7, domain: "area",
          direction: "up", isChallenge: true, challengeCategory: "map_scale",
          promptSub: "最難関7：縮尺地図上の土地面積（ha）",
          promptMain: "縮尺 1/" + scale + " の地図で たて" + hCm + "cm・よこ" + wCm + "cm の土地は、実際は何 ha？",
          hintShort: "たて・よこをそれぞれ実際の m に直してから面積を出し、÷10000 で ha",
          correctDisplay: fmtNum(realHa) + " ha", distractorDisplay: fmtNum(realHa * 10) + " ha",
          inputType: "number", fields: [{ kind: "number", answer: realHa, suffix: "ha" }], unitOptions: [],
          explain: {
            diagramType: "scale_map", fromUnit: "cm²", toUnit: "ha", factor: scale, op: "custom",
            sourceVal: wCm * hCm, targetVal: realHa, shiftSteps: null,
            ruleText: "面積は「たて」と「よこ」の両方が縮尺で縮んでいるので、まず1辺ずつ実際の m に直してからかけ算するのが安全です。",
            stepSummary: "実際は たて" + realHM + "m × よこ" + realWM + "m ＝ " + realAreaM2 + "m² ＝ " + fmtNum(realHa) + "ha",
            analogy: "縮尺1/10000なら地図上の 1cm は実際の 100m なので、1cm × 1cm がちょうど 1ha になります。",
            hints: [
              "【ステップ1：作戦】たてとよこをそれぞれ実際の m に直してから、面積（m²）を求めよう。",
              "【ステップ2：途中変換】たて " + hCm + "cm → " + realHM + "m、よこ " + wCm + "cm → " + realWM + "m。面積は " + realAreaM2 + "m² だよ。",
              "【ステップ3：仕上げの式】1ha＝10000m² だから、" + realAreaM2 + " ÷ 10000 を計算しよう！"
            ]
          }
        };
      }
    },
    {
      id: "decimal_trap",
      name: "8. 超ひっかけ小数点・複名数",
      desc: "0.036m³ → dL や 0.08t − 15kg などの極上トラップ集",
      generate: function () {
        const sub = pick(["m3_to_dL", "km2_to_m2", "t_minus_kg", "km_minus_comp"]);
        if (sub === "m3_to_dL") {
          const v = pick([0.025, 0.036, 0.048, 0.075, 0.125, 0.008]);
          return buildDecimalConversion({
            patternId: "CH_decimal_trap", level: 7, domain: "cubic_speed",
            diagramType: "cube_liter", fromUnit: "m³", toUnit: "dL",
            factor: 10000, op: "mul", sourceVal: v,
            isChallenge: true, challengeCategory: "decimal_trap",
            promptSub: "最難関8：体積 → dL の2段階小数点トラップ",
            hints: [
              "【ステップ1：作戦】いきなり dL にせず、まず 1m³＝1000L を使って L に直そう。",
              "【ステップ2：途中変換】" + fmtNum(v) + "m³ × 1000 ＝ " + fmtNum(v * 1000) + "L になるよ。",
              "【ステップ3：仕上げの式】1L＝10dL だから、" + fmtNum(v * 1000) + " × 10 を計算しよう！"
            ]
          });
        }
        if (sub === "km2_to_m2") {
          const v = pick([0.002, 0.0045, 0.0075, 0.012, 0.0035]);
          return buildDecimalConversion({
            patternId: "CH_decimal_trap", level: 7, domain: "area",
            diagramType: "area_squares", fromUnit: "km²", toUnit: "m²",
            factor: 1000000, op: "mul", sourceVal: v,
            isChallenge: true, challengeCategory: "decimal_trap",
            promptSub: "最難関8：0が6つの超桁またぎ面積",
            hints: [
              "【ステップ1：作戦】1km² は 1000m × 1000m ＝ 1000000m²（0が6つ）だよ。",
              "【ステップ2：途中変換】小数点を右へ6ケタ動かそう（100倍してha → 100倍してa → 100倍してm²）。",
              "【ステップ3：仕上げの式】" + fmtNum(v) + " × 1000000 を落ち着いて数えよう！"
            ]
          });
        }
        if (sub === "t_minus_kg") {
          const tVal = pick([0.05, 0.08, 0.12, 0.25]);
          const kgSub = pick([15, 25, 35, 40]);
          const tKg = roundClean(tVal * 1000);
          const ansKg = roundClean(tKg - kgSub);
          return {
            id: nextQId("CH_trap"), patternId: "CH_decimal_trap", level: 7, domain: "weight",
            direction: "mixed", isChallenge: true, challengeCategory: "decimal_trap",
            promptSub: "最難関8：小数の t と kg のひき算",
            promptMain: fmtNum(tVal) + "t − " + kgSub + "kg ＝ ？ kg",
            hintShort: "0.08t は 80kg（8kg や 800kg に注意！）",
            correctDisplay: ansKg + " kg", distractorDisplay: (ansKg + 10) + " kg",
            inputType: "number", fields: [{ kind: "number", answer: ansKg, suffix: "kg" }], unitOptions: [],
            explain: {
              diagramType: "stairs_weight", fromUnit: "t", toUnit: "kg", factor: 1000, op: "custom",
              sourceVal: tVal, targetVal: ansKg, shiftSteps: null,
              ruleText: "1t＝1000kg なので、小数点を右へ3ケタ動かして kg に直してからひき算します。",
              stepSummary: fmtNum(tVal) + "t ＝ " + tKg + "kg → " + tKg + " − " + kgSub + " ＝ " + ansKg + "kg",
              analogy: ANALOGIES.weight,
              hints: [
                "【ステップ1：作戦】答えは kg だから、まず " + fmtNum(tVal) + "t を kg に直そう。",
                "【ステップ2：途中変換】1t＝1000kg（小数点を右へ3ケタ）なので、" + fmtNum(tVal) + "t ＝ " + tKg + "kg だよ。",
                "【ステップ3：仕上げの式】" + tKg + " − " + kgSub + " を計算しよう！"
              ]
            }
          };
        }
        const kmVal = pick([2.05, 3.05, 3.08, 4.02, 5.04]);
        const subKm = 1;
        const subM = pick([250, 450, 650, 850]);
        const leftM = roundClean(kmVal * 1000);
        const rightM = subKm * 1000 + subM;
        const ansM = roundClean(leftM - rightM);
        return {
          id: nextQId("CH_trap"), patternId: "CH_decimal_trap", level: 7, domain: "length",
          direction: "mixed", isChallenge: true, challengeCategory: "decimal_trap",
          promptSub: "最難関8：小数と複名数のひき算トラップ",
          promptMain: fmtNum(kmVal) + "km − " + subKm + "km " + subM + "m ＝ ？ m",
          hintShort: "3.05km ＝ 3050m（3500mではないよ！）",
          correctDisplay: ansM + " m", distractorDisplay: (ansM + 450) + " m",
          inputType: "number", fields: [{ kind: "number", answer: ansM, suffix: "m" }], unitOptions: [],
          explain: {
            diagramType: "stairs_length", fromUnit: "km", toUnit: "m", factor: 1000, op: "custom",
            sourceVal: kmVal, targetVal: ansM, shiftSteps: null,
            ruleText: fmtNum(kmVal) + "km は百の位が0なので " + leftM + "m です。両方 m に直してからひき算します。",
            stepSummary: leftM + "m − " + rightM + "m ＝ " + ansM + "m",
            analogy: ANALOGIES.length,
            hints: [
              "【ステップ1：作戦】両方とも m に直してからひき算しよう。",
              "【ステップ2：途中変換】" + fmtNum(kmVal) + "km ＝ " + leftM + "m、" + subKm + "km " + subM + "m ＝ " + rightM + "m だよ。",
              "【ステップ3：仕上げの式】" + leftM + " − " + rightM + " を計算しよう！"
            ]
          }
        };
      }
    }
  ];

  /* ----------------------------------------------------------------------
     公開APIメソッド群
     ---------------------------------------------------------------------- */
  function getLevelById(levelId) {
    const id = Number(levelId);
    return LEVELS.find(function (lv) { return lv.id === id; }) || LEVELS[0];
  }

  function getPatternsByLevel(levelId) {
    const id = Number(levelId);
    return PATTERNS.filter(function (p) { return p.level === id; });
  }

  function getPatternsByDomain(domainId) {
    return PATTERNS.filter(function (p) { return p.domain === domainId; });
  }

  function getPatternById(patternId) {
    return PATTERNS.find(function (p) { return p.id === patternId; }) || null;
  }

  function getChallengeCategoryById(catId) {
    return CHALLENGE_CATEGORIES.find(function (c) { return c.id === catId; }) || null;
  }

  function generateByPatternId(patternId) {
    const p = getPatternById(patternId);
    if (!p) return PATTERNS[0].generate();
    return p.generate();
  }

  function generateChallenge(catId) {
    if (!catId || catId === "random") {
      const cat = pick(CHALLENGE_CATEGORIES);
      return cat.generate();
    }
    const found = getChallengeCategoryById(catId) || CHALLENGE_CATEGORIES[0];
    return found.generate();
  }

  /**
   * 数値＋単位セット入力における等価別解判定
   * 例：1 ha / 100 a / 10000 m² をすべて正解とみなす
   */
  function checkEquivalentUnitAnswer(numVal, unitStr, fieldDef) {
    if (!fieldDef || !fieldDef.unitFamily) return false;
    const fam = UNIT_FAMILIES[fieldDef.unitFamily];
    if (!fam) return false;
    const normU = normalizeUnit(unitStr);
    const mult = fam.map[normU];
    if (!mult) return false;
    const userBase = roundClean(Number(numVal) * mult);
    const targetBase = roundClean(fieldDef.baseValue);
    return Math.abs(userBase - targetBase) <= Math.max(1e-6, targetBase * 1e-6);
  }

  global.UnitData = {
    DOMAINS: DOMAINS,
    LEVELS: LEVELS,
    PATTERNS: PATTERNS,
    CHALLENGE_CATEGORIES: CHALLENGE_CATEGORIES,
    UNIT_FAMILIES: UNIT_FAMILIES,
    ANALOGIES: ANALOGIES,
    roundClean: roundClean,
    fmtNum: fmtNum,
    normalizeUnit: normalizeUnit,
    getLevelById: getLevelById,
    getPatternsByLevel: getPatternsByLevel,
    getPatternsByDomain: getPatternsByDomain,
    getPatternById: getPatternById,
    getChallengeCategoryById: getChallengeCategoryById,
    generateByPatternId: generateByPatternId,
    generateChallenge: generateChallenge,
    checkEquivalentUnitAnswer: checkEquivalentUnitAnswer
  };
})(window);
