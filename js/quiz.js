/* ==========================================================================
   js/quiz.js
   トロッコアドベンチャー：単位マスター
   - 2択トロッコ（基礎：無制限＋迂回レール ／ トロッコ本戦：ライフ2＝1ミスセーフ）
   - 苦手克服・バランス実力テスト自動編成エンジン（テスト用紙カーブ＆5:5方向調整）
   - 自力入力判定エンジン（等価別解・複名数・全角半角吸収）
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_NAMES = {
    1: "鉱山洞窟",
    2: "渓谷",
    3: "古代遺跡",
    4: "火山地帯",
    5: "星空の空中レール"
  };

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getAreaForIndex(idx) {
    const id = (Math.floor(idx / 2) % 5) + 1;
    return { id: id, name: AREA_NAMES[id], badgeText: "エリア" + id + "：" + AREA_NAMES[id] };
  }

  /* 2択問題へ左右配置を付与 */
  function attachTroccoRoutes(rawQ, index, showHint) {
    const correctSide = Math.random() < 0.5 ? "left" : "right";
    return Object.assign({}, rawQ, {
      index: index,
      correctSide: correctSide,
      leftLabel: correctSide === "left" ? rawQ.correctDisplay : rawQ.distractorDisplay,
      rightLabel: correctSide === "right" ? rawQ.correctDisplay : rawQ.distractorDisplay,
      showHint: Boolean(showHint),
      area: getAreaForIndex(index)
    });
  }

  /* パターン別の苦手スコア（高いほど苦手）を計算 */
  function getWeaknessScore(member, patternId) {
    if (!member || !member.patternStats || !member.patternStats[patternId]) {
      return 15; /* 未挑戦は中程度の優先度 */
    }
    const st = member.patternStats[patternId];
    const acc = st.attempts > 0 ? st.correct / st.attempts : 0.5;
    return st.wrong * 18 + Math.round((1 - acc) * 40) - st.streak * 6;
  }

  /* ----------------------------------------------------------------------
     1. レベル別・基礎トレーニング（10問・時間無制限・迂回レール完走・90点以上でトロッコ解放）
     ---------------------------------------------------------------------- */
  function createBasicSession(levelId, member) {
    const lv = global.UnitData.getLevelById(levelId);
    const lvPatterns = global.UnitData.getPatternsByLevel(lv.id);

    /* レベル内の全8パターンを必ず1問ずつ＋残り2問は苦手優先 */
    const sortedWeak = lvPatterns.slice().sort(function (a, b) {
      return getWeaknessScore(member, b.id) - getWeaknessScore(member, a.id);
    });
    const pickList = shuffle(lvPatterns.concat(sortedWeak.slice(0, 2)));
    const questions = pickList.map(function (pat, idx) {
      return attachTroccoRoutes(pat.generate(), idx, true);
    });

    return {
      mode: "basic",
      levelId: lv.id,
      subtitle: lv.name + "（基礎トレーニング・90点以上でトロッコ解放）",
      isInputMode: false,
      isNonStopDetour: true,
      timeLimit: 0, /* 焦らず考えられる無制限＋決定ボタン */
      maxLives: 99,
      lives: 99,
      questions: questions,
      totalCount: questions.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [],
      fellOut: false
    };
  }

  /* ----------------------------------------------------------------------
     2. レベル別・トロッコステージ（10問・ライフ2＝1ミスまでセーフ・2ミス目で落下）
     ---------------------------------------------------------------------- */
  function createTroccoSession(levelId, member) {
    const lv = global.UnitData.getLevelById(levelId);
    const lvPatterns = global.UnitData.getPatternsByLevel(lv.id);

    const sortedWeak = lvPatterns.slice().sort(function (a, b) {
      return getWeaknessScore(member, b.id) - getWeaknessScore(member, a.id);
    });
    const pickList = shuffle(lvPatterns.concat(sortedWeak.slice(0, 2)));
    const questions = pickList.map(function (pat, idx) {
      return attachTroccoRoutes(pat.generate(), idx, false);
    });

    return {
      mode: "trocco",
      levelId: lv.id,
      subtitle: lv.name + "（トロッコステージ・ライフ2）",
      isInputMode: false,
      isNonStopDetour: false,
      timeLimit: lv.timeLimit || 7,
      maxLives: 2, /* 1ミス（90点）までセーフ、2ミス目で落下アウト */
      lives: 2,
      questions: questions,
      totalCount: questions.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [],
      fellOut: false
    };
  }

  /* ----------------------------------------------------------------------
     3. 苦手克服・バランス実力テスト（自力入力・テスト用紙バランス自動作問）
     ---------------------------------------------------------------------- */
  function createBalanceTestSession(options, member) {
    const opts = options || {};
    const total = Math.max(5, Math.min(20, Number(opts.count) || 10));
    const domainFilter = opts.domain || "auto";
    const diffBand = opts.difficulty || "standard";

    let allowedLevels = [1, 2, 3, 4];
    let stretchLevel = 5;
    if (diffBand === "basic") {
      allowedLevels = [1, 2];
      stretchLevel = 3;
    } else if (diffBand === "advanced") {
      allowedLevels = [2, 3, 4, 5];
      stretchLevel = 6;
    }

    const allPatterns = global.UnitData.PATTERNS;
    let pool = allPatterns.filter(function (p) {
      const lvOk = allowedLevels.indexOf(p.level) !== -1;
      const domOk = domainFilter === "auto" || p.domain === domainFilter;
      return lvOk && domOk;
    });
    if (pool.length === 0) {
      pool = allPatterns.filter(function (p) {
        return domainFilter === "auto" || p.domain === domainFilter;
      });
    }

    const stretchPool = allPatterns.filter(function (p) {
      return p.level === stretchLevel && (domainFilter === "auto" || p.domain === domainFilter);
    });

    /* 苦手重点枠50% ＋ 全体バランス枠40% ＋ 終盤背伸び1問 */
    const stretchCount = stretchPool.length > 0 ? 1 : 0;
    const weakCount = Math.floor((total - stretchCount) * 0.5);
    const balanceCount = total - stretchCount - weakCount;

    const weakSorted = pool.slice().sort(function (a, b) {
      return getWeaknessScore(member, b.id) - getWeaknessScore(member, a.id);
    });

    const selectedPatterns = [];
    for (let i = 0; i < weakCount; i++) {
      selectedPatterns.push(weakSorted[i % weakSorted.length]);
    }

    /* 全体バランス枠：6分野から均等にラウンドロビン抽出 */
    const domainIds = global.UnitData.DOMAINS.map(function (d) { return d.id; });
    let dIdx = 0;
    let safety = 0;
    while (selectedPatterns.length < weakCount + balanceCount && safety < 200) {
      safety++;
      const targetDom = domainFilter === "auto" ? domainIds[dIdx % domainIds.length] : domainFilter;
      dIdx++;
      const cands = pool.filter(function (p) { return p.domain === targetDom; });
      if (cands.length > 0) {
        selectedPatterns.push(cands[Math.floor(Math.random() * cands.length)]);
      } else if (pool.length > 0) {
        selectedPatterns.push(pool[Math.floor(Math.random() * pool.length)]);
      }
    }

    /* 終盤背伸び枠 */
    if (stretchCount > 0) {
      selectedPatterns.push(stretchPool[Math.floor(Math.random() * stretchPool.length)]);
    }

    /* テスト用紙風の難易度カーブに並べ替え（レベル昇順、同レベル内はシャッフル） */
    const generated = selectedPatterns.map(function (pat) {
      return pat.generate();
    });
    generated.sort(function (a, b) {
      if (a.level !== b.level) return a.level - b.level;
      return Math.random() - 0.5;
    });

    generated.forEach(function (q, idx) {
      q.index = idx;
    });

    const domainName =
      domainFilter === "auto"
        ? "苦手バランス自動編成"
        : (global.UnitData.DOMAINS.find(function (d) { return d.id === domainFilter; }) || { name: domainFilter }).name + "集中";

    return {
      mode: "balance_test",
      levelId: null,
      subtitle: "バランス実力テスト（" + domainName + "・全" + generated.length + "問）",
      isInputMode: true,
      questions: generated,
      totalCount: generated.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [],
      fellOut: false
    };
  }

  /* ----------------------------------------------------------------------
     4. 間違いやり直しBOX / リザルト直後やり直しセッション（自力入力）
     ---------------------------------------------------------------------- */
  function createRetryBoxSession(member) {
    const items = (member && Array.isArray(member.retryBox) ? member.retryBox : []).slice(0, 15);
    const questions = items.map(function (entry, idx) {
      const q = JSON.parse(JSON.stringify(entry.question));
      q.index = idx;
      q.boxId = entry.boxId;
      return q;
    });

    return {
      mode: "retry_box",
      levelId: null,
      subtitle: "間違いやり直しBOX（全" + questions.length + "件の障害物撤去）",
      isInputMode: true,
      questions: questions,
      totalCount: questions.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [],
      fellOut: false
    };
  }

  function createImmediateRetrySession(wrongRecords) {
    const questions = (wrongRecords || []).map(function (rec, idx) {
      const q = JSON.parse(JSON.stringify(rec.question));
      q.index = idx;
      return q;
    });

    return {
      mode: "retry_immediate",
      levelId: null,
      subtitle: "今回間違えた問題の自力入力やり直し（全" + questions.length + "問）",
      isInputMode: true,
      questions: questions,
      totalCount: questions.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [],
      fellOut: false
    };
  }

  /* ----------------------------------------------------------------------
     2択トロッコ回答判定
     ---------------------------------------------------------------------- */
  function evaluateTroccoAnswer(session, chosenSide) {
    if (!session || session.currentIndex >= session.totalCount) return { isCompleted: true };

    const q = session.questions[session.currentIndex];
    const isTimeUpCenter = chosenSide === "center";
    const isCorrect = !isTimeUpCenter && chosenSide === q.correctSide;
    const chosenText = isTimeUpCenter
      ? "時間切れ（未選択）"
      : chosenSide === "left"
      ? q.leftLabel
      : q.rightLabel;

    const record = {
      questionIndex: session.currentIndex,
      question: q,
      isCorrect: isCorrect,
      userAnswerText: chosenText,
      correctAnswerText: q.correctDisplay
    };
    session.records.push(record);

    let outcome = "correct";
    if (isCorrect) {
      session.correctCount += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
    } else {
      session.combo = 0;
      if (session.isNonStopDetour) {
        outcome = "detour";
      } else if (session.lives > 1) {
        session.lives -= 1;
        outcome = "life_lost";
      } else {
        session.lives = 0;
        session.fellOut = true;
        outcome = "fall";
      }
    }

    session.currentIndex += 1;
    const isCompleted = outcome === "fall" || session.currentIndex >= session.totalCount;

    return {
      outcome: outcome,
      isCorrect: isCorrect,
      record: record,
      livesLeft: session.lives,
      combo: session.combo,
      isCompleted: isCompleted,
      nextQuestion: isCompleted ? null : session.questions[session.currentIndex]
    };
  }

  /* ----------------------------------------------------------------------
     自力入力判定（全角数字吸収・浮動小数誤差吸収・等価別解判定）
     ---------------------------------------------------------------------- */
  function parseCleanNumber(str) {
    const half = String(str == null ? "" : str)
      .replace(/[０-９．－]/g, function (s) {
        return String.fromCharCode(s.charCodeAt(0) - 0xfee0);
      })
      .replace(/,/g, "")
      .trim();
    if (!half || !/^-?\d+(\.\d+)?$/.test(half)) return NaN;
    return Number(half);
  }

  function checkInputValues(question, inputState) {
    const fields = question.fields || [];
    let isCorrect = false;
    let userDisplayParts = [];
    let equivalentNote = "";

    if (question.inputType === "unit") {
      const u = global.UnitData.normalizeUnit(inputState.unit || "");
      const target = global.UnitData.normalizeUnit(fields[0].answer);
      isCorrect = Boolean(u) && u === target;
      userDisplayParts.push(u || "未選択");
    } else if (question.inputType === "number_unit") {
      const f = fields[0];
      const num = parseCleanNumber(inputState.slots[0]);
      const u = global.UnitData.normalizeUnit(inputState.unit || "");
      userDisplayParts.push((Number.isFinite(num) ? global.UnitData.fmtNum(num) : "未入力") + " " + (u || ""));

      if (Number.isFinite(num) && u) {
        const exactMatch = Math.abs(num - f.answer) <= 1e-6 && u === global.UnitData.normalizeUnit(f.unit);
        if (exactMatch) {
          isCorrect = true;
        } else if (global.UnitData.checkEquivalentUnitAnswer(num, u, f)) {
          isCorrect = true;
          equivalentNote =
            "別解でもバッチリ正解です！（いちばんスッキリした表し方は「" +
            global.UnitData.fmtNum(f.answer) +
            " " +
            f.unit +
            "」です）";
        }
      }
    } else if (question.inputType === "compound") {
      let allOk = true;
      for (let i = 0; i < fields.length; i++) {
        const val = parseCleanNumber(inputState.slots[i]);
        userDisplayParts.push((Number.isFinite(val) ? global.UnitData.fmtNum(val) : "？") + (fields[i].suffix || ""));
        if (!Number.isFinite(val) || Math.abs(val - fields[i].answer) > 1e-6) {
          allOk = false;
        }
      }
      isCorrect = allOk;
    } else {
      /* 標準の数値1枠入力 */
      const f = fields[0];
      const num = parseCleanNumber(inputState.slots[0]);
      userDisplayParts.push(
        Number.isFinite(num)
          ? global.UnitData.fmtNum(num) + (f.suffix ? " " + f.suffix : "")
          : "未入力"
      );
      isCorrect = Number.isFinite(num) && Math.abs(num - f.answer) <= 1e-6;
    }

    return {
      isCorrect: isCorrect,
      userAnswerText: userDisplayParts.join(" ").trim(),
      numericVal: parseCleanNumber(inputState.slots && inputState.slots[0]),
      equivalentNote: equivalentNote
    };
  }

  function commitInputAnswer(session, inputState) {
    const q = session.questions[session.currentIndex];
    const check = checkInputValues(q, inputState);

    const record = {
      questionIndex: session.currentIndex,
      question: q,
      isCorrect: check.isCorrect,
      userAnswerText: check.userAnswerText,
      userNumericVal: check.numericVal,
      correctAnswerText: q.correctDisplay,
      equivalentNote: check.equivalentNote
    };
    session.records.push(record);

    if (check.isCorrect) {
      session.correctCount += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) session.maxCombo = session.combo;
    } else {
      session.combo = 0;
    }

    session.currentIndex += 1;
    const isCompleted = session.currentIndex >= session.totalCount;

    return {
      isCorrect: check.isCorrect,
      record: record,
      isCompleted: isCompleted,
      nextQuestion: isCompleted ? null : session.questions[session.currentIndex]
    };
  }

  global.UnitQuiz = {
    createBasicSession: createBasicSession,
    createTroccoSession: createTroccoSession,
    createBalanceTestSession: createBalanceTestSession,
    createRetryBoxSession: createRetryBoxSession,
    createImmediateRetrySession: createImmediateRetrySession,
    evaluateTroccoAnswer: evaluateTroccoAnswer,
    checkInputValues: checkInputValues,
    commitInputAnswer: commitInputAnswer
  };
})(window);
