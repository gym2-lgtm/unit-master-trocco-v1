/* ==========================================================================
   js/garage.js
   トロッコアドベンチャー：単位マスター
   - SVG線路開通マップ描画（高さ崩れ修正版）
   - 3Dトロッコカスタムガレージ画面描画
   - 単位の計算表（色分けポスター）＆ 苦手カルテ・全48パターン＆辞典描画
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

  /* ----------------------------------------------------------------------
     1. SVG線路開通マップ（width/height明示で確実に描画）
     ---------------------------------------------------------------------- */
  function renderRouteMap(containerEl, member) {
    if (!containerEl || !global.UnitStore) return;
    const nodes = [
      { id: 1, label: "Lv.1", sub: "長さ・かさ" },
      { id: 2, label: "Lv.2", sub: "重さ・時間" },
      { id: 3, label: "Lv.3", sub: "小数・面積" },
      { id: 4, label: "Lv.4", sub: "体積・容積" },
      { id: 5, label: "Lv.5", sub: "時間・速さ" },
      { id: 6, label: "Lv.6", sub: "総合上級" },
      { id: 7, label: "最難関", sub: "受験山頂" }
    ];

    const w = 720;
    const h = 120;
    const startX = 52;
    const stepX = 102;
    const cy = 44;

    let svg =
      '<svg class="route-map-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="線路開通マップ">';
    svg += '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="12" fill="#0f2942" />';

    for (let i = 0; i < nodes.length - 1; i++) {
      const x1 = startX + i * stepX;
      const x2 = startX + (i + 1) * stepX;
      const acc = global.UnitStore.getLevelAccess(member, nodes[i].id);

      if (acc.troccoCleared) {
        svg += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="#ffca28" stroke-width="8" stroke-linecap="round" />';
      } else if (acc.basicCleared) {
        svg += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="#38bdf8" stroke-width="6" stroke-dasharray="10,6" />';
      } else {
        svg += '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="#475569" stroke-width="4" stroke-dasharray="6,6" />';
      }
    }

    const challengeCleared = Object.keys(member.challengeStats || {}).filter(function (k) {
      return member.challengeStats[k] && member.challengeStats[k].noHintClear > 0;
    }).length;

    nodes.forEach(function (n, idx) {
      const cx = startX + idx * stepX;
      let fill = "#334155";
      let stroke = "#94a3b8";
      let statusTxt = "未開通";

      if (n.id <= 6) {
        const acc = global.UnitStore.getLevelAccess(member, n.id);
        if (acc.troccoCleared) {
          fill = "#eab308";
          stroke = "#fef9c3";
          statusTxt = "開通済";
        } else if (acc.troccoUnlocked) {
          fill = "#2563eb";
          stroke = "#93c5fd";
          statusTxt = "トロッコ可";
        } else if (acc.basicUnlocked) {
          fill = "#0284c7";
          stroke = "#bae6fd";
          statusTxt = "基礎挑戦中";
        }
      } else {
        fill = challengeCleared >= 8 ? "#eab308" : "#7c3aed";
        stroke = "#ede9fe";
        statusTxt = challengeCleared + "/8制覇";
      }

      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" />';
      svg += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffffff">' + esc(n.label) + "</text>";
      svg += '<text x="' + cx + '" y="' + (cy + 40) + '" text-anchor="middle" font-size="12" font-weight="bold" fill="#e2e8f0">' + esc(n.sub) + "</text>";
      svg += '<text x="' + cx + '" y="' + (cy + 58) + '" text-anchor="middle" font-size="11" fill="#fde047">' + esc(statusTxt) + "</text>";
    });

    svg += "</svg>";
    containerEl.innerHTML = svg;
  }

  /* ----------------------------------------------------------------------
     2. 3Dトロッコカスタムガレージ画面
     ---------------------------------------------------------------------- */
  function renderGarageSlotList(containerEl, slot, items, ownedIds, equippedId, coins, onSelect) {
    if (!containerEl) return;
    containerEl.innerHTML = items
      .map(function (item) {
        const owned = ownedIds.indexOf(item.id) !== -1;
        const equipped = equippedId === item.id;
        const canBuy = coins >= item.price;
        const btnLabel = equipped ? "装備中" : owned ? "装備する" : item.price + " コインで購入";
        const bgStyle = item.hex.indexOf("linear-gradient") === 0 ? "background:" + item.hex : "background-color:" + item.hex;

        return (
          '<div class="garage-item-card ' + (equipped ? "is-equipped" : "") + '">' +
          '<div class="color-swatch" style="' + bgStyle + '"></div>' +
          "<strong>" + esc(item.name) + "</strong>" +
          '<span style="font-size:13px;color:#475569;">' + esc(item.desc) + "</span>" +
          '<button type="button" class="level-btn ' +
          (equipped ? "" : owned ? "is-basic" : "is-trocco") +
          '" style="width:100%;" data-slot="' + slot + '" data-item-id="' + esc(item.id) + '" ' +
          (equipped || (!owned && !canBuy) ? "disabled" : "") +
          ">" + esc(btnLabel) + "</button>" +
          "</div>"
        );
      })
      .join("");

    containerEl.onclick = function (ev) {
      const btn = ev.target.closest("button[data-item-id]");
      if (!btn || btn.disabled) return;
      if (typeof onSelect === "function") {
        onSelect(btn.getAttribute("data-slot"), btn.getAttribute("data-item-id"));
      }
    };
  }

  function renderGarageScreen(member, onSelectItem) {
    const balanceEl = document.getElementById("garage-coin-balance");
    if (balanceEl) balanceEl.textContent = String(member.coins || 0);

    const cat = global.UnitStore.GARAGE_CATALOG;
    const g = member.garage;

    renderGarageSlotList(document.getElementById("garage-body-list"), "body", cat.body, g.ownedBodies, g.equipped.body, member.coins || 0, onSelectItem);
    renderGarageSlotList(document.getElementById("garage-spark-list"), "spark", cat.spark, g.ownedSparks, g.equipped.spark, member.coins || 0, onSelectItem);
    renderGarageSlotList(document.getElementById("garage-light-list"), "light", cat.light, g.ownedLights, g.equipped.light, member.coins || 0, onSelectItem);
  }

  /* ----------------------------------------------------------------------
     3. 単位の計算表（ポスター）＆ 苦手カルテ＆全48パターン＆辞典
     ---------------------------------------------------------------------- */
  let selectedPosterDomain = "length";

  function renderPosterTab(containerEl) {
    if (!containerEl || !global.UnitExplainer) return;
    const domains = [
      { key: "length", label: "長さ", color: "#0284c7" },
      { key: "weight", label: "重さ", color: "#0d9488" },
      { key: "volume_cubic", label: "容積・体積", color: "#db2777" },
      { key: "area", label: "面積", color: "#ea580c" },
      { key: "time", label: "時間", color: "#d97706" },
      { key: "speed_scale", label: "速さ・縮尺", color: "#7c3aed" }
    ];

    const buttonsHtml =
      '<div class="poster-domain-bar">' +
      domains
        .map(function (d) {
          return (
            '<button type="button" class="poster-domain-btn ' + (selectedPosterDomain === d.key ? "is-active" : "") +
            '" style="background:' + d.color + ';" data-poster-key="' + d.key + '">' + esc(d.label) + "</button>"
          );
        })
        .join("") +
      "</div>";

    const ruleBannerHtml =
      '<div class="poster-rule-banner">' +
      "<span>図で覚えよう！</span>" +
      '<span class="poster-rule-mul">右に1つ移動したら 10倍する（0が1つ増える）</span>' +
      '<span class="poster-rule-div">左に1つ移動したら 10で割る（小数点が左へ1ケタ）</span>' +
      "</div>";

    containerEl.innerHTML =
      ruleBannerHtml +
      buttonsHtml +
      global.UnitExplainer.renderMatrixCardHtml(selectedPosterDomain);

    containerEl.onclick = function (ev) {
      const btn = ev.target.closest("[data-poster-key]");
      if (!btn) return;
      selectedPosterDomain = btn.getAttribute("data-poster-key") || "length";
      if (global.TroccoAudio) global.TroccoAudio.playClick();
      renderPosterTab(containerEl);
    };
  }

  function renderEncyclopediaScreen(member, onOpenTerm, initialTab) {
    const tabTable = document.getElementById("enc-tab-table");
    const tabPatterns = document.getElementById("enc-tab-patterns");
    const tabGlossary = document.getElementById("enc-tab-glossary");

    const tableView = document.getElementById("enc-table-view");
    const patternsView = document.getElementById("enc-patterns-view");
    const domainChart = document.getElementById("enc-domain-chart");
    const patternGrid = document.getElementById("enc-pattern-grid");
    const glossaryGrid = document.getElementById("enc-glossary-grid");
    const levelFilter = document.getElementById("enc-level-filter");

    function drawDomainAndPatterns() {
      if (domainChart) {
        const summary = global.UnitStore.computeDomainSummary(member);
        domainChart.innerHTML = summary
          .map(function (d) {
            const pct = d.accuracy === null ? 0 : d.accuracy;
            const accText = d.accuracy === null ? "未挑戦" : "正答率 " + d.accuracy + "%（" + d.correct + "/" + d.attempts + "）";
            const warnTag = d.accuracy !== null && d.accuracy < 75 ? '<span class="obstacle-badge">要復習</span>' : "";
            return (
              '<div class="domain-card">' +
              '<div class="panel-header-row" style="margin-bottom:4px;"><strong>' + esc(d.name) + "</strong>" + warnTag + "</div>" +
              '<span class="caption-note">' + esc(accText) + "</span>" +
              '<div class="progress-bar-track"><div class="progress-bar-fill" style="width:' + pct + "%;background:" + d.color + ';"></div></div>' +
              '<span style="font-size:13px;color:#475569;">習得パターン：' + d.masteredCount + " / " + d.totalPatterns + "</span>" +
              "</div>"
            );
          })
          .join("");
      }

      if (patternGrid) {
        const lvVal = levelFilter ? levelFilter.value : "ALL";
        const list = global.UnitData.PATTERNS.filter(function (p) {
          return lvVal === "ALL" || String(p.level) === lvVal;
        });

        patternGrid.innerHTML = list
          .map(function (p) {
            const st = member.patternStats[p.id] || { attempts: 0, correct: 0, stamps: {} };
            const acc = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) + "%" : "未挑戦";
            let stampsHtml = "";
            if (st.stamps && st.stamps.basic) stampsHtml += '<span class="stamp-badge stamp-blue">基礎済</span>';
            if (st.stamps && st.stamps.trocco) stampsHtml += '<span class="stamp-badge stamp-gold">トロッコ済</span>';
            if (st.stamps && st.stamps.input) stampsHtml += '<span class="stamp-badge stamp-star">自力入力済</span>';
            if (!stampsHtml) stampsHtml = '<span class="stamp-badge">未習得</span>';

            return (
              '<div class="pattern-card">' +
              '<div class="panel-header-row" style="margin-bottom:4px;"><span class="status-tag">Lv.' + p.level + '</span><span class="caption-note">正答率：' + acc + "</span></div>" +
              "<strong>" + esc(p.title) + "</strong>" +
              '<span style="font-size:14px;color:#1d4ed8;font-weight:bold;">' + esc(p.shortFormula) + "</span>" +
              '<div class="stamp-row">' + stampsHtml + "</div>" +
              "</div>"
            );
          })
          .join("");
      }
    }

    function drawGlossary() {
      if (!glossaryGrid || !global.GlossaryHelper) return;
      const terms = global.GlossaryHelper.getAllTerms();
      glossaryGrid.innerHTML = terms
        .map(function (t) {
          return (
            '<article class="glossary-card">' +
            '<span class="status-tag">' + esc(t.category) + "</span>" +
            '<h4 style="margin:4px 0;font-size:17px;">' + esc(t.term) + "（" + esc(t.reading) + "）</h4>" +
            '<p style="margin:0;font-size:14px;color:#334155;line-height:2.0;">' + global.GlossaryHelper.renderRuby(t.desc) + "</p>" +
            '<button type="button" class="pill-btn" style="margin-top:8px;" data-glossary-id="' + esc(t.id) + '">例えを見る</button>' +
            "</article>"
          );
        })
        .join("");

      glossaryGrid.onclick = function (ev) {
        const btn = ev.target.closest("[data-glossary-id]");
        if (!btn) return;
        if (typeof onOpenTerm === "function") onOpenTerm(btn.getAttribute("data-glossary-id"));
      };
    }

    function switchTab(tab) {
      if (tabTable) tabTable.classList.toggle("is-active", tab === "table");
      if (tabPatterns) tabPatterns.classList.toggle("is-active", tab === "patterns");
      if (tabGlossary) tabGlossary.classList.toggle("is-active", tab === "glossary");

      if (tableView) tableView.hidden = tab !== "table";
      if (patternsView) patternsView.hidden = tab !== "patterns";
      if (glossaryGrid) glossaryGrid.hidden = tab !== "glossary";

      if (tab === "table") renderPosterTab(tableView);
      else if (tab === "patterns") drawDomainAndPatterns();
      else drawGlossary();
    }

    if (tabTable) tabTable.onclick = function () { switchTab("table"); };
    if (tabPatterns) tabPatterns.onclick = function () { switchTab("patterns"); };
    if (tabGlossary) tabGlossary.onclick = function () { switchTab("glossary"); };
    if (levelFilter) levelFilter.onchange = drawDomainAndPatterns;

    switchTab(initialTab || "table");
  }

  global.UnitGarage = {
    renderRouteMap: renderRouteMap,
    renderGarageScreen: renderGarageScreen,
    renderEncyclopediaScreen: renderEncyclopediaScreen
  };
})(window);
