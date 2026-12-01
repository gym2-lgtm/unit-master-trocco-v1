/* ==========================================================================
   data/glossary.js
   トロッコアドベンチャー：単位マスター
   タップ式・単位ことば辞典（全20語）＆ 3段階ふりがな変換ヘルパー
   ※絵文字完全禁止
   ========================================================================== */

(function (global) {
  "use strict";

  const GLOSSARY_TERMS = [
    {
      id: "kilo",
      term: "キロ（k）",
      matchWords: ["キロ（k）", "キロ"],
      reading: "きろ",
      category: "接頭語（大きさの目印）",
      desc: "もとの単位の「1000倍」を表す目印です。長さでも重さでもかさでも、頭に k（キロ）がつくと必ず1000倍になります。",
      example: "1km ＝ 1000m、1kg ＝ 1000g、1kL ＝ 1000L です。"
    },
    {
      id: "milli",
      term: "ミリ（m）",
      matchWords: ["ミリ（m）", "ミリ"],
      reading: "みり",
      category: "接頭語（大きさの目印）",
      desc: "もとの単位を「1000分の1」に小さく分けた目印です。1000個あつまると、もとの1にもどります。",
      example: "1000mm ＝ 1m、1000mL ＝ 1L、1000mg ＝ 1g です。"
    },
    {
      id: "centi",
      term: "センチ（c）",
      matchWords: ["センチ（c）", "センチ"],
      reading: "せんち",
      category: "接頭語（大きさの目印）",
      desc: "もとの単位を「100分の1」に分けた目印です。100個あつまると、もとの1にもどります。",
      example: "100cm ＝ 1m です。1mの定規を100等分した1つぶんが1cmです。"
    },
    {
      id: "deci",
      term: "デシ（d）",
      matchWords: ["デシ（d）", "デシ"],
      reading: "でし",
      category: "接頭語（大きさの目印）",
      desc: "もとの単位を「10分の1」に分けた目印です。10個あつまると1になります。特に dL（デシリットル）は mL とまちがえやすいので要注意です。",
      example: "1L ＝ 10dL、1dL ＝ 100mL です。1dLは紙コップおよそ半分です。"
    },
    {
      id: "ton",
      term: "トン（t）",
      matchWords: ["トン（t）", "トン"],
      reading: "とん",
      category: "重さの単位",
      desc: "とても重いものをはかる単位で、1t ＝ 1000kg です。水ならちょうど 1m3（1辺1mの立方体）の重さが 1t になります。",
      example: "軽自動車1台がおよそ0.9〜1t、大人のゾウ1頭がおよそ4〜5tです。"
    },
    {
      id: "are",
      term: "アール（a）",
      matchWords: ["アール（a）", "アール"],
      reading: "あーる",
      category: "面積の単位",
      desc: "1辺が10mの正方形の面積（10m × 10m ＝ 100m2）を 1a とします。畑や校舎の広さによく使います。",
      example: "学校の教室（約64m2）より少し広い面積が 1a（100m2）です。"
    },
    {
      id: "hectare",
      term: "ヘクタール（ha）",
      matchWords: ["ヘクタール（ha）", "ヘクタール"],
      reading: "へくたーる",
      category: "面積の単位",
      desc: "「ヘクト（100倍）」＋「アール」という意味で、1ha ＝ 100a です。1辺が100mの正方形の面積（100m × 100m ＝ 10000m2）になります。",
      example: "小学校の校庭1つ分や、サッカーコートより少し広い広さがおよそ 1ha です。"
    },
    {
      id: "sq_km",
      term: "平方キロメートル",
      matchWords: ["平方キロメートル"],
      reading: "へいほうきろめーとる",
      category: "面積の単位",
      desc: "1辺が1km（1000m）の正方形の面積です。1000m × 1000m ＝ 1000000m2 となり、1km2 ＝ 100ha ＝ 10000a です。",
      example: "東京ディズニーランドとシーを合わせた広さがおよそ 1km2 です。"
    },
    {
      id: "sq_m",
      term: "平方メートル",
      matchWords: ["平方メートル"],
      reading: "へいほうめーとる",
      category: "面積の単位",
      desc: "1辺が1m（100cm）の正方形の面積です。100cm × 100cm なので、1m2 ＝ 10000cm2（0が4つ）になります。",
      example: "両手を大きく広げた正方形や、新聞紙を2まい広げたくらいの広さです。"
    },
    {
      id: "cubic_cm",
      term: "立方センチメートル",
      matchWords: ["立方センチメートル"],
      reading: "りっぽうせんちめーとる",
      category: "体積の単位",
      desc: "1辺が1cmの小さなサイコロ1個分の体積です。水のかさの 1mL とまったく同じ大きさ（1cm3 ＝ 1mL）です。",
      example: "角砂糖や小さなサイコロ1個がおよそ 1cm3（＝1mL）です。"
    },
    {
      id: "cubic_m",
      term: "立方メートル",
      matchWords: ["立方メートル"],
      reading: "りっぽうめーとる",
      category: "体積の単位",
      desc: "1辺が1m（100cm）の大きな立方体の体積です。100 × 100 × 100 ＝ 1000000cm3（0が6つ）で、水はちょうど 1000L（1kL）入ります。",
      example: "1Lの牛乳パックがちょうど1000本入る大きさです。"
    },
    {
      id: "capacity",
      term: "容積",
      matchWords: ["容積"],
      reading: "ようせき",
      category: "体積とかさ",
      desc: "水そうやコップなどの入れ物の中に、いっぱいに水などを入れたときの体積のことです。入れ物の「内のり（内側の長さ）」を使って計算します。",
      example: "10cm × 10cm × 10cm ＝ 1000cm3 の入れ物の容積はちょうど 1L です。"
    },
    {
      id: "compound_unit",
      term: "複名数",
      matchWords: ["複名数"],
      reading: "ふくめいすう",
      category: "単位の表し方",
      desc: "「1m 5cm」や「2時間 30分」のように、2種類以上の単位を組み合わせて表した数のことです。計算するときは1つの単位にそろえます。",
      example: "1m 5cm は 105cm（15cmではないので十の位の0に注意！）になります。"
    },
    {
      id: "sexagesimal",
      term: "60進法",
      matchWords: ["60進法"],
      reading: "ろくじっしんほう",
      category: "時間のルール",
      desc: "ふつうの数は10でくり上がりますが、時間の「秒・分・時間」は60あつまると次の単位へくり上がるしくみです。",
      example: "1時間＝60分、1分＝60秒。だから 1.5時間 は1時間50分ではなく1時間30分です。"
    },
    {
      id: "decimal_time",
      term: "小数の時間",
      matchWords: ["小数の時間"],
      reading: "しょうすうのじかん",
      category: "時間のルール",
      desc: "時間を小数で表すときは、小数部分に60をかけると「分」になります。逆に「分」を60でわると小数の「時間」になります。",
      example: "0.25時間 ＝ 15分、0.5時間 ＝ 30分、0.75時間 ＝ 45分、0.1時間 ＝ 6分です。"
    },
    {
      id: "speed",
      term: "速さの単位変換",
      matchWords: ["速さの単位変換", "時速", "分速", "秒速"],
      reading: "はやさのたんいへんかん",
      category: "速さ・割合",
      desc: "1時間は3600秒、1kmは1000mなので、時速（km/時）を3.6でわると秒速（m/秒）になり、秒速に3.6をかけると時速になります。",
      example: "時速36km ＝ 秒速10m、時速54km ＝ 秒速15m、時速72km ＝ 秒速20m です。"
    },
    {
      id: "unit_quantity",
      term: "単位量あたりの大きさ",
      matchWords: ["単位量あたりの大きさ", "単位量"],
      reading: "たんいりょうあたりのおおきさ",
      category: "速さ・割合",
      desc: "「1m2あたり」「1Lあたり」「1人あたり」のように、基準となる1あたりで比べられるようにした数のことです。",
      example: "1m2あたり400gとれる畑なら、3a（300m2）では 400g × 300 ＝ 120kg とれます。"
    },
    {
      id: "pop_density",
      term: "人口密度",
      matchWords: ["人口密度"],
      reading: "じんこうみつど",
      category: "速さ・割合",
      desc: "面積 1km2 あたりに何人の人が住んでいるかを表す数です。「人口 ÷ 面積（km2）」で求めます。",
      example: "面積 2km2 の町に 6000人 住んでいれば、人口密度は 3000人/km2 です。"
    },
    {
      id: "map_scale",
      term: "縮尺",
      matchWords: ["縮尺"],
      reading: "しゅくしゃく",
      category: "地図と単位",
      desc: "実際の長さをどれくらい縮めて地図に描いたかを表す割合です。長さは縮尺の分母を1回かけ、面積はたて・よこ2回かけます。",
      example: "縮尺 1/25000 の地図では、地図上の 4cm は 4 × 25000 ＝ 100000cm ＝ 1km です。"
    },
    {
      id: "decimal_shift",
      term: "小数点の移動",
      matchWords: ["小数点の移動", "小数点"],
      reading: "しょうすうてんのいどう",
      category: "計算のコツ",
      desc: "10倍・100倍・1000倍すると小数点は「右」へ1・2・3ケタ動き、1/10・1/100・1/1000にすると「左」へ1・2・3ケタ動きます。",
      example: "2.5 × 1000 は小数点を右へ3ケタ動かし、空いた2マスに0を入れて 2500 にします。"
    }
  ];

  /* 自動ルビ辞書（hard: 低学年＋高学年で表示 / easy: 低学年「すべてルビ」のみ表示） */
  const AUTO_RUBY_DICT = [
    { word: "平方キロメートル", rt: "へいほうきろめーとる", level: "hard" },
    { word: "立方センチメートル", rt: "りっぽうせんちめーとる", level: "hard" },
    { word: "平方メートル", rt: "へいほうめーとる", level: "hard" },
    { word: "立方メートル", rt: "りっぽうめーとる", level: "hard" },
    { word: "単位量", rt: "たんいりょう", level: "hard" },
    { word: "人口密度", rt: "じんこうみつど", level: "hard" },
    { word: "複名数", rt: "ふくめいすう", level: "hard" },
    { word: "60進法", rt: "ろくじっしんほう", level: "hard" },
    { word: "接頭語", rt: "せっとうご", level: "hard" },
    { word: "縮尺", rt: "しゅくしゃく", level: "hard" },
    { word: "容積", rt: "ようせき", level: "hard" },
    { word: "底面積", rt: "ていめんせき", level: "hard" },
    { word: "体積", rt: "たいせき", level: "easy" },
    { word: "面積", rt: "めんせき", level: "easy" },
    { word: "変換", rt: "へんかん", level: "hard" },
    { word: "換算", rt: "かんさん", level: "hard" },
    { word: "単位", rt: "たんい", level: "easy" },
    { word: "小数点", rt: "しょうすうてん", level: "easy" },
    { word: "小数", rt: "しょうすう", level: "easy" },
    { word: "分数", rt: "ぶんすう", level: "easy" },
    { word: "整数", rt: "せいすう", level: "easy" },
    { word: "正方形", rt: "せいほうけい", level: "easy" },
    { word: "長方形", rt: "ちょうほうけい", level: "easy" },
    { word: "立方体", rt: "りっぽうたい", level: "hard" },
    { word: "直方体", rt: "ちょくほうたい", level: "hard" },
    { word: "距離", rt: "きょり", level: "hard" },
    { word: "時速", rt: "じそく", level: "easy" },
    { word: "分速", rt: "ぶんそく", level: "easy" },
    { word: "秒速", rt: "びょうそく", level: "easy" },
    { word: "移動", rt: "いどう", level: "hard" },
    { word: "基準", rt: "きじゅん", level: "hard" },
    { word: "牛乳", rt: "ぎゅうにゅう", level: "easy" },
    { word: "校庭", rt: "こうてい", level: "easy" },
    { word: "教室", rt: "きょうしつ", level: "easy" },
    { word: "割合", rt: "わりあい", level: "easy" },
    { word: "約数", rt: "やくすう", level: "hard" },
    { word: "倍数", rt: "ばいすう", level: "easy" },
    { word: "逆算", rt: "ぎゃくさん", level: "hard" },
    { word: "障害物", rt: "しょうがいぶつ", level: "hard" },
    { word: "撤去", rt: "てっきょ", level: "hard" }
  ].sort(function (a, b) {
    return b.word.length - a.word.length;
  });

  /* 辞典マッチング用テーブル（長い語を優先） */
  const GLOSSARY_MATCH_LIST = [];
  GLOSSARY_TERMS.forEach(function (entry) {
    const words = Array.isArray(entry.matchWords) ? entry.matchWords : [entry.term];
    words.forEach(function (w) {
      GLOSSARY_MATCH_LIST.push({ word: w, id: entry.id });
    });
  });
  GLOSSARY_MATCH_LIST.sort(function (a, b) {
    return b.word.length - a.word.length;
  });

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function applyAutoRuby(plainText) {
    const s = String(plainText == null ? "" : plainText);
    if (!s) return "";
    let out = "";
    let i = 0;
    while (i < s.length) {
      let hit = null;
      for (let k = 0; k < AUTO_RUBY_DICT.length; k++) {
        const item = AUTO_RUBY_DICT[k];
        if (s.startsWith(item.word, i)) {
          hit = item;
          break;
        }
      }
      if (hit) {
        const cls = hit.level === "hard" ? "rb-hard" : "rb-easy";
        out += '<ruby class="' + cls + '">' + escapeHtml(hit.word) + "<rt>" + escapeHtml(hit.rt) + "</rt></ruby>";
        i += hit.word.length;
      } else {
        out += escapeHtml(s.charAt(i));
        i += 1;
      }
    }
    return out;
  }

  function renderRuby(text) {
    return applyAutoRuby(text);
  }

  /* 解説文にルビ＋タップ式辞典リンクを同時適用（HTMLタグ破損なし） */
  function renderRichText(text) {
    const s = String(text == null ? "" : text);
    if (!s) return "";
    let out = "";
    let buf = "";
    let i = 0;

    function flushBuf() {
      if (buf) {
        out += applyAutoRuby(buf);
        buf = "";
      }
    }

    while (i < s.length) {
      let found = null;
      for (let m = 0; m < GLOSSARY_MATCH_LIST.length; m++) {
        const candidate = GLOSSARY_MATCH_LIST[m];
        if (s.startsWith(candidate.word, i)) {
          found = candidate;
          break;
        }
      }
      if (found) {
        flushBuf();
        out +=
          '<button type="button" class="glossary-term" data-glossary-id="' +
          escapeHtml(found.id) +
          '">' +
          applyAutoRuby(found.word) +
          "</button>";
        i += found.word.length;
      } else {
        buf += s.charAt(i);
        i += 1;
      }
    }
    flushBuf();
    return out;
  }

  function getAllTerms() {
    return GLOSSARY_TERMS.slice();
  }

  function getTermById(id) {
    return (
      GLOSSARY_TERMS.find(function (t) {
        return t.id === id;
      }) || null
    );
  }

  global.GlossaryHelper = {
    GLOSSARY_TERMS: GLOSSARY_TERMS,
    escapeHtml: escapeHtml,
    getAllTerms: getAllTerms,
    getTermById: getTermById,
    renderRuby: renderRuby,
    renderRichText: renderRichText
  };
})(window);
