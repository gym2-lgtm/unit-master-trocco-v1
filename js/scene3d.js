/* ==========================================================================
   js/scene3d.js
   トロッコアドベンチャー：単位マスター
   Three.js リアル3D空間エンジン（3D非表示画面での完全一時停止対応）
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_CONFIGS = {
    1: { skyColor: 0x101622, fogColor: 0x141b29, fogDensity: 0.024, ambientColor: 0x4b5c78, ambientIntensity: 0.85, dirColor: 0xffc478, dirIntensity: 1.15, accentColor: 0xff9800, hasRoof: true, hasLava: false, hasStars: false },
    2: { skyColor: 0x4fa3e3, fogColor: 0x9fd0f5, fogDensity: 0.013, ambientColor: 0x9ec5e8, ambientIntensity: 1.05, dirColor: 0xfff3d6, dirIntensity: 1.55, accentColor: 0xffb74d, hasRoof: false, hasLava: false, hasStars: false },
    3: { skyColor: 0x1e3836, fogColor: 0x2b4f4b, fogDensity: 0.018, ambientColor: 0x6ea399, ambientIntensity: 0.95, dirColor: 0xdff7e8, dirIntensity: 1.3, accentColor: 0x4dd0e1, hasRoof: false, hasLava: false, hasStars: false },
    4: { skyColor: 0x260b07, fogColor: 0x3b120b, fogDensity: 0.021, ambientColor: 0x8c3a2b, ambientIntensity: 0.95, dirColor: 0xff7043, dirIntensity: 1.4, accentColor: 0xff3d00, hasRoof: false, hasLava: true, hasStars: false },
    5: { skyColor: 0x050a1c, fogColor: 0x0a1538, fogDensity: 0.012, ambientColor: 0x5c7cfa, ambientIntensity: 1.0, dirColor: 0xc5d8ff, dirIntensity: 1.35, accentColor: 0x38bdf8, hasRoof: false, hasLava: false, hasStars: true }
  };

  const BODY_COLOR_MAP = {
    red: 0xd84315,
    blue: 0x1d4ed8,
    emerald: 0x059669,
    black: 0x1e293b,
    gold: 0xeab308,
    rainbow: 0xff4444
  };

  const SPARK_COLOR_MAP = {
    yellow: 0xffd54f,
    lightning: 0x38bdf8,
    flame: 0xf97316,
    rainbow: 0x22d3ee
  };

  const LIGHT_PRESET_MAP = {
    warm: { color: 0xfff4cc, intensity: 2.2 },
    ice: { color: 0xbae6fd, intensity: 2.5 },
    gold: { color: 0xfde047, intensity: 2.6 },
    laser: { color: 0xffffff, intensity: 3.1 }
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

  let currentQuality = "medium";
  let selectedSide = "center";
  let runningState = "idle";

  let currentX = 0;
  let targetX = 0;
  let currentRoll = 0;
  let fallTimer = 0;

  let customBodyId = "red";
  let customSparkId = "yellow";
  let customLightId = "warm";

  let ambientLight = null;
  let dirLight = null;
  let headlampLight = null;
  let areaAccentLight = null;

  let trackGroup = null;
  let envGroup = null;
  let cartGroup = null;
  let cartBodyMat = null;
  let starField = null;
  let lavaPlane = null;
  let sparkSystem = null;
  let sparkMat = null;

  const trackSegments = [];
  const envPillars = [];
  const TRACK_SEGMENT_LEN = 4.0;
  const TRACK_SEGMENT_COUNT = 22;
  const SPARK_MAX = 90;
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

  function init(canvasEl) {
    if (initialized) return;
    canvas = canvasEl || document.getElementById("trocco-canvas");
    if (!canvas || typeof THREE === "undefined") return;

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(AREA_CONFIGS[1].skyColor);
    scene.fog = new THREE.FogExp2(AREA_CONFIGS[1].fogColor, AREA_CONFIGS[1].fogDensity);

    camera = new THREE.PerspectiveCamera(58, global.innerWidth / global.innerHeight, 0.1, 180);
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 1.8, -14);

    setupLights();
    buildTrackSystem();
    buildEnvironmentProps();
    buildTroccoCart();
    buildSparkParticles();

    setQuality(currentQuality);
    setArea(1);
    applyCustomization({ body: customBodyId, spark: customSparkId, light: customLightId });

    global.addEventListener("resize", handleResize);
    initialized = true;
  }

  function setupLights() {
    ambientLight = new THREE.AmbientLight(0x607080, 0.9);
    scene.add(ambientLight);

    dirLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    dirLight.position.set(12, 24, 14);
    dirLight.castShadow = true;
    scene.add(dirLight);

    headlampLight = new THREE.SpotLight(0xfff4cc, 2.2, 46, Math.PI * 0.28, 0.45, 1.0);
    headlampLight.position.set(0, 2.4, 4.2);
    headlampLight.target.position.set(0, 1.5, -18);
    scene.add(headlampLight);
    scene.add(headlampLight.target);

    areaAccentLight = new THREE.PointLight(0xff9800, 1.5, 38);
    areaAccentLight.position.set(0, 3.5, -10);
    scene.add(areaAccentLight);
  }

  function buildTrackSystem() {
    trackGroup = new THREE.Group();
    scene.add(trackGroup);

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

      trackGroup.add(seg);
      trackSegments.push(seg);
    }
  }

  function buildEnvironmentProps() {
    envGroup = new THREE.Group();
    scene.add(envGroup);

    const rockTex = getPbrTextures("rock_wall", [82, 74, 68], 34, "stone", 2, 3);
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex.map, roughness: 0.9, metalness: 0.06 });

    for (let i = 0; i < 18; i++) {
      const pair = new THREE.Group();
      pair.position.z = 6 - i * 5.0;

      const leftWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      leftWall.position.set(-6.6, 2.2, 0);
      leftWall.scale.set(1.1, 2.4, 1.5);
      leftWall.rotation.set(i * 0.3, i * 0.7, 0.15);
      pair.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      rightWall.position.set(6.6, 2.2, 0);
      rightWall.scale.set(1.1, 2.4, 1.5);
      rightWall.rotation.set(i * 0.5, i * 0.4, -0.15);
      pair.add(rightWall);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.5, 2.6), rockMat);
      arch.position.set(0, 7.6, 0);
      arch.name = "caveRoof";
      pair.add(arch);

      envGroup.add(pair);
      envPillars.push(pair);
    }

    lavaPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 140), new THREE.MeshBasicMaterial({ color: 0xff3d00 }));
    lavaPlane.rotation.x = -Math.PI / 2;
    lavaPlane.position.set(0, -4.5, -45);
    lavaPlane.visible = false;
    scene.add(lavaPlane);

    const starCount = 900;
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
    scene.add(starField);
  }

  function buildTroccoCart() {
    cartGroup = new THREE.Group();
    cartGroup.position.set(0, 0.45, 3.9);
    scene.add(cartGroup);

    cartBodyMat = new THREE.MeshStandardMaterial({ color: 0xd84315, roughness: 0.35, metalness: 0.62 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.28, metalness: 0.78 });

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.58, 0.14), cartBodyMat);
    frontWall.position.set(0, 0.26, -0.78);
    cartGroup.add(frontWall);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.22), trimMat);
    topBar.position.set(0, 0.57, -0.78);
    cartGroup.add(topBar);

    [-0.7, 0.7].forEach(function (sx) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 1.55), cartBodyMat);
      sideRail.position.set(sx, 0.26, 0);
      cartGroup.add(sideRail);
    });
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
      size: 0.2,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    sparkSystem = new THREE.Points(geo, sparkMat);
    scene.add(sparkSystem);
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
    if (!sparkSystem) return;
    const posAttr = sparkSystem.geometry.attributes.position;
    const spawnX = side === "right" ? 1.35 : side === "left" ? -1.35 : 0;
    const count = currentQuality === "low" ? 28 : currentQuality === "medium" ? 55 : SPARK_MAX;

    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, spawnX + (Math.random() - 0.5) * 0.7, 0.22, 2.8 + (Math.random() - 0.5) * 0.8);
      sparkVelocities[i].set((Math.random() - 0.5) * 5.4, 1.8 + Math.random() * 4.4, 2.0 + Math.random() * 4.5);
      sparkAges[i] = 0;
    }
    posAttr.needsUpdate = true;
  }

  function applyCustomization(equipped) {
    if (!equipped) return;
    customBodyId = equipped.body || "red";
    customSparkId = equipped.spark || "yellow";
    customLightId = equipped.light || "warm";

    if (cartBodyMat && customBodyId !== "rainbow") {
      cartBodyMat.color.setHex(BODY_COLOR_MAP[customBodyId] || 0xd84315);
      cartBodyMat.metalness = customBodyId === "gold" ? 0.88 : 0.6;
      cartBodyMat.roughness = customBodyId === "gold" ? 0.22 : 0.36;
    }
    if (sparkMat && customSparkId !== "rainbow") {
      sparkMat.color.setHex(SPARK_COLOR_MAP[customSparkId] || 0xffd54f);
    }
    if (headlampLight) {
      const lp = LIGHT_PRESET_MAP[customLightId] || LIGHT_PRESET_MAP.warm;
      headlampLight.color.setHex(lp.color);
      headlampLight.intensity = lp.intensity;
    }
  }

  function setQuality(quality) {
    currentQuality = quality === "high" || quality === "low" ? quality : "medium";
    if (!renderer) return;
    const maxDpr = currentQuality === "high" ? 2.0 : currentQuality === "medium" ? 1.5 : 1.0;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, maxDpr));
    renderer.setSize(global.innerWidth, global.innerHeight, false);
    const enableShadow = currentQuality === "high";
    renderer.shadowMap.enabled = enableShadow;
    if (dirLight) dirLight.castShadow = enableShadow;
  }

  function setArea(areaIndex) {
    const id = Math.max(1, Math.min(5, Number(areaIndex) || 1));
    const cfg = AREA_CONFIGS[id];
    if (!scene || !cfg) return;

    scene.background = new THREE.Color(cfg.skyColor);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    if (ambientLight) {
      ambientLight.color.setHex(cfg.ambientColor);
      ambientLight.intensity = cfg.ambientIntensity;
    }
    if (dirLight) {
      dirLight.color.setHex(cfg.dirColor);
      dirLight.intensity = cfg.dirIntensity;
    }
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
    if (camera) {
      camera.position.set(currentX, 2.35, 6.2);
      camera.rotation.set(0, 0, 0);
      camera.lookAt(currentX * 0.45, 1.85, -14);
    }
    if (cartGroup) {
      cartGroup.position.set(currentX, 0.45, 3.9);
      cartGroup.rotation.set(0, 0, 0);
    }
  }

  function handleResize() {
    if (!renderer || !camera) return;
    camera.aspect = global.innerWidth / global.innerHeight;
    camera.updateProjectionMatrix();
    setQuality(currentQuality);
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

    if (customBodyId === "rainbow" && cartBodyMat) {
      cartBodyMat.color.setHSL((elapsedTotal * 0.25) % 1, 0.85, 0.52);
    }
    if (customSparkId === "rainbow" && sparkMat) {
      sparkMat.color.setHSL((elapsedTotal * 1.4) % 1, 0.95, 0.6);
    }

    let forwardSpeed = 14.0;
    if (runningState === "idle") forwardSpeed = 5.5;
    else if (runningState === "detour") forwardSpeed = 18.5;
    else if (runningState === "falling") forwardSpeed = 5.0;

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
    if (starField && starField.visible) {
      starField.rotation.z += dt * 0.025;
    }

    const prevX = currentX;
    currentX += (targetX - currentX) * Math.min(1, dt * 11.0);
    const lateralVel = (currentX - prevX) / dt;
    currentRoll += (-lateralVel * 0.045 - currentRoll) * Math.min(1, dt * 10.0);

    let camY = 2.35;
    let extraShakeX = 0;
    let extraShakeY = 0;

    if (runningState === "detour") {
      extraShakeX = Math.sin(elapsedTotal * 58) * 0.14;
      extraShakeY = Math.cos(elapsedTotal * 72) * 0.12;
      currentRoll += Math.sin(elapsedTotal * 26) * 0.04;
    } else if (runningState === "running") {
      extraShakeY = Math.sin(elapsedTotal * 28) * 0.018;
    }

    if (runningState === "falling") {
      fallTimer += dt;
      if (fallTimer < 0.45) {
        camY = 2.35 + Math.sin((fallTimer / 0.45) * Math.PI) * 0.42;
        currentRoll += dt * 0.45;
      } else {
        const dropT = fallTimer - 0.45;
        camY = 2.35 - dropT * dropT * 14.5;
        currentRoll += dt * 1.4;
      }
    }

    if (cartGroup) {
      cartGroup.position.set(currentX + extraShakeX * 0.6, camY - 1.9 + extraShakeY, 3.9);
      cartGroup.rotation.z = currentRoll * 1.3;
      cartGroup.rotation.x = runningState === "falling" && fallTimer >= 0.45 ? -(fallTimer - 0.45) * 1.1 : 0;
    }

    camera.position.set(currentX + extraShakeX, camY + extraShakeY, 6.2);
    camera.lookAt(currentX * 0.45, camY - 0.5, -14);
    camera.rotation.z += currentRoll;

    if (headlampLight) {
      headlampLight.position.set(currentX, camY, 4.2);
      headlampLight.target.position.set(currentX * 0.6, camY - 0.8, -18);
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
    setQuality: setQuality,
    setArea: setArea,
    setSelectedSide: setSelectedSide,
    setRunningState: setRunningState,
    triggerSparkBurst: triggerSparkBurst,
    applyCustomization: applyCustomization,
    resetPosition: resetPosition
  };
})(window);
