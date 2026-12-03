/* ==========================================================================
   data/lectures.js
   トロッコアドベンチャー：単位マスター（v9）
   ステップ0：はじめての単位（全7講・4枚スライド授業データ＆専用図解SVG）
   - 身近な量感アンカー → しくみ図解 → ひっかけ注意報 → 確認チェック2問
   ========================================================================== */

(function (global) {
  "use strict";

  const LECTURES = [
    {
      id: "lec_length",
      num: 1,
      title: "第1講：長さの単位（mm・cm・m・km）",
      shortTitle: "長さ",
      domain: "length",
      gradeLabel: "小2〜3目安",
      minGrade: 2,
      summary: "1円玉から徒歩15分まで。10・100・1000の階段をつかもう",
      nextAction: { type: "stepup", tierId: "basic", stepNum: 2, label: "初級 Step 2（1次元）へ進む" },
      slide1: {
        heading: "1. 身の回りの大きさでイメージしよう",
        lead: "長さの単位は、まず「身近なモノ」とセットで覚えると忘れにくくなります。",
        anchors: [
          { unit: "1 mm", thing: "1円玉のあつさ", note: "ものさしの1番小さい1目盛り" },
          { unit: "1 cm", thing: "小指のツメのはば", note: "1mmが10個あつまった長さ" },
          { unit: "1 m", thing: "両手をひろげた長さ", note: "1cmが100個（100cm）" },
          { unit: "1 km", thing: "歩いて約15分", note: "1mが1000個（1000m）" }
        ],
        prefixNote: "合言葉：単位の前の「k（キロ）」＝1000倍、「c（センチ）」＝100分の1、「m（ミリ）」＝1000分の1。この約束は重さやかさでも同じ！"
      },
      slide2: {
        heading: "2. なぜその数になる？（長さの10倍定規）",
        lead: "右に1マス進むごとに「×10」、左に1マス戻るごとに「÷10」になります。空き丸（○）も1マスとして数えるのがコツです。",
        diagramKey: "length",
        point: "km→m は3マス（×1000）、m→cm は2マス（×100）、cm→mm は1マス（×10）。"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 2 m ＝ 2000 cm",
        okExample: "○ 2 m ＝ 200 cm（0は2つ！）",
        why: "km→m の「×1000（0が3つ）」と混ざって、m→cm も0を3つつけがちです。m の次は 100cm（c＝100分の1）なので、0は2つだけ！"
      },
      checks: [
        {
          q: "チェック①：1 m は 何 cm？",
          choices: ["100 cm", "1000 cm"],
          answerIndex: 0,
          feedbackOk: "正解！ 1m ＝ 100cm（右へ2マス）だね。",
          feedbackNg: "おしい！ 1000倍になるのは「k（キロ）」のとき。1m ＝ 100cm だよ。"
        },
        {
          q: "チェック②：3 km は 何 m？",
          choices: ["300 m", "3000 m"],
          answerIndex: 1,
          feedbackOk: "大正解！ k（キロ）＝1000倍だから、3km ＝ 3000m だね。",
          feedbackNg: "おしい！ k（キロ）は1000倍の印。3 × 1000 ＝ 3000m だよ。"
        }
      ]
    },
    {
      id: "lec_weight",
      num: 2,
      title: "第2講：重さの単位（mg・g・kg・t）",
      shortTitle: "重さ",
      domain: "weight",
      gradeLabel: "小3目安",
      minGrade: 3,
      summary: "重さはぜんぶ「×1000（3マス）」の超きれいな階段！",
      nextAction: { type: "stepup", tierId: "basic", stepNum: 2, label: "初級 Step 2（1次元）へ進む" },
      slide1: {
        heading: "1. 身の回りの重さでイメージしよう",
        lead: "重さの単位は「1円玉」「牛乳パック」「車」の3つを基準にすると一気にわかります。",
        anchors: [
          { unit: "1 g", thing: "1円玉 1枚", note: "重さのきほん（とても軽い）" },
          { unit: "1 kg", thing: "1Lの牛乳パック 1本", note: "1円玉が1000枚（1000g）" },
          { unit: "1 t", thing: "軽自動車 1台ぶん", note: "1kgが1000個（1000kg）" }
        ],
        prefixNote: "合言葉：重さの階段はぜんぶ「×1000（0が3つずつ）」！ 途中に×100が混ざらないので一番おぼえやすい分野です。"
      },
      slide2: {
        heading: "2. ぜんぶ3マスずつ！（重さの1000倍階段）",
        lead: "t → kg → g → mg は、どのとなり同士もぴったり3マス（×1000 ／ ÷1000）ずつ離れています。",
        diagramKey: "weight",
        point: "大きい単位→小さい単位は右へ3ケタ（×1000）、逆は左へ3ケタ（÷1000）。"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 1 kg 50 g ＝ 150 g",
        okExample: "○ 1 kg 50 g ＝ 1050 g",
        why: "1kg＝1000g なので、百の位が空いて「0」が入ります。そのまま数字をつなげて「150」にせず、1000＋50＝1050g とたし算しよう！"
      },
      checks: [
        {
          q: "チェック①：2 t（トン）は 何 kg？",
          choices: ["200 kg", "2000 kg"],
          answerIndex: 1,
          feedbackOk: "正解！ 1t ＝ 1000kg だから 2t ＝ 2000kg だね。",
          feedbackNg: "おしい！ 重さはぜんぶ×1000だよ。2 × 1000 ＝ 2000kg！"
        },
        {
          q: "チェック②：1 kg 50 g は ぜんぶで 何 g？",
          choices: ["1050 g", "150 g"],
          answerIndex: 0,
          feedbackOk: "すばらしい！ 1000g ＋ 50g ＝ 1050g、ひっかけクリア！",
          feedbackNg: "ひっかけ注意！ 1kg は 1000g だから、1000 ＋ 50 ＝ 1050g だよ。"
        }
      ]
    },
    {
      id: "lec_volume",
      num: 3,
      title: "第3講：かさ・容積の単位（mL・dL・L・kL）",
      shortTitle: "かさ・容積",
      domain: "volume",
      gradeLabel: "小2〜3目安",
      minGrade: 2,
      summary: "L・dL・mLの位置関係！空き丸1つに気づけばもう迷わない",
      nextAction: { type: "stepup", tierId: "basic", stepNum: 2, label: "初級 Step 2（1次元）へ進む" },
      slide1: {
        heading: "1. 飲みもので「かさ」をイメージしよう",
        lead: "水やジュースの量を表す単位です。とくに「1Lの牛乳パック」と「1dLのコップ」を思い浮かべよう。",
        anchors: [
          { unit: "1 mL", thing: "目薬の数てき", note: "1番小さいかさ（1cm³と同じ）" },
          { unit: "1 dL", thing: "小さなコップ半分", note: "100mL（1Lを10等分した1つ）" },
          { unit: "1 L", thing: "牛乳パック 1本", note: "10dL ＝ 1000mL" },
          { unit: "1 kL", thing: "大きな貯水タンク", note: "牛乳パック1000本（1000L）" }
        ],
        prefixNote: "合言葉：d（デシ）＝10分の1、m（ミリ）＝1000分の1。だから 1L＝10dL＝1000mL になります。"
      },
      slide2: {
        heading: "2. dL と mL のあいだに空き丸が1つ！",
        lead: "L のすぐ右が dL（1マス＝×10）。そこから mL までは「空き丸1つ」をはさんで2マス（×100）あります。",
        diagramKey: "volume",
        point: "1L ＝ 10dL（1マス）、1dL ＝ 100mL（2マス）、1L ＝ 1000mL（3マス）。"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 3 dL ＝ 30 mL",
        okExample: "○ 3 dL ＝ 300 mL（1dL＝100mL！）",
        why: "1L＝10dL に引っ張られて「1dL＝10mL」と勘違いしがちです。1L＝1000mL を10等分するのが 1dL だから、1dL＝100mL（0が2つ）だよ。"
      },
      checks: [
        {
          q: "チェック①：1 dL は 何 mL？",
          choices: ["10 mL", "100 mL"],
          answerIndex: 1,
          feedbackOk: "正解！ 1dL ＝ 100mL。ここが分かればかさは完璧！",
          feedbackNg: "ひっかけ注意！ dL と mL の間は2マス（×100）だから 100mL だよ。"
        },
        {
          q: "チェック②：2 L は 何 mL？",
          choices: ["2000 mL", "200 mL"],
          answerIndex: 0,
          feedbackOk: "正解！ 1L ＝ 1000mL だから、2L ＝ 2000mL だね。",
          feedbackNg: "おしい！ 1L ＝ 1000mL（3マス）だから 2 × 1000 ＝ 2000mL だよ。"
        }
      ]
    },
    {
      id: "lec_time",
      num: 4,
      title: "第4講：時間の単位（秒・分・時間・日）",
      shortTitle: "時間",
      domain: "time",
      gradeLabel: "小2〜5目安",
      minGrade: 2,
      summary: "時間だけは「100」じゃなく「60進法」！時計の絵で一発理解",
      nextAction: { type: "balance_test", domain: "time", count: 10, difficulty: "basic", label: "時間集中テスト（10問）へ進む" },
      slide1: {
        heading: "1. 時間は「60」と「24」でくり上がる",
        lead: "長さや重さは10倍ずつですが、時間だけは時計の針と同じ「60進法」を使います。",
        anchors: [
          { unit: "1 分", thing: "60 秒", note: "秒針が1周すると1分" },
          { unit: "1 時間", thing: "60 分", note: "長い針が1周すると1時間" },
          { unit: "1 日", thing: "24 時間", note: "短い針が2周すると1日" }
        ],
        prefixNote: "合言葉：大きい単位（時間）→小さい単位（分）は「×60」、逆は「÷60」。小数の時間もそのまま ×60 で分になるよ！"
      },
      slide2: {
        heading: "2. 小数の時間は「時計のピザ切り」で覚える",
        lead: "時計1周＝60分を半分・4等分すると、テストでよく出る小数の時間がすぐ言えるようになります。",
        diagramKey: "time",
        point: "0.5時間＝30分（半分）、0.25時間＝15分（1/4）、0.75時間＝45分（3/4）、0.1時間＝6分。"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 1.5 時間 ＝ 1 時間 50 分",
        okExample: "○ 1.5 時間 ＝ 1 時間 30 分",
        why: "0.5 は「半分」という意味。1時間（60分）の半分は 50分 ではなく 30分（0.5 × 60 ＝ 30分）だよ！"
      },
      checks: [
        {
          q: "チェック①：0.5 時間は 何分？",
          choices: ["30 分", "50 分"],
          answerIndex: 0,
          feedbackOk: "正解！ 60分の半分だから 30分（0.5×60＝30）だね。",
          feedbackNg: "ひっかけ注意！ 時間は60分が1周。半分は 30分 だよ。"
        },
        {
          q: "チェック②：2 分 15 秒 は ぜんぶで 何秒？",
          choices: ["215 秒", "135 秒"],
          answerIndex: 1,
          feedbackOk: "大正解！ 2分＝120秒、120＋15＝135秒 だね。",
          feedbackNg: "おしい！ 1分＝60秒だから、2分＝120秒。120＋15＝135秒だよ。"
        }
      ]
    },
    {
      id: "lec_area",
      num: 5,
      title: "第5講：面積の単位（cm²・m²・a・ha・km²）",
      shortTitle: "面積（平米）",
      domain: "area",
      gradeLabel: "小4目安",
      minGrade: 4,
      summary: "右上の「²」＝0が2セット！1辺10倍で面積100倍の正方形階段",
      nextAction: { type: "stepup", tierId: "basic", stepNum: 3, label: "初級 Step 3（面積・図解つき）へ進む" },
      slide1: {
        heading: "1. 正方形の広さでイメージしよう",
        lead: "面積は「たて×よこ」。1辺の長さが10倍になるごとに、新しい単位（m²・a・ha・km²）が登場します。",
        anchors: [
          { unit: "1 cm²", thing: "1cm四方の正方形", note: "小指のツメくらいの広さ" },
          { unit: "1 m²", thing: "1m四方の正方形", note: "新聞紙を2まい広げたくらい" },
          { unit: "1 a（アール）", thing: "10m四方の正方形", note: "学校の教室より少し広い" },
          { unit: "1 ha（ヘクタール）", thing: "100m四方の正方形", note: "学校の校庭くらいの広さ" }
        ],
        prefixNote: "合言葉：右上の小さな「²」は「たてとよこで2回かける」印！ だから長さの0も2セット分になります。"
      },
      slide2: {
        heading: "2. 1辺の長さつき正方形階段（0が2つずつ増える）",
        lead: "1m＝100cm（0が2つ）を2回かけるから 1m²＝10000cm²（0が4つ）。土地の面積は1辺が10倍になるごとに 10×10＝100倍（0が2つ増える）になります。",
        diagramKey: "area",
        point: "1m²＝10000cm²（0が4つ）、1a＝100m²、1ha＝100a＝10000m²、1km²＝100ha。"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 1 m² ＝ 100 cm²",
        okExample: "○ 1 m² ＝ 10000 cm²（0は4つ！）",
        why: "1m＝100cm のイメージのまま 100 と書いてしまいがち。正方形は「100cm × 100cm」と2回かけるから、0は 2個＋2個＝4個になるよ！"
      },
      checks: [
        {
          q: "チェック①：1 m²（100cm × 100cm）は 何 cm²？",
          choices: ["100 cm²", "10000 cm²"],
          answerIndex: 1,
          feedbackOk: "完璧！ 100×100 で 0が4つ＝10000cm² だね！",
          feedbackNg: "おしい！ たて100cm × よこ100cm だから 0が4つ（10000cm²）だよ。"
        },
        {
          q: "チェック②：1 ha（100m × 100m）は 何 a？",
          choices: ["100 a", "10 a"],
          answerIndex: 0,
          feedbackOk: "大正解！ 1a（10m四方）の1辺を10倍すると、面積は10×10＝100倍になるね。",
          feedbackNg: "おしい！ 面積の階段（m²→a→ha→km²）はぜんぶ「×100」ずつだよ。"
        }
      ]
    },
    {
      id: "lec_cubic",
      num: 6,
      title: "第6講：体積と容積の合体（cm³・m³ と L・mL）",
      shortTitle: "体積と容積",
      domain: "cubic_speed",
      gradeLabel: "小5目安",
      minGrade: 5,
      summary: "サイコロ・牛乳パック・水槽の3兄弟で立体と水をつなごう",
      nextAction: { type: "stepup", tierId: "basic", stepNum: 4, label: "初級 Step 4（体積・図解つき）へ進む" },
      slide1: {
        heading: "1. 立体（³）と水のかさ（L・mL）の3兄弟",
        lead: "体積は「たて×よこ×高さ」の3回かけ算。水のかさとピッタリ重なる3つの箱だけ覚えればOKです。",
        anchors: [
          { unit: "1 cm³ ＝ 1 mL", thing: "1cm四方のサイコロ", note: "数字そのまま同じ大きさ！" },
          { unit: "1000 cm³ ＝ 1 L", thing: "10cm四方の箱", note: "牛乳パック1本と同じ" },
          { unit: "1 m³ ＝ 1000 L", thing: "1m四方の巨大水槽", note: "1kLとも同じ（100万cm³）" }
        ],
        prefixNote: "合言葉：右上の「³」は「3回かける」印！ 1辺が10倍になると、体積は 10×10×10＝1000倍（0が3つ増える）になります。"
      },
      slide2: {
        heading: "2. サイコロ・牛乳パック・水槽の3兄弟図",
        lead: "1cm四方 → 10cm四方 → 1m（100cm）四方と1辺が10倍になるごとに、箱の大きさは1000倍（0が3つずつ）になります。",
        diagramKey: "cubic",
        point: "まずは「1cm³＝1mL」と「1L＝1000cm³」の2つを確実に言えるようにしよう！"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 1 m³ ＝ 1000 cm³",
        okExample: "○ 1 m³ ＝ 1000000 cm³（0が6つ！）",
        why: "1m＝100cm を「たて・よこ・高さ」で3回かける（100×100×100）から、0は 2個×3回＝6個になります。1000cm³ は 1L（10cm四方）の大きさだよ！"
      },
      checks: [
        {
          q: "チェック①：250 mL の水は、体積だと 何 cm³？",
          choices: ["250 cm³", "2500 cm³"],
          answerIndex: 0,
          feedbackOk: "正解！ 1mL ＝ 1cm³ だから、数字は変えずにそのまま 250cm³ だね。",
          feedbackNg: "おしい！ 1mL ＝ 1cm³（サイコロ1個）なので、数字はそのままだよ。"
        },
        {
          q: "チェック②：2 L の牛乳パック2本ぶんは 何 cm³？",
          choices: ["200 cm³", "2000 cm³"],
          answerIndex: 1,
          feedbackOk: "大正解！ 1L ＝ 1000cm³ だから、2L ＝ 2000cm³ だね！",
          feedbackNg: "おしい！ 1L ＝ 1000cm³（10×10×10）だから、2L ＝ 2000cm³ だよ。"
        }
      ]
    },
    {
      id: "lec_speed_scale",
      num: 7,
      title: "第7講：速さと縮尺（時速・分速・秒速／地図）",
      shortTitle: "速さ・縮尺",
      domain: "cubic_speed",
      gradeLabel: "小5〜6目安",
      minGrade: 5,
      summary: "速さの変換（÷3.6の理由）と、地図の0を5つ数えるコツ",
      nextAction: { type: "balance_test", domain: "cubic_speed", count: 10, difficulty: "advanced", label: "体積・速さ集中テストへ進む" },
      slide1: {
        heading: "1. 速さと地図の「きほんの約束」",
        lead: "速さは「きょり」と「時間」の2つを同時に変換します。縮尺は「1km＝100000cm（0が5つ）」が合言葉です。",
        anchors: [
          { unit: "時速 36 km", thing: "秒速 10 m と同じ", note: "1時間で36000m ÷ 3600秒 ＝ 10m" },
          { unit: "分速 60 m", thing: "秒速 1 m と同じ", note: "1分＝60秒だから ÷60" },
          { unit: "1 km", thing: "100000 cm（0が5つ）", note: "地図（cm）と実際（km）の変換に必須" }
        ],
        prefixNote: "合言葉：時速(km/時)→秒速(m/秒)は「÷3.6」、逆は「×3.6」。1時間＝3600秒 と 1km＝1000m の組み合わせから生まれた魔法の数字です。"
      },
      slide2: {
        heading: "2. 速さの2段変換 ＆ 縮尺の拡大図",
        lead: "公式を忘れても「きょりをmに直す（×1000）」→「時間で割る（÷60）」と2段階に分ければ必ず解けます。",
        diagramKey: "speed_scale",
        point: "時速→分速は「×1000÷60」、分速→秒速は「÷60」。縮尺1/10000なら地図1cm＝実際100m！"
      },
      slide3: {
        heading: "3. よくあるひっかけ注意報",
        ngExample: "× 地図の1cm×1cm（縮尺1/1000）→ 実際の面積は1000倍",
        okExample: "○ たて1000倍 × よこ1000倍 ＝ 100万倍！",
        why: "地図の面積を求めるときは、いきなり面積を縮尺倍せず、必ず「たて・よこの長さを先に実際のmに直してから」かけ算しよう！"
      },
      checks: [
        {
          q: "チェック①：分速 600 m は、秒速 何 m？",
          choices: ["秒速 10 m", "秒速 100 m"],
          answerIndex: 0,
          feedbackOk: "正解！ 1分＝60秒だから、600 ÷ 60 ＝ 秒速10m だね。",
          feedbackNg: "おしい！ 1分は60秒なので、600 ÷ 60 ＝ 10（秒速10m）だよ。"
        },
        {
          q: "チェック②：縮尺 1/10000 の地図で 1 cm は、実際 何 m？",
          choices: ["10 m", "100 m"],
          answerIndex: 1,
          feedbackOk: "大正解！ 1cm × 10000 ＝ 10000cm ＝ 100m だね！",
          feedbackNg: "おしい！ 10000cm を m に直すと ÷100 で 100m だよ。"
        }
      ]
    }
  ];

  /* ----------------------------------------------------------------------
     スマホ幅360pxに完全フィットする各講専用図解SVGビルダー
     ---------------------------------------------------------------------- */
  function buildLectureDiagramSvg(key) {
    /* 面積・体積は UnitExplainer 内の王道SVGをそのまま流用（図を統一して記憶定着） */
    if (key === "area" && global.UnitExplainer && global.UnitExplainer.renderStepUpAlwaysHintHtml) {
      return global.UnitExplainer.renderStepUpAlwaysHintHtml(3);
    }
    if (key === "cubic" && global.UnitExplainer && global.UnitExplainer.renderStepUpAlwaysHintHtml) {
      return global.UnitExplainer.renderStepUpAlwaysHintHtml(4);
    }

    if (key === "length") {
      return (
        '<div class="concept-svg-wrap">' +
        '<svg class="concept-svg" viewBox="0 0 360 148" role="img" aria-label="長さの10倍定規">' +
        '<rect x="1" y="1" width="358" height="146" rx="10" fill="#f0f9ff" stroke="#0284c7" stroke-width="2" />' +
        '<text x="12" y="21" font-size="12" font-weight="bold" fill="#0c4a6e">長さの10倍定規（右へ1マス＝×10 ／ 左へ1マス＝÷10）</text>' +
        '<line x1="30" y1="74" x2="330" y2="74" stroke="#94a3b8" stroke-width="4" />' +
        /* 7ドット: km, ○, ○, m, ○, cm, mm */
        '<circle cx="30" cy="74" r="16" fill="#0284c7" /><text x="30" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">km</text>' +
        '<circle cx="80" cy="74" r="8" fill="#fff" stroke="#0284c7" stroke-width="2" />' +
        '<circle cx="130" cy="74" r="8" fill="#fff" stroke="#0284c7" stroke-width="2" />' +
        '<circle cx="180" cy="74" r="16" fill="#fde047" stroke="#0284c7" stroke-width="2.5" /><text x="180" y="78" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">m</text>' +
        '<circle cx="230" cy="74" r="8" fill="#fff" stroke="#0284c7" stroke-width="2" />' +
        '<circle cx="280" cy="74" r="16" fill="#fff" stroke="#0284c7" stroke-width="2.5" /><text x="280" y="78" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">cm</text>' +
        '<circle cx="330" cy="74" r="16" fill="#fff" stroke="#0284c7" stroke-width="2.5" /><text x="330" y="78" text-anchor="middle" font-size="11" font-weight="bold" fill="#0f172a">mm</text>' +
        /* 上部ジャンプ説明 */
        '<path d="M 38 54 Q 105 30 172 54" fill="none" stroke="#dc2626" stroke-width="2" />' +
        '<text x="105" y="42" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">3マス（×1000）</text>' +
        '<path d="M 188 54 Q 230 34 272 54" fill="none" stroke="#ea580c" stroke-width="2" />' +
        '<text x="230" y="42" text-anchor="middle" font-size="11" font-weight="bold" fill="#ea580c">2マス（×100）</text>' +
        '<text x="305" y="48" text-anchor="middle" font-size="10" font-weight="bold" fill="#0284c7">×10</text>' +
        '<text x="12" y="126" font-size="11" font-weight="bold" fill="#334155">1km＝1000m ／ 1m＝100cm ／ 1cm＝10mm（空き丸も数えよう）</text>' +
        "</svg></div>"
      );
    }

    if (key === "weight") {
      return (
        '<div class="concept-svg-wrap">' +
        '<svg class="concept-svg" viewBox="0 0 360 152" role="img" aria-label="重さの1000倍階段">' +
        '<rect x="1" y="1" width="358" height="150" rx="10" fill="#f0fdfa" stroke="#0d9488" stroke-width="2" />' +
        '<text x="12" y="21" font-size="12" font-weight="bold" fill="#115e59">重さの階段はぜんぶ「×1000（3マス）」ずつ！</text>' +
        '<rect x="16" y="44" width="66" height="52" rx="8" fill="#0d9488" />' +
        '<text x="49" y="68" text-anchor="middle" font-size="16" font-weight="bold" fill="#fff">1 t</text>' +
        '<text x="49" y="86" text-anchor="middle" font-size="10" fill="#ccfbf1">軽自動車</text>' +
        '<text x="102" y="66" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">×1000</text>' +
        '<text x="102" y="82" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">→</text>' +
        '<rect x="122" y="44" width="68" height="52" rx="8" fill="#14b8a6" />' +
        '<text x="156" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#fff">1 kg</text>' +
        '<text x="156" y="86" text-anchor="middle" font-size="10" fill="#f0fdfa">牛乳1L</text>' +
        '<text x="210" y="66" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">×1000</text>' +
        '<text x="210" y="82" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">→</text>' +
        '<rect x="230" y="44" width="56" height="52" rx="8" fill="#fde047" stroke="#0d9488" stroke-width="2" />' +
        '<text x="258" y="68" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">1 g</text>' +
        '<text x="258" y="86" text-anchor="middle" font-size="10" fill="#334155">1円玉</text>' +
        '<text x="300" y="72" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#dc2626">×1000</text>' +
        '<rect x="314" y="52" width="36" height="36" rx="6" fill="#fff" stroke="#0d9488" stroke-width="2" />' +
        '<text x="332" y="75" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">mg</text>' +
        '<text x="12" y="128" font-size="11" font-weight="bold" fill="#115e59">右へ行くと「×1000（0が3つ増える）」／ 左へ戻ると「÷1000」</text>' +
        "</svg></div>"
      );
    }

    if (key === "volume") {
      return (
        '<div class="concept-svg-wrap">' +
        '<svg class="concept-svg" viewBox="0 0 360 156" role="img" aria-label="かさの10倍定規">' +
        '<rect x="1" y="1" width="358" height="154" rx="10" fill="#fdf2f8" stroke="#db2777" stroke-width="2" />' +
        '<text x="12" y="21" font-size="12" font-weight="bold" fill="#9d174d">かさの10倍定規（dLとmLのあいだの空き丸に注目！）</text>' +
        '<line x1="30" y1="80" x2="330" y2="80" stroke="#f9a8d4" stroke-width="4" />' +
        '<circle cx="30" cy="80" r="16" fill="#db2777" /><text x="30" y="84" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">kL</text>' +
        '<circle cx="80" cy="80" r="8" fill="#fff" stroke="#db2777" stroke-width="2" />' +
        '<circle cx="130" cy="80" r="8" fill="#fff" stroke="#db2777" stroke-width="2" />' +
        '<circle cx="180" cy="80" r="16" fill="#fde047" stroke="#db2777" stroke-width="2.5" /><text x="180" y="85" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a">L</text>' +
        '<circle cx="230" cy="80" r="16" fill="#fff" stroke="#db2777" stroke-width="2.5" /><text x="230" y="84" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">dL</text>' +
        '<circle cx="280" cy="80" r="9" fill="#fef08a" stroke="#dc2626" stroke-width="2.2" />' +
        '<circle cx="330" cy="80" r="16" fill="#fff" stroke="#db2777" stroke-width="2.5" /><text x="330" y="84" text-anchor="middle" font-size="11" font-weight="bold" fill="#0f172a">mL</text>' +
        '<text x="105" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#be185d">3マス（×1000）</text>' +
        '<text x="205" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#0284c7">×10</text>' +
        '<path d="M 238 60 Q 280 34 322 60" fill="none" stroke="#dc2626" stroke-width="2.2" />' +
        '<text x="280" y="44" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">2マス（×100）</text>' +
        '<text x="280" y="112" text-anchor="middle" font-size="10" font-weight="bold" fill="#dc2626">↑空き丸1つ！</text>' +
        '<text x="12" y="138" font-size="11" font-weight="bold" fill="#831843">1L ＝ 10dL ＝ 1000mL ／ 1dL ＝ 100mL（ここは2マス！）</text>' +
        "</svg></div>"
      );
    }

    if (key === "time") {
      return (
        '<div class="concept-svg-wrap">' +
        '<svg class="concept-svg" viewBox="0 0 360 176" role="img" aria-label="小数の時間と時計のピザ切り">' +
        '<rect x="1" y="1" width="358" height="174" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="2" />' +
        '<text x="12" y="21" font-size="12" font-weight="bold" fill="#92400e">時計のピザ切り（1周＝60分だから小数は ×60！）</text>' +
        /* 0.25時間 */
        '<circle cx="62" cy="80" r="34" fill="#fff" stroke="#d97706" stroke-width="2.5" />' +
        '<path d="M 62 80 L 62 46 A 34 34 0 0 1 96 80 Z" fill="#fbbf24" />' +
        '<text x="62" y="132" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">0.25時間</text>' +
        '<text x="62" y="150" text-anchor="middle" font-size="13" font-weight="bold" fill="#b45309">＝ 15分</text>' +
        /* 0.5時間 */
        '<circle cx="180" cy="80" r="34" fill="#fff" stroke="#d97706" stroke-width="2.5" />' +
        '<path d="M 180 80 L 180 46 A 34 34 0 0 1 180 114 Z" fill="#f59e0b" />' +
        '<text x="180" y="132" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">0.5時間</text>' +
        '<text x="180" y="150" text-anchor="middle" font-size="13" font-weight="bold" fill="#b45309">＝ 30分</text>' +
        /* 0.75時間 */
        '<circle cx="298" cy="80" r="34" fill="#fff" stroke="#d97706" stroke-width="2.5" />' +
        '<path d="M 298 80 L 298 46 A 34 34 0 1 1 264 80 Z" fill="#d97706" />' +
        '<text x="298" y="132" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">0.75時間</text>' +
        '<text x="298" y="150" text-anchor="middle" font-size="13" font-weight="bold" fill="#b45309">＝ 45分</text>' +
        "</svg></div>"
      );
    }

    /* speed_scale */
    return (
      '<div class="concept-svg-wrap">' +
      '<svg class="concept-svg" viewBox="0 0 360 198" role="img" aria-label="速さと縮尺のしくみ図">' +
      '<rect x="1" y="1" width="358" height="196" rx="10" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="12" y="21" font-size="12" font-weight="bold" fill="#4c1d95">① 速さの2段変換（時速・分速・秒速）</text>' +
      '<rect x="12" y="30" width="92" height="48" rx="8" fill="#fff" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="58" y="51" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">時速 36km</text>' +
      '<text x="58" y="68" text-anchor="middle" font-size="10" fill="#64748b">(1時間)</text>' +
      '<text x="122" y="50" text-anchor="middle" font-size="9" font-weight="bold" fill="#dc2626">×1000</text>' +
      '<text x="122" y="62" text-anchor="middle" font-size="9" font-weight="bold" fill="#dc2626">÷60</text>' +
      '<rect x="140" y="30" width="90" height="48" rx="8" fill="#ede9fe" stroke="#7c3aed" stroke-width="2" />' +
      '<text x="185" y="51" text-anchor="middle" font-size="12" font-weight="bold" fill="#4c1d95">分速 600m</text>' +
      '<text x="185" y="68" text-anchor="middle" font-size="10" fill="#5b21b6">(1分間)</text>' +
      '<text x="246" y="58" text-anchor="middle" font-size="10" font-weight="bold" fill="#dc2626">÷60</text>' +
      '<rect x="262" y="30" width="86" height="48" rx="8" fill="#ddd6fe" stroke="#5b21b6" stroke-width="2" />' +
      '<text x="305" y="51" text-anchor="middle" font-size="12" font-weight="bold" fill="#4c1d95">秒速 10m</text>' +
      '<text x="305" y="68" text-anchor="middle" font-size="10" fill="#5b21b6">(1秒間)</text>' +
      '<text x="180" y="96" text-anchor="middle" font-size="11" font-weight="bold" fill="#5b21b6">ショートカット：時速(km/時) ÷ 3.6 ＝ 秒速(m/秒)</text>' +
      '<line x1="12" y1="108" x2="348" y2="108" stroke="#c4b5fd" stroke-width="1.5" />' +
      '<text x="12" y="128" font-size="12" font-weight="bold" fill="#4c1d95">② 縮尺（地図の1cm → 実際は何m・何km？）</text>' +
      '<rect x="12" y="138" width="336" height="48" rx="8" fill="#fff" stroke="#a78bfa" stroke-width="1.5" />' +
      '<text x="22" y="158" font-size="12" font-weight="bold" fill="#0f172a">1 km ＝ 1000 m ＝ 100000 cm（0が5つ！）</text>' +
      '<text x="22" y="177" font-size="11" font-weight="bold" fill="#5b21b6">例：縮尺1/25000 → 1cm＝250m、4cm＝1km</text>' +
      "</svg></div>"
    );
  }

  function getLectureById(id) {
    return LECTURES.find(function (l) { return l.id === id; }) || LECTURES[0];
  }

  global.LectureData = {
    LECTURES: LECTURES,
    getLectureById: getLectureById,
    buildLectureDiagramSvg: buildLectureDiagramSvg
  };
})(window);
