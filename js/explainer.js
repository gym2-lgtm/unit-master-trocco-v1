/* ==========================================================================
   js/explainer.js
   トロッコアドベンチャー：単位マスター（v7）
   - スマホ幅に完全フィットする4つの王道図解
     Step 1：桁の部屋と小数点ジャンプ図
     Step 2：k（キロ）＝1000倍の共通定規
     Step 3：1辺の長さつき正方形階段（0の2セット可視化）
     Step 4：サイコロ・牛乳パック・水槽の3兄弟図（立方体イラスト）
   - 初級編の常時ヒント描画 ＆ ポスター型単位計算表 ＆ 丁寧解説カード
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
      memo: "超重要：1mL ＝ 1cm³（1辺1cmのサイコロ）、1L ＝ 1000cm³（1辺10cmの箱）、1kL ＝ 1m³ ＝ 1000L です。"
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

  /* ----------------------------------------------------------------------
     4つの王道図解（viewBox 360px基準：スマホで見切れゼロ・本物の図形イラスト）
     ---------------------------------------------------------------------- */

  /* 王道図解1：桁の部屋と小数点ジャンプ図（Step 1） */
  function buildConceptStep1Svg(tierId) {
    const isBasic = !tierId || tierId === "basic";
    return (
      '<div class="concept-svg-wrap">' +
      '<svg class="concept-svg" viewBox="0 0 360 208" role="img" aria-label="桁の部屋と小数点ジャンプ図">' +
      '<rect x="1" y="1" width="358" height="206" rx="10" fill="#f8fafc" stroke="#1976d2" stroke-width="2" />' +
      '<text x="12" y="22" font-size="12" font-weight="bold" fill="#0d47a1">桁の部屋と小数点ジャンプ（右へ×10 ／ 左へ÷10）</text>' +

      /* 上段：かけ算（右へジャンプ） */
      '<rect x="10" y="30" width="340" height="78" rx="8" fill="#fef2f2" stroke="#ef4444" stroke-width="1.5" />' +
      '<text x="18" y="47" font-size="11" font-weight="bold" fill="#b91c1c">' +
      (isBasic ? "×100：右へ2マス飛ぶ（空いた部屋に 0）" : "×100：境界の「.」が右へ2回ジャンプ！") + "</text>" +
      '<rect x="24" y="68" width="28" height="28" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5" />' +
      '<rect x="52" y="68" width="28" height="28" rx="4" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5" />' +
      '<rect x="80" y="68" width="28" height="28" rx="4" fill="#fee2e2" stroke="#ef4444" stroke-width="1.5" />' +
      '<text x="38" y="88" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f172a">' + (isBasic ? "3" : "2") + "</text>" +
      '<text x="66" y="88" text-anchor="middle" font-size="16" font-weight="bold" fill="' + (isBasic ? "#dc2626" : "#0f172a") + '">' + (isBasic ? "0" : "5") + "</text>" +
      '<text x="94" y="88" text-anchor="middle" font-size="16" font-weight="bold" fill="#dc2626">0</text>' +
      /* 境界線上の小数点と2回ジャンプ矢印 */
      '<circle cx="52" cy="96" r="4.5" fill="#94a3b8" />' +
      '<path d="M 52 66 Q 66 50 80 66" fill="none" stroke="#dc2626" stroke-width="2" />' +
      '<path d="M 80 66 Q 94 50 108 66" fill="none" stroke="#dc2626" stroke-width="2" />' +
      '<polygon points="108,66 102,60 109,59" fill="#dc2626" />' +
      '<circle cx="108" cy="96" r="5" fill="#dc2626" />' +
      '<text x="128" y="80" font-size="14" font-weight="bold" fill="#0f172a">' + (isBasic ? "3 × 100 ＝ 300" : "2.5 × 100 ＝ 250") + "</text>" +
      '<text x="128" y="98" font-size="11" font-weight="bold" fill="#7f1d1d">' + (isBasic ? "×10は1つ・×1000は3つ右へ" : "「2.50」ではなく点ごと右へ！") + "</text>" +

      /* 下段：わり算（左へジャンプ） */
      '<rect x="10" y="116" width="340" height="80" rx="8" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.5" />' +
      '<text x="18" y="133" font-size="11" font-weight="bold" fill="#1d4ed8">' +
      (isBasic ? "÷100：右はじの「.」から左へ2マス戻る" : "÷100：隠れた「.」が左へ2回ジャンプ！") + "</text>" +
      '<rect x="24" y="154" width="28" height="28" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5" />' +
      '<rect x="52" y="154" width="28" height="28" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5" />' +
      '<rect x="80" y="154" width="28" height="28" rx="4" fill="' + (isBasic ? "#f1f5f9" : "#ffffff") + '" stroke="#94a3b8" stroke-width="1.5" />' +
      '<rect x="108" y="154" width="28" height="28" rx="4" fill="' + (isBasic ? "#f1f5f9" : "#ffffff") + '" stroke="#94a3b8" stroke-width="1.5" />' +
      (isBasic
        ? '<text x="38" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">4</text>' +
          '<text x="66" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">0</text>' +
          '<text x="94" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#94a3b8" text-decoration="line-through">0</text>' +
          '<text x="122" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#94a3b8" text-decoration="line-through">0</text>' +
          '<circle cx="136" cy="182" r="4.5" fill="#94a3b8" />' +
          '<path d="M 136 152 Q 122 136 108 152" fill="none" stroke="#2563eb" stroke-width="2" />' +
          '<path d="M 108 152 Q 94 136 80 152" fill="none" stroke="#2563eb" stroke-width="2" />' +
          '<polygon points="80,152 86,146 79,145" fill="#2563eb" />' +
          '<circle cx="80" cy="182" r="5" fill="#2563eb" />' +
          '<text x="152" y="166" font-size="13" font-weight="bold" fill="#0f172a">4000 ÷ 100 ＝ 40</text>' +
          '<text x="152" y="184" font-size="11" font-weight="bold" fill="#1e3a8a">÷10は1つ・÷1000は3つ左へ</text>'
        : '<text x="38" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#2563eb">0</text>' +
          '<text x="66" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">3</text>' +
          '<text x="94" y="174" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">5</text>' +
          '<circle cx="108" cy="182" r="4.5" fill="#94a3b8" />' +
          '<path d="M 108 152 Q 94 136 80 152" fill="none" stroke="#2563eb" stroke-width="2" />' +
          '<path d="M 80 152 Q 66 136 52 152" fill="none" stroke="#2563eb" stroke-width="2" />' +
          '<polygon points="52,152 58,146 51,145" fill="#2563eb" />' +
          '<circle cx="52" cy="182" r="5" fill="#2563eb" />' +
          '<text x="148" y="166" font-size="13" font-weight="bold" fill="#0f172a">35 ÷ 100 ＝ 0.35</text>' +
          '<text x="148" y="184" font-size="11" font-weight="bold" fill="#1e3a8a">前に数がなければ「0.」をつける</text>') +
      "</svg></div>"
    );
  }

  /* 王道図解2：k（キロ）＝1000倍の共通定規（Step 2） */
  function buildConceptStep2Svg() {
    function drawRulerRow(y, label, color, leftU, midU, rightU, extraNote) {
      return (
        '<text x="12" y="' + (y + 5) + '" font-size="12" font-weight="bold" fill="' + color + '">' + label + "</text>" +
        '<line x1="78" y1="' + y + '" x2="222" y2="' + y + '" stroke="' + color + '" stroke-width="3" />' +
        /* 左端（大） */
        '<circle cx="78" cy="' + y + '" r="16" fill="' + color + '" />' +
        '<text x="78" y="' + (y + 4) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#ffffff">' + leftU + "</text>" +
        /* 空き丸2つ */
        '<circle cx="126" cy="' + y + '" r="7" fill="#ffffff" stroke="' + color + '" stroke-width="2" />' +
        '<circle cx="174" cy="' + y + '" r="7" fill="#ffffff" stroke="' + color + '" stroke-width="2" />' +
        /* 右端（小：×1000） */
        '<circle cx="222" cy="' + y + '" r="16" fill="#fde047" stroke="' + color + '" stroke-width="2.5" />' +
        '<text x="222" y="' + (y + 4) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">' + rightU + "</text>" +
        '<text x="248" y="' + (y + 4) + '" font-size="11" font-weight="bold" fill="#334155">' + extraNote + "</text>"
      );
    }

    return (
      '<div class="concept-svg-wrap">' +
      '<svg class="concept-svg" viewBox="0 0 360 198" role="img" aria-label="kは1000倍の共通定規">' +
      '<rect x="1" y="1" width="358" height="196" rx="10" fill="#f0f9ff" stroke="#0284c7" stroke-width="2" />' +
      '<text x="12" y="21" font-size="12" font-weight="bold" fill="#0c4a6e">k（キロ）＝1000倍の共通定規（全部3マス！）</text>' +
      /* 上部の×1000／÷1000矢印 */
      '<line x1="96" y1="36" x2="202" y2="36" stroke="#dc2626" stroke-width="2" />' +
      '<polygon points="204,36 196,32 196,40" fill="#dc2626" />' +
      '<text x="150" y="33" text-anchor="middle" font-size="10" font-weight="bold" fill="#dc2626">右へ3マス（×1000）</text>' +
      '<text x="248" y="38" font-size="10" font-weight="bold" fill="#2563eb">左へ戻る＝÷1000</text>' +

      drawRulerRow(66, "重さ①", "#0d9488", "t", "", "kg", "1t ＝ 1000kg") +
      drawRulerRow(104, "重さ②", "#0f766e", "kg", "", "g", "1kg ＝ 1000g") +
      drawRulerRow(142, "長さ", "#0284c7", "km", "", "m", "1km ＝ 1000m") +
      drawRulerRow(178, "かさ", "#db2777", "L", "", "mL", "1L ＝ 1000mL") +
      "</svg></div>"
    );
  }

  /* 王道図解3：1辺の長さつき正方形階段（Step 3：平米・a・ha・km²） */
  function buildConceptStep3AreaSvg() {
    return (
      '<div class="concept-svg-wrap">' +
      '<svg class="concept-svg" viewBox="0 0 360 304" role="img" aria-label="1辺の長さつき正方形階段">' +
      '<rect x="1" y="1" width="358" height="302" rx="10" fill="#fff7ed" stroke="#ea580c" stroke-width="2" />' +

      /* 上半分：なぜ 1m² ＝ 10000cm² なのか（本物の正方形＋赤青の0セット） */
      '<text x="12" y="21" font-size="12" font-weight="bold" fill="#9a3412">なぜ 1m² ＝ 10000cm²？（右上の「²」＝0が2セット！）</text>' +

      /* 正方形イラスト（たて1m=100cm、よこ1m=100cm） */
      '<rect x="70" y="34" width="68" height="68" rx="3" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5" />' +
      /* 方眼の薄い線 */
      '<line x1="92" y1="34" x2="92" y2="102" stroke="#fdba74" stroke-width="1" />' +
      '<line x1="115" y1="34" x2="115" y2="102" stroke="#fdba74" stroke-width="1" />' +
      '<line x1="70" y1="56" x2="138" y2="56" stroke="#fdba74" stroke-width="1" />' +
      '<line x1="70" y1="79" x2="138" y2="79" stroke="#fdba74" stroke-width="1" />' +
      '<text x="104" y="73" text-anchor="middle" font-size="14" font-weight="bold" fill="#9a3412">1 m²</text>' +
      /* たての辺ラベル（赤） */
      '<text x="64" y="64" text-anchor="end" font-size="11" font-weight="bold" fill="#dc2626">1m</text>' +
      '<text x="64" y="78" text-anchor="end" font-size="11" font-weight="bold" fill="#dc2626">(100cm)</text>' +
      /* よこの辺ラベル（青） */
      '<text x="104" y="116" text-anchor="middle" font-size="11" font-weight="bold" fill="#2563eb">1m (100cm)</text>' +

      /* 右側の式：0の合体を見せる */
      '<rect x="150" y="34" width="198" height="82" rx="8" fill="#ffffff" stroke="#fdba74" stroke-width="1.5" />' +
      '<text x="160" y="54" font-size="12" font-weight="bold" fill="#0f172a">たて × よこ ＝ 面積</text>' +
      '<text x="160" y="76" font-size="14" font-weight="bold" fill="#0f172a">' +
      '1<tspan fill="#dc2626">00</tspan> × 1<tspan fill="#2563eb">00</tspan> ＝ 1<tspan fill="#dc2626">00</tspan><tspan fill="#2563eb">00</tspan></text>' +
      '<text x="160" y="95" font-size="11" font-weight="bold" fill="#dc2626">0が 2個 ＋ 2個 ＝ 4個！</text>' +
      '<text x="160" y="110" font-size="11" font-weight="bold" fill="#475569">だから 1m² ＝ 10000cm²（右へ4ケタ）</text>' +

      /* 区切り線 */
      '<line x1="12" y1="128" x2="348" y2="128" stroke="#fed7aa" stroke-width="1.5" />' +

      /* 下半分：土地面積の正方形階段（1辺×10ごとに、面積×100） */
      '<text x="12" y="146" font-size="12" font-weight="bold" fill="#9a3412">土地の面積階段（1辺×10 → 面積は 10×10＝100倍！）</text>' +

      /* 段1：1m² */
      '<rect x="22" y="156" width="18" height="18" rx="2" fill="#ffffff" stroke="#ea580c" stroke-width="2" />' +
      '<text x="74" y="170" font-size="12" font-weight="bold" fill="#475569">1辺 1m</text>' +
      '<text x="148" y="170" font-size="14" font-weight="bold" fill="#0f172a">1 m²</text>' +
      '<text x="218" y="170" font-size="11" font-weight="bold" fill="#64748b">（基準の正方形）</text>' +

      /* 矢印1→2 */
      '<text x="148" y="187" font-size="10" font-weight="bold" fill="#dc2626">↓ ×100（0が2つ増える）</text>' +

      /* 段2：1a */
      '<rect x="18" y="192" width="26" height="26" rx="2" fill="#ffedd5" stroke="#ea580c" stroke-width="2" />' +
      '<text x="74" y="209" font-size="12" font-weight="bold" fill="#475569">1辺 10m</text>' +
      '<text x="148" y="209" font-size="14" font-weight="bold" fill="#c2410c">1 a</text>' +
      '<text x="206" y="209" font-size="12" font-weight="bold" fill="#0f172a">＝ 100 m²</text>' +

      /* 矢印2→3 */
      '<text x="148" y="229" font-size="10" font-weight="bold" fill="#dc2626">↓ ×100（0が2つ増える）</text>' +

      /* 段3：1ha */
      '<rect x="14" y="234" width="32" height="28" rx="2" fill="#fed7aa" stroke="#c2410c" stroke-width="2" />' +
      '<text x="74" y="252" font-size="12" font-weight="bold" fill="#475569">1辺 100m</text>' +
      '<text x="148" y="252" font-size="14" font-weight="bold" fill="#9a3412">1 ha</text>' +
      '<text x="206" y="252" font-size="12" font-weight="bold" fill="#0f172a">＝ 100 a ＝ 10000m²</text>' +

      /* 段4：1km² */
      '<rect x="11" y="268" width="38" height="26" rx="2" fill="#fdba74" stroke="#7c2d12" stroke-width="2" />' +
      '<text x="74" y="286" font-size="12" font-weight="bold" fill="#475569">1辺 1000m</text>' +
      '<text x="148" y="286" font-size="14" font-weight="bold" fill="#7c2d12">1 km²</text>' +
      '<text x="206" y="286" font-size="12" font-weight="bold" fill="#0f172a">＝ 100 ha ＝ 10000a</text>' +
      "</svg></div>"
    );
  }

  /* 王道図解4：サイコロ・牛乳パック・水槽の3兄弟図（Step 4：立方と容積） */
  function buildConceptStep4CubeSvg() {
    /* 3D風の立方体を描くミニ関数 */
    function drawCube(x, y, s, topFill, frontFill, sideFill, stroke) {
      const dx = Math.round(s * 0.42);
      const dy = Math.round(s * 0.34);
      const front = '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + frontFill + '" stroke="' + stroke + '" stroke-width="1.8" />';
      const top =
        '<polygon points="' + x + "," + y + " " + (x + dx) + "," + (y - dy) + " " + (x + s + dx) + "," + (y - dy) + " " + (x + s) + "," + y +
        '" fill="' + topFill + '" stroke="' + stroke + '" stroke-width="1.8" />';
      const side =
        '<polygon points="' + (x + s) + "," + y + " " + (x + s + dx) + "," + (y - dy) + " " + (x + s + dx) + "," + (y + s - dy) + " " + (x + s) + "," + (y + s) +
        '" fill="' + sideFill + '" stroke="' + stroke + '" stroke-width="1.8" />';
      return front + top + side;
    }

    return (
      '<div class="concept-svg-wrap">' +
      '<svg class="concept-svg" viewBox="0 0 360 278" role="img" aria-label="サイコロ・牛乳パック・水槽の3兄弟図">' +
      '<rect x="1" y="1" width="358" height="276" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="2" />' +
      '<text x="12" y="21" font-size="12" font-weight="bold" fill="#9d174d">体積と水のかさ「3兄弟」（右上の「³」＝3回かける！）</text>' +

      /* 1段目：1cmサイコロ */
      '<rect x="10" y="30" width="340" height="64" rx="8" fill="#ffffff" stroke="#f9a8d4" stroke-width="1.5" />' +
      drawCube(32, 56, 20, "#fce7f3", "#f472b6", "#db2777", "#9d174d") +
      '<text x="42" y="88" text-anchor="middle" font-size="10" font-weight="bold" fill="#9d174d">1cm四方</text>' +
      '<text x="90" y="51" font-size="14" font-weight="bold" fill="#be185d">① 1 cm³ ＝ 1 mL</text>' +
      '<text x="90" y="69" font-size="11" font-weight="bold" fill="#0f172a">サイコロ1個（1×1×1）と 1mL は同じ！</text>' +
      '<text x="90" y="85" font-size="11" font-weight="bold" fill="#64748b">数字を変えずにそのまま置きかえるだけ</text>' +

      /* 矢印1→2 */
      '<text x="180" y="108" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">↓ 辺が10倍 → 体積は 10×10×10＝1000倍（0が3つ）</text>' +

      /* 2段目：10cmの箱（牛乳パック1L） */
      '<rect x="10" y="114" width="340" height="68" rx="8" fill="#ffffff" stroke="#f472b6" stroke-width="1.8" />' +
      drawCube(24, 138, 30, "#fde68a", "#fbbf24", "#d97706", "#92400e") +
      '<text x="42" y="178" text-anchor="middle" font-size="10" font-weight="bold" fill="#92400e">10cm四方</text>' +
      '<text x="90" y="136" font-size="14" font-weight="bold" fill="#b45309">② 1 L ＝ 1000 cm³</text>' +
      '<text x="90" y="155" font-size="11" font-weight="bold" fill="#0f172a">牛乳パック1本 ＝ 10×10×10cmの箱</text>' +
      '<text x="90" y="172" font-size="11" font-weight="bold" fill="#64748b">L → cm³ は右へ3ケタ ／ cm³ → L は左へ3ケタ</text>' +

      /* 矢印2→3 */
      '<text x="180" y="196" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">↓ さらに辺が10倍 → 体積はまた 1000倍（0が3つ）</text>' +

      /* 3段目：1mの巨大水槽 */
      '<rect x="10" y="202" width="340" height="66" rx="8" fill="#ffffff" stroke="#db2777" stroke-width="1.8" />' +
      drawCube(18, 224, 38, "#bae6fd", "#38bdf8", "#0284c7", "#0369a1") +
      '<text x="42" y="266" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#0369a1">1m(100cm)</text>' +
      '<text x="90" y="224" font-size="14" font-weight="bold" fill="#0369a1">③ 1 m³ ＝ 1000 L ＝ 1 kL</text>' +
      '<text x="90" y="242" font-size="11" font-weight="bold" fill="#0f172a">大型水槽（100×100×100 ＝ 1000000cm³）</text>' +
      '<text x="90" y="259" font-size="11" font-weight="bold" fill="#be185d">※ 0が 2個×3回＝6個！（m³ → L は右へ3ケタ）</text>' +
      "</svg></div>"
    );
  }

  /* 初級編・問題画面に常時表示するヒントHTML（Step 1〜4） */
  function renderStepUpAlwaysHintHtml(stepNum) {
    const n = Number(stepNum);
    if (n === 1) return buildConceptStep1Svg("basic");
    if (n === 2) return buildConceptStep2Svg();
    if (n === 3) return buildConceptStep3AreaSvg();
    return buildConceptStep4CubeSvg();
  }

  /* ステップアップ10秒確認カード用（スマホ見切れゼロの王道図解＋短い合言葉） */
  function renderStepUpBridgeHtml(stepNum, tierId) {
    const n = Number(stepNum);
    const tier = tierId || "basic";

    if (n === 1) {
      return (
        buildConceptStep1Svg(tier) +
        '<p class="briefing-oneliner">合言葉：右へ1マス＝×10 ／ 左へ1マス＝÷10。この動きだけで次の Step 2〜4 も全部解けるよ！</p>'
      );
    }
    if (n === 2) {
      return (
        buildConceptStep2Svg() +
        (tier === "basic"
          ? '<p class="briefing-oneliner">初級はぜんぶ3マス（×1000・÷1000）！まずは図を見ながらリズムをつかもう。</p>'
          : buildDotTrackSvg("length", "m", "cm") +
            '<p class="briefing-oneliner">1m＝100cm（2マス）、1L＝10dL（1マス）、1dL＝100mL（2マス）も空き丸で数えよう！</p>')
      );
    }
    if (n === 3) {
      return (
        buildConceptStep3AreaSvg() +
        '<p class="briefing-oneliner">合言葉：右上の「²」は2回かける印！ 1m²は0が4つ、a・ha・km²は0が2つずつ増えるよ。</p>'
      );
    }
    return (
      buildConceptStep4CubeSvg() +
      '<p class="briefing-oneliner">合言葉：サイコロ（1cm³＝1mL）と牛乳パック（1000cm³＝1L）を図でイメージして解こう！</p>'
    );
  }

  /* ----------------------------------------------------------------------
     10倍ドット目盛り・時計・速さ・縮尺SVG（解説＆計算表ポスター用）
     ---------------------------------------------------------------------- */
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
    if (diagramType === "step1_decimal") return buildConceptStep1Svg("standard");
    if (diagramType === "clock") return buildClockDiagramSvg(ex);
    if (diagramType === "speed_36") return buildSpeedOrScaleSvg(false);
    if (diagramType === "scale_map") return buildSpeedOrScaleSvg(true);

    const key = resolvePosterKey(domain, diagramType);
    if (key === "time") return buildClockDiagramSvg(ex);
    if (key === "speed_scale") return buildSpeedOrScaleSvg(false);
    if (key === "area") {
      return buildConceptStep3AreaSvg() + buildDotTrackSvg("area", ex.fromUnit, ex.toUnit);
    }
    if (diagramType === "cube_liter") {
      return buildConceptStep4CubeSvg() + buildDotTrackSvg("volume_cubic", ex.fromUnit, ex.toUnit);
    }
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
    if (id === 3) return buildConceptStep3AreaSvg() + renderMatrixCardHtml("area");
    if (id === 4) return buildConceptStep4CubeSvg() + renderMatrixCardHtml("volume_cubic");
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
    html += '<h5 class="explain-step-title">1. 図で見る（理屈とマス数）</h5>';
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
        statusBadge.textContent = "ステップアップ完走！";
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
        ? "全" + session.totalCount + "問 クリア！"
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
    renderStepUpAlwaysHintHtml: renderStepUpAlwaysHintHtml,
    renderStepUpBridgeHtml: renderStepUpBridgeHtml,
    renderMatrixCardHtml: renderMatrixCardHtml,
    renderBriefingTableHtml: renderBriefingTableHtml,
    renderExplainCardHtml: renderExplainCardHtml,
    renderResultScreen: renderResultScreen,
    bindGlossaryDelegation: bindGlossaryDelegation
  };
})(window);
