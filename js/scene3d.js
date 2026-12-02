/* ==========================================================================
   js/scene3d.js
   トロッコアドベンチャー：単位マスター
   Three.js 3Dエンジン（v6：枠内独立ビューポート描画＆白飛び補正版）
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_CONFIGS = {
    1: { skyColor: 0x101622, fogColor: 0x141b29, fogDensity: 0.022, ambientColor: 0x5c6f8c, ambientIntensity: 0.9, dirColor: 0xffc478, dirIntensity: 1.2, accentColor: 0xff9800, hasRoof: true, hasLava: false, hasStars: false },
    2: { skyColor: 0x4fa3e3, fogColor: 0x9fd0f5, fogDensity: 0.012, ambientColor: 0xaad0f0, ambientIntensity: 1.0, dirColor: 0xfff3d6, dirIntensity: 1.4, accentColor: 0xffb74d, hasRoof: false, hasLava: false, hasStars: false },
    3: { skyColor: 0x1e3836, fogColor: 0x2b4f4b, fogDensity: 0.017, ambientColor: 0x76ad9f, ambientIntensity: 0.95, dirColor: 0xdff7e8, dirIntensity: 1.25, accentColor: 0x4dd0e1, hasRoof: false, hasLava: false, hasStars: false },
    4: { skyColor: 0x260b07, fogColor: 0x3b120b, fogDensity: 0.02, ambientColor: 0x944132, ambientIntensity: 0.95, dirColor: 0xff7043, dirIntensity: 1.35, accentColor: 0xff3d00, hasRoof: false, hasLava: true, hasStars: false },
    5: { skyColor: 0x050a1c, fogColor: 0x0a1538, fogDensity: 0.011, ambientColor: 0x6785ff, ambientIntensity: 1.0, dirColor: 0xc5d8ff, dirIntensity: 1.3, accentColor: 0x38bdf8, hasRoof: false, hasLava: false, hasStars: true }
  };

  const COLOR_HEX_MAP = {
    red: 0xc62828,
    slate: 0x546e7a,
    ivory: 0xece7d8,
    blue: 0x1565c0,
    emerald: 0x047857,
    yellow: 0xeab308,
    black: 0x1e293b,
    orange: 0xea580c,
    purple: 0x6d28d9,
    sky: 0x0284c7,
    gold: 0xd4af37,
    rainbow: 0xff4444
  };

  const FINISH_PRESETS = {
    matte: { roughness: 0.84, metalness: 0.08 },
    gloss: { roughness: 0.22, metalness: 0.16 },
    metallic: { roughness: 0.26, metalness: 0.82 }
  };

  /* スタジオ視点プリセット（zoom: 1.0が全体フィット基準） */
  const STUDIO_PRESETS = {
    body: { yaw: 0.72, pitch: 0.28, zoom: 1.05 },
    front: { yaw: 0.16, pitch: 0.18, zoom: 0.95 },
    side: { yaw: Math.PI * 0.5, pitch: 0.14, zoom: 1.04 },
    back: { yaw: Math.PI - 0.22, pitch: 0.24, zoom: 0.98 },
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
  let runningState = "idle";

  let currentX = 0;
  let targetX = 0;
  let currentRoll = 0;
  let fallTimer = 0;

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
    number: "01"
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
  let backGroup = null;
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

  function createNumberPlateTexture(numStr) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 112);

    ctx.fillStyle = "#111827";
    ctx.font = 'bold 76px "Meiryo", "メイリオ", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(numStr || "", 128, 68);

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
    ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    dirLight = new THREE.DirectionalLight(0xfff6e5, 0.9);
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
      seg.position.z = 8 - i * TRACK_SEGMENT_LEN;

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
      pair.position.z = 6 - j * 5.0;

      const leftWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      leftWall.position.set(-6.6, 2.2, 0);
      leftWall.scale.set(1.1, 2.4, 1.5);
      leftWall.rotation.set(j * 0.3, j * 0.7, 0.15);
      pair.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      rightWall.position.set(6.6, 2.2, 0);
      rightWall.scale.set(1.1, 2.4, 1.5);
      rightWall.rotation.set(j * 0.5, j * 0.4, -0.15);
      pair.add(rightWall);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.5, 2.6), rockMat);
      arch.position.set(0, 7.6, 0);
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
      new THREE.PlaneGeometry(4.0, 4.8),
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

    plateTexture = createNumberPlateTexture("01");
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTexture });
    const plateGeo = new THREE.PlaneGeometry(0.68, 0.34);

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

    const isOffroad = wheelId === "offroad";
    const isGold = wheelId === "gold_spoke";
    const isNeon = wheelId === "neon_rim";

    const radius = isOffroad ? 0.34 : 0.28;
    const width = isOffroad ? 0.26 : 0.16;

    const tireMat = new THREE.MeshStandardMaterial({
      color: isOffroad ? 0x111827 : 0x334155,
      roughness: isOffroad ? 0.85 : 0.4,
      metalness: isOffroad ? 0.15 : 0.75
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xfacc15 : isNeon ? 0x38bdf8 : 0x94a3b8,
      emissive: isNeon ? 0x0ea5e9 : 0x000000,
      emissiveIntensity: isNeon ? 0.85 : 0,
      roughness: 0.28,
      metalness: 0.82
    });
    const axleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.8 });

    [-0.68, 0.68].forEach(function (az) {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.56, 10), axleMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, radius, az);
      wheelGroup.add(axle);

      [-0.72, 0.72].forEach(function (ax) {
        const wPivot = new THREE.Group();
        wPivot.position.set(ax, radius, az);

        const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
        tire.rotation.z = Math.PI / 2;
        wPivot.add(tire);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 12), hubMat);
        hub.rotation.z = Math.PI / 2;
        wPivot.add(hub);

        const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, radius * 1.45, 0.06), hubMat);
        wPivot.add(bar);

        wheelGroup.add(wPivot);
        wheelNodes.push(wPivot);
      });
    });
  }

  function rebuildFrontParts(frontId) {
    clearGroup(frontGroup);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.8 });
    const glowWarm = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const glowWhite = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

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

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.9 });
    const tailRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    [-0.52, 0.52].forEach(function (tx) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.05), tailRed);
      lamp.position.set(tx, 0.84, 1.08);
      backGroup.add(lamp);
    });

    const addWing = backId === "wing" || backId === "full_aero";
    const addMuffler = backId === "muffler" || backId === "full_aero";
    const addCarrier = backId === "carrier";

    if (addWing) {
      [-0.56, 0.56].forEach(function (sx) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.22), darkMat);
        strut.position.set(sx, 1.38, 0.92);
        strut.rotation.x = -0.2;
        backGroup.add(strut);
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.38), cartSubMat);
      blade.position.set(0, 1.62, 0.98);
      blade.rotation.x = 0.14;
      backGroup.add(blade);
      [-0.89, 0.89].forEach(function (ex) {
        const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.44), darkMat);
        endPlate.position.set(ex, 1.62, 0.98);
        backGroup.add(endPlate);
      });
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

    if (addCarrier) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.82), darkMat);
      rack.position.set(0, 1.32, 0.58);
      backGroup.add(rack);

      const chestMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7, metalness: 0.2 });
      const goldBand = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.85 });
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.5), chestMat);
      chest.position.set(0, 1.56, 0.58);
      backGroup.add(chest);

      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.54), goldBand);
      clasp.position.set(0, 1.58, 0.58);
      backGroup.add(clasp);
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

  function applyCustomization(cfg) {
    if (!cfg) return;
    activeCustom = Object.assign({}, activeCustom, cfg);

    const fp = FINISH_PRESETS[activeCustom.finish] || FINISH_PRESETS.matte;
    const isTwo = activeCustom.tone === "two";
    const subId = isTwo ? activeCustom.subColor : activeCustom.mainColor;

    if (cartMainMat) {
      cartMainMat.roughness = fp.roughness;
      cartMainMat.metalness = activeCustom.mainColor === "gold" ? 0.88 : fp.metalness;
      if (activeCustom.mainColor !== "rainbow") {
        cartMainMat.color.setHex(COLOR_HEX_MAP[activeCustom.mainColor] || 0xc62828);
      }
    }
    if (cartSubMat) {
      cartSubMat.roughness = fp.roughness;
      cartSubMat.metalness = subId === "gold" ? 0.88 : fp.metalness;
      if (subId !== "rainbow") {
        cartSubMat.color.setHex(COLOR_HEX_MAP[subId] || 0xc62828);
      }
    }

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
        plateTexture = createNumberPlateTexture(numText);
        plateMeshLeft.material.map = plateTexture;
        plateMeshLeft.material.needsUpdate = true;
      }
    }
  }

  /* #studio-viewport の空き領域（ヘッダー下〜ボタン上）を毎フレーム正確に計算 */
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
      y: Math.round(h - (areaTop + areaH)), /* WebGLは左下原点 */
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
      /* 白飛びを防いで車体の色・質感をくっきり出すスタジオ照明 */
      if (ambientLight) { ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.56; }
      if (dirLight) { dirLight.color.setHex(0xffffff); dirLight.intensity = 0.88; }
      if (studioFillLight) { studioFillLight.color.setHex(0xe0f2fe); studioFillLight.intensity = 0.36; }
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
    if (runningState === "falling") fallTimer = 0;
  }

  function resetPosition() {
    runningState = "running";
    fallTimer = 0;
    currentX = selectedSide === "right" ? 1.35 : selectedSide === "left" ? -1.35 : 0;
    targetX = currentX;
    currentRoll = 0;
    if (cartRoot) {
      cartRoot.position.set(currentX, 0.24, 3.3);
      cartRoot.rotation.set(0, 0, 0);
    }
    if (camera && currentMode === "play") {
      camera.position.set(currentX * 0.8, 3.0, 7.6);
      camera.lookAt(currentX * 0.65, 1.35, -8);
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

    if (activeCustom.mainColor === "rainbow" && cartMainMat) {
      cartMainMat.color.setHSL((elapsedTotal * 0.22) % 1, 0.82, 0.5);
    }
    const subId = activeCustom.tone === "two" ? activeCustom.subColor : activeCustom.mainColor;
    if (subId === "rainbow" && cartSubMat) {
      cartSubMat.color.setHSL(((elapsedTotal * 0.22) + 0.33) % 1, 0.82, 0.5);
    }

    const w = global.innerWidth;
    const h = global.innerHeight;

    if (currentMode === "studio") {
      studioYaw += (targetStudioYaw - studioYaw) * Math.min(1, dt * 8.5);
      studioPitch += (targetStudioPitch - studioPitch) * Math.min(1, dt * 8.5);
      studioZoom += (targetStudioZoom - studioZoom) * Math.min(1, dt * 8.5);

      /* キャンバス全体を白スタジオ色でクリア */
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, w, h);
      renderer.setClearColor(0xf8fafc, 1);
      renderer.clear();

      /* 空き枠のアスペクト比からトロッコ全体が綺麗に収まる距離を自動算出 */
      const sub = getStudioSubViewport(w, h);
      const subAspect = sub.w / Math.max(1, sub.h);
      camera.aspect = subAspect;
      camera.updateProjectionMatrix();

      const tanHalfV = Math.tan((camera.fov * Math.PI) / 360);
      const fitHeightDist = 1.68 / tanHalfV;
      const fitWidthDist = 1.85 / (tanHalfV * subAspect);
      const effDist = Math.max(fitHeightDist, fitWidthDist) * studioZoom;

      const lookY = 0.82;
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

    /* プレイモード（後方TPS視点・フル画面描画） */
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);

    let forwardSpeed = 14.5;
    if (runningState === "detour") forwardSpeed = 18.5;
    else if (runningState === "falling") forwardSpeed = 5.5;

    const moveDz = forwardSpeed * dt;
    for (let i = 0; i < trackSegments.length; i++) {
      trackSegments[i].position.z += moveDz;
      if (trackSegments[i].position.z > 12) {
        trackSegments[i].position.z -= TRACK_SEGMENT_COUNT * TRACK_SEGMENT_LEN;
      }
    }
    for (let j = 0; j < envPillars.length; j++) {
      envPillars[j].position.z += moveDz;
      if (envPillars[j].position.z > 12) {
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

    const camY = runningState === "falling" ? Math.max(1.2, 3.0 + (cartY - 0.24) * 0.45) : 3.0;
    camera.position.set(currentX * 0.78 + shakeX * 0.5, camY + shakeY * 0.5, 7.6);
    camera.lookAt(currentX * 0.65, Math.max(-6, cartY + 1.05), -8.0);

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
    applyCustomization: applyCustomization,
    resetPosition: resetPosition
  };
})(window);
