/* ==========================================================================
   js/share.js
   トロッコアドベンチャー：単位マスター
   戦績レポートカード（1200x675 PNG）動的Canvas生成・保存＆テキストコピー
   ※絵文字完全禁止・メイリオ最優先
   ========================================================================== */

(function (global) {
  "use strict";

  const FONT_STACK = '"Meiryo", "メイリオ", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

  function fillRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, lw) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.lineWidth = lw || 2;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.stroke();
  }

  function drawFittedText(ctx, text, x, y, maxWidth, startSize, minSize, weight) {
    const str = String(text || "");
    let size = startSize;
    const w = weight || "bold";
    ctx.font = w + " " + size + "px " + FONT_STACK;
    while (ctx.measureText(str).width > maxWidth && size > minSize) {
      size -= 2;
      ctx.font = w + " " + size + "px " + FONT_STACK;
    }
    ctx.fillText(str, x, y);
  }

  function buildShareText(params) {
    const s = params.session || {};
    const m = params.member || { name: "プレイヤー", coins: 0, stamps: 0 };
    const pct = Math.round(((s.correctCount || 0) / Math.max(1, s.totalCount || 1)) * 100);
    return [
      "【トロッコアドベンチャー：単位マスター】",
      "プレイヤー：" + m.name,
      "挑戦内容：" + (s.subtitle || ""),
      "得点：" + pct + "点（" + (s.correctCount || 0) + " / " + (s.totalCount || 0) + "問正解）",
      "最大連続正解：" + (s.maxCombo || 0) + "問",
      "やり直しBOX残り：" + (m.retryBox ? m.retryBox.length : 0) + "件"
    ].join("\n");
  }

  function generateShareCard(params) {
    const s = params.session || {};
    const m = params.member || { name: "プレイヤー", coins: 0, stamps: 0, retryBox: [] };
    const domainSummary = params.domainSummary || [];
    const pct = Math.round(((s.correctCount || 0) / Math.max(1, s.totalCount || 1)) * 100);

    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 1200, 675);
    grad.addColorStop(0, "#0b1e33");
    grad.addColorStop(0.55, "#123456");
    grad.addColorStop(1, "#091728");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 675);

    ctx.strokeStyle = "#ffca28";
    strokeRoundRect(ctx, 18, 18, 1164, 639, 22, 4);

    /* ヘッダー */
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    fillRoundRect(ctx, 40, 36, 1120, 76, 14);
    ctx.fillStyle = "#ffca28";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "bold 28px " + FONT_STACK;
    ctx.fillText("トロッコアドベンチャー：単位マスター", 64, 74);

    ctx.fillStyle = "#e2e8f0";
    ctx.textAlign = "right";
    ctx.font = "bold 22px " + FONT_STACK;
    ctx.fillText("学習戦績レポート", 1136, 74);

    /* 左カラム：スコア */
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    fillRoundRect(ctx, 40, 132, 560, 496, 18);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "left";
    drawFittedText(ctx, "プレイヤー：" + m.name, 68, 178, 504, 28, 18, "bold");

    const passed = !s.fellOut && pct >= 80;
    ctx.fillStyle = passed ? "#15803d" : "#dc2626";
    fillRoundRect(ctx, 68, 214, 260, 44, 10);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 22px " + FONT_STACK;
    ctx.fillText(s.fellOut ? "トロッコ落下アウト" : passed ? "クリア達成" : "チャレンジ完了", 198, 236);

    ctx.fillStyle = "#334155";
    ctx.textAlign = "left";
    drawFittedText(ctx, s.subtitle || "", 68, 290, 504, 20, 14, "bold");

    ctx.fillStyle = "#0f2942";
    drawFittedText(ctx, pct + "点（" + (s.correctCount || 0) + " / " + (s.totalCount || 0) + "問）", 68, 364, 504, 50, 32, "bold");

    ctx.fillStyle = "#f1f5f9";
    fillRoundRect(ctx, 68, 424, 240, 88, 12);
    fillRoundRect(ctx, 330, 424, 240, 88, 12);
    ctx.fillStyle = "#475569";
    ctx.font = "bold 18px " + FONT_STACK;
    ctx.fillText("最大連続正解", 88, 452);
    ctx.fillText("やり直しBOX残り", 350, 452);
    ctx.fillStyle = "#0f2942";
    ctx.font = "bold 30px " + FONT_STACK;
    ctx.fillText((s.maxCombo || 0) + "問", 88, 488);
    ctx.fillText((m.retryBox ? m.retryBox.length : 0) + "件", 350, 488);

    ctx.fillStyle = "#334155";
    ctx.font = "bold 20px " + FONT_STACK;
    ctx.fillText("所持コイン：" + (m.coins || 0) + " ／ 学習スタンプ：" + (m.stamps || 0), 68, 566);

    /* 右カラム：6分野カルテ */
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    fillRoundRect(ctx, 624, 132, 536, 496, 18);

    ctx.fillStyle = "#0f2942";
    fillRoundRect(ctx, 650, 156, 484, 46, 10);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 22px " + FONT_STACK;
    ctx.fillText("6分野 単位マスターカルテ", 892, 179);

    ctx.textAlign = "left";
    domainSummary.forEach(function (d, idx) {
      const y = 236 + idx * 62;
      const barPct = d.accuracy === null ? 0 : d.accuracy;
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 19px " + FONT_STACK;
      ctx.fillText(d.name, 656, y);

      ctx.textAlign = "right";
      ctx.fillStyle = "#334155";
      ctx.font = "bold 18px " + FONT_STACK;
      ctx.fillText(d.accuracy === null ? "未挑戦" : d.accuracy + "%", 1128, y);

      ctx.textAlign = "left";
      ctx.fillStyle = "#e2e8f0";
      fillRoundRect(ctx, 656, y + 14, 472, 16, 8);
      if (barPct > 0) {
        ctx.fillStyle = d.color || "#2563eb";
        fillRoundRect(ctx, 656, y + 14, Math.max(12, Math.round((472 * barPct) / 100)), 16, 8);
      }
    });

    let dataUrl = "";
    try { dataUrl = canvas.toDataURL("image/png"); } catch (e) { dataUrl = ""; }
    return { dataUrl: dataUrl, shareText: buildShareText(params) };
  }

  function downloadDataUrl(dataUrl, filename) {
    if (!dataUrl) return false;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename || "unit-master-result.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fallback */ }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) { return false; }
  }

  function openShareModal(params, onNotify) {
    const modal = document.getElementById("modal-share");
    const img = document.getElementById("share-preview-img");
    const dlBtn = document.getElementById("btn-share-download");
    const cpBtn = document.getElementById("btn-share-copy");
    if (!modal) return;

    const generated = generateShareCard(params);
    if (img && generated.dataUrl) img.src = generated.dataUrl;
    modal.hidden = false;

    if (dlBtn) {
      dlBtn.onclick = function () {
        const stamp = new Date().toISOString().slice(0, 10);
        const ok = downloadDataUrl(generated.dataUrl, "unit-master-" + stamp + ".png");
        if (onNotify) onNotify(ok ? "戦績カード画像を保存しました。" : "保存に失敗しました。");
      };
    }
    if (cpBtn) {
      cpBtn.onclick = async function () {
        const ok = await copyText(generated.shareText);
        if (onNotify) onNotify(ok ? "戦績テキストをコピーしました。" : "コピーに失敗しました。");
      };
    }
  }

  global.UnitShare = {
    buildShareText: buildShareText,
    generateShareCard: generateShareCard,
    openShareModal: openShareModal
  };
})(window);
