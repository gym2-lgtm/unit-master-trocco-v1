/* ==========================================================================
   js/scene3d.js
   トロッコアドベンチャー：単位マスター（v11）
   - 単色・グラデーション・キラキララメ・オーロラ・レインボー塗装
   - 正面8種・車輪8種・後部9種の3Dカスタムパーツ＆アニメーション
   - 日本語（ひらがな・カタカナ・漢字・英数字）4文字ゼッケン＆3種プレート
   - 走行中トロッコ全身カメラ ＆ コンボ時の前方回り込みダイナミックカメラ
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_CONFIGS = {
    1: { skyColor: 0x101622, fogColor: 0x141b29, fogDensity: 0.02, ambientColor: 0x647896, ambientIntensity: 0.95, dirColor: 0xffc478, dirIntensity: 1.25, accentColor: 0xff9800, hasRoof: true, hasLava: false, hasStars: false },
    2: { skyColor: 0x4fa3e3, fogColor: 0x9fd0f5, fogDensity: 0.011, ambientColor: 0xaad0f0, ambientIntensity: 1.05, dirColor: 0xfff3d6, dirIntensity: 1.4, accentColor: 0xffb74d, hasRoof: false, hasLava: false, hasStars: false },
    3: { skyColor: 0x1e3836, fogColor: 0x2b4f4b, fogDensity: 0.016, ambientColor: 0x76ad9f, ambientIntensity: 1.0, dirColor: 0xdff7e8, dirIntensity: 1.25, accentColor: 0x4dd0e1, hasRoof: false, hasLava: false, hasStars: false },
    4: { skyColor: 0x260b07, fogColor: 0x3b120b, fogDensity: 0.019, ambientColor: 0x944132, ambientIntensity: 1.0, dirColor: 0xff7043, dirIntensity: 1.35, accentColor: 0xff3d00, hasRoof: false, hasLava: true, hasStars: false },
    5: { skyColor: 0x050a1c, fogColor: 0x0a1538, fogDensity: 0.011, ambientColor: 0x6785ff, ambientIntensity: 1.05, dirColor: 0xc5d8ff, dirIntensity: 1.3, accentColor: 0x38bdf8, hasRoof: false, hasLava: false, hasStars: true }
  };

  const COLOR_DEFS = {
    red: { type: "solid", hex: 0xc62828 },
    slate: { type: "solid", hex: 0x546e7a },
    ivory: { type: "solid", hex: 0xece7d8 },
    blue: { type: "solid", hex: 0x1565c0 },
    emerald: { type: "solid", hex: 0x047857 },
    yellow: { type: "solid", hex: 0xeab308 },
    orange: { type: "solid", hex: 0xea580c },
    sky: { type: "solid", hex: 0x0284c7 },
    pink: { type: "solid", hex: 0xec4899 },
    mint: { type: "solid", hex: 0x10b981 },
    lime: { type: "solid", hex: 0x84cc16 },
    purple: { type: "solid", hex: 0x6d28d9 },
    navy: { type: "solid", hex: 0x1e3a8a },
    black: { type: "solid", hex: 0x1e293b },
    gold: { type: "solid", hex: 0xd4af37 },

    grad_sunset: { type: "grad", stops: ["#b91c1c", "#ea580c", "#facc15"] },
    grad_ocean: { type: "grad", stops: ["#38bdf8", "#0284c7", "#1e3a8a"] },
    grad_forest: { type: "grad", stops: ["#a3e635", "#16a34a", "#064e3b"] },
    grad_pastel: { type: "grad", stops: ["#7dd3fc", "#f9a8d4", "#fde047"] },
    grad_galaxy: { type: "grad", stops: ["#311042", "#7e22ce", "#ec4899"] },
    grad_magma: { type: "grad", stops: ["#18181b", "#dc2626", "#f59e0b"] },

    glitter_gold: { type: "glitter", base: "#d97706", speck: "#fef9c3" },
    glitter_ruby: { type: "glitter", base: "#be123c", speck: "#ffe4e6" },
    aurora_holo: { type: "aurora" },
    rainbow: { type: "rainbow" }
  };

  const FINISH_PRESETS = {
    matte: { roughness: 0.84, metalness: 0.08 },
    gloss: { roughness: 0.22, metalness: 0.16 },
    metallic: { roughness: 0.26, metalness: 0.82 }
  };

  const STUDIO_PRESETS = {
    body: { yaw: 0.72, pitch: 0.28, zoom: 1.05 },
    front: { yaw: 0.16, pitch: 0.18, zoom: 0.96 },
    side: { yaw: Math.PI * 0.5, pitch: 0.14, zoom: 1.04 },
    back: { yaw: Math.PI - 0.22, pitch: 0.24, zoom: 1.0 },
    other: { yaw: Math.PI * 0.44, pitch: 0.18, zoom: 0.98 }
  };

  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let initialized = false;
  let isPaused = true;
  let animFrameId = null;
  let lastTimestamp = 0;
  let elapsedTotal = 0;

  let currentMode = "play";
  let currentQuality = "medium";
  let currentArea = 1;
  let selectedSide = "center";
  let runningState = "running";

  let currentX = 0;
  let targetX = 0;
  let currentRoll = 0;
  let fallTimer = 0;

  /* 走行カメラ：全身基本アングル ＋ 前方回り込み演出タイマー */
  let frontShowcaseTimer = 0;
  let frontShowcaseDuration = 2.6;

  /* スタジオカメラ状態 */
  let studioYaw = STUDIO_PRESETS.body.yaw;
  let studioPitch = STUDIO_PRESETS.body.pitch;
  let studioZoom = STUDIO_PRESETS.body.zoom;
  let targetStudioYaw = STUDIO_PRESETS.body.yaw;
  let targetStudioPitch = STUDIO_PRESETS.body.pitch;
  let targetStudioZoom = STUDIO_PRESETS.body.zoom;

  let activeCustom = {
    tone: "one",
    mainColor: "red",
    subColor: "ivory",
    finish: "matte",
    wheel: "steel",
    front: "single",
    back: "none",
    number: "01",
    plateStyle: "white"
  };

  let ambientLight = null;
  let dirLight = null;
  let studioFillLight = null;
  let headlampLight = null;
  let areaAccentLight = null;

  let playWorldGroup = null;
  let studioFloorGroup = null;
  let starField = null;
  let lavaPlane = null;
  let sparkSystem = null;
  let sparkMat = null;

  let cartRoot = null;
  let cartMainMat = null;
  let cartSubMat = null;
  let wheelGroup = null;
  let wheelNodes = [];
  let frontGroup = null;
  let frontSpinNodes = [];
  let backGroup = null;
  let backSpinNodes = [];
  let rocketFlames = [];
  let plateMeshLeft = null;
  let plateMeshRight = null;
  let plateTexture = null;

  const trackSegments = [];
  const envPillars = [];
  const TRACK_SEGMENT_LEN = 4.0;
  const TRACK_SEGMENT_COUNT = 22;
  const SPARK_MAX = 72;
  let sparkVelocities = [];
  let sparkAges = [];
  const pbrCache = {};
  const paintTexCache = {};

  function createNoiseCanvas(size, baseRgb, variation, patternType) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        let grain = (Math.sin(x * 0.23) * Math.cos(y * 0.19) + (Math.random() - 0.5) * 1.4) * variation;
        if (patternType === "wood") {
          grain = Math.sin(y * 0.45 + Math.sin(x * 0.06) * 3.0) * variation * 1.2 + (Math.random() - 0.5) * (variation * 0.5);
        } else if (patternType === "stone") {
          const bx = Math.floor(x / (size / 4));
          const by = Math.floor(y / (size / 4));
          const edge = x % (size / 4) < 3 || y % (size / 4) < 3;
          grain += ((bx + by) % 2 === 0 ? 10 : -10) - (edge ? 35 : 0);
        }
        data[idx] = Math.max(0, Math.min(255, baseRgb[0] + grain));
        data[idx + 1] = Math.max(0, Math.min(255, baseRgb[1] + grain));
        data[idx + 2] = Math.max(0, Math.min(255, baseRgb[2] + grain));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function getPbrTextures(key, baseRgb, variation, patternType, repeatX, repeatY) {
    if (pbrCache[key]) return pbrCache[key];
    const albedoCanvas = createNoiseCanvas(128, baseRgb, variation, patternType);
    const map = new THREE.CanvasTexture(albedoCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX || 1, repeatY || 1);
    pbrCache[key] = { map: map };
    return pbrCache[key];
  }

  /* グラデーション・キラキララメ用テクスチャ生成 */
  function getPaintTexture(colorId) {
    if (paintTexCache[colorId]) return paintTexCache[colorId];
    const def = COLOR_DEFS[colorId];
    if (!def || def.type === "solid" || def.type === "rainbow") return null;

    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    if (def.type === "grad") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      const stops = def.stops || ["#ffffff", "#000000"];
      stops.forEach(function (col, idx) {
        grad.addColorStop(idx / Math.max(1, stops.length - 1), col);
      });
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    } else if (def.type === "glitter") {
      ctx.fillStyle = def.base || "#d97706";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 360; i++) {
        const gx = Math.random() * 256;
        const gy = Math.random() * 256;
        const r = 1 + Math.random() * 2.4;
        ctx.fillStyle = i % 3 === 0 ? "#ffffff" : (def.speck || "#fef08a");
        ctx.globalAlpha = 0.45 + Math.random() * 0.55;
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (def.type === "aurora") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#67e8f9");
      grad.addColorStop(0.35, "#c084fc");
      grad.addColorStop(0.7, "#f472b6");
      grad.addColorStop(1, "#fde047");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.35 + Math.random() * 0.65;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    paintTexCache[colorId] = tex;
    return tex;
  }

  function createShadowDiscTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.36)");
    grad.addColorStop(0.6, "rgba(15, 23, 42, 0.14)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  /* 日本語（ひらがな・カタカナ・漢字・英数字）4文字対応ゼッケンテクスチャ */
  function createNumberPlateTexture(labelStr, plateStyle) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 144;
    const ctx = c.getContext("2d");

    const style = plateStyle || "white";
    if (style === "black") {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, 320, 144);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 304, 128);
      ctx.fillStyle = "#fde047";
    } else if (style === "gold") {
      const g = ctx.createLinearGradient(0, 0, 320, 144);
      g.addColorStop(0, "#fef08a");
      g.addColorStop(0.5, "#eab308");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 320, 144);
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 304, 128);
      ctx.fillStyle = "#1f2937";
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 320, 144);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 304, 128);
      ctx.fillStyle = "#111827";
    }

    const txt = String(labelStr || "");
    let fontSize = 78;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = 'bold ' + fontSize + 'px "Meiryo", "メイリオ", sans-serif';
    while (ctx.measureText(txt).width > 276 && fontSize > 32) {
      fontSize -= 4;
      ctx.font = 'bold ' + fontSize + 'px "Meiryo", "メイリオ", sans-serif';
    }
    ctx.fillText(txt, 160, 75);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function init(canvasEl) {
    if (initialized) return;
    canvas = canvasEl || document.getElementById("trocco-canvas");
    if (!canvas || typeof THREE === "undefined") return;

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, global.innerWidth / global.innerHeight, 0.1, 180);

    setupLights();
    buildPlayWorld();
    buildStudioFloor();
    buildDetailedTrocco();
    buildSparkParticles();

    setQuality(currentQuality);
    setMode("play");
    setArea(1);
    applyCustomization(activeCustom);

    global.addEventListener("resize", handleResize);
    initialized = true;
  }

  function setupLights() {
    ambientLight = new THREE.AmbientLight(0xffffff, 0.58);
    scene.add(ambientLight);

    dirLight = new THREE.DirectionalLight(0xfff6e5, 0.92);
    dirLight.position.set(10, 18, 12);
    scene.add(dirLight);

    studioFillLight = new THREE.DirectionalLight(0xdbeafe, 0.4);
    studioFillLight.position.set(-10, 8, -10);
    studioFillLight.visible = false;
    scene.add(studioFillLight);

    headlampLight = new THREE.SpotLight(0xfff4cc, 2.2, 46, Math.PI * 0.28, 0.45, 1.0);
    headlampLight.position.set(0, 1.8, 3.0);
    headlampLight.target.position.set(0, 0.8, -18);
    scene.add(headlampLight);
    scene.add(headlampLight.target);

    areaAccentLight = new THREE.PointLight(0xff9800, 1.5, 38);
    areaAccentLight.position.set(0, 3.5, -10);
    scene.add(areaAccentLight);
  }

  function buildPlayWorld() {
    playWorldGroup = new THREE.Group();
    scene.add(playWorldGroup);

    const woodTex = getPbrTextures("wood_tie", [92, 62, 38], 24, "wood", 2, 1);
    const ironTex = getPbrTextures("rust_iron", [118, 112, 108], 18, "noise", 1, 4);
    const bedTex = getPbrTextures("stone_bed", [68, 70, 76], 22, "stone", 4, 2);

    const tieMat = new THREE.MeshStandardMaterial({ map: woodTex.map, roughness: 0.86, metalness: 0.05 });
    const railMat = new THREE.MeshStandardMaterial({ map: ironTex.map, roughness: 0.42, metalness: 0.82 });
    const bedMat = new THREE.MeshStandardMaterial({ map: bedTex.map, roughness: 0.92, metalness: 0.04 });

    const railOffsets = [-2.05, -0.65, 0.65, 2.05];
    for (let i = 0; i < TRACK_SEGMENT_COUNT; i++) {
      const seg = new THREE.Group();
      seg.position.z = 12 - i * TRACK_SEGMENT_LEN;

      const bedMesh = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, TRACK_SEGMENT_LEN), bedMat);
      bedMesh.position.y = -0.22;
      seg.add(bedMesh);

      for (let t = 0; t < 4; t++) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.32), tieMat);
        tie.position.set(0, 0.02, -TRACK_SEGMENT_LEN * 0.5 + (t + 0.5) * (TRACK_SEGMENT_LEN / 4));
        seg.add(tie);
      }

      railOffsets.forEach(function (rx) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, TRACK_SEGMENT_LEN), railMat);
        rail.position.set(rx, 0.16, 0);
        seg.add(rail);
      });

      playWorldGroup.add(seg);
      trackSegments.push(seg);
    }

    const rockTex = getPbrTextures("rock_wall", [82, 74, 68], 34, "stone", 2, 3);
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex.map, roughness: 0.9, metalness: 0.06 });

    for (let j = 0; j < 18; j++) {
      const pair = new THREE.Group();
      pair.position.z = 10 - j * 5.0;

      const leftWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      leftWall.position.set(-6.8, 2.2, 0);
      leftWall.scale.set(1.1, 2.4, 1.5);
      leftWall.rotation.set(j * 0.3, j * 0.7, 0.15);
      pair.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      rightWall.position.set(6.8, 2.2, 0);
      rightWall.scale.set(1.1, 2.4, 1.5);
      rightWall.rotation.set(j * 0.5, j * 0.4, -0.15);
      pair.add(rightWall);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.5, 2.6), rockMat);
      arch.position.set(0, 7.8, 0);
      arch.name = "caveRoof";
      pair.add(arch);

      playWorldGroup.add(pair);
      envPillars.push(pair);
    }

    lavaPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 140), new THREE.MeshBasicMaterial({ color: 0xff3d00 }));
    lavaPlane.rotation.x = -Math.PI / 2;
    lavaPlane.position.set(0, -4.5, -45);
    lavaPlane.visible = false;
    playWorldGroup.add(lavaPlane);

    const starCount = 800;
    const starPositions = new Float32Array(starCount * 3);
    for (let s = 0; s < starCount; s++) {
      starPositions[s * 3] = (Math.random() - 0.5) * 110;
      starPositions[s * 3 + 1] = (Math.random() - 0.2) * 55;
      starPositions[s * 3 + 2] = -Math.random() * 130 + 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.42, transparent: true, opacity: 0.92 }));
    starField.visible = false;
    playWorldGroup.add(starField);
  }

  function buildStudioFloor() {
    studioFloorGroup = new THREE.Group();
    studioFloorGroup.visible = false;
    scene.add(studioFloorGroup);

    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 5.0),
      new THREE.MeshBasicMaterial({ map: createShadowDiscTexture(), transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.01;
    studioFloorGroup.add(shadowDisc);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.7 });
    [-0.64, 0.64].forEach(function (rx) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 3.2), railMat);
      r.position.set(rx, 0.03, 0);
      studioFloorGroup.add(r);
    });
  }

  function buildDetailedTrocco() {
    cartRoot = new THREE.Group();
    scene.add(cartRoot);

    cartMainMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.84, metalness: 0.08 });
    cartSubMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.84, metalness: 0.08 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.55, metalness: 0.75 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.2 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.75, metalness: 0.1 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 2.25), chassisMat);
    chassis.position.set(0, 0.42, 0);
    cartRoot.add(chassis);

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.46, 2.12), cartMainMat);
    lowerBody.position.set(0, 0.74, 0);
    cartRoot.add(lowerBody);

    const upperBand = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 2.2), cartSubMat);
    upperBand.position.set(0, 1.08, 0);
    cartRoot.add(upperBand);

    const cabinHole = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 1.84), innerMat);
    cabinHole.position.set(0, 1.15, 0);
    cartRoot.add(cabinHole);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.24, 0.52), seatMat);
    seat.position.set(0, 1.08, 0.42);
    cartRoot.add(seat);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.58 });
    const windShield = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.06), glassMat);
    windShield.position.set(0, 1.32, -0.82);
    windShield.rotation.x = 0.35;
    cartRoot.add(windShield);

    plateTexture = createNumberPlateTexture("01", "white");
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTexture });
    const plateGeo = new THREE.PlaneGeometry(0.84, 0.38);

    plateMeshRight = new THREE.Mesh(plateGeo, plateMat);
    plateMeshRight.position.set(0.755, 0.74, 0);
    plateMeshRight.rotation.y = Math.PI / 2;
    cartRoot.add(plateMeshRight);

    plateMeshLeft = new THREE.Mesh(plateGeo, plateMat);
    plateMeshLeft.position.set(-0.755, 0.74, 0);
    plateMeshLeft.rotation.y = -Math.PI / 2;
    cartRoot.add(plateMeshLeft);

    wheelGroup = new THREE.Group();
    frontGroup = new THREE.Group();
    backGroup = new THREE.Group();
    cartRoot.add(wheelGroup);
    cartRoot.add(frontGroup);
    cartRoot.add(backGroup);
  }

  function clearGroup(group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  function rebuildWheels(wheelId) {
    clearGroup(wheelGroup);
    wheelNodes = [];

    const isMonster = wheelId === "monster_wheel";
    const isOffroad = wheelId === "offroad" || isMonster;
    const isGold = wheelId === "gold_spoke";
    const isNeon = wheelId === "neon_rim";
    const isMagma = wheelId === "magma_wheel";
    const isCrystal = wheelId === "crystal_wheel";
    const isGear = wheelId === "gear_wheel";

    const radius = isMonster ? 0.42 : isOffroad ? 0.34 : 0.28;
    const width = isMonster ? 0.32 : isOffroad ? 0.26 : 0.16;

    const tireMat = new THREE.MeshStandardMaterial({
      color: isCrystal ? 0x7dd3fc : isMagma ? 0x27272a : isOffroad ? 0x111827 : 0x334155,
      roughness: isCrystal ? 0.15 : isOffroad ? 0.85 : 0.4,
      metalness: isCrystal ? 0.2 : isOffroad ? 0.15 : 0.75,
      transparent: isCrystal,
      opacity: isCrystal ? 0.78 : 1.0
    });

    const hubColor = isGold ? 0xfacc15 : isNeon ? 0x38bdf8 : isMagma ? 0xf97316 : isCrystal ? 0xe0f2fe : isGear ? 0xd97706 : 0x94a3b8;
    const hubEmissive = isNeon ? 0x0ea5e9 : isMagma ? 0xdc2626 : isCrystal ? 0x38bdf8 : 0x000000;
    const hubMat = new THREE.MeshStandardMaterial({
      color: hubColor,
      emissive: hubEmissive,
      emissiveIntensity: (isNeon || isMagma || isCrystal) ? 0.9 : 0,
      roughness: 0.26,
      metalness: 0.84
    });
    const axleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.8 });

    [-0.68, 0.68].forEach(function (az) {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.62, 10), axleMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, radius, az);
      wheelGroup.add(axle);

      [-0.74, 0.74].forEach(function (ax) {
        const wPivot = new THREE.Group();
        wPivot.position.set(ax, radius, az);

        const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
        tire.rotation.z = Math.PI / 2;
        wPivot.add(tire);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 12), hubMat);
        hub.rotation.z = Math.PI / 2;
        wPivot.add(hub);

        const spokeCount = isGear ? 6 : 2;
        for (let s = 0; s < spokeCount; s++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, radius * (isGear ? 2.15 : 1.5), isGear ? 0.09 : 0.06), hubMat);
          bar.rotation.x = (s * Math.PI) / spokeCount;
          wPivot.add(bar);
        }

        wheelGroup.add(wPivot);
        wheelNodes.push(wPivot);
      });
    });
  }

  function rebuildFrontParts(frontId) {
    clearGroup(frontGroup);
    frontSpinNodes = [];

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });
    const glowWarm = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const glowWhite = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const glowCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    if (frontId === "twin_rally") {
      [-0.42, 0.42].forEach(function (lx) {
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 14), metalMat);
        housing.rotation.x = Math.PI / 2;
        housing.position.set(lx, 0.86, -1.12);
        frontGroup.add(housing);

        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), glowWarm);
        lens.rotation.y = Math.PI;
        lens.position.set(lx, 0.86, -1.22);
        frontGroup.add(lens);
      });
    } else if (frontId === "led_bar") {
      const barFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.14), metalMat);
      barFrame.position.set(0, 0.92, -1.12);
      frontGroup.add(barFrame);

      const led = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.04), glowWhite);
      led.position.set(0, 0.92, -1.19);
      frontGroup.add(led);
    } else if (frontId === "cowcatcher") {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 0.18), metalMat);
      beam.position.set(0, 0.48, -1.2);
      frontGroup.add(beam);

      for (let i = -2; i <= 2; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.36), metalMat);
        rib.position.set(i * 0.28, 0.32, -1.32);
        rib.rotation.x = 0.55;
        frontGroup.add(rib);
      }

      const singleH = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 14), metalMat);
      singleH.rotation.x = Math.PI / 2;
      singleH.position.set(0, 0.92, -1.12);
      frontGroup.add(singleH);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), glowWarm);
      lens.rotation.y = Math.PI;
      lens.position.set(0, 0.92, -1.21);
      frontGroup.add(lens);
    } else if (frontId === "propeller") {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 14), goldMat);
      nose.rotation.x = -Math.PI / 2;
      nose.position.set(0, 0.84, -1.18);
      frontGroup.add(nose);

      const propPivot = new THREE.Group();
      propPivot.position.set(0, 0.84, -1.26);
      const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 0.03), metalMat);
      const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.28, 0.03), metalMat);
      propPivot.add(blade1);
      propPivot.add(blade2);
      frontGroup.add(propPivot);
      frontSpinNodes.push(propPivot);
    } else if (frontId === "quad_laser") {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 0.16), metalMat);
      bar.position.set(0, 0.88, -1.12);
      frontGroup.add(bar);
      [-0.5, -0.17, 0.17, 0.5].forEach(function (lx) {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), glowCyan);
        lens.rotation.y = Math.PI;
        lens.position.set(lx, 0.88, -1.21);
        frontGroup.add(lens);
      });
    } else if (frontId === "gold_emblem") {
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
      crest.position.set(0, 0.88, -1.15);
      frontGroup.add(crest);
      [-1, 1].forEach(function (dir) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.06), goldMat);
        wing.position.set(dir * 0.42, 0.94, -1.12);
        wing.rotation.z = dir * 0.28;
        frontGroup.add(wing);
      });
    } else if (frontId === "drill_bumper") {
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.2), metalMat);
      basePlate.position.set(0, 0.68, -1.14);
      frontGroup.add(basePlate);

      const drillPivot = new THREE.Group();
      drillPivot.position.set(0, 0.68, -1.24);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 14), goldMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -0.32;
      drillPivot.add(cone);

      const spiral = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.45), metalMat);
      spiral.position.z = -0.22;
      drillPivot.add(spiral);
      frontGroup.add(drillPivot);
      frontSpinNodes.push(drillPivot);
    } else {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.18, 14), metalMat);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(0, 0.86, -1.12);
      frontGroup.add(housing);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), glowWarm);
      lens.rotation.y = Math.PI;
      lens.position.set(0, 0.86, -1.22);
      frontGroup.add(lens);
    }
  }

  function rebuildBackParts(backId) {
    clearGroup(backGroup);
    backSpinNodes = [];
    rocketFlames = [];

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });
    const tailRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    [-0.52, 0.52].forEach(function (tx) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.05), tailRed);
      lamp.position.set(tx, 0.84, 1.08);
      backGroup.add(lamp);
    });

    const addWing = backId === "wing" || backId === "full_aero" || backId === "double_gt";
    const addDoubleWing = backId === "double_gt";
    const addMuffler = backId === "muffler" || backId === "full_aero";

    if (addWing) {
      [-0.56, 0.56].forEach(function (sx) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, addDoubleWing ? 0.64 : 0.48, 0.22), darkMat);
        strut.position.set(sx, addDoubleWing ? 1.46 : 1.38, 0.92);
        strut.rotation.x = -0.2;
        backGroup.add(strut);
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.38), cartSubMat);
      blade.position.set(0, 1.62, 0.98);
      blade.rotation.x = 0.14;
      backGroup.add(blade);
      [-0.91, 0.91].forEach(function (ex) {
        const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, addDoubleWing ? 0.38 : 0.24, 0.44), darkMat);
        endPlate.position.set(ex, addDoubleWing ? 1.68 : 1.62, 0.98);
        backGroup.add(endPlate);
      });
      if (addDoubleWing) {
        const topBlade = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.32), goldMat);
        topBlade.position.set(0, 1.82, 1.04);
        topBlade.rotation.x = 0.18;
        backGroup.add(topBlade);
      }
    }

    if (addMuffler) {
      [-0.36, 0.36].forEach(function (mx) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 14), chromeMat);
        pipe.rotation.x = Math.PI / 2 - 0.18;
        pipe.position.set(mx, 0.52, 1.24);
        backGroup.add(pipe);

        const core = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        core.position.set(mx, 0.57, 1.52);
        backGroup.add(core);
      });
    }

    if (backId === "carrier") {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.82), darkMat);
      rack.position.set(0, 1.32, 0.58);
      backGroup.add(rack);

      const chestMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7, metalness: 0.2 });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.5), chestMat);
      chest.position.set(0, 1.56, 0.58);
      backGroup.add(chest);

      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.54), goldMat);
      clasp.position.set(0, 1.58, 0.58);
      backGroup.add(clasp);
    }

    if (backId === "patrol_lamp") {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 10), darkMat);
      pole.position.set(0, 1.36, 0.78);
      backGroup.add(pole);

      const lampPivot = new THREE.Group();
      lampPivot.position.set(0, 1.62, 0.78);
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.24, 14),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.85, transparent: true, opacity: 0.85 })
      );
      const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      lampPivot.add(dome);
      lampPivot.add(reflector);
      backGroup.add(lampPivot);
      backSpinNodes.push(lampPivot);
    }

    if (backId === "gold_treasure") {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.88), darkMat);
      rack.position.set(0, 1.24, 0.52);
      backGroup.add(rack);

      [-0.32, 0, 0.32].forEach(function (gx, i) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.56), goldMat);
        bar.position.set(gx, 1.36 + (i % 2) * 0.06, 0.52);
        backGroup.add(bar);
      });
      const ruby = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5, roughness: 0.1 })
      );
      ruby.position.set(-0.18, 1.56, 0.48);
      backGroup.add(ruby);

      const sapphire = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.1 })
      );
      sapphire.position.set(0.2, 1.58, 0.55);
      backGroup.add(sapphire);
    }

    if (backId === "rocket_booster") {
      [-0.38, 0.38].forEach(function (rx) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 16), chromeMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(rx, 0.96, 1.15);
        backGroup.add(pod);

        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 16), goldMat);
        nose.rotation.x = -Math.PI / 2;
        nose.position.set(rx, 0.96, 0.6);
        backGroup.add(nose);

        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.65, 12),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        flame.rotation.x = Math.PI / 2;
        flame.position.set(rx, 0.96, 1.88);
        backGroup.add(flame);
        rocketFlames.push(flame);
      });
    }
  }

  function buildSparkParticles() {
    const positions = new Float32Array(SPARK_MAX * 3);
    sparkVelocities = new Array(SPARK_MAX);
    sparkAges = new Array(SPARK_MAX);

    for (let i = 0; i < SPARK_MAX; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -50;
      positions[i * 3 + 2] = 0;
      sparkVelocities[i] = new THREE.Vector3();
      sparkAges[i] = 999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    sparkMat = new THREE.PointsMaterial({
      color: 0xffd54f,
      size: 0.18,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    sparkSystem = new THREE.Points(geo, sparkMat);
    scene.add(sparkSystem);
  }

  function applyPaintToMaterial(mat, colorId, fp) {
    if (!mat) return;
    const def = COLOR_DEFS[colorId] || COLOR_DEFS.red;
    const tex = getPaintTexture(colorId);

    mat.roughness = def.type === "glitter" || def.type === "aurora" ? 0.2 : fp.roughness;
    mat.metalness = colorId === "gold" || def.type === "glitter" ? 0.72 : fp.metalness;

    if (tex) {
      mat.map = tex;
      mat.color.setHex(0xffffff);
    } else {
      mat.map = null;
      if (def.type !== "rainbow") {
        mat.color.setHex(def.hex || 0xc62828);
      }
    }
    mat.needsUpdate = true;
  }

  function applyCustomization(cfg) {
    if (!cfg) return;
    activeCustom = Object.assign({}, activeCustom, cfg);

    const fp = FINISH_PRESETS[activeCustom.finish] || FINISH_PRESETS.matte;
    const isTwo = activeCustom.tone === "two";
    const subId = isTwo ? activeCustom.subColor : activeCustom.mainColor;

    applyPaintToMaterial(cartMainMat, activeCustom.mainColor, fp);
    applyPaintToMaterial(cartSubMat, subId, fp);

    if (wheelGroup) rebuildWheels(activeCustom.wheel);
    if (frontGroup) rebuildFrontParts(activeCustom.front);
    if (backGroup) rebuildBackParts(activeCustom.back);

    const numText = String(activeCustom.number || "").trim();
    const showPlate = Boolean(numText);
    if (plateMeshLeft && plateMeshRight) {
      plateMeshLeft.visible = showPlate;
      plateMeshRight.visible = showPlate;
      if (showPlate) {
        if (plateTexture) plateTexture.dispose();
        plateTexture = createNumberPlateTexture(numText, activeCustom.plateStyle || "white");
        plateMeshLeft.material.map = plateTexture;
        plateMeshLeft.material.needsUpdate = true;
      }
    }
  }

  function getStudioSubViewport(w, h) {
    const vp = document.getElementById("studio-viewport");
    const rect = vp ? vp.getBoundingClientRect() : null;
    const isMobile = w <= 760;

    if (!rect || rect.width < 40 || rect.height < 40) {
      return isMobile
        ? { x: 0, y: Math.round(h * 0.57), w: w, h: Math.round(h * 0.35) }
        : { x: Math.min(360, Math.round(w * 0.42)), y: 60, w: Math.max(200, w - 360), h: Math.max(200, h - 120) };
    }

    const topPad = isMobile ? 46 : 64;
    const bottomPad = isMobile ? 48 : 34;
    const leftPad = isMobile ? 6 : 16;
    const rightPad = isMobile ? 6 : 82;

    const areaLeft = rect.left + leftPad;
    const areaTop = rect.top + topPad;
    const areaW = Math.max(120, rect.width - leftPad - rightPad);
    const areaH = Math.max(100, rect.height - topPad - bottomPad);

    return {
      x: Math.round(areaLeft),
      y: Math.round(h - (areaTop + areaH)),
      w: Math.round(areaW),
      h: Math.round(areaH)
    };
  }

  function setMode(mode) {
    currentMode = mode === "studio" ? "studio" : "play";
    if (!scene || !camera) return;

    const isStudio = currentMode === "studio";
    if (playWorldGroup) playWorldGroup.visible = !isStudio;
    if (studioFloorGroup) studioFloorGroup.visible = isStudio;
    if (studioFillLight) studioFillLight.visible = isStudio;
    if (headlampLight) headlampLight.visible = !isStudio;
    if (areaAccentLight) areaAccentLight.visible = !isStudio;
    if (sparkSystem) sparkSystem.visible = !isStudio;

    if (isStudio) {
      camera.fov = 40;
      scene.background = new THREE.Color(0xf8fafc);
      scene.fog = null;
      if (ambientLight) { ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.58; }
      if (dirLight) { dirLight.color.setHex(0xffffff); dirLight.intensity = 0.9; }
      if (studioFillLight) { studioFillLight.color.setHex(0xe0f2fe); studioFillLight.intensity = 0.38; }
      if (renderer) renderer.toneMappingExposure = 0.98;
      if (cartRoot) {
        cartRoot.position.set(0, 0, 0);
        cartRoot.rotation.set(0, 0, 0);
      }
      setStudioAngle("body", true);
    } else {
      camera.fov = 52;
      if (renderer) {
        renderer.setScissorTest(false);
        renderer.toneMappingExposure = 1.1;
      }
      setArea(currentArea);
      resetPosition();
    }
    handleResize();
  }

  function setStudioAngle(presetKey, instant) {
    const p = STUDIO_PRESETS[presetKey] || STUDIO_PRESETS.body;
    targetStudioYaw = p.yaw;
    targetStudioPitch = p.pitch;
    targetStudioZoom = p.zoom;
    if (instant) {
      studioYaw = p.yaw;
      studioPitch = p.pitch;
      studioZoom = p.zoom;
    }
  }

  function rotateStudio(deltaX, deltaY) {
    if (currentMode !== "studio") return;
    targetStudioYaw -= deltaX * 0.01;
    targetStudioPitch = Math.max(0.06, Math.min(1.02, targetStudioPitch + deltaY * 0.008));
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
    if (isPaused) {
      if (animFrameId !== null) {
        global.cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
    } else if (initialized && animFrameId === null) {
      handleResize();
      lastTimestamp = performance.now();
      animFrameId = global.requestAnimationFrame(animate);
    }
  }

  function triggerSparkBurst(side) {
    if (!sparkSystem || currentMode !== "play") return;
    const posAttr = sparkSystem.geometry.attributes.position;
    const spawnX = side === "right" ? 1.35 : side === "left" ? -1.35 : 0;
    const count = currentQuality === "low" ? 24 : SPARK_MAX;

    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, spawnX + (Math.random() - 0.5) * 0.9, 0.22, 3.6 + (Math.random() - 0.5) * 0.8);
      sparkVelocities[i].set((Math.random() - 0.5) * 4.8, 1.6 + Math.random() * 3.8, 2.0 + Math.random() * 4.0);
      sparkAges[i] = 0;
    }
    posAttr.needsUpdate = true;
  }

  /* コンボ達成・エリア切替時にカメラがななめ前方に回り込んでトロッコの顔と全身を見せる */
  function triggerFrontShowcase(durationSec) {
    if (currentMode !== "play") return;
    frontShowcaseDuration = durationSec || 2.5;
    frontShowcaseTimer = frontShowcaseDuration;
  }

  function setQuality(quality) {
    currentQuality = quality === "high" || quality === "low" ? quality : "medium";
    if (!renderer) return;
    const maxDpr = currentQuality === "high" ? 2.0 : currentQuality === "medium" ? 1.5 : 1.0;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, maxDpr));
    renderer.setSize(global.innerWidth, global.innerHeight, false);
  }

  function setArea(areaIndex) {
    currentArea = Math.max(1, Math.min(5, Number(areaIndex) || 1));
    if (currentMode !== "play" || !scene) return;
    const cfg = AREA_CONFIGS[currentArea];
    if (!cfg) return;

    scene.background = new THREE.Color(cfg.skyColor);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    if (ambientLight) { ambientLight.color.setHex(cfg.ambientColor); ambientLight.intensity = cfg.ambientIntensity; }
    if (dirLight) { dirLight.color.setHex(cfg.dirColor); dirLight.intensity = cfg.dirIntensity; }
    if (areaAccentLight) areaAccentLight.color.setHex(cfg.accentColor);
    if (lavaPlane) lavaPlane.visible = cfg.hasLava;
    if (starField) starField.visible = cfg.hasStars;

    envPillars.forEach(function (pair) {
      const roof = pair.getObjectByName("caveRoof");
      if (roof) roof.visible = cfg.hasRoof;
    });
  }

  function setSelectedSide(side, withSpark) {
    const nextSide = side === "right" ? "right" : side === "left" ? "left" : "center";
    const changed = selectedSide !== nextSide;
    selectedSide = nextSide;
    targetX = selectedSide === "right" ? 1.35 : selectedSide === "left" ? -1.35 : 0;

    if (changed && withSpark !== false && selectedSide !== "center") {
      triggerSparkBurst(selectedSide);
    }
  }

  function setRunningState(nextState) {
    runningState = nextState || "running";
    if (runningState === "falling") {
      fallTimer = 0;
      frontShowcaseTimer = 0;
    }
  }

  function resetPosition() {
    runningState = "running";
    fallTimer = 0;
    frontShowcaseTimer = 0;
    currentX = selectedSide === "right" ? 1.35 : selectedSide === "left" ? -1.35 : 0;
    targetX = currentX;
    currentRoll = 0;
    if (cartRoot) {
      cartRoot.position.set(currentX, 0.24, 3.3);
      cartRoot.rotation.set(0, 0, 0);
    }
    if (camera && currentMode === "play") {
      camera.position.set(currentX * 0.8 + 0.9, 3.65, 9.5);
      camera.lookAt(currentX * 0.65, 1.05, -2.0);
    }
  }

  function handleResize() {
    if (!renderer || !camera) return;
    setQuality(currentQuality);
    if (currentMode === "play") {
      camera.aspect = global.innerWidth / global.innerHeight;
      camera.updateProjectionMatrix();
    }
  }

  function animate(now) {
    if (isPaused) {
      animFrameId = null;
      return;
    }
    animFrameId = global.requestAnimationFrame(animate);
    if (!renderer || !scene || !camera) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    elapsedTotal += dt;

    /* レインボー＆オーロラの輝きアニメーション */
    if (activeCustom.mainColor === "rainbow" && cartMainMat) {
      cartMainMat.color.setHSL((elapsedTotal * 0.22) % 1, 0.82, 0.52);
    }
    const subId = activeCustom.tone === "two" ? activeCustom.subColor : activeCustom.mainColor;
    if (subId === "rainbow" && cartSubMat) {
      cartSubMat.color.setHSL(((elapsedTotal * 0.22) + 0.33) % 1, 0.82, 0.52);
    }

    /* 正面プロペラ・ドリル・パトランプ・ロケット炎アニメーション */
    for (let f = 0; f < frontSpinNodes.length; f++) {
      frontSpinNodes[f].rotation.z += dt * 14.0;
    }
    for (let b = 0; b < backSpinNodes.length; b++) {
      backSpinNodes[b].rotation.y += dt * 8.0;
    }
    for (let r = 0; r < rocketFlames.length; r++) {
      const sc = 0.85 + Math.sin(elapsedTotal * 45 + r) * 0.28;
      rocketFlames[r].scale.set(1, sc, 1);
    }

    const w = global.innerWidth;
    const h = global.innerHeight;

    if (currentMode === "studio") {
      studioYaw += (targetStudioYaw - studioYaw) * Math.min(1, dt * 8.5);
      studioPitch += (targetStudioPitch - studioPitch) * Math.min(1, dt * 8.5);
      studioZoom += (targetStudioZoom - studioZoom) * Math.min(1, dt * 8.5);

      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, w, h);
      renderer.setClearColor(0xf8fafc, 1);
      renderer.clear();

      const sub = getStudioSubViewport(w, h);
      const subAspect = sub.w / Math.max(1, sub.h);
      camera.aspect = subAspect;
      camera.updateProjectionMatrix();

      const tanHalfV = Math.tan((camera.fov * Math.PI) / 360);
      const fitHeightDist = 1.72 / tanHalfV;
      const fitWidthDist = 1.9 / (tanHalfV * subAspect);
      const effDist = Math.max(fitHeightDist, fitWidthDist) * studioZoom;

      const lookY = 0.84;
      const cx = Math.sin(studioYaw) * Math.cos(studioPitch) * effDist;
      const cy = lookY + Math.sin(studioPitch) * effDist;
      const cz = -Math.cos(studioYaw) * Math.cos(studioPitch) * effDist;
      camera.position.set(cx, cy, cz);
      camera.lookAt(0, lookY, 0);

      renderer.setViewport(sub.x, sub.y, sub.w, sub.h);
      renderer.setScissor(sub.x, sub.y, sub.w, sub.h);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      return;
    }

    /* プレイモード */
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);

    let forwardSpeed = 14.5;
    if (runningState === "detour") forwardSpeed = 18.5;
    else if (runningState === "falling") forwardSpeed = 5.5;

    const moveDz = forwardSpeed * dt;
    for (let i = 0; i < trackSegments.length; i++) {
      trackSegments[i].position.z += moveDz;
      if (trackSegments[i].position.z > 16) {
        trackSegments[i].position.z -= TRACK_SEGMENT_COUNT * TRACK_SEGMENT_LEN;
      }
    }
    for (let j = 0; j < envPillars.length; j++) {
      envPillars[j].position.z += moveDz;
      if (envPillars[j].position.z > 16) {
        envPillars[j].position.z -= 18 * 5.0;
      }
    }
    if (starField && starField.visible) starField.rotation.z += dt * 0.025;

    const wheelSpin = forwardSpeed * dt * 2.4;
    for (let wIdx = 0; wIdx < wheelNodes.length; wIdx++) {
      wheelNodes[wIdx].rotation.x -= wheelSpin;
    }

    const prevX = currentX;
    currentX += (targetX - currentX) * Math.min(1, dt * 10.5);
    const lateralVel = (currentX - prevX) / dt;
    currentRoll += (-lateralVel * 0.055 - currentRoll) * Math.min(1, dt * 10.0);

    let cartY = 0.24;
    let shakeX = 0;
    let shakeY = 0;
    if (runningState === "detour") {
      shakeX = Math.sin(elapsedTotal * 56) * 0.14;
      shakeY = Math.cos(elapsedTotal * 70) * 0.12;
      currentRoll += Math.sin(elapsedTotal * 24) * 0.05;
    } else if (runningState === "running") {
      shakeY = Math.sin(elapsedTotal * 26) * 0.015;
    }

    if (runningState === "falling") {
      fallTimer += dt;
      if (fallTimer < 0.45) {
        cartY = 0.24 + Math.sin((fallTimer / 0.45) * Math.PI) * 0.5;
      } else {
        const dropT = fallTimer - 0.45;
        cartY = 0.24 - dropT * dropT * 15.0;
      }
    }

    if (cartRoot) {
      cartRoot.position.set(currentX + shakeX, cartY + shakeY, 3.3);
      cartRoot.rotation.z = currentRoll * 1.4;
      cartRoot.rotation.y = -lateralVel * 0.035;
      cartRoot.rotation.x = runningState === "falling" && fallTimer >= 0.45 ? -(fallTimer - 0.45) * 1.2 : 0;
    }

    /* 基本カメラ：車輪・横ゼッケン・後部までトロッコの全身が収まる距離＆斜め俯瞰 */
    const baseCamX = currentX * 0.78 + 0.95 + shakeX * 0.4;
    const baseCamY = runningState === "falling" ? Math.max(1.5, 3.65 + (cartY - 0.24) * 0.45) : 3.65 + shakeY * 0.4;
    const baseCamZ = 9.5;
    const baseLookX = currentX * 0.65;
    const baseLookY = Math.max(-5, cartY + 0.85);
    const baseLookZ = -2.0;

    /* たまに前方も見えるダイナミックカメラ（コンボ時・エリア切替時） */
    if (frontShowcaseTimer > 0 && runningState === "running") {
      frontShowcaseTimer = Math.max(0, frontShowcaseTimer - dt);
      const u = 1 - frontShowcaseTimer / frontShowcaseDuration;
      /* 最初0.22で前方へ回り込み、中間で正面＆斜め前を映し、最後0.28で滑らかに後ろへ戻る */
      let blend = 1;
      if (u < 0.22) blend = u / 0.22;
      else if (u > 0.72) blend = (1 - u) / 0.28;
      blend = blend * blend * (3 - 2 * blend); /* smoothstep */

      const frontSideSign = currentX >= 0 ? -1 : 1;
      const frontCamX = currentX + frontSideSign * 2.45;
      const frontCamY = cartY + 2.35;
      const frontCamZ = -1.65; /* トロッコの斜め前方から振り返る位置 */

      camera.position.set(
        baseCamX + (frontCamX - baseCamX) * blend,
        baseCamY + (frontCamY - baseCamY) * blend,
        baseCamZ + (frontCamZ - baseCamZ) * blend
      );
      camera.lookAt(
        baseLookX + (currentX - baseLookX) * blend,
        baseLookY + (cartY + 0.85 - baseLookY) * blend,
        baseLookZ + (3.3 - baseLookZ) * blend
      );
    } else {
      camera.position.set(baseCamX, baseCamY, baseCamZ);
      camera.lookAt(baseLookX, baseLookY, baseLookZ);
    }

    if (headlampLight) {
      headlampLight.position.set(currentX, cartY + 1.1, 2.2);
      headlampLight.target.position.set(currentX * 0.7, cartY + 0.4, -18);
    }

    if (sparkSystem) {
      const posAttr = sparkSystem.geometry.attributes.position;
      let anyUpdated = false;
      for (let k = 0; k < SPARK_MAX; k++) {
        if (sparkAges[k] < 0.55) {
          sparkAges[k] += dt;
          sparkVelocities[k].y -= 13.5 * dt;
          const nx = posAttr.getX(k) + sparkVelocities[k].x * dt;
          const ny = posAttr.getY(k) + sparkVelocities[k].y * dt;
          const nz = posAttr.getZ(k) + sparkVelocities[k].z * dt;
          posAttr.setXYZ(k, nx, sparkAges[k] >= 0.55 ? -50 : ny, nz);
          anyUpdated = true;
        }
      }
      if (anyUpdated) posAttr.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  global.TroccoScene3D = {
    init: init,
    setPaused: setPaused,
    setMode: setMode,
    setStudioAngle: setStudioAngle,
    rotateStudio: rotateStudio,
    setQuality: setQuality,
    setArea: setArea,
    setSelectedSide: setSelectedSide,
    setRunningState: setRunningState,
    triggerSparkBurst: triggerSparkBurst,
    triggerFrontShowcase: triggerFrontShowcase,
    applyCustomization: applyCustomization,
    resetPosition: resetPosition
  };
})(window);
