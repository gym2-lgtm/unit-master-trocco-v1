/* ==========================================================================
   js/explainer.js
   トロッコアドベンチャー：単位マスター
   4ステップ丁寧解説エンジン
   - つまずき原因の自動診断
   - 単元別SVG図解（階段・正方形入れ子・立方体1L・時計・速さ3.6・縮尺）
   - 位取りマス目による小数点ワープ図解
   - リザルト画面＆印刷用テスト用紙一覧レンダリング
   ========================================================================== */

(function (global) {
  "use strict";

  function esc(str) {
    if (global.GlossaryHelper) return global.GlossaryHelper.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rich(text) {
    if (global.GlossaryHelper) return global.GlossaryHelper.renderRichText(text);
    return esc(text);
  }

  /* ----------------------------------------------------------------------
     ステップ1：つまずき原因の自動診断
     ---------------------------------------------------------------------- */
  function diagnoseMistake(record) {
    if (!record || record.isCorrect) return "";
    const q = record.question;
    const ex = q.explain || {};
    const userTxt = String(record.userAnswerText || "");

    if (userTxt.indexOf("時間切れ") !== -1 || userTxt === "未入力" || userTxt === "未選択") {
      return "時間内に答えを決められなかったよ。まずは下の図で変換ルールをゆっくり確認しよう。";
    }

    if (q.domain === "time" && ex.factor === 60) {
      return "時間の変換は100ではなく「60」でくり上がる60進法だよ（1時間＝60分、1分＝60秒）。";
    }

    if ((ex.fromUnit === "dL" || ex.toUnit === "dL") && q.domain === "volume") {
      return "dL（デシリットル）と mL（ミリリットル）を取り違えやすいよ。1L＝10dL、1dL＝100mL を図で確かめよう。";
    }

    /* 数値比率による桁ずれ・逆算ミス判定 */
    let uNum = record.userNumericVal;
    if (!Number.isFinite(uNum)) {
      const m = userTxt.match(/-?\d+(\.\d+)?/);
      if (m) uNum = Number(m[0]);
    }
    const target = Number(ex.targetVal);

    if (Number.isFinite(uNum) && Number.isFinite(target) && uNum > 0 && target > 0) {
      const ratio = uNum / target;
      if (Math.abs(ratio - 10) < 0.01) {
        return "0が1つ多かった（または小数点が右に1ケタずれすぎた）よ。倍率をもう1回確認しよう。";
      }
      if (Math.abs(ratio - 0.1) < 0.001) {
        return "0が1つ足りなかった（または小数点が左に1ケタずれた）よ。何ケタ動かすか図で数えよう。";
      }
      if (Math.abs(ratio - 100) < 0.05) {
        return "0が2つ多かったよ（100倍ズレ）。面積や体積の0の数に気をつけよう。";
      }
      if (Math.abs(ratio - 0.01) < 0.0005) {
        return "0が2つ足りなかったよ。大きい単位から小さい単位へ直すときの0の数を確かめよう。";
      }
      if (ex.factor && ex.factor > 1 && Math.abs(ratio - ex.factor * ex.factor) < 0.5) {
        return "かける（大きくする）とわる（小さくする）が逆になってしまったよ。単位が小さくなると数字は大きくなるよ。";
      }
      if (ex.factor && ex.factor > 1 && Math.abs(ratio - 1 / (ex.factor * ex.factor)) < 0.001) {
        return "わる（小さくする）とかける（大きくする）が逆になってしまったよ。";
      }
    }

    return "変換の倍率や小数点の移動方向がずれていたよ。下の図と式を1ステップずつ見直そう。";
  }

  /* ----------------------------------------------------------------------
     ステップ2：単元別SVG図解ビルダー
     ---------------------------------------------------------------------- */
  function buildStairsSvg(steps, labels, highlightFrom, highlightTo, title) {
    const w = 520;
    const h = 156;
    let body = '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="10" fill="#f8fafc" stroke="#cbd5e1" />';
    body += '<text x="16" y="24" font-size="13" font-weight="bold" fill="#0f2942">' + esc(title) + "</text>";

    const count = steps.length;
    const boxW = Math.floor((w - 48) / count) - 10;
    for (let i = 0; i < count; i++) {
      const x = 24 + i * (boxW + 10);
      const y = 42 + i * 16;
      const u = steps[i];
      const isHit = u === highlightFrom || u === highlightTo;
      const fill = u === highlightFrom ? "#dbeafe" : u === highlightTo ? "#fef3c7" : "#ffffff";
      const stroke = u === highlightFrom ? "#2563eb" : u === highlightTo ? "#d97706" : "#94a3b8";

      body += '<rect x="' + x + '" y="' + y + '" width="' + boxW + '" height="34" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isHit ? 2.5 : 1.5) + '" />';
      body += '<text x="' + (x + boxW / 2) + '" y="' + (y + 22) + '" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">' + esc(u) + "</text>";

      if (i < count - 1 && labels[i]) {
        const mx = x + boxW + 5;
        body += '<text x="' + mx + '" y="' + (y + 12) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">' + esc(labels[i]) + "</text>";
      }
    }
    body += '<text x="16" y="144" font-size="12" font-weight="bold" fill="#475569">右（小さい単位）へ進むと「かけ算（0が増える）」 ／ 左（大きい単位）へもどると「わり算」</text>';
    return '<svg viewBox="0 0 ' + w + " " + h + '" style="width:100%;max-width:520px;height:auto;display:block;">' + body + "</svg>";
  }

  function buildAreaSquaresSvg() {
    return (
      '<svg viewBox="0 0 520 156" style="width:100%;max-width:520px;height:auto;display:block;">' +
      '<rect x="0" y="0" width="520" height="156" rx="10" fill="#f0fdf4" stroke="#86efac" />' +
      '<text x="16" y="24" font-size="13" font-weight="bold" fill="#14532d">面積の100倍階段（1辺が10倍になると、面積は 10×10＝100倍！）</text>' +
      '<rect x="18" y="42" width="104" height="68" rx="8" fill="#ffffff" stroke="#16a34a" stroke-width="2" />' +
      '<text x="70" y="68" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">1 m²</text>' +
      '<text x="70" y="92" text-anchor="middle" font-size="12" fill="#475569">1m × 1m</text>' +
      '<text x="134" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#15803d">×100</text>' +
      '<rect x="148" y="42" width="104" height="68" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2" />' +
      '<text x="200" y="68" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">1 a</text>' +
      '<text x="200" y="92" text-anchor="middle" font-size="12" fill="#166534">10m × 10m</text>' +
      '<text x="264" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#15803d">×100</text>' +
      '<rect x="278" y="42" width="104" height="68" rx="8" fill="#bbf7d0" stroke="#15803d" stroke-width="2" />' +
      '<text x="330" y="68" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">1 ha</text>' +
      '<text x="330" y="92" text-anchor="middle" font-size="12" fill="#166534">100m × 100m</text>' +
      '<text x="394" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#15803d">×100</text>' +
      '<rect x="408" y="42" width="96" height="68" rx="8" fill="#86efac" stroke="#14532d" stroke-width="2" />' +
      '<text x="456" y="68" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">1 km²</text>' +
      '<text x="456" y="92" text-anchor="middle" font-size="12" fill="#14532d">1km × 1km</text>' +
      '<text x="18" y="138" font-size="12" font-weight="bold" fill="#14532d">※ 1m² ＝ 100cm × 100cm ＝ 10000cm²（0が4つ） ／ 1ha ＝ 10000m²</text>' +
      "</svg>"
    );
  }

  function buildCubeLiterSvg() {
    return (
      '<svg viewBox="0 0 520 156" style="width:100%;max-width:520px;height:auto;display:block;">' +
      '<rect x="0" y="0" width="520" height="156" rx="10" fill="#eff6ff" stroke="#93c5fd" />' +
      '<text x="16" y="24" font-size="13" font-weight="bold" fill="#1e3a8a">体積（cm³・m³）と 水のかさ（mL・L）の橋渡し</text>' +
      '<rect x="20" y="42" width="136" height="72" rx="8" fill="#ffffff" stroke="#2563eb" stroke-width="2" />' +
      '<text x="88" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 cm³ ＝ 1 mL</text>' +
      '<text x="88" y="94" text-anchor="middle" font-size="12" fill="#475569">1cmサイコロ1個分</text>' +
      '<rect x="174" y="42" width="156" height="72" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2" />' +
      '<text x="252" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#1e3a8a">1000 cm³ ＝ 1 L</text>' +
      '<text x="252" y="94" text-anchor="middle" font-size="12" fill="#1e40af">10×10×10cm（牛乳1本）</text>' +
      '<rect x="348" y="42" width="154" height="72" rx="8" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2" />' +
      '<text x="425" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#1e3a8a">1 m³ ＝ 1000 L</text>' +
      '<text x="425" y="94" text-anchor="middle" font-size="12" fill="#1e40af">100万cm³（＝1 kL）</text>' +
      '<text x="20" y="138" font-size="12" font-weight="bold" fill="#1e3a8a">※ 1dL ＝ 100mL ＝ 100cm³ ／ 1m³ ＝ 100×100×100 ＝ 1000000cm³（0が6つ）</text>' +
      "</svg>"
    );
  }

  function buildClockSvg(explain) {
    const mins = explain && explain.toUnit === "分" && Number(explain.targetVal) > 0 && Number(explain.targetVal) < 60
      ? Number(explain.targetVal)
      : 15;
    const angle = (mins / 60) * Math.PI * 2 - Math.PI / 2;
    const cx = 74;
    const cy = 80;
    const r = 46;
    const ex = (cx + r * Math.cos(angle)).toFixed(1);
    const ey = (cy + r * Math.sin(angle)).toFixed(1);
    const largeArc = mins > 30 ? 1 : 0;

    return (
      '<svg viewBox="0 0 520 156" style="width:100%;max-width:520px;height:auto;display:block;">' +
      '<rect x="0" y="0" width="520" height="156" rx="10" fill="#f5f3ff" stroke="#c4b5fd" />' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffffff" stroke="#7c3aed" stroke-width="3" />' +
      '<path d="M ' + cx + " " + cy + " L " + cx + " " + (cy - r) + " A " + r + " " + r + " 0 " + largeArc + " 1 " + ex + " " + ey + ' Z" fill="#ddd6fe" />' +
      '<text x="' + cx + '" y="' + (cy - 30) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#4c1d95">60</text>' +
      '<text x="' + (cx + 34) + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#4c1d95">15</text>' +
      '<text x="' + cx + '" y="' + (cy + 40) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#4c1d95">30</text>' +
      '<text x="' + (cx - 34) + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#4c1d95">45</text>' +
      '<text x="148" y="36" font-size="14" font-weight="bold" fill="#4c1d95">時間の60進法チェック（1周 ＝ 60分）</text>' +
      '<text x="148" y="64" font-size="13" font-weight="bold" fill="#0f172a">0.25時間 ＝ 15分 ／ 0.5時間 ＝ 30分 ／ 0.75時間 ＝ 45分</text>' +
      '<text x="148" y="90" font-size="13" font-weight="bold" fill="#0f172a">0.1時間 ＝ 6分 ／ 0.2時間 ＝ 12分 ／ 0.05時間 ＝ 3分</text>' +
      '<text x="148" y="120" font-size="12" font-weight="bold" fill="#6d28d9">時間 → 分は「×60」、分 → 時間は「÷60」（100ではない！）</text>' +
      "</svg>"
    );
  }

  function buildSpeed36Svg() {
    return (
      '<svg viewBox="0 0 520 156" style="width:100%;max-width:520px;height:auto;display:block;">' +
      '<rect x="0" y="0" width="520" height="156" rx="10" fill="#fef2f2" stroke="#fca5a5" />' +
      '<text x="16" y="26" font-size="13" font-weight="bold" fill="#991b1b">速さの3単位変換（時速・分速・秒速）</text>' +
      '<rect x="20" y="44" width="136" height="58" rx="8" fill="#ffffff" stroke="#dc2626" stroke-width="2" />' +
      '<text x="88" y="70" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">時速 (km/時)</text>' +
      '<text x="88" y="90" text-anchor="middle" font-size="12" fill="#475569">例：時速 36 km</text>' +
      '<text x="180" y="68" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">×1000÷60</text>' +
      '<rect x="204" y="44" width="132" height="58" rx="8" fill="#fee2e2" stroke="#dc2626" stroke-width="2" />' +
      '<text x="270" y="70" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">分速 (m/分)</text>' +
      '<text x="270" y="90" text-anchor="middle" font-size="12" fill="#7f1d1d">例：分速 600 m</text>' +
      '<text x="358" y="68" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">÷60</text>' +
      '<rect x="380" y="44" width="122" height="58" rx="8" fill="#fecaca" stroke="#b91c1c" stroke-width="2" />' +
      '<text x="441" y="70" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">秒速 (m/秒)</text>' +
      '<text x="441" y="90" text-anchor="middle" font-size="12" fill="#7f1d1d">例：秒速 10 m</text>' +
      '<text x="20" y="132" font-size="13" font-weight="bold" fill="#991b1b">ダイレクト公式：時速(km/時) ÷ 3.6 ＝ 秒速(m/秒) ／ 秒速 × 3.6 ＝ 時速</text>' +
      "</svg>"
    );
  }

  function buildScaleMapSvg() {
    return (
      '<svg viewBox="0 0 520 156" style="width:100%;max-width:520px;height:auto;display:block;">' +
      '<rect x="0" y="0" width="520" height="156" rx="10" fill="#ecfeff" stroke="#67e8f9" />' +
      '<text x="16" y="26" font-size="13" font-weight="bold" fill="#155e75">縮尺（地図と実際の大きさ）の2大ルール</text>' +
      '<rect x="20" y="42" width="230" height="72" rx="8" fill="#ffffff" stroke="#0891b2" stroke-width="2" />' +
      '<text x="135" y="66" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a">長さ：縮尺の分母を1回かける</text>' +
      '<text x="135" y="94" text-anchor="middle" font-size="12" fill="#334155">1km ＝ 1000m ＝ 100000cm（0が5つ）</text>' +
      '<rect x="270" y="42" width="230" height="72" rx="8" fill="#cffafe" stroke="#0891b2" stroke-width="2" />' +
      '<text x="385" y="66" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a">面積：たて・よこを先に実寸へ</text>' +
      '<text x="385" y="94" text-anchor="middle" font-size="12" fill="#155e75">1辺ずつ m に直してから 面積 → ha</text>' +
      '<text x="20" y="138" font-size="12" font-weight="bold" fill="#155e75">※ 縮尺1/25000なら 4cm ＝ 1km ／ 縮尺1/10000なら 1cm×1cm ＝ 1ha</text>' +
      "</svg>"
    );
  }

  function buildDiagramSvg(diagramType, explain) {
    const ex = explain || {};
    if (diagramType === "stairs_length") {
      return buildStairsSvg(["km", "m", "cm", "mm"], ["×1000", "×100", "×10"], ex.fromUnit, ex.toUnit, "長さの単位の階段");
    }
    if (diagramType === "stairs_volume") {
      return buildStairsSvg(["kL", "L", "dL", "mL"], ["×1000", "×10", "×100"], ex.fromUnit, ex.toUnit, "かさの単位の階段（dLに注意！）");
    }
    if (diagramType === "stairs_weight") {
      return buildStairsSvg(["t", "kg", "g", "mg"], ["×1000", "×1000", "×1000"], ex.fromUnit, ex.toUnit, "重さの単位の階段（ぜんぶ1000倍！）");
    }
    if (diagramType === "stairs_length_volume") {
      return (
        buildStairsSvg(["km", "m", "cm", "mm"], ["×1000", "×100", "×10"], null, null, "長さの階段") +
        '<div style="height:8px;"></div>' +
        buildStairsSvg(["kL", "L", "dL", "mL"], ["×1000", "×10", "×100"], null, null, "かさの階段")
      );
    }
    if (diagramType === "stairs_weight_time") {
      return (
        buildStairsSvg(["t", "kg", "g", "mg"], ["×1000", "×1000", "×1000"], null, null, "重さの階段") +
        '<div style="height:8px;"></div>' +
        buildClockSvg(null)
      );
    }
    if (diagramType === "area_squares") return buildAreaSquaresSvg();
    if (diagramType === "cube_liter") return buildCubeLiterSvg();
    if (diagramType === "clock") return buildClockSvg(ex);
    if (diagramType === "speed_36") return buildSpeed36Svg();
    if (diagramType === "scale_map") return buildScaleMapSvg();
    return buildStairsSvg(["km", "m", "cm", "mm"], ["×1000", "×100", "×10"], ex.fromUnit, ex.toUnit, "単位の階段");
  }

  /* ----------------------------------------------------------------------
     ステップ3：位取りマス目・小数点ワープ図解
     ---------------------------------------------------------------------- */
  function buildDecimalWarpHtml(explain) {
    if (!explain || typeof explain.shiftSteps !== "number" || explain.shiftSteps === 0) {
      return (
        '<p style="margin:0;font-weight:bold;color:#0f2942;">計算の式：' +
        esc(explain ? explain.stepSummary : "") +
        "</p>"
      );
    }

    const srcStr = global.UnitData.fmtNum(explain.sourceVal);
    const dstStr = global.UnitData.fmtNum(explain.targetVal);
    const steps = explain.shiftSteps;
    const dirLabel = steps > 0
      ? "右へ " + steps + " ケタ動かす（×" + global.UnitData.fmtNum(explain.factor) + "）"
      : "左へ " + Math.abs(steps) + " ケタ動かす（÷" + global.UnitData.fmtNum(explain.factor) + "）";

    function renderCells(numStr) {
      return numStr
        .split("")
        .map(function (ch) {
          const cls = ch === "." ? "warp-cell is-dot" : "warp-cell";
          return '<span class="' + cls + '">' + esc(ch) + "</span>";
        })
        .join("");
    }

    return (
      '<div class="warp-cells">' +
      renderCells(srcStr) +
      '<span class="warp-arrow-label"> → ' + esc(dirLabel) + " → </span>" +
      renderCells(dstStr) +
      "</div>" +
      '<p style="margin:4px 0 0;font-size:14px;color:#334155;">式：' + esc(explain.stepSummary) + "</p>"
    );
  }

  /* ----------------------------------------------------------------------
     4ステップ丁寧解説カードHTML
     ---------------------------------------------------------------------- */
  function renderExplainCardHtml(record) {
    const q = record.question;
    const ex = q.explain || {};
    const diagText = record.isCorrect ? "" : diagnoseMistake(record);

    let html = '<article class="explain-card ' + (record.isCorrect ? "is-correct" : "is-wrong") + '">';
    html += '<div class="explain-header">';
    html += '<h4 class="explain-q-title">第' + (record.questionIndex + 1) + "問：" + esc(q.promptMain) + "</h4>";
    html += '<div class="answer-compare-row">';
    html += '<span class="ans-chip is-correct">正解：' + esc(record.correctAnswerText) + "</span>";
    html +=
      '<span class="ans-chip ' +
      (record.isCorrect ? "is-correct" : "is-wrong") +
      '">あなたの答え：' +
      esc(record.userAnswerText) +
      "</span>";
    html += "</div></div>";

    if (record.equivalentNote) {
      html += '<div class="hint-step-item">' + esc(record.equivalentNote) + "</div>";
    }

    /* ステップ1：つまずき原因診断（誤答時） */
    if (!record.isCorrect && diagText) {
      html += '<div class="explain-diagnosis">ステップ1（つまずき診断）：' + rich(diagText) + "</div>";
    }

    html += '<div class="explain-grid">';

    /* ステップ2：図解 */
    html += '<div class="explain-step-box">';
    html += '<h5 class="explain-step-title">ステップ2：図でイメージをつかもう</h5>';
    html += buildDiagramSvg(ex.diagramType, ex);
    html += "</div>";

    /* ステップ3＆4：計算・小数点ワープ・身近なたとえ */
    html += '<div class="explain-step-box">';
    html += '<h5 class="explain-step-title">ステップ3：計算と小数点の移動</h5>';
    html += '<p style="margin:0 0 8px;">' + rich(ex.ruleText || "") + "</p>";
    html += buildDecimalWarpHtml(ex);
    if (ex.analogy) {
      html += '<h5 class="explain-step-title" style="margin-top:12px;">ステップ4：身近なもののたとえ</h5>';
      html += '<p style="margin:0;font-size:14px;color:#334155;">' + rich(ex.analogy) + "</p>";
    }
    html += "</div>";

    html += "</div></article>";
    return html;
  }

  /* ----------------------------------------------------------------------
     リザルト画面＆印刷用テスト用紙一覧の描画
     ---------------------------------------------------------------------- */
  function renderResultScreen(session, finishInfo, callbacks) {
    const cb = callbacks || {};
    const statusBadge = document.getElementById("result-status-badge");
    const scoreTitle = document.getElementById("result-score-title");
    const metaText = document.getElementById("result-meta-text");
    const rewardBox = document.getElementById("result-reward-box");
    const retryBtn = document.getElementById("btn-retry-wrong-input");
    const nextStageBtn = document.getElementById("btn-result-next-stage");
    const printBtn = document.getElementById("btn-result-print");
    const tabWrong = document.getElementById("tab-report-wrong");
    const tabAll = document.getElementById("tab-report-all");
    const countWrong = document.getElementById("report-wrong-count");
    const countAll = document.getElementById("report-all-count");
    const cardsList = document.getElementById("report-cards-list");
    const printSheet = document.getElementById("printable-test-sheet");

    if (!session || !cardsList) return;

    const records = session.records || [];
    const wrongRecords = records.filter(function (r) { return !r.isCorrect; });
    const scorePct = finishInfo ? finishInfo.scorePct : Math.round((session.correctCount / Math.max(1, session.totalCount)) * 100);
    const isPassed = !session.fellOut && (session.mode === "basic" || session.mode === "trocco" ? scorePct >= 90 : scorePct >= 80);

    if (statusBadge) {
      statusBadge.classList.remove("is-clear", "is-fail");
      if (session.fellOut) {
        statusBadge.textContent = "トロッコ落下アウト（2ミス）";
        statusBadge.classList.add("is-fail");
      } else if (isPassed) {
        statusBadge.textContent = session.mode === "basic" ? "基礎90点以上 合格！" : "クリア達成！";
        statusBadge.classList.add("is-clear");
      } else {
        statusBadge.textContent = session.mode === "basic" ? "あと少し！（90点以上で解放）" : "結果チェック";
        statusBadge.classList.add("is-fail");
      }
    }

    if (scoreTitle) {
      scoreTitle.textContent = scorePct + "点（" + session.correctCount + "問 ／ 全" + session.totalCount + "問）";
    }
    if (metaText) {
      metaText.textContent = session.subtitle + " ｜ 最大連続正解：" + session.maxCombo + "問";
    }

    if (rewardBox) {
      const lines = [];
      if (finishInfo && finishInfo.newlyUnlockedLabel) {
        lines.push('<strong style="color:#15803d;">' + esc(finishInfo.newlyUnlockedLabel) + "</strong>");
      }
      if (finishInfo && finishInfo.coinsGained > 0) {
        lines.push("獲得コイン：+" + finishInfo.coinsGained + " コイン");
      }
      if (finishInfo && finishInfo.stampsGained > 0) {
        lines.push("獲得学習スタンプ：+" + finishInfo.stampsGained + " スタンプ");
      }
      if (finishInfo && Array.isArray(finishInfo.notes)) {
        finishInfo.notes.forEach(function (n) { lines.push(esc(n)); });
      }
      if (lines.length > 0) {
        rewardBox.hidden = false;
        rewardBox.innerHTML = lines.map(function (l) { return "<div>" + l + "</div>"; }).join("");
      } else {
        rewardBox.hidden = true;
      }
    }

    if (retryBtn) {
      if (wrongRecords.length > 0) {
        retryBtn.hidden = false;
        retryBtn.textContent = "間違えた問題（" + wrongRecords.length + "問）を自力入力でもう一度やってみる";
        retryBtn.onclick = function () {
          if (typeof cb.onRetryWrong === "function") cb.onRetryWrong(wrongRecords);
        };
      } else {
        retryBtn.hidden = true;
      }
    }

    if (nextStageBtn) {
      if (session.mode === "basic" && isPassed && session.levelId) {
        nextStageBtn.hidden = false;
        nextStageBtn.textContent = "解放された Lv." + session.levelId + " トロッコへ出発！";
        nextStageBtn.onclick = function () {
          if (typeof cb.onGoNext === "function") cb.onGoNext("trocco", session.levelId);
        };
      } else if (session.mode === "trocco" && isPassed && session.levelId && session.levelId < 6) {
        nextStageBtn.hidden = false;
        nextStageBtn.textContent = "次の Lv." + (session.levelId + 1) + " 基礎トレーニングへ";
        nextStageBtn.onclick = function () {
          if (typeof cb.onGoNext === "function") cb.onGoNext("basic", session.levelId + 1);
        };
      } else {
        nextStageBtn.hidden = true;
      }
    }

    if (printBtn) {
      printBtn.hidden = session.mode !== "balance_test";
      printBtn.onclick = function () { global.print(); };
    }

    if (printSheet) {
      const rows = records
        .map(function (r) {
          const ex = r.question.explain || {};
          return (
            "<tr>" +
            "<td>" + (r.questionIndex + 1) + "</td>" +
            "<td>" + esc(r.question.promptMain) + "</td>" +
            "<td>" + esc(r.userAnswerText) + "</td>" +
            "<td>" + (r.isCorrect ? "○" : "×") + "</td>" +
            "<td>" + esc(r.correctAnswerText) + "</td>" +
            "<td>" + esc(ex.stepSummary || "") + "</td>" +
            "</tr>"
          );
        })
        .join("");

      printSheet.innerHTML =
        "<h2>単位マスター 復習用テスト結果シート</h2>" +
        "<p>" + esc(session.subtitle) + " ／ 得点：" + scorePct + "点（" + session.correctCount + "/" + session.totalCount + "）</p>" +
        '<table class="print-table"><thead><tr><th>番号</th><th>問題</th><th>あなたの答え</th><th>判定</th><th>正解</th><th>解き方メモ</th></tr></thead><tbody>' +
        rows +
        "</tbody></table>";
    }

    if (countWrong) countWrong.textContent = String(wrongRecords.length);
    if (countAll) countAll.textContent = String(records.length);

    function drawTab(tabName) {
      if (tabWrong) tabWrong.classList.toggle("is-active", tabName === "wrong");
      if (tabAll) tabAll.classList.toggle("is-active", tabName === "all");

      const list = tabName === "wrong" ? wrongRecords : records;
      if (list.length === 0) {
        cardsList.innerHTML =
          '<div class="explain-card is-correct"><p style="margin:0;font-weight:bold;">すばらしい！間違えた問題はありません。「今回の全問題」タブから解き方図解を確認できます。</p></div>';
        return;
      }
      cardsList.innerHTML = list.map(renderExplainCardHtml).join("");
    }

    if (tabWrong) tabWrong.onclick = function () { drawTab("wrong"); };
    if (tabAll) tabAll.onclick = function () { drawTab("all"); };
    drawTab(wrongRecords.length > 0 ? "wrong" : "all");
  }

  function bindGlossaryDelegation(containerEl, onOpenTerm) {
    if (!containerEl) return;
    containerEl.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".glossary-term");
      if (!btn) return;
      const id = btn.getAttribute("data-glossary-id");
      if (id && typeof onOpenTerm === "function") onOpenTerm(id);
    });
  }

  global.UnitExplainer = {
    diagnoseMistake: diagnoseMistake,
    buildDiagramSvg: buildDiagramSvg,
    buildDecimalWarpHtml: buildDecimalWarpHtml,
    renderExplainCardHtml: renderExplainCardHtml,
    renderResultScreen: renderResultScreen,
    bindGlossaryDelegation: bindGlossaryDelegation
  };
})(window);
