/* ==========================================================================
   js/garage.js
   トロッコアドベンチャー：単位マスター
   - SVG線路開通マップ描画
   - 3Dトロッコ改造スタジオ（ワントーン／ツートン・質感・車輪・正面・後部・ゼッケン）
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
     1. SVG線路開通マップ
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
     2. 3Dトロッコ改造スタジオ（白ショールーム・仮装着＆一括保存）
     ---------------------------------------------------------------------- */
  let studioDraft = null;
  let studioTab = "body";
  let studioCallbacks = {};
  let studioDragBound = false;

  function isItemOwned(member, catKey, itemId) {
    const owned = member && member.garage && member.garage.owned && member.garage.owned[catKey];
    return Array.isArray(owned) && owned.indexOf(itemId) !== -1;
  }

  function renderPriceTag(member, catKey, item) {
    if (!item || item.price <= 0 || isItemOwned(member, catKey, item.id)) {
      return '<span class="studio-price-tag is-owned">所有済</span>';
    }
    return '<span class="studio-price-tag is-locked">' + item.price + " C</span>";
  }

  function renderColorSwatchesHtml(member, targetField, activeColorId) {
    const colors = global.UnitStore.STUDIO_CATALOG.colors;
    return (
      '<div class="studio-swatch-grid">' +
      colors
        .map(function (c) {
          const owned = c.price === 0 || isItemOwned(member, "colors", c.id);
          const bgStyle = c.hex.indexOf("linear-gradient") === 0
            ? "background:" + c.hex
            : "background-color:" + c.hex;
          return (
            '<button type="button" class="studio-swatch-btn ' + (activeColorId === c.id ? "is-active" : "") +
            '" data-set-field="' + targetField + '" data-set-val="' + esc(c.id) + '">' +
            '<span class="studio-swatch-dot" style="' + bgStyle + '"></span>' +
            "<span>" + esc(c.name) + "</span>" +
            '<span style="font-size:10px;color:' + (owned ? "#15803d" : "#b45309") + ';">' +
            (owned ? "所有" : c.price + "C") + "</span>" +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderFinishRowHtml(member) {
    const finishes = global.UnitStore.STUDIO_CATALOG.finish;
    return (
      '<div class="studio-finish-row">' +
      finishes
        .map(function (f) {
          const owned = f.price === 0 || isItemOwned(member, "finish", f.id);
          const label = f.name + (owned ? "" : " (" + f.price + "C)");
          return (
            '<button type="button" class="studio-toggle-pill ' + (studioDraft.finish === f.id ? "is-active" : "") +
            '" data-set-field="finish" data-set-val="' + esc(f.id) + '">' + esc(label) + "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderPartListHtml(member, catKey, titleText, descText) {
    const list = global.UnitStore.STUDIO_CATALOG[catKey] || [];
    const currentVal = studioDraft[catKey];
    return (
      '<h3 class="studio-sec-title">' + esc(titleText) + "</h3>" +
      '<p class="studio-sec-desc">' + esc(descText) + "</p>" +
      '<div class="studio-part-grid">' +
      list
        .map(function (item) {
          return (
            '<button type="button" class="studio-part-btn ' + (currentVal === item.id ? "is-active" : "") +
            '" data-set-field="' + catKey + '" data-set-val="' + esc(item.id) + '">' +
            '<span class="studio-part-info">' +
            '<span class="studio-part-name">' + esc(item.name) + "</span>" +
            '<span class="studio-part-desc">' + esc(item.desc) + "</span>" +
            "</span>" +
            renderPriceTag(member, catKey, item) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderStudioPanel() {
    const panel = document.getElementById("studio-panel-content");
    const member = global.UnitStore.getActiveMember();
    if (!panel || !studioDraft) return;

    if (studioTab === "body") {
      const cat = global.UnitStore.STUDIO_CATALOG;
      const twoToneItem = cat.tone.find(function (t) { return t.id === "two"; });
      panel.innerHTML =
        '<h3 class="studio-sec-title">BASE TONE（塗装＆質感）</h3>' +
        '<p class="studio-sec-desc">試し塗りは無料です。気に入ったら下の「SAVE DATA」で購入・保存できます。</p>' +

        '<div class="studio-option-box ' + (studioDraft.tone === "one" ? "is-selected" : "") + '">' +
        '<div class="studio-box-head">' +
        '<span class="studio-box-title">ONE TONE（単色）</span>' +
        '<button type="button" class="studio-toggle-pill ' + (studioDraft.tone === "one" ? "is-active" : "") +
        '" data-set-field="tone" data-set-val="one">単色にする</button>' +
        "</div>" +
        renderFinishRowHtml(member) +
        renderColorSwatchesHtml(member, "mainColor", studioDraft.mainColor) +
        "</div>" +

        '<div class="studio-option-box ' + (studioDraft.tone === "two" ? "is-selected" : "") + '">' +
        '<div class="studio-box-head">' +
        '<span class="studio-box-title">TWO TONE（ツートン）</span>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
        renderPriceTag(member, "tone", twoToneItem) +
        '<button type="button" class="studio-toggle-pill ' + (studioDraft.tone === "two" ? "is-active" : "") +
        '" data-set-field="tone" data-set-val="two">ツートンにする</button>' +
        "</div>" +
        "</div>" +
        '<p class="studio-sec-desc" style="margin:0;">上部の帯・リアウイングのサブカラー</p>' +
        renderColorSwatchesHtml(member, "subColor", studioDraft.subColor) +
        "</div>";
    } else if (studioTab === "front") {
      panel.innerHTML = renderPartListHtml(member, "front", "FRONT（正面ライト＆バンパー）", "トロッコの顔つきを改造します。");
    } else if (studioTab === "side") {
      panel.innerHTML = renderPartListHtml(member, "wheel", "SIDE + WHEEL（車輪カスタム）", "走行中にくるくる回転する4つの車輪を選びます。");
    } else if (studioTab === "back") {
      panel.innerHTML = renderPartListHtml(member, "back", "BACK（後部・エアロパーツ）", "プレイ中の後方視点でずっと見えるリアパーツを改造します。");
    } else {
      const presets = ["01", "05", "07", "10", "99", ""];
      panel.innerHTML =
        '<h3 class="studio-sec-title">SIDE NUMBER（サイドゼッケン）</h3>' +
        '<p class="studio-sec-desc">車体の両横に好きな数字（最大3文字・無料）を入れられます。</p>' +
        '<div class="studio-option-box is-selected">' +
        '<div class="studio-number-row">' +
        '<input type="text" id="studio-num-input" class="studio-number-input" maxlength="3" placeholder="01" value="' + esc(studioDraft.number || "") + '" />' +
        '<span class="caption-note">半角英数字3文字まで</span>' +
        "</div>" +
        '<div class="studio-finish-row">' +
        presets
          .map(function (p) {
            const label = p === "" ? "ゼッケンなし" : "No." + p;
            return (
              '<button type="button" class="studio-toggle-pill ' + ((studioDraft.number || "") === p ? "is-active" : "") +
              '" data-set-field="number" data-set-val="' + esc(p) + '">' + esc(label) + "</button>"
            );
          })
          .join("") +
        "</div>" +
        "</div>";

      const numInp = document.getElementById("studio-num-input");
      if (numInp) {
        numInp.oninput = function () {
          studioDraft.number = numInp.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase().slice(0, 3);
          if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
          updateStudioFooter();
        };
      }
    }

    panel.onclick = function (ev) {
      const btn = ev.target.closest("[data-set-field]");
      if (!btn) return;
      const field = btn.getAttribute("data-set-field");
      const val = btn.getAttribute("data-set-val");
      if (global.TroccoAudio) global.TroccoAudio.playKeyTap();

      if (field === "subColor") {
        studioDraft.tone = "two";
        studioDraft.subColor = val;
      } else {
        studioDraft[field] = val;
      }
      if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
      renderStudioPanel();
      updateStudioFooter();
    };
  }

  function updateStudioFooter() {
    const member = global.UnitStore.getActiveMember();
    const balEl = document.getElementById("garage-coin-balance");
    const costEl = document.getElementById("studio-cost-summary");
    const saveBtn = document.getElementById("btn-studio-save");
    const saveSub = document.getElementById("studio-save-sub");

    if (balEl) balEl.textContent = String(member.coins || 0);
    if (!studioDraft) return;

    const calc = global.UnitStore.calcStudioDraftCost(studioDraft, member);
    if (costEl) {
      costEl.classList.toggle("is-short", !calc.canAfford);
      if (calc.totalCost === 0) {
        costEl.textContent = "追加コイン：0（無料保存OK）";
      } else if (calc.canAfford) {
        costEl.textContent = "購入合計：" + calc.totalCost + " コイン";
      } else {
        costEl.textContent = "コイン不足（あと " + (calc.totalCost - (member.coins || 0)) + " C）";
      }
    }
    if (saveBtn) saveBtn.disabled = !calc.canAfford;
    if (saveSub) {
      saveSub.textContent = calc.totalCost > 0 ? calc.totalCost + "Cで購入して決定" : "この改造で決定";
    }
  }

  function bindStudioViewportDrag() {
    if (studioDragBound) return;
    const vp = document.getElementById("studio-viewport");
    if (!vp) return;
    studioDragBound = true;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    vp.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button")) return;
      dragging = true;
      lastX = ev.clientX;
      lastY = ev.clientY;
      if (vp.setPointerCapture) {
        try { vp.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      }
    });

    vp.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      if (global.TroccoScene3D) global.TroccoScene3D.rotateStudio(dx, dy);
    });

    function endDrag() { dragging = false; }
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);
  }

  function openStudio(member, callbacks) {
    studioCallbacks = callbacks || {};
    studioDraft = Object.assign({}, member.garage.equipped);
    studioTab = "body";

    bindStudioViewportDrag();

    /* 右端アングル切替ボタン */
    const angleBar = document.getElementById("studio-angle-bar");
    if (angleBar) {
      angleBar.querySelectorAll(".studio-angle-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-studio-tab") === studioTab);
      });
      angleBar.onclick = function (ev) {
        const btn = ev.target.closest("[data-studio-tab]");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        studioTab = btn.getAttribute("data-studio-tab") || "body";
        angleBar.querySelectorAll(".studio-angle-btn").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (global.TroccoScene3D) global.TroccoScene3D.setStudioAngle(studioTab, false);
        renderStudioPanel();
      };
    }

    /* リセットボタン（保存済みに戻す） */
    const resetBtn = document.getElementById("btn-studio-reset");
    if (resetBtn) {
      resetBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const m = global.UnitStore.getActiveMember();
        const savedStr = JSON.stringify(m.garage.equipped);
        const draftStr = JSON.stringify(studioDraft);
        studioDraft = savedStr === draftStr
          ? global.UnitStore.getDefaultStudioConfig()
          : Object.assign({}, m.garage.equipped);
        if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
        renderStudioPanel();
        updateStudioFooter();
        if (studioCallbacks.onNotify) {
          studioCallbacks.onNotify(savedStr === draftStr ? "初期ノーマル状態に戻しました（未保存）。" : "保存済みの状態に戻しました。");
        }
      };
    }

    /* SAVE DATAボタン（一括購入＆保存） */
    const saveBtn = document.getElementById("btn-studio-save");
    if (saveBtn) {
      saveBtn.onclick = function () {
        const res = global.UnitStore.commitStudioDraft(studioDraft);
        if (res.ok) {
          if (global.TroccoAudio) global.TroccoAudio.playUnlock();
          renderStudioPanel();
          updateStudioFooter();
          if (studioCallbacks.onSaved) studioCallbacks.onSaved();
        }
        if (studioCallbacks.onNotify) studioCallbacks.onNotify(res.message);
      };
    }

    /* ホームへ戻るボタン（未保存の試し塗りを破棄して保存済みへ戻す） */
    const exitBtn = document.getElementById("btn-studio-exit");
    if (exitBtn) {
      exitBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const m = global.UnitStore.getActiveMember();
        if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(m.garage.equipped);
        if (studioCallbacks.onExit) studioCallbacks.onExit();
      };
    }

    if (global.TroccoScene3D) {
      global.TroccoScene3D.applyCustomization(studioDraft);
      global.TroccoScene3D.setStudioAngle("body", true);
    }

    renderStudioPanel();
    updateStudioFooter();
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
      '<span class="poster-rule-mul">右に1つ移動したら 10倍する</span>' +
      '<span class="poster-rule-div">左に1つ移動したら 10で割る</span>' +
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
    openStudio: openStudio,
    renderEncyclopediaScreen: renderEncyclopediaScreen
  };
})(window);
