/* ==========================================================================
   js/lecture.js
   トロッコアドベンチャー：単位マスター（v9）
   ステップ0：はじめての単位（全7講）一覧描画 ＆ 4枚スライド授業コントローラ
   ========================================================================== */

(function (global) {
  "use strict";

  let activeLecture = null;
  let currentSlide = 0;
  let checkStates = []; /* [{ answered: false, correct: false, pickedIdx: -1 }] */
  let lectureCompletedInRun = false;
  let lectureCallbacks = {};

  function esc(str) {
    if (global.GlossaryHelper) return global.GlossaryHelper.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ruby(text) {
    if (global.GlossaryHelper) return global.GlossaryHelper.renderRuby(text);
    return esc(text);
  }

  /* ----------------------------------------------------------------------
     ホーム画面「ステップ0：はじめての単位（全7講）」リスト描画
     ---------------------------------------------------------------------- */
  function renderHomeList(member, onSelectLecture) {
    const listEl = document.getElementById("intro-lecture-list");
    const tagEl = document.getElementById("intro-progress-tag");
    if (!listEl || !global.LectureData) return;

    const lectures = global.LectureData.LECTURES;
    const completedIds = (member && Array.isArray(member.completedLectures)) ? member.completedLectures : [];
    const targetGrade = (member && member.targetGrade) ? Number(member.targetGrade) : 6;

    const doneCount = lectures.filter(function (l) { return completedIds.indexOf(l.id) !== -1; }).length;
    if (tagEl) tagEl.textContent = "受講済 " + doneCount + " / " + lectures.length;

    listEl.innerHTML = lectures
      .map(function (lec) {
        const isDone = completedIds.indexOf(lec.id) !== -1;
        const isAbove = lec.minGrade > targetGrade;
        const cls = (isDone ? " is-done" : "") + (isAbove ? " is-above-target" : "");
        return (
          '<button type="button" class="intro-lec-row' + cls + '" data-lecture-id="' + esc(lec.id) + '">' +
          '<span class="intro-lec-num">第' + lec.num + "講</span>" +
          '<span class="intro-lec-info">' +
          '<span class="intro-lec-title-line">' +
          '<span class="intro-lec-title">' + esc(lec.shortTitle) + "</span>" +
          '<span class="intro-lec-grade">' + esc(lec.gradeLabel) + "</span>" +
          (isAbove ? '<span class="intro-lec-grade">先取り</span>' : "") +
          "</span>" +
          '<span class="intro-lec-sub">' + esc(lec.summary) + "</span>" +
          "</span>" +
          '<span class="intro-lec-status">' + (isDone ? "受講済" : "みる") + "</span>" +
          "</button>"
        );
      })
      .join("");

    listEl.onclick = function (ev) {
      const btn = ev.target.closest("button[data-lecture-id]");
      if (!btn) return;
      if (typeof onSelectLecture === "function") {
        onSelectLecture(btn.getAttribute("data-lecture-id"));
      }
    };
  }

  /* ----------------------------------------------------------------------
     4枚スライド授業の描画＆進行制御
     ---------------------------------------------------------------------- */
  function openLecture(lectureId, member, callbacks) {
    if (!global.LectureData) return;
    activeLecture = global.LectureData.getLectureById(lectureId);
    currentSlide = 0;
    lectureCompletedInRun = false;
    lectureCallbacks = callbacks || {};

    checkStates = (activeLecture.checks || []).map(function () {
      return { answered: false, correct: false, pickedIdx: -1 };
    });

    const badge = document.getElementById("lecture-meta-badge");
    const title = document.getElementById("lecture-main-title");
    if (badge) badge.textContent = "ステップ0 ｜ " + activeLecture.gradeLabel;
    if (title) title.textContent = activeLecture.title;

    bindStepperAndNav();
    renderCurrentSlide();
  }

  function bindStepperAndNav() {
    const stepper = document.getElementById("lecture-stepper");
    if (stepper) {
      stepper.onclick = function (ev) {
        const btn = ev.target.closest("button[data-slide-idx]");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        currentSlide = Number(btn.getAttribute("data-slide-idx")) || 0;
        renderCurrentSlide();
      };
    }

    const prevBtn = document.getElementById("btn-lecture-prev");
    const nextBtn = document.getElementById("btn-lecture-next");
    const exitBtn = document.getElementById("btn-lecture-exit");

    if (prevBtn) {
      prevBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        if (currentSlide > 0) {
          currentSlide -= 1;
          renderCurrentSlide();
        }
      };
    }

    if (nextBtn) {
      nextBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        if (currentSlide < 3) {
          currentSlide += 1;
          renderCurrentSlide();
        } else if (areAllChecksCorrect()) {
          if (typeof lectureCallbacks.onLaunchNext === "function") {
            lectureCallbacks.onLaunchNext(activeLecture.nextAction);
          }
        }
      };
    }

    if (exitBtn) {
      exitBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        if (typeof lectureCallbacks.onExit === "function") lectureCallbacks.onExit();
      };
    }
  }

  function areAllChecksCorrect() {
    return checkStates.length > 0 && checkStates.every(function (st) { return st.correct; });
  }

  function renderCurrentSlide() {
    if (!activeLecture) return;
    const body = document.getElementById("lecture-slide-body");
    const stepper = document.getElementById("lecture-stepper");
    const prevBtn = document.getElementById("btn-lecture-prev");
    const nextBtn = document.getElementById("btn-lecture-next");
    if (!body) return;

    if (stepper) {
      stepper.querySelectorAll(".lec-step-pill").forEach(function (pill, idx) {
        pill.classList.toggle("is-active", idx === currentSlide);
        pill.classList.toggle("is-passed", idx < currentSlide || (idx === 3 && areAllChecksCorrect()));
      });
    }

    if (prevBtn) prevBtn.disabled = currentSlide === 0;

    if (currentSlide === 0) {
      const s1 = activeLecture.slide1;
      const anchorsHtml = (s1.anchors || [])
        .map(function (a) {
          return (
            '<div class="lec-anchor-card">' +
            '<span class="lec-anchor-unit">' + esc(a.unit) + "</span>" +
            '<span class="lec-anchor-thing">' + esc(a.thing) + "</span>" +
            '<span class="lec-anchor-note">' + esc(a.note) + "</span>" +
            "</div>"
          );
        })
        .join("");

      body.innerHTML =
        '<h3 class="lec-heading">' + esc(s1.heading) + "</h3>" +
        '<p class="lec-lead">' + ruby(s1.lead) + "</p>" +
        '<div class="lec-anchor-grid">' + anchorsHtml + "</div>" +
        '<div class="lec-prefix-strip">' + ruby(s1.prefixNote) + "</div>";

      if (nextBtn) { nextBtn.disabled = false; nextBtn.textContent = "つぎへ（しくみ図解） ＞"; }
    } else if (currentSlide === 1) {
      const s2 = activeLecture.slide2;
      const svgHtml = global.LectureData.buildLectureDiagramSvg(s2.diagramKey);
      body.innerHTML =
        '<h3 class="lec-heading">' + esc(s2.heading) + "</h3>" +
        '<p class="lec-lead">' + ruby(s2.lead) + "</p>" +
        svgHtml +
        '<p class="briefing-oneliner">' + ruby(s2.point) + "</p>";

      if (nextBtn) { nextBtn.disabled = false; nextBtn.textContent = "つぎへ（ひっかけ注意） ＞"; }
    } else if (currentSlide === 2) {
      const s3 = activeLecture.slide3;
      body.innerHTML =
        '<h3 class="lec-heading">' + esc(s3.heading) + "</h3>" +
        '<div class="lec-trap-box">' +
        '<div class="lec-trap-ng">' + esc(s3.ngExample) + "</div>" +
        '<div class="lec-trap-ok">' + esc(s3.okExample) + "</div>" +
        '<p class="lec-trap-why">' + ruby(s3.why) + "</p>" +
        "</div>" +
        '<p class="briefing-oneliner">ここを知っていればテストのひっかけに引っかからないよ！最後に2問だけ確認しよう。</p>';

      if (nextBtn) { nextBtn.disabled = false; nextBtn.textContent = "確認チェック（2問）へ ＞"; }
    } else {
      renderCheckSlide(body, nextBtn);
    }

    global.scrollTo(0, 0);
  }

  function renderCheckSlide(body, nextBtn) {
    const allOk = areAllChecksCorrect();
    const cardsHtml = (activeLecture.checks || [])
      .map(function (chk, qIdx) {
        const st = checkStates[qIdx];
        const cardCls = st.answered ? (st.correct ? " is-ok" : " is-ng") : "";
        const btnsHtml = chk.choices
          .map(function (ch, cIdx) {
            let bCls = "";
            if (st.answered && st.pickedIdx === cIdx) {
              bCls = cIdx === chk.answerIndex ? " is-correct" : " is-wrong";
            }
            return (
              '<button type="button" class="lec-choice-btn' + bCls + '" data-q-idx="' + qIdx + '" data-c-idx="' + cIdx + '">' +
              esc(ch) + "</button>"
            );
          })
          .join("");

        const fbText = st.answered ? (st.correct ? chk.feedbackOk : chk.feedbackNg) : "";
        return (
          '<div class="lec-check-card' + cardCls + '">' +
          '<p class="lec-check-q">' + esc(chk.q) + "</p>" +
          '<div class="lec-choice-row">' + btnsHtml + "</div>" +
          (fbText ? '<p class="lec-check-fb">' + esc(fbText) + "</p>" : "") +
          "</div>"
        );
      })
      .join("");

    const completeHtml = allOk
      ? '<div class="lec-complete-banner">' +
        '<strong style="color:#15803d;font-size:16px;">受講完了！この単元のしくみがバッチリ分かったね！</strong>' +
        '<span style="font-size:13px;color:#334155;">理解が新しいうちに、下のボタンからすぐ練習問題へ進もう。</span>' +
        "</div>"
      : '<p class="caption-note" style="margin:0;">2問とも正解すると「受講済」スタンプがつきます。</p>';

    body.innerHTML =
      '<h3 class="lec-heading">4. できた！確認チェック（2問）</h3>' +
      cardsHtml +
      completeHtml;

    body.onclick = function (ev) {
      const btn = ev.target.closest("button[data-q-idx]");
      if (!btn) return;
      const qIdx = Number(btn.getAttribute("data-q-idx"));
      const cIdx = Number(btn.getAttribute("data-c-idx"));
      const chk = activeLecture.checks[qIdx];
      if (!chk) return;

      const isCorrect = cIdx === chk.answerIndex;
      checkStates[qIdx] = { answered: true, correct: isCorrect, pickedIdx: cIdx };

      if (global.TroccoAudio) {
        if (isCorrect) global.TroccoAudio.playCorrect(qIdx + 1);
        else global.TroccoAudio.playWrong();
      }

      if (areAllChecksCorrect() && !lectureCompletedInRun) {
        lectureCompletedInRun = true;
        if (global.TroccoAudio) global.TroccoAudio.playUnlock();
        if (typeof lectureCallbacks.onComplete === "function") {
          lectureCallbacks.onComplete(activeLecture);
        }
      }

      renderCurrentSlide();
    };

    if (nextBtn) {
      if (allOk) {
        nextBtn.disabled = false;
        nextBtn.textContent = (activeLecture.nextAction && activeLecture.nextAction.label) || "初級トレーニングへ進む";
      } else {
        nextBtn.disabled = true;
        nextBtn.textContent = "2問とも正解して完了しよう";
      }
    }
  }

  global.UnitLecture = {
    renderHomeList: renderHomeList,
    openLecture: openLecture
  };
})(window);
