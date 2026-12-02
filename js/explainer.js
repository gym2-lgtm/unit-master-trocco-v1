/* ==========================================================================
   js/explainer.js
   トロッコアドベンチャー：単位マスター
   「単位の計算表」＆ 10秒図解確認カード（重複文章削減・具体例中心）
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

  function rubyOnly(text) {
    if (global.GlossaryHelper) return global.GlossaryHelper.renderRuby(text);
    return esc(text);
  }

  /* ----------------------------------------------------------------------
     ポスター準拠：分野別10倍ドット目盛り＆換算マトリクス定義
     ---------------------------------------------------------------------- */
  const POSTER_DOMAINS = {
    length: {
      id: "length",
      name: "長さ",
      color: "#0284c7",
      lightBg: "#f0f9ff",
      dots: [
        { label: "km", match: ["km"] },
        { label: "" },
        { label: "" },
        { label: "m", match: ["m"] },
        { label: "" },
        { label: "cm", match: ["cm"] },
        { label: "mm", match: ["mm"] }
      ],
      headers: ["km", "m", "cm", "mm"],
      rows: [
        { unit: "km", vals: ["1", "0.001", "0.00001", "0.000001"] },
        { unit: "m", vals: ["1000", "1", "0.01", "0.001"] },
        { unit: "cm", vals: ["100000", "100", "1", "0.1"] },
        { unit: "mm", vals: ["1000000", "1000", "10", "1"] }
      ],
      memo: "1km ＝ 1000m（右へ3マス）、1m ＝ 100cm（右へ2マス）、1cm ＝ 10mm（右へ1マス）。"
    },
    weight: {
      id: "weight",
      name: "重さ",
      color: "#0d9488",
      lightBg: "#f0fdfa",
      dots: [
        { label: "t", match: ["t"] },
        { label: "" },
        { label: "" },
        { label: "kg", match: ["kg"] },
        { label: "" },
        { label: "" },
        { label: "g", match: ["g"] },
        { label: "" },
        { label: "" },
        { label: "mg", match: ["mg"] }
      ],
      headers: ["t", "kg", "g", "mg"],
      rows: [
        { unit: "t", vals: ["1", "0.001", "0.000001", "0.000000001"] },
        { unit: "kg", vals: ["1000", "1", "0.001", "0.000001"] },
        { unit: "g", vals: ["1000000", "1000", "1", "0.001"] },
        { unit: "mg", vals: ["1000000000", "1000000", "1000", "1"] }
      ],
      memo: "重さはすべて3マス（×1000）ずつ！ 1t ＝ 1000kg、1kg ＝ 1000g、1g ＝ 1000mg です。"
    },
    volume_cubic: {
      id: "volume_cubic",
      name: "容積・体積",
      color: "#db2777",
      lightBg: "#fdf2f8",
      dots: [
        { label: "kL", sub: "m³", match: ["kL", "m³", "m3"] },
        { label: "" },
        { label: "" },
        { label: "L", match: ["L"] },
        { label: "dL", match: ["dL"] },
        { label: "" },
        { label: "mL", sub: "cm³", match: ["mL", "cm³", "cm3"] }
      ],
      headers: ["kL / m³", "L", "dL", "mL / cm³"],
      rows: [
        { unit: "kL ＝ m³", vals: ["1", "0.001", "0.0001", "0.000001"] },
        { unit: "L", vals: ["1000", "1", "0.1", "0.001"] },
        { unit: "dL", vals: ["10000", "10", "1", "0.01"] },
        { unit: "mL ＝ cm³", vals: ["1000000", "1000", "100", "1"] }
      ],
      memo: "超重要：1mL ＝ 1cm³（1辺1cmの立方体）、1L ＝ 1000cm³（1辺10cmの立方体）、1kL ＝ 1m³ ＝ 1000L です。"
    },
    area: {
      id: "area",
      name: "面積",
      color: "#ea580c",
      lightBg: "#fff7ed",
      dots: [
        { label: "km²", match: ["km²", "km2"] },
        { label: "" },
        { label: "ha", match: ["ha"] },
        { label: "" },
        { label: "a", match: ["a"] },
        { label: "" },
        { label: "m²", match: ["m²", "m2"] },
        { label: "" },
        { label: "" },
        { label: "" },
        { label: "cm²", match: ["cm²", "cm2"] }
      ],
      headers: ["km²", "ha", "a", "m²", "cm²"],
      rows: [
        { unit: "km²", vals: ["1", "0.01", "0.0001", "0.000001", "0.0000000001"] },
        { unit: "ha", vals: ["100", "1", "0.01", "0.0001", "0.00000001"] },
        { unit: "a", vals: ["10000", "100", "1", "0.01", "0.000001"] },
        { unit: "m²", vals: ["1000000", "10000", "100", "1", "0.0001"] },
        { unit: "cm²", vals: ["10000000000", "100000000", "1000000", "10000", "1"] }
      ],
      memo: "1辺が10倍になると面積は10×10＝100倍（2マス）！ 1a＝10m×10m、1ha＝100m×100m、1m²＝100cm×100cm（0が4つ）。"
    },
    time: {
      id: "time",
      name: "時間",
      color: "#d97706",
      lightBg: "#fffbeb",
      isSpecial: true,
      memo: "時間は10進法ではなく「60進法」！ 1分＝60秒、1時間＝60分、1日＝24時間。小数の時間は ×60 で分になります。"
    },
    speed_scale: {
      id: "speed_scale",
      name: "速さ・縮尺",
      color: "#7c3aed",
      lightBg: "#f5f3ff",
      isSpecial: true,
      memo: "時速(km/時) ÷ 3.6 ＝ 秒速(m/秒)、秒速 × 3.6 ＝ 時速。縮尺の地図は「1km ＝ 100000cm（0が5つ）」が基準です。"
    }
  };

  function resolvePosterKey(domain, diagramType) {
    if (diagramType === "stairs_length" || domain === "length") return "length";
    if (diagramType === "stairs_weight" || domain === "weight") return "weight";
    if (diagramType === "stairs_volume" || diagramType === "cube_liter" || domain === "volume") return "volume_cubic";
    if (diagramType === "area_squares" || domain === "area") return "area";
    if (diagramType === "clock" || domain === "time") return "time";
    if (diagramType === "speed_36" || diagramType === "scale_map") return "speed_scale";
    return "volume_cubic";
  }

  function findDotIndex(dots, unitStr) {
    if (!unitStr || !dots) return -1;
    const norm = global.UnitData ? global.UnitData.normalizeUnit(unitStr) : String(unitStr).trim();
    for (let i = 0; i < dots.length; i++) {
      if (dots[i].match && dots[i].match.indexOf(norm) !== -1) return i;
    }
    return -1;
  }

  /* マス目セル生成ヘルパー（+0 は赤強調、/0 は打ち消し線） */
  function renderTokenCells(tokens) {
    return (
      '<span class="warp-group">' +
      tokens
        .map(function (tk) {
          if (tk === ".") return '<span class="warp-cell is-dot">.</span>';
          if (tk.charAt(0) === "+") return '<span class="warp-cell is-added-zero">' + esc(tk.slice(1)) + "</span>";
          if (tk.charAt(0) === "-") return '<span class="warp-cell is-trimmed-zero">' + esc(tk.slice(1)) + "</span>";
          return '<span class="warp-cell">' + esc(tk) + "</span>";
        })
        .join("") +
      "</span>"
    );
  }

  function buildExampleCard(opts) {
    const cls = opts.kind === "mul" ? "is-mul" : "is-div";
    const arrowCls = opts.kind === "mul" ? "is-mul" : "is-div";
    return (
      '<div class="example-card ' + cls + '">' +
      '<span class="example-card-tag">' + esc(opts.tag) + "</span>" +
      '<div class="example-card-eq">' + esc(opts.eq) + "</div>" +
      '<div class="warp-flow-box">' +
      renderTokenCells(opts.fromTokens) +
      '<span class="warp-arrow-pill ' + arrowCls + '">' + esc(opts.arrowText) + "</span>" +
      renderTokenCells(opts.toTokens) +
      (opts.unitSuffix ? '<strong style="color:#0f2942;">' + esc(opts.unitSuffix) + "</strong>" : "") +
      "</div>" +
      '<p class="example-card-note">' + esc(opts.note) + "</p>" +
      "</div>"
    );
  }

  /* ----------------------------------------------------------------------
     ステップアップ専用：具体例中心の「10秒確認カード」ビルダー
     ---------------------------------------------------------------------- */
  function renderStepUpBridgeHtml(stepNum, tierId) {
    const n = Number(stepNum);
    const tier = tierId || "basic";

    /* Step 1：級ごとの具体例ワープ図（重複した文字を排除） */
    if (n === 1) {
      let cardsHtml = "";
      if (tier === "basic") {
        cardsHtml =
          buildExampleCard({
            kind: "mul",
            tag: "かけ算 → 右へ動かす（大きくなる）",
            eq: "3 × 100 ＝ 300",
            fromTokens: ["3", "."],
            arrowText: "右へ 2ケタ",
            toTokens: ["3", "+0", "+0"],
            note: "空いた2マスに「0」が入る"
          }) +
          buildExampleCard({
            kind: "div",
            tag: "わり算 → 左へ動かす（小さくなる）",
            eq: "4000 ÷ 100 ＝ 40",
            fromTokens: ["4", "0", "-0", "-0", "."],
            arrowText: "左へ 2ケタ",
            toTokens: ["4", "0"],
            note: "右はじの「.」から左へ2マス戻る"
          });
      } else if (tier === "standard") {
        cardsHtml =
          buildExampleCard({
            kind: "mul",
            tag: "小数の ×100 → 小数点が右へ2回ジャンプ",
            eq: "2.5 × 100 ＝ 250",
            fromTokens: ["2", ".", "5"],
            arrowText: "右へ 2ケタ",
            toTokens: ["2", "5", "+0"],
            note: "「2.50」ではなく「.」ごと右へ飛ぶ！"
          }) +
          buildExampleCard({
            kind: "div",
            tag: "整数の ÷100 → 隠れた「.」が左へ2回ジャンプ",
            eq: "35 ÷ 100 ＝ 0.35",
            fromTokens: ["3", "5", "."],
            arrowText: "左へ 2ケタ",
            toTokens: ["+0", ".", "3", "5"],
            note: "前に数字がなくなったら「0.」をつける"
          });
      } else {
        cardsHtml =
          buildExampleCard({
            kind: "mul",
            tag: "0をまたぐ ×1000 → 右へ3回ジャンプ",
            eq: "0.04 × 1000 ＝ 40",
            fromTokens: ["0", ".", "0", "4"],
            arrowText: "右へ 3ケタ",
            toTokens: ["4", "+0"],
            note: "先頭の「0」は消して、空いた1マスに0を入れる"
          }) +
          buildExampleCard({
            kind: "div",
            tag: "0を補う ÷1000 → 左へ3回ジャンプ",
            eq: "5 ÷ 1000 ＝ 0.005",
            fromTokens: ["5", "."],
            arrowText: "左へ 3ケタ",
            toTokens: ["+0", ".", "+0", "+0", "5"],
            note: "足りないマスは「0」で埋める"
          });
      }

      return (
        '<div class="example-pair-grid">' + cardsHtml + "</div>" +
        '<p class="briefing-oneliner">合言葉：右へ1マス＝×10 ／ 左へ1マス＝÷10。この動きだけで次の Step 2〜4 も全部解けるよ！</p>'
      );
    }

    /* Step 2：1次元（具体例2つ＋10倍ドット目盛り） */
    if (n === 2) {
      const exHtml =
        tier === "basic"
          ? buildExampleCard({
              kind: "mul",
              tag: "k（キロ）＝ 1000倍（右へ3マス）",
              eq: "3 kg ＝ 3000 g",
              fromTokens: ["3", "."],
              arrowText: "右へ 3ケタ",
              toTokens: ["3", "+0", "+0", "+0"],
              unitSuffix: "g",
              note: "km→m、t→kg、L→mL も全部右へ3マス！"
            }) +
            buildExampleCard({
              kind: "div",
              tag: "小さい単位 → 大きい単位（左へ3マス）",
              eq: "5000 m ＝ 5 km",
              fromTokens: ["5", "-0", "-0", "-0", "."],
              arrowText: "左へ 3ケタ",
              toTokens: ["5"],
              unitSuffix: "km",
              note: "左へ戻るときは ÷1000（3ケタ左）"
            })
          : buildExampleCard({
              kind: "mul",
              tag: "ドットを数えて右へジャンプ",
              eq: "2.5 L ＝ 2500 mL",
              fromTokens: ["2", ".", "5"],
              arrowText: "右へ 3ケタ",
              toTokens: ["2", "5", "+0", "+0"],
              unitSuffix: "mL",
              note: "1L ＝ 10dL ＝ 1000mL（1dL＝100mL に注意）"
            }) +
            buildExampleCard({
              kind: "div",
              tag: "ドットを数えて左へジャンプ",
              eq: "75 cm ＝ 0.75 m",
              fromTokens: ["7", "5", "."],
              arrowText: "左へ 2ケタ",
              toTokens: ["+0", ".", "7", "5"],
              unitSuffix: "m",
              note: "m と cm は2マス（×100／÷100）"
            });

      return (
        '<div class="example-pair-grid">' + exHtml + "</div>" +
        buildDotTrackSvg("weight", "kg", "g") +
        buildDotTrackSvg("length", "km", "m") +
        '<p class="briefing-oneliner">合言葉：空き丸（○）も1マスとして数えるだけ！</p>'
      );
    }

    /* Step 3：2次元・面積（正方形の理屈図＋具体例＋ドット目盛り） */
    if (n === 3) {
      const exHtml =
        buildExampleCard({
          kind: "mul",
          tag: "1m² ＝ 100cm × 100cm（0が4つ！）",
          eq: "2 m² ＝ 20000 cm²",
          fromTokens: ["2", "."],
          arrowText: "右へ 4ケタ",
          toTokens: ["2", "+0", "+0", "+0", "+0"],
          unitSuffix: "cm²",
          note: "たて×よこで 0 が2個＋2個＝4個になる"
        }) +
        buildExampleCard({
          kind: "mul",
          tag: "土地の面積は 100倍（2マス）ずつ",
          eq: "3 ha ＝ 300 a",
          fromTokens: ["3", "."],
          arrowText: "右へ 2ケタ",
          toTokens: ["3", "+0", "+0"],
          unitSuffix: "a",
          note: "km² → ha → a → m² は2マスずつ進む"
        });

      return (
        buildStep3AreaConceptSvg() +
        '<div class="example-pair-grid">' + exHtml + "</div>" +
        buildDotTrackSvg("area", "ha", "m²")
      );
    }

    /* Step 4：3次元・体積と容積（2つの架け橋図＋具体例＋ドット目盛り） */
    const exHtml4 =
      buildExampleCard({
        kind: "mul",
        tag: "架け橋①：1cm³ ＝ 1mL（同じ大きさ）",
        eq: "250 mL ＝ 250 cm³",
        fromTokens: ["2", "5", "0"],
        arrowText: "そのまま",
        toTokens: ["2", "5", "0"],
        unitSuffix: "cm³",
        note: "数字は変えずにそのまま置きかえるだけ！"
      }) +
      buildExampleCard({
        kind: "mul",
        tag: "架け橋②：1L ＝ 1000cm³（右へ3マス）",
        eq: "1.5 L ＝ 1500 cm³",
        fromTokens: ["1", ".", "5"],
        arrowText: "右へ 3ケタ",
        toTokens: ["1", "5", "+0", "+0"],
        unitSuffix: "cm³",
        note: "1m³ ＝ 1000L ＝ 1kL も同じ3マス移動"
      });

    return (
      buildStep4CubeBridgeSvg() +
      '<div class="example-pair-grid">' + exHtml4 + "</div>" +
      buildDotTrackSvg("volume_cubic", "L", "cm³")
    );
  }

  /* ----------------------------------------------------------------------
     単元別SVG図解（正方形・立方体・10倍ドット・時計・速さ・縮尺）
     ---------------------------------------------------------------------- */
  function buildStep1DecimalSvg(explain) {
    const isMul = !explain || explain.op !== "div";
    const shiftAbs = explain && typeof explain.shiftSteps === "number" ? Math.abs(explain.shiftSteps) : 2;
    const factorStr = explain && explain.factor ? global.UnitData.fmtNum(explain.factor) : "100";
    const headline = explain && explain.factor
      ? (isMul ? "×" + factorStr + " → 小数点を「右へ " + shiftAbs + " ケタ」ジャンプ！" : "÷" + factorStr + " → 小数点を「左へ " + shiftAbs + " ケタ」ジャンプ！")
      : "小数点ジャンプのルール";

    return (
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="640" height="120" viewBox="0 0 640 120">' +
      '<rect x="2" y="2" width="636" height="116" rx="12" fill="#f0f9ff" stroke="#1976d2" stroke-width="2" />' +
      '<text x="20" y="30" font-size="15" font-weight="bold" fill="#0d47a1">' + esc(headline) + "</text>" +
      '<rect x="20" y="46" width="286" height="54" rx="8" fill="#fef2f2" stroke="#dc2626" stroke-width="2" />' +
      '<text x="163" y="78" text-anchor="middle" font-size="14" font-weight="bold" fill="#b91c1c">×10・×100・×1000 → 右へ 1・2・3ケタ</text>' +
      '<rect x="334" y="46" width="286" height="54" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="2" />' +
      '<text x="477" y="78" text-anchor="middle" font-size="14" font-weight="bold" fill="#1d4ed8">÷10・÷100・÷1000 → 左へ 1・2・3ケタ</text>' +
      "</svg></div>"
    );
  }

  function buildStep3AreaConceptSvg() {
    return (
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="640" height="156" viewBox="0 0 640 156">' +
      '<rect x="2" y="2" width="636" height="152" rx="12" fill="#fff7ed" stroke="#ea580c" stroke-width="2" />' +
      '<text x="18" y="26" font-size="14" font-weight="bold" fill="#9a3412">正方形で納得！ 1辺が10倍になると面積は「10×10＝100倍」</text>' +
      '<rect x="24" y="42" width="110" height="80" rx="6" fill="#ffffff" stroke="#ea580c" stroke-width="2.5" />' +
      '<text x="79" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 m²</text>' +
      '<text x="79" y="90" text-anchor="middle" font-size="11" fill="#475569">100cm×100cm</text>' +
      '<text x="79" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">＝10000cm²</text>' +
      '<text x="154" y="86" text-anchor="middle" font-size="12" font-weight="bold" fill="#ea580c">×100</text>' +
      '<rect x="174" y="42" width="122" height="80" rx="6" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5" />' +
      '<text x="235" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 a</text>' +
      '<text x="235" y="90" text-anchor="middle" font-size="11" fill="#9a3412">10m × 10m</text>' +
      '<text x="235" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#9a3412">＝100 m²</text>' +
      '<text x="316" y="86" text-anchor="middle" font-size="12" font-weight="bold" fill="#ea580c">×100</text>' +
      '<rect x="336" y="42" width="132" height="80" rx="6" fill="#fed7aa" stroke="#c2410c" stroke-width="2.5" />' +
      '<text x="402" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 ha</text>' +
      '<text x="402" y="90" text-anchor="middle" font-size="11" fill="#9a3412">100m × 100m</text>' +
      '<text x="402" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#9a3412">＝100a＝10000m²</text>' +
      '<text x="488" y="86" text-anchor="middle" font-size="12" font-weight="bold" fill="#ea580c">×100</text>' +
      '<rect x="508" y="42" width="112" height="80" rx="6" fill="#fdba74" stroke="#9a3412" stroke-width="2.5" />' +
      '<text x="564" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 km²</text>' +
      '<text x="564" y="90" text-anchor="middle" font-size="11" fill="#7c2d12">1000m×1000m</text>' +
      '<text x="564" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#7c2d12">＝100 ha</text>' +
      '<text x="18" y="142" font-size="12" font-weight="bold" fill="#9a3412">たての0とよこの0を両方かけるから、1m²＝10000cm²（0が4つ）になる！</text>' +
      "</svg></div>"
    );
  }

  function buildStep4CubeBridgeSvg() {
    return (
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="640" height="156" viewBox="0 0 640 156">' +
      '<rect x="2" y="2" width="636" height="152" rx="12" fill="#fdf2f8" stroke="#db2777" stroke-width="2" />' +
      '<text x="18" y="26" font-size="14" font-weight="bold" fill="#9d174d">体積と水のかさをつなぐ「2つの架け橋」</text>' +
      '<rect x="20" y="42" width="184" height="80" rx="8" fill="#ffffff" stroke="#db2777" stroke-width="2.5" />' +
      '<text x="112" y="66" text-anchor="middle" font-size="15" font-weight="bold" fill="#be185d">架け橋①：1cm³＝1mL</text>' +
      '<text x="112" y="90" text-anchor="middle" font-size="12" fill="#334155">1cm×1cm×1cm サイコロ</text>' +
      '<text x="112" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">数字そのまま同じ！</text>' +
      '<rect x="222" y="42" width="196" height="80" rx="8" fill="#fce7f3" stroke="#db2777" stroke-width="2.5" />' +
      '<text x="320" y="66" text-anchor="middle" font-size="15" font-weight="bold" fill="#9d174d">架け橋②：1000cm³＝1L</text>' +
      '<text x="320" y="90" text-anchor="middle" font-size="12" fill="#831843">10×10×10cm 立方体</text>' +
      '<text x="320" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">牛乳パック1Lと同じ</text>' +
      '<rect x="436" y="42" width="184" height="80" rx="8" fill="#fbcfe8" stroke="#9d174d" stroke-width="2.5" />' +
      '<text x="528" y="66" text-anchor="middle" font-size="15" font-weight="bold" fill="#831843">1m³ ＝ 1000L ＝ 1kL</text>' +
      '<text x="528" y="90" text-anchor="middle" font-size="12" fill="#831843">100×100×100cm³</text>' +
      '<text x="528" y="110" text-anchor="middle" font-size="12" font-weight="bold" fill="#831843">＝100万cm³（0が6つ）</text>' +
      '<text x="18" y="142" font-size="12" font-weight="bold" fill="#9d174d">※ 1dL ＝ 100mL ＝ 100cm³ も架け橋①からすぐわかる！</text>' +
      "</svg></div>"
    );
  }

  function buildDotTrackSvg(posterKey, fromUnit, toUnit) {
    const cfg = POSTER_DOMAINS[posterKey];
    if (!cfg || !cfg.dots) return "";

    const dots = cfg.dots;
    const n = dots.length;
    const w = 640;
    const h = 152;
    const padX = 48;
    const stepX = n > 1 ? (w - padX * 2) / (n - 1) : 0;
    const cy = 78;

    const fromIdx = findDotIndex(dots, fromUnit);
    const toIdx = findDotIndex(dots, toUnit);
    const hasJump = fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx;
    const isRight = hasJump && toIdx > fromIdx;
    const jumpCount = hasJump ? Math.abs(toIdx - fromIdx) : 0;

    let svg =
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">';

    svg += '<rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="12" fill="' + cfg.lightBg + '" stroke="' + cfg.color + '" stroke-width="2" />';

    const headerText = hasJump
      ? cfg.name + "の10倍ドット目盛り：" + (isRight ? "右へ " + jumpCount + " つ移動（×" + Math.pow(10, jumpCount).toLocaleString() + "）" : "左へ " + jumpCount + " つ移動（÷" + Math.pow(10, jumpCount).toLocaleString() + "）")
      : cfg.name + "の10倍ドット目盛り（右へ1つで×10 ／ 左へ1つで÷10）";

    svg += '<text x="16" y="24" font-size="14" font-weight="bold" fill="#0f172a">' + esc(headerText) + "</text>";
    svg += '<line x1="' + padX + '" y1="' + cy + '" x2="' + (w - padX) + '" y2="' + cy + '" stroke="#cbd5e1" stroke-width="4" />';

    if (hasJump) {
      const arcColor = isRight ? "#dc2626" : "#2563eb";
      const start = isRight ? fromIdx : toIdx;
      const end = isRight ? toIdx : fromIdx;

      for (let i = start; i < end; i++) {
        const x1 = padX + i * stepX;
        const x2 = padX + (i + 1) * stepX;
        const mx = (x1 + x2) / 2;
        if (isRight) {
          svg += '<path d="M ' + (x1 + 6) + " " + (cy - 20) + " Q " + mx + " " + (cy - 48) + " " + (x2 - 6) + " " + (cy - 20) + '" fill="none" stroke="' + arcColor + '" stroke-width="3" />';
          svg += '<polygon points="' + (x2 - 6) + "," + (cy - 20) + " " + (x2 - 14) + "," + (cy - 27) + " " + (x2 - 12) + "," + (cy - 17) + '" fill="' + arcColor + '" />';
          svg += '<text x="' + mx + '" y="' + (cy - 37) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="' + arcColor + '">×10</text>';
        } else {
          svg += '<path d="M ' + (x2 - 6) + " " + (cy + 20) + " Q " + mx + " " + (cy + 48) + " " + (x1 + 6) + " " + (cy + 20) + '" fill="none" stroke="' + arcColor + '" stroke-width="3" />';
          svg += '<polygon points="' + (x1 + 6) + "," + (cy + 20) + " " + (x1 + 14) + "," + (cy + 27) + " " + (x1 + 12) + "," + (cy + 17) + '" fill="' + arcColor + '" />';
          svg += '<text x="' + mx + '" y="' + (cy + 46) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="' + arcColor + '">÷10</text>';
        }
      }
    }

    for (let d = 0; d < n; d++) {
      const cx = padX + d * stepX;
      const item = dots[d];
      const hasUnit = Boolean(item.label);
      const isFrom = d === fromIdx;
      const isTo = d === toIdx;

      if (hasUnit) {
        const r = isFrom || isTo ? 21 : 18;
        const fill = isTo ? "#fde047" : isFrom ? cfg.color : "#ffffff";
        const stroke = isTo ? "#b45309" : cfg.color;
        const txtFill = isFrom ? "#ffffff" : "#0f172a";

        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isFrom || isTo ? 3.5 : 2.5) + '" />';
        if (item.sub) {
          svg += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="' + txtFill + '">' + esc(item.label) + "</text>";
          svg += '<text x="' + cx + '" y="' + (cy + 11) + '" text-anchor="middle" font-size="10" font-weight="bold" fill="' + txtFill + '">' + esc(item.sub) + "</text>";
        } else {
          svg += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="13" font-weight="bold" fill="' + txtFill + '">' + esc(item.label) + "</text>";
        }

        if (isFrom) {
          svg += '<text x="' + cx + '" y="' + (cy + (isRight ? 34 : -26)) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="' + cfg.color + '">スタート</text>';
        } else if (isTo) {
          svg += '<text x="' + cx + '" y="' + (cy + (isRight ? 34 : -26)) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#b45309">ゴール</text>';
        }
      } else {
        const inRange = hasJump && d > Math.min(fromIdx, toIdx) && d < Math.max(fromIdx, toIdx);
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="' + (inRange ? "#fef3c7" : "#e2e8f0") + '" stroke="' + (inRange ? "#f59e0b" : "#94a3b8") + '" stroke-width="2" />';
      }
    }

    svg += '<text x="16" y="142" font-size="12" font-weight="bold" fill="#475569">空き丸（○）も1マスとして数えるのがコツ！ 右へ1マス＝×10 ／ 左へ1マス＝÷10</text>';
    svg += "</svg></div>";
    return svg;
  }

  function buildClockDiagramSvg(explain) {
    const mins =
      explain && explain.toUnit === "分" && Number(explain.targetVal) > 0 && Number(explain.targetVal) < 60
        ? Number(explain.targetVal)
        : 15;
    const angle = (mins / 60) * Math.PI * 2 - Math.PI / 2;
    const cx = 78;
    const cy = 78;
    const r = 48;
    const ex = (cx + r * Math.cos(angle)).toFixed(1);
    const ey = (cy + r * Math.sin(angle)).toFixed(1);
    const largeArc = mins > 30 ? 1 : 0;

    return (
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="640" height="152" viewBox="0 0 640 152">' +
      '<rect x="2" y="2" width="636" height="148" rx="12" fill="#fffbeb" stroke="#d97706" stroke-width="2" />' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffffff" stroke="#d97706" stroke-width="3" />' +
      '<path d="M ' + cx + " " + cy + " L " + cx + " " + (cy - r) + " A " + r + " " + r + " 0 " + largeArc + " 1 " + ex + " " + ey + ' Z" fill="#fde68a" />' +
      '<text x="' + cx + '" y="' + (cy - 32) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">60</text>' +
      '<text x="' + (cx + 35) + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">15</text>' +
      '<text x="' + cx + '" y="' + (cy + 42) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">30</text>' +
      '<text x="' + (cx - 35) + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">45</text>' +
      '<text x="156" y="34" font-size="15" font-weight="bold" fill="#92400e">時間の計算表（100ではなく「60進法」）</text>' +
      '<text x="156" y="64" font-size="14" font-weight="bold" fill="#0f172a">1分 ＝ 60秒 ／ 1時間 ＝ 60分 ／ 1日 ＝ 24時間</text>' +
      '<text x="156" y="92" font-size="14" font-weight="bold" fill="#0f172a">0.25時間＝15分 ／ 0.5時間＝30分 ／ 0.75時間＝45分 ／ 0.1時間＝6分</text>' +
      '<text x="156" y="124" font-size="13" font-weight="bold" fill="#b45309">時間 → 分は「×60」 ／ 分 → 時間は「÷60」で計算しよう！</text>' +
      "</svg></div>"
    );
  }

  function buildSpeedOrScaleSvg(isScale) {
    if (isScale) {
      return (
        '<div class="dot-jump-svg-wrap">' +
        '<svg class="dot-jump-svg" width="640" height="148" viewBox="0 0 640 148">' +
        '<rect x="2" y="2" width="636" height="144" rx="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2" />' +
        '<text x="20" y="30" font-size="15" font-weight="bold" fill="#4c1d95">縮尺（地図と実際の大きさ）のポイント</text>' +
        '<rect x="20" y="46" width="286" height="62" rx="8" fill="#ffffff" stroke="#7c3aed" stroke-width="2" />' +
        '<text x="163" y="70" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a">長さ：縮尺の分母を1回かける</text>' +
        '<text x="163" y="94" text-anchor="middle" font-size="13" fill="#475569">1km ＝ 1000m ＝ 100000cm（0が5つ）</text>' +
        '<rect x="332" y="46" width="288" height="62" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="2" />' +
        '<text x="476" y="70" text-anchor="middle" font-size="14" font-weight="bold" fill="#4c1d95">面積：たて・よこを先に実寸 m へ</text>' +
        '<text x="476" y="94" text-anchor="middle" font-size="13" fill="#4c1d95">実寸で面積(m²)を出し ÷10000 で ha</text>' +
        '<text x="20" y="132" font-size="13" font-weight="bold" fill="#5b21b6">目安：縮尺1/25000なら 4cm ＝ 1km ／ 縮尺1/10000なら 1cm×1cm ＝ 1ha</text>' +
        "</svg></div>"
      );
    }
    return (
      '<div class="dot-jump-svg-wrap">' +
      '<svg class="dot-jump-svg" width="640" height="148" viewBox="0 0 640 148">' +
      '<rect x="2" y="2" width="636" height="144" rx="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="20" y="30" font-size="15" font-weight="bold" fill="#4c1d95">速さの単位変換（時速・分速・秒速）</text>' +
      '<rect x="20" y="48" width="164" height="54" rx="8" fill="#ffffff" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="102" y="72" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">時速 (km/時)</text>' +
      '<text x="102" y="92" text-anchor="middle" font-size="12" fill="#475569">例：時速 36 km</text>' +
      '<text x="218" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">×1000÷60</text>' +
      '<rect x="252" y="48" width="160" height="54" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="332" y="72" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">分速 (m/分)</text>' +
      '<text x="332" y="92" text-anchor="middle" font-size="12" fill="#4c1d95">例：分速 600 m</text>' +
      '<text x="438" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">÷60</text>' +
      '<rect x="462" y="48" width="158" height="54" rx="8" fill="#ddd6fe" stroke="#5b21b6" stroke-width="2" />' +
      '<text x="541" y="72" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">秒速 (m/秒)</text>' +
      '<text x="541" y="92" text-anchor="middle" font-size="12" fill="#4c1d95">例：秒速 10 m</text>' +
      '<text x="20" y="130" font-size="13" font-weight="bold" fill="#5b21b6">ダイレクト公式：時速(km/時) ÷ 3.6 ＝ 秒速(m/秒) ／ 秒速 × 3.6 ＝ 時速</text>' +
      "</svg></div>"
    );
  }

  function buildDiagramSvg(diagramType, explain, domain) {
    const ex = explain || {};
    if (diagramType === "step1_decimal") return buildStep1DecimalSvg(ex);
    if (diagramType === "clock") return buildClockDiagramSvg(ex);
    if (diagramType === "speed_36") return buildSpeedOrScaleSvg(false);
    if (diagramType === "scale_map") return buildSpeedOrScaleSvg(true);

    const key = resolvePosterKey(domain, diagramType);
    if (key === "time") return buildClockDiagramSvg(ex);
    if (key === "speed_scale") return buildSpeedOrScaleSvg(false);
    return buildDotTrackSvg(key, ex.fromUnit, ex.toUnit);
  }

  /* ----------------------------------------------------------------------
     ポスター型「黄色い1の換算マトリクス表」HTML
     ---------------------------------------------------------------------- */
  function renderMatrixCardHtml(posterKey) {
    const cfg = POSTER_DOMAINS[posterKey];
    if (!cfg) return "";

    let inner = "";
    if (cfg.isSpecial) {
      if (posterKey === "time") {
        inner += buildClockDiagramSvg(null);
        inner +=
          '<div class="matrix-scroll"><table class="unit-matrix-table">' +
          "<thead><tr><th>単位</th><th>換算ルール</th><th>小数の時間との対応</th></tr></thead>" +
          "<tbody>" +
          '<tr><td class="row-head">1 分</td><td class="cell-mul">60 秒</td><td>0.1 時間 ＝ 6 分</td></tr>' +
          '<tr><td class="row-head">1 時間</td><td class="cell-mul">60 分（＝ 3600 秒）</td><td>0.25 時間 ＝ 15 分 ／ 0.5 時間 ＝ 30 分</td></tr>' +
          '<tr><td class="row-head">1 日</td><td class="cell-mul">24 時間</td><td>0.75 時間 ＝ 45 分 ／ 0.05 時間 ＝ 3 分</td></tr>' +
          "</tbody></table></div>";
      } else {
        inner += buildSpeedOrScaleSvg(false);
        inner += buildSpeedOrScaleSvg(true);
      }
    } else {
      inner += buildDotTrackSvg(posterKey, null, null);
      const thHtml =
        "<th>単位</th>" +
        cfg.headers.map(function (h) { return "<th>1 " + esc(h) + " ＝</th>"; }).join("");

      const trHtml = cfg.rows
        .map(function (r, rIdx) {
          const cells = r.vals
            .map(function (v, cIdx) {
              const cls = v === "1" ? "cell-one" : cIdx < rIdx ? "cell-mul" : "cell-div";
              return '<td class="' + cls + '">' + esc(v) + "</td>";
            })
            .join("");
          return '<tr><td class="row-head">' + esc(r.unit) + "</td>" + cells + "</tr>";
        })
        .join("");

      inner +=
        '<div class="matrix-scroll"><table class="unit-matrix-table"><thead><tr>' +
        thHtml + "</tr></thead><tbody>" + trHtml + "</tbody></table></div>";
    }

    inner += '<div class="poster-memo-box" style="border-left-color:' + cfg.color + ';">' + rubyOnly(cfg.memo) + "</div>";

    return (
      '<div class="unit-matrix-box" style="border-color:' + cfg.color + ';">' +
      '<div class="unit-matrix-header" style="background:' + cfg.color + ';">' +
      "<span>" + esc(cfg.name) + " の単位の計算表</span>" +
      '<span style="font-size:13px;">黄色い「1」が基準（左が整数・右が小数）</span>' +
      "</div>" +
      '<div class="unit-matrix-body">' + inner + "</div>" +
      "</div>"
    );
  }

  function renderBriefingTableHtml(levelId) {
    const id = Number(levelId);
    if (id === 1) return renderMatrixCardHtml("length") + renderMatrixCardHtml("volume_cubic");
    if (id === 2) return renderMatrixCardHtml("weight") + renderMatrixCardHtml("time");
    if (id === 3) return buildStep3AreaConceptSvg() + renderMatrixCardHtml("area");
    if (id === 4) return buildStep4CubeBridgeSvg() + renderMatrixCardHtml("volume_cubic");
    if (id === 5) return renderMatrixCardHtml("time") + renderMatrixCardHtml("speed_scale");
    return renderMatrixCardHtml("speed_scale") + renderMatrixCardHtml("area");
  }

  /* ----------------------------------------------------------------------
     つまずき診断・小数点ワープ図・丁寧解説カード
     ---------------------------------------------------------------------- */
  function diagnoseMistake(record) {
    if (!record || record.isCorrect) return "";
    const q = record.question;
    const ex = q.explain || {};
    const userTxt = String(record.userAnswerText || "");

    if (userTxt.indexOf("時間切れ") !== -1 || userTxt === "未入力" || userTxt === "未選択") {
      return "時間切れ（未入力）だったよ。下の図で何マス動くかゆっくり数えよう。";
    }
    if (q.domain === "time" && ex.factor === 60) {
      return "時間は100ではなく「60」でくり上がるよ（1時間＝60分、1分＝60秒）。";
    }
    if ((ex.fromUnit === "dL" || ex.toUnit === "dL") && q.domain === "volume") {
      return "dL と mL の位置に注意！ L のすぐ右が dL（1マス）、mL はさらに2マス右だよ。";
    }

    let uNum = record.userNumericVal;
    if (!Number.isFinite(uNum)) {
      const m = userTxt.match(/-?\d+(\.\d+)?/);
      if (m) uNum = Number(m[0]);
    }
    const target = Number(ex.targetVal);

    if (Number.isFinite(uNum) && Number.isFinite(target) && uNum > 0 && target > 0) {
      const ratio = uNum / target;
      if (Math.abs(ratio - 10) < 0.01) return "右へ1ケタ多く動かしすぎた（0が1つ多い）よ。動かすケタ数をもう1回確かめよう。";
      if (Math.abs(ratio - 0.1) < 0.001) return "1ケタ足りなかった（0が1つ足りない）よ。下の図で何マス飛ぶか数えよう。";
      if (Math.abs(ratio - 100) < 0.05) return "2ケタ（100倍）ずれて大きすぎたよ。出発とゴールの位置を見直そう。";
      if (Math.abs(ratio - 0.01) < 0.0005) return "2ケタ（100分の1）小さすぎたよ。空き丸（○）も1マスとして数えよう。";
      if (ex.factor && ex.factor > 1 && (Math.abs(ratio - ex.factor * ex.factor) < 0.5 || Math.abs(ratio - 1 / (ex.factor * ex.factor)) < 0.001)) {
        return "右移動（×10）と左移動（÷10）が逆になったよ。右へ行くと数は大きく、左へ行くと小さくなるよ。";
      }
    }
    return "小数点の動く方向とケタ数を、下の図で1マスずつ確認しよう。";
  }

  function buildDecimalWarpHtml(explain) {
    if (!explain || typeof explain.shiftSteps !== "number" || explain.shiftSteps === 0) {
      return (
        '<div class="warp-flow-box"><strong>計算の式：</strong>' +
        esc(explain ? explain.stepSummary : "") +
        "</div>"
      );
    }

    const srcRaw = global.UnitData.fmtNum(explain.sourceVal);
    const dstRaw = global.UnitData.fmtNum(explain.targetVal);
    const steps = explain.shiftSteps;
    const isMul = steps > 0;
    const absSteps = Math.abs(steps);
    const srcWithDot = srcRaw.indexOf(".") === -1 ? srcRaw + "." : srcRaw;

    function cellsHtml(str) {
      return (
        '<span class="warp-group">' +
        str
          .split("")
          .map(function (ch) {
            const cls = ch === "." ? "warp-cell is-dot" : "warp-cell";
            return '<span class="' + cls + '">' + esc(ch) + "</span>";
          })
          .join("") +
        "</span>"
      );
    }

    const pillText = isMul
      ? "右へ " + absSteps + " ケタ（×" + global.UnitData.fmtNum(explain.factor) + "）"
      : "左へ " + absSteps + " ケタ（÷" + global.UnitData.fmtNum(explain.factor) + "）";

    return (
      '<div class="warp-flow-box">' +
      cellsHtml(srcWithDot) +
      '<span class="warp-arrow-pill ' + (isMul ? "is-mul" : "is-div") + '">' + esc(pillText) + "</span>" +
      cellsHtml(dstRaw) +
      (explain.toUnit ? '<span style="font-weight:bold;color:#0f2942;margin-left:4px;">' + esc(explain.toUnit) + "</span>" : "") +
      "</div>" +
      '<p style="margin:0;font-size:14px;color:#475569;font-weight:bold;">式：' + esc(explain.stepSummary) + "</p>"
    );
  }

  function collectRelatedGlossaryChips(q) {
    if (!global.GlossaryHelper) return "";
    const ex = q.explain || {};
    const combinedText = [q.promptMain, ex.ruleText, ex.analogy].join(" ");
    const allTerms = global.GlossaryHelper.getAllTerms();
    const matched = [];

    allTerms.forEach(function (term) {
      if (matched.length >= 4) return;
      const words = Array.isArray(term.matchWords) ? term.matchWords : [term.term];
      const hit = words.some(function (w) { return combinedText.indexOf(w) !== -1; });
      if (hit) matched.push(term);
    });

    if (matched.length === 0) return "";
    return (
      '<div class="glossary-chip-row">' +
      '<span class="glossary-chip-label">ことば辞典：</span>' +
      matched
        .map(function (t) {
          return '<button type="button" class="glossary-chip" data-glossary-id="' + esc(t.id) + '">' + esc(t.term) + "</button>";
        })
        .join("") +
      "</div>"
    );
  }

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
      '<span class="ans-chip ' + (record.isCorrect ? "is-correct" : "is-wrong") + '">あなたの答え：' +
      esc(record.userAnswerText) + "</span>";
    html += "</div></div>";

    if (record.equivalentNote) {
      html += '<div class="hint-step-item">' + esc(record.equivalentNote) + "</div>";
    }

    if (!record.isCorrect && diagText) {
      html += '<div class="explain-diagnosis">なぜまちがえた？：' + rubyOnly(diagText) + "</div>";
    }

    html += '<div class="explain-section-block">';
    html += '<h5 class="explain-step-title">1. 図で見る（右へ×10 ／ 左へ÷10）</h5>';
    html += buildDiagramSvg(ex.diagramType, ex, q.domain);
    html += "</div>";

    html += '<div class="explain-section-block">';
    html += '<h5 class="explain-step-title">2. 小数点の移動と計算</h5>';
    html += '<p class="explain-rule-text">' + rubyOnly(ex.ruleText || "") + "</p>";
    html += buildDecimalWarpHtml(ex);
    html += "</div>";

    const chipsHtml = collectRelatedGlossaryChips(q);
    if (ex.analogy || chipsHtml) {
      html += '<div class="explain-footer-strip">';
      if (ex.analogy) {
        html += '<p class="analogy-note"><strong>身近なたとえ：</strong>' + rubyOnly(ex.analogy) + "</p>";
      }
      html += chipsHtml;
      html += "</div>";
    }

    html += "</article>";
    return html;
  }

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
    const isStepUpDone = session.mode === "stepup";
    const isPassed = isStepUpDone || (!session.fellOut && (session.mode === "basic" || session.mode === "trocco" ? scorePct >= 90 : scorePct >= 80));

    if (statusBadge) {
      statusBadge.classList.remove("is-clear", "is-fail");
      if (session.fellOut) {
        statusBadge.textContent = "トロッコ落下アウト（2ミス）";
        statusBadge.classList.add("is-fail");
      } else if (isStepUpDone) {
        statusBadge.textContent = "ステップアップ全4ステップ完走！";
        statusBadge.classList.add("is-clear");
      } else if (isPassed) {
        statusBadge.textContent = session.mode === "basic" ? "基礎90点以上 合格！" : "クリア達成！";
        statusBadge.classList.add("is-clear");
      } else {
        statusBadge.textContent = session.mode === "basic" ? "あと少し！（90点以上で解放）" : "結果チェック";
        statusBadge.classList.add("is-fail");
      }
    }

    if (scoreTitle) {
      scoreTitle.textContent = isStepUpDone
        ? "全" + session.totalCount + "問 完走クリア！"
        : scorePct + "点（" + session.correctCount + "問 ／ 全" + session.totalCount + "問）";
    }
    if (metaText) {
      metaText.textContent = isStepUpDone
        ? session.subtitle + "（類題再チャレンジ回数：" + (session.retryCount || 0) + "回）"
        : session.subtitle + " ｜ 最大連続正解：" + (session.maxCombo || 0) + "問";
    }

    if (rewardBox) {
      const lines = [];
      if (finishInfo && finishInfo.newlyUnlockedLabel) {
        lines.push('<strong style="color:#15803d;">' + esc(finishInfo.newlyUnlockedLabel) + "</strong>");
      }
      if (finishInfo && finishInfo.coinsGained > 0) lines.push("獲得コイン：+" + finishInfo.coinsGained + " コイン");
      if (finishInfo && finishInfo.stampsGained > 0) lines.push("獲得学習スタンプ：+" + finishInfo.stampsGained + " スタンプ");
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
      if (!isStepUpDone && wrongRecords.length > 0) {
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
      } else if (isStepUpDone && session.tierId && session.tierId !== "advanced") {
        const nextTier = session.tierId === "basic" ? "standard" : "advanced";
        const nextLabel = nextTier === "standard" ? "中級コース" : "上級コース";
        nextStageBtn.hidden = false;
        nextStageBtn.textContent = "次のステップアップ「" + nextLabel + "」へ進む";
        nextStageBtn.onclick = function () {
          if (typeof cb.onGoNext === "function") cb.onGoNext("stepup", nextTier);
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
            "<tr><td>" + (r.questionIndex + 1) + "</td>" +
            "<td>" + esc(r.question.promptMain) + "</td>" +
            "<td>" + esc(r.userAnswerText) + "</td>" +
            "<td>" + (r.isCorrect ? "○" : "×") + "</td>" +
            "<td>" + esc(r.correctAnswerText) + "</td>" +
            "<td>" + esc(ex.stepSummary || "") + "</td></tr>"
          );
        })
        .join("");

      printSheet.innerHTML =
        "<h2>単位マスター 復習用テスト結果シート</h2>" +
        "<p>" + esc(session.subtitle) + " ／ 得点：" + scorePct + "点（" + session.correctCount + "/" + session.totalCount + "）</p>" +
        '<table class="print-table"><thead><tr><th>番号</th><th>問題</th><th>あなたの答え</th><th>判定</th><th>正解</th><th>解き方メモ</th></tr></thead><tbody>' +
        rows + "</tbody></table>";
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
      const btn = ev.target.closest("[data-glossary-id]");
      if (!btn) return;
      const id = btn.getAttribute("data-glossary-id");
      if (id && typeof onOpenTerm === "function") onOpenTerm(id);
    });
  }

  global.UnitExplainer = {
    POSTER_DOMAINS: POSTER_DOMAINS,
    diagnoseMistake: diagnoseMistake,
    buildDiagramSvg: buildDiagramSvg,
    buildDecimalWarpHtml: buildDecimalWarpHtml,
    renderStepUpBridgeHtml: renderStepUpBridgeHtml,
    renderMatrixCardHtml: renderMatrixCardHtml,
    renderBriefingTableHtml: renderBriefingTableHtml,
    renderExplainCardHtml: renderExplainCardHtml,
    renderResultScreen: renderResultScreen,
    bindGlossaryDelegation: bindGlossaryDelegation
  };
})(window);
