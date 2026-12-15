/* ============================================================================
   ARELITA // 3D FUI GRID HOLOGRAPHIC TOPOGRAPHIC CARTOGRAPHY ENGINE
   - True 3D depth-occluded wireframe terrain mesh draped over exact map contours
   - Pure Monochrome AZURE BLUE & CRIMSON RED editions (zero rainbow clutter)
   - Interactive 3D Orbit (Yaw/Pitch), Pan, Zoom, Hover/Click Picking & PNG Export
   ============================================================================ */
(function () {
  "use strict";

  const DATA = window.ARELITA_MAP_DATA;
  if (!DATA) return;

  const MAP_W = DATA.meta.viewBox[0]; // 1200
  const MAP_H = DATA.meta.viewBox[1]; // 840

  const SECTOR_META = {
    world: {
      code: "SECTOR 00 // ORBITAL FUI TERRAIN MESH",
      title: "現界全景星圖",
      en: "MORTAL REALM — 3D TOPOGRAPHIC WIREFRAME",
      watermark: "ARELITA // FUI GRID",
      defaultYaw: 0,
      defaultPitch: 42,
      defaultZoom: 0.98,
      gridCols: 186,
      gridRows: 130,
      elevScale: 62,
      defaultTitle: "亞雷利塔・現界全景",
      defaultEn: "MORTAL REALM — FUI GRID PROJECTION",
      defaultDesc:
        "以 3D 拓撲線框全息網格重構現界全域地貌，涵蓋艾爾利亞、巴洛菲爾、埃爾曼特三大主大陸、三大戰略島國（魔風島、龍皇島、拉姆斯特雷島）、南北極寒冰原與星圖邊緣相連的遺忘之地。\n\n左鍵拖曳平移、右鍵（或切換旋轉模式）可 360° 旋轉傾斜 3D 地形網格；點擊任一國土鎖定詳細戰術檔案，雙擊大陸可進入精密 3D 地形掃描。"
    },
    aelria: {
      code: "SECTOR 01 // AELRIA 3D TOPOGRAPHY",
      title: "艾爾利亞大陸",
      en: "AELRIA CONTINENT — 08 SOVEREIGN ZONES",
      watermark: "FUI GRID // AELRIA",
      defaultYaw: -22,
      defaultPitch: 48,
      defaultZoom: 1.08,
      gridCols: 158,
      gridRows: 112,
      elevScale: 96
    },
    balofil: {
      code: "SECTOR 02 // BALOFIL 3D TOPOGRAPHY",
      title: "巴洛菲爾大陸",
      en: "BALOFIL CONTINENT — 06 SOVEREIGN ZONES",
      watermark: "FUI GRID // BALOFIL",
      defaultYaw: -20,
      defaultPitch: 48,
      defaultZoom: 1.08,
      gridCols: 158,
      gridRows: 112,
      elevScale: 96
    },
    elmant: {
      code: "SECTOR 03 // ELMANT 3D TOPOGRAPHY",
      title: "埃爾曼特大陸",
      en: "ELMANT CONTINENT — ELEMENTAL PENTAD",
      watermark: "FUI GRID // ELMANT",
      defaultYaw: -24,
      defaultPitch: 48,
      defaultZoom: 1.06,
      gridCols: 158,
      gridRows: 112,
      elevScale: 98
    }
  };

  const state = {
    sector: "world",
    palette: document.documentElement.getAttribute("data-pgr-palette") || "blue",
    selectedId: null,
    hoveredId: null,
    searchQuery: "",
    dragTool: "pan", // "pan" | "orbit"
    autoOrbit: false,
    layers: {
      fiducials: true,
      borders: true,
      routes: true,
      labels: true,
      oceanGrid: false,
      view3d: true
    },
    cam: {
      yaw: 0,
      pitch: 42,
      zoom: 0.98,
      panX: 0,
      panY: 0,
      targetYaw: 0,
      targetPitch: 42,
      targetZoom: 0.98,
      targetPanX: 0,
      targetPanY: 0
    },
    pointer: {
      down: false,
      btn: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
      screenX: -1,
      screenY: -1
    },
    time: 0
  };

  // Flat lookup of all territories
  const regionLookup = new Map();
  function indexRegions() {
    regionLookup.clear();
    Object.values(DATA.worldExtras).forEach((item) => {
      regionLookup.set(item.id, { ...item, parentSector: "world", continentId: null });
    });
    Object.values(DATA.continents).forEach((cont) => {
      cont.regions.forEach((reg) => {
        regionLookup.set(reg.id, {
          ...reg,
          parentSector: cont.id,
          continentId: cont.id,
          continentName: cont.name
        });
      });
    });
  }

  // DOM refs
  const els = {
    canvas: document.getElementById("holoMapCanvas"),
    viewport: document.getElementById("holoViewport"),
    tooltip: document.getElementById("holoTooltip"),
    leftPanel: document.getElementById("holoLeftPanel"),
    rightPanel: document.getElementById("holoRightPanel"),
    territoryList: document.getElementById("territoryList"),
    searchInput: document.getElementById("territorySearchInput"),
    dossierScroll: document.getElementById("dossierScroll"),
    hudCode: document.getElementById("hudSectorCode"),
    hudTitle: document.getElementById("hudSectorTitle"),
    hudEn: document.getElementById("hudSectorEn"),
    watermark: document.getElementById("holoBgWatermark"),
    coordLat: document.getElementById("coordLat"),
    coordLon: document.getElementById("coordLon"),
    zoomReadout: document.getElementById("zoomReadout"),
    angleReadout: document.getElementById("modeReadout"),
    bottomModeLabel: document.getElementById("bottomPaletteLabel")
  };

  const ctx = els.canvas ? els.canvas.getContext("2d") : null;

  // ==================== DETERMINISTIC FRACTAL NOISE ====================
  function hash2(ix, iy) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  // Ridged multifractal for sharp alpine peaks like Image 4 (FUI GRID)
  function ridgedFbm(x, y, octaves) {
    let sum = 0;
    let amp = 0.56;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = smoothNoise(x * freq, y * freq);
      const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
      sum += ridge * ridge * amp;
      norm += amp;
      freq *= 2.08;
      amp *= 0.48;
    }
    return sum / norm;
  }

  function softFbm(x, y, octaves) {
    let sum = 0;
    let amp = 0.55;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += smoothNoise(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2.02;
      amp *= 0.5;
    }
    return sum / norm;
  }

  // ==================== SVG PATH PARSER (for 3D elevated borders) ====================
  function parseTransform(trStr) {
    if (!trStr) return { tx: 0, ty: 0, sc: 1 };
    const m = trStr.match(/translate\(([-\d.]+),\s*([-\d.]+)\)\s*scale\(([-\d.]+)\)/);
    if (!m) return { tx: 0, ty: 0, sc: 1 };
    return { tx: parseFloat(m[1]), ty: parseFloat(m[2]), sc: parseFloat(m[3]) };
  }

  function parsePolygonPath(d, tr, stepDist) {
    const tokens = d.replace(/[MZ]/gi, "").trim().split(/[L\s]+/);
    const raw = [];
    for (let i = 0; i < tokens.length; i++) {
      const parts = tokens[i].split(",");
      if (parts.length === 2) {
        const px = parseFloat(parts[0]) * tr.sc + tr.tx;
        const py = parseFloat(parts[1]) * tr.sc + tr.ty;
        if (!Number.isNaN(px) && !Number.isNaN(py)) raw.push([px, py]);
      }
    }
    if (raw.length < 3) return [];
    // Subdivide long edges so border smoothly drapes over 3D hills
    const pts = [];
    for (let i = 0; i < raw.length; i++) {
      const a = raw[i];
      const b = raw[(i + 1) % raw.length];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.ceil(dist / stepDist));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return pts;
  }

  // ==================== SECTOR 3D MESH CACHE ====================
  let mesh = null;

  function buildSectorMesh(sectorId) {
    const meta = SECTOR_META[sectorId];
    const cols = meta.gridCols;
    const rows = meta.gridRows;
    const total = cols * rows;

    // 1. Collect all renderable polygons for this sector
    const entries = []; // { id, reg, continentId, paths, tr, colorIdx }
    const idByIndex = [null]; // 1-based lookup

    function pushRegion(reg, continentId, trStr) {
      let idx = idByIndex.indexOf(reg.id);
      if (idx === -1) {
        idx = idByIndex.length;
        idByIndex.push(reg.id);
      }
      entries.push({
        id: reg.id,
        reg,
        continentId,
        tr: parseTransform(trStr),
        idx
      });
    }

    if (sectorId === "world") {
      ["polar_north", "polar_south", "forgotten"].forEach((k) => {
        pushRegion(DATA.worldExtras[k], null, null);
      });
      Object.values(DATA.continents).forEach((cont) => {
        cont.regions.forEach((reg) => {
          pushRegion(reg, cont.id, cont.worldTransform);
          if (cont.worldTransformWrap) {
            pushRegion(reg, cont.id, cont.worldTransformWrap);
          }
        });
      });
      ["ramstrel", "mofeng", "dragon"].forEach((k) => {
        pushRegion(DATA.worldExtras[k], null, null);
      });
    } else {
      const cont = DATA.continents[sectorId];
      if (cont) {
        cont.regions.forEach((reg) => pushRegion(reg, cont.id, null));
      }
    }

    // 2. Rasterize exact region IDs onto an offscreen canvas of size (cols x rows)
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.clearRect(0, 0, cols, rows);
    octx.imageSmoothingEnabled = false;

    const sx = cols / MAP_W;
    const sy = rows / MAP_H;

    entries.forEach((ent) => {
      octx.save();
      octx.scale(sx, sy);
      octx.translate(ent.tr.tx, ent.tr.ty);
      octx.scale(ent.tr.sc, ent.tr.sc);
      // Encode 1-based index into R channel directly (with full alpha)
      octx.fillStyle = `rgb(${ent.idx}, 0, 255)`;
      octx.strokeStyle = `rgb(${ent.idx}, 0, 255)`;
      octx.lineWidth = sectorId === "world" ? 2.5 / ent.tr.sc : 1.5;
      (ent.reg.paths || []).forEach((d) => {
        const p2d = new Path2D(d);
        octx.fill(p2d);
        octx.stroke(p2d);
      });
      octx.restore();
    });

    const imgData = octx.getImageData(0, 0, cols, rows).data;
    const regGrid = new Uint8Array(total);
    const landMask = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      const a = imgData[i * 4 + 3];
      const r = imgData[i * 4];
      if (a > 128 && r > 0 && r < idByIndex.length) {
        regGrid[i] = r;
        landMask[i] = 1;
      }
    }

    // 3. Fast 2-pass Chamfer Distance Transform from coastline (for organic mountain slopes)
    const dist = new Float32Array(total);
    const INF = 9999;
    for (let i = 0; i < total; i++) {
      dist[i] = landMask[i] ? INF : 0;
    }
    // Forward pass
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let d = dist[i];
        if (d === 0) continue;
        if (x > 0) d = Math.min(d, dist[i - 1] + 1);
        if (y > 0) d = Math.min(d, dist[i - cols] + 1);
        if (x > 0 && y > 0) d = Math.min(d, dist[i - cols - 1] + 1.414);
        if (x < cols - 1 && y > 0) d = Math.min(d, dist[i - cols + 1] + 1.414);
        dist[i] = d;
      }
    }
    // Backward pass
    for (let y = rows - 1; y >= 0; y--) {
      for (let x = cols - 1; x >= 0; x--) {
        const i = y * cols + x;
        let d = dist[i];
        if (d === 0) continue;
        if (x < cols - 1) d = Math.min(d, dist[i + 1] + 1);
        if (y < rows - 1) d = Math.min(d, dist[i + cols] + 1);
        if (x < cols - 1 && y < rows - 1) d = Math.min(d, dist[i + cols + 1] + 1.414);
        if (x > 0 && y < rows - 1) d = Math.min(d, dist[i + cols - 1] + 1.414);
        dist[i] = d;
      }
    }

    // 4. Sculpt procedural 3D elevation heightfield Z(gx, gy)
    const elev = new Float32Array(total);
    const elevScale = meta.elevScale;
    const rampDist = sectorId === "world" ? 8.5 : 13.5;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!landMask[i]) {
          elev[i] = 0;
          continue;
        }
        const rid = idByIndex[regGrid[i]];
        const reg = regionLookup.get(rid);
        const cat = reg ? reg.category : "nation";

        // Smooth coastal ramp from 0 at shoreline to 1 inland
        const coastFactor = Math.pow(Math.min(1, dist[i] / rampDist), 0.72);
        const nx = (x / cols) * (sectorId === "world" ? 13.0 : 8.2);
        const ny = (y / rows) * (sectorId === "world" ? 9.2 : 6.0);

        const ridge = ridgedFbm(nx + 3.1, ny + 7.4, 4);
        const swell = softFbm(nx * 0.55 + 11.2, ny * 0.55 + 2.8, 3);

        let h = (ridge * 0.72 + swell * 0.28) * coastFactor;

        // Lore-specific topographic sculpting
        if (rid === "dragon") {
          h = (0.38 + ridge * 0.95) * Math.min(1, dist[i] / 3.0);
        } else if (rid === "mofeng" || rid === "ramstrel") {
          h = (0.28 + ridge * 0.65) * Math.min(1, dist[i] / 2.6);
        } else if (cat === "polar") {
          h = (0.18 + swell * 0.42 + ridge * 0.18) * coastFactor;
        } else if (cat === "void") {
          // Sharp jagged crystalline void distortion
          const spike = ridgedFbm(nx * 2.1 + 19.3, ny * 2.1 + 5.7, 3);
          h = (0.24 + spike * 0.86) * Math.min(1, dist[i] / 4.5);
        } else if (rid === "yueqiong") {
          // Calm central caldera basin in Elmant
          h = (0.16 + swell * 0.34) * coastFactor;
        } else if (rid === "old_ruins" || rid === "jialaer" || rid === "kamila") {
          // Stepped ancient plateaus & fractured ridges
          h = (0.22 + ridge * 0.58) * coastFactor;
        } else {
          // Dramatic dramatic alpine ridges like Image 4 FUI GRID
          h = Math.pow(h, 0.92) * 1.12;
        }

        // Subtle lift at shoreline so even narrow islands pop cleanly off ocean plane
        elev[i] = (0.06 + h) * elevScale;
      }
    }

    // 5. One gentle smoothing pass on interior heights for flowing FUI wireframe lines
    const elevSmooth = new Float32Array(total);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!landMask[i]) {
          elevSmooth[i] = 0;
          continue;
        }
        let acc = elev[i] * 4;
        let wsum = 4;
        if (x > 0 && landMask[i - 1]) { acc += elev[i - 1]; wsum++; }
        if (x < cols - 1 && landMask[i + 1]) { acc += elev[i + 1]; wsum++; }
        if (y > 0 && landMask[i - cols]) { acc += elev[i - cols]; wsum++; }
        if (y < rows - 1 && landMask[i + cols]) { acc += elev[i + cols]; wsum++; }
        elevSmooth[i] = acc / wsum;
      }
    }

    // 6. Pre-sample elevated 3D country boundary polylines
    const borderPolys = [];
    const step = sectorId === "world" ? 12 : 10;
    entries.forEach((ent) => {
      (ent.reg.paths || []).forEach((d) => {
        const pts = parsePolygonPath(d, ent.tr, step);
        if (pts.length >= 3) {
          borderPolys.push({
            id: ent.id,
            category: ent.reg.category || "nation",
            pts
          });
        }
      });
    });

    // 7. Compute labels & beacons in world/sector coords
    const markers = [];
    if (sectorId === "world") {
      Object.values(DATA.continents).forEach((cont) => {
        markers.push({
          id: cont.id,
          isContinent: true,
          x: cont.worldLabel[0],
          y: cont.worldLabel[1],
          title: cont.name,
          sub: cont.en.split(" ")[0]
        });
      });
      ["mofeng", "dragon", "ramstrel"].forEach((k) => {
        const isl = DATA.worldExtras[k];
        markers.push({
          id: isl.id,
          isIsland: true,
          x: isl.beacon[0],
          y: isl.beacon[1],
          title: isl.shortName,
          sub: isl.code.split("//")[0].trim()
        });
      });
      markers.push({ id: "polar_north", isMinor: true, x: 612, y: 48, title: "極寒之地", sub: "ARCTIC" });
      markers.push({ id: "polar_south", isMinor: true, x: 436, y: 804, title: "極寒之地", sub: "ANTARCTIC" });
      markers.push({ id: "forgotten", isMinor: true, x: 142, y: 92, title: "遺忘之地", sub: "NW" });
      markers.push({ id: "forgotten", isMinor: true, x: 1138, y: 742, title: "遺忘之地", sub: "SE" });
      markers.push({ id: "balofil", isMinor: true, x: 40, y: 294, title: "巴洛菲爾", sub: "WRAP" });
    } else {
      const cont = DATA.continents[sectorId];
      if (cont) {
        cont.regions.forEach((reg) => {
          const pos = reg.beacon || reg.labelPos || [600, 420];
          markers.push({
            id: reg.id,
            category: reg.category,
            x: pos[0],
            y: pos[1],
            title: reg.shortName,
            sub: reg.code.split("//")[0].trim()
          });
          if (reg.labelPos2) {
            markers.push({
              id: reg.id,
              category: reg.category,
              x: reg.labelPos2[0],
              y: reg.labelPos2[1],
              title: reg.shortName,
              sub: "VOID"
            });
          }
          if (reg.id === "dongmiya") {
            markers.push({
              id: reg.id,
              category: reg.category,
              x: 1020,
              y: 500,
              title: "東彌亞離島",
              sub: "ISLE"
            });
          }
        });
      }
    }

    // 8. Center bounding box of non-empty land for continents so 3D sculpture floats dead-center
    let minX = MAP_W, maxX = 0, minY = MAP_H, maxY = 0;
    if (sectorId === "world") {
      minX = 0; maxX = MAP_W; minY = 0; maxY = MAP_H;
    } else {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (landMask[y * cols + x]) {
            const wx = (x / (cols - 1)) * MAP_W;
            const wy = (y / (rows - 1)) * MAP_H;
            if (wx < minX) minX = wx;
            if (wx > maxX) maxX = wx;
            if (wy < minY) minY = wy;
            if (wy > maxY) maxY = wy;
          }
        }
      }
    }
    const centerX = (minX + maxX) * 0.5;
    const centerY = (minY + maxY) * 0.5;

    mesh = {
      sectorId,
      cols,
      rows,
      regGrid,
      landMask,
      elev: elevSmooth,
      idByIndex,
      borderPolys,
      markers,
      centerX,
      centerY,
      elevScale,
      projX: new Float32Array(total),
      projY: new Float32Array(total)
    };
  }

  function sampleElev(wx, wy) {
    if (!mesh) return 0;
    const gx = Math.max(0, Math.min(mesh.cols - 1, (wx / MAP_W) * (mesh.cols - 1)));
    const gy = Math.max(0, Math.min(mesh.rows - 1, (wy / MAP_H) * (mesh.rows - 1)));
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const x1 = Math.min(mesh.cols - 1, x0 + 1), y1 = Math.min(mesh.rows - 1, y0 + 1);
    const fx = gx - x0, fy = gy - y0;
    const e00 = mesh.elev[y0 * mesh.cols + x0];
    const e10 = mesh.elev[y0 * mesh.cols + x1];
    const e01 = mesh.elev[y1 * mesh.cols + x0];
    const e11 = mesh.elev[y1 * mesh.cols + x1];
    return (e00 * (1 - fx) + e10 * fx) * (1 - fy) + (e01 * (1 - fx) + e11 * fx) * fy;
  }

  // ==================== 3D CAMERA PROJECTION ====================
  function getCameraBasis(cw, ch) {
    const yawRad = (state.cam.yaw * Math.PI) / 180;
    const pitchRad = (state.cam.pitch * Math.PI) / 180;
    const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
    const cosP = Math.cos(pitchRad), sinP = Math.sin(pitchRad);

    // Base scale fits map cleanly inside viewport
    const fitScale = Math.min(cw / (MAP_W * 1.06), ch / (MAP_H * 1.06)) * state.cam.zoom;
    const fovDist = 2200; // subtle architectural FUI perspective
    const cx = cw * 0.5 + state.cam.panX;
    const cy = ch * 0.52 + state.cam.panY;

    return { cosY, sinY, cosP, sinP, fitScale, fovDist, cx, cy };
  }

  function projectPoint(wx, wy, wz, basis) {
    const dx = wx - mesh.centerX;
    const dy = wy - mesh.centerY;

    // Rotate around Z (yaw)
    const rx = dx * basis.cosY - dy * basis.sinY;
    const ry = dx * basis.sinY + dy * basis.cosY;

    // Tilt around X (pitch): pitch=0 is top-down 2D, pitch=50 is iconic 3D FUI angle
    const ty = ry * basis.cosP - wz * basis.sinP;
    const tz = ry * basis.sinP + wz * basis.cosP;

    const persp = basis.fovDist / (basis.fovDist - tz * 0.72);
    return {
      sx: basis.cx + rx * basis.fitScale * persp,
      sy: basis.cy + ty * basis.fitScale * persp,
      depth: tz,
      persp
    };
  }

  // Inverse ray-plane / nearest-vertex hit test for mouse picking on 3D mesh!
  function pickRegionAtScreen(mx, my, cw, ch) {
    if (!mesh) return null;
    const basis = getCameraBasis(cw, ch);
    let bestDist = 26; // px threshold
    let bestId = null;
    let bestDepth = -1e9;

    const cols = mesh.cols;
    const rows = mesh.rows;
    const px = mesh.projX;
    const py = mesh.projY;

    // Scan land vertices (fast ~20k checks, <0.4ms)
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const rIdx = mesh.regGrid[i];
        if (!rIdx) continue;
        const ddx = px[i] - mx;
        const ddy = py[i] - my;
        const d = Math.abs(ddx) + Math.abs(ddy);
        if (d < bestDist) {
          // Prefer closer-to-camera ridge when overlapping
          const wx = (x / (cols - 1)) * MAP_W;
          const wy = (y / (rows - 1)) * MAP_H;
          const p = projectPoint(wx, wy, mesh.elev[i], basis);
          if (d < bestDist - 4 || p.depth > bestDepth) {
            bestDist = d;
            bestDepth = p.depth;
            bestId = mesh.idByIndex[rIdx];
          }
        }
      }
    }
    return bestId;
  }

  function screenToFlatCoords(mx, my, cw, ch) {
    if (!mesh) return { lat: 0, lon: 0 };
    const basis = getCameraBasis(cw, ch);
    // Approximate inverse onto z=0 plane
    const rx = (mx - basis.cx) / basis.fitScale;
    const ry = (my - basis.cy) / (basis.fitScale * Math.max(0.25, basis.cosP));
    const dx = rx * basis.cosY + ry * basis.sinY;
    const dy = -rx * basis.sinY + ry * basis.cosY;
    const wx = mesh.centerX + dx;
    const wy = mesh.centerY + dy;
    const lat = Math.max(-90, Math.min(90, 90 - (wy / MAP_H) * 180));
    const lon = Math.max(-180, Math.min(180, (wx / MAP_W) * 360 - 180));
    return { lat, lon };
  }

  // ==================== PALETTE COLOR SYSTEM (PURE MONOCHROME BLUE / RED) ====================
  function getTheme() {
    if (state.palette === "red") {
      return {
        bg: "#090607",
        bgRadial: "rgba(224, 26, 34, 0.11)",
        fiducial: "rgba(255, 110, 115, 0.28)",
        oceanGrid: "rgba(255, 42, 50, 0.085)",
        quadBaseFill: [12, 7, 9],
        primaryRgb: [255, 42, 52],
        peakRgb: [255, 224, 226],
        borderMain: "rgba(255, 130, 136, 0.92)",
        borderActive: "#ffffff",
        borderVoid: "rgba(255, 185, 195, 0.88)",
        borderRuins: "rgba(255, 120, 105, 0.72)",
        equator: "rgba(255, 110, 115, 0.58)",
        route: "rgba(255, 78, 86, 0.62)",
        routeHostile: "rgba(255, 210, 210, 0.82)",
        labelMain: "#ffffff",
        labelSub: "rgba(255, 125, 132, 0.92)",
        reticle: "#ff2a32",
        glow: "rgba(255, 42, 50, 0.55)"
      };
    }
    return {
      bg: "#060910",
      bgRadial: "rgba(0, 196, 255, 0.11)",
      fiducial: "rgba(130, 230, 255, 0.28)",
      oceanGrid: "rgba(0, 224, 255, 0.085)",
      quadBaseFill: [7, 11, 18],
      primaryRgb: [0, 232, 255],
      peakRgb: [215, 252, 255],
      borderMain: "rgba(135, 244, 255, 0.92)",
      borderActive: "#ffffff",
      borderVoid: "rgba(195, 240, 255, 0.88)",
      borderRuins: "rgba(120, 200, 240, 0.72)",
      equator: "rgba(0, 240, 255, 0.55)",
      route: "rgba(0, 235, 255, 0.62)",
      routeHostile: "rgba(220, 250, 255, 0.85)",
      labelMain: "#ffffff",
      labelSub: "rgba(115, 236, 255, 0.92)",
      reticle: "#00f0ff",
      glow: "rgba(0, 240, 255, 0.55)"
    };
  }

  function lerpRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  // ==================== MAIN 60FPS FUI GRID RENDERER ====================
  function renderFrame(targetCtx, cw, ch, isExport = false) {
    if (!mesh || !targetCtx) return;
    const T = getTheme();
    const basis = getCameraBasis(cw, ch);
    const cols = mesh.cols;
    const rows = mesh.rows;

    // 1. Minimal Obsidian Backdrop (Straight from Image 4 FUI GRID aesthetic!)
    targetCtx.fillStyle = T.bg;
    targetCtx.fillRect(0, 0, cw, ch);

    const radGrad = targetCtx.createRadialGradient(cw * 0.5, ch * 0.48, 30, cw * 0.5, ch * 0.48, Math.max(cw, ch) * 0.62);
    radGrad.addColorStop(0, T.bgRadial);
    radGrad.addColorStop(1, "rgba(0,0,0,0)");
    targetCtx.fillStyle = radGrad;
    targetCtx.fillRect(0, 0, cw, ch);

    // 2. Crisp Minimal "+" Fiducial Registration Grid (Signature look of Image 4!)
    if (state.layers.fiducials) {
      const spacing = isExport ? 132 : 88;
      const arm = isExport ? 6 : 4;
      targetCtx.strokeStyle = T.fiducial;
      targetCtx.lineWidth = isExport ? 1.4 : 1;
      targetCtx.beginPath();
      for (let y = spacing * 0.6; y < ch; y += spacing) {
        for (let x = spacing * 0.6; x < cw; x += spacing) {
          targetCtx.moveTo(x - arm, y);
          targetCtx.lineTo(x + arm, y);
          targetCtx.moveTo(x, y - arm);
          targetCtx.lineTo(x, y + arm);
        }
      }
      targetCtx.stroke();
    }

    // 3. Project all mesh vertices once
    const px = mesh.projX;
    const py = mesh.projY;
    const elev = mesh.elev;
    const land = mesh.landMask;
    const regGrid = mesh.regGrid;
    const time = state.time;

    for (let y = 0; y < rows; y++) {
      const wy = (y / (rows - 1)) * MAP_H;
      const rowOff = y * cols;
      for (let x = 0; x < cols; x++) {
        const i = rowOff + x;
        const wx = (x / (cols - 1)) * MAP_W;
        let z = elev[i];
        // Subtle living holographic tremor on Void Zones
        if (z > 0 && regGrid[i]) {
          const rid = mesh.idByIndex[regGrid[i]];
          if (rid && rid.indexOf("void") !== -1) {
            z += Math.sin(time * 2.6 + x * 0.35 + y * 0.25) * 3.0;
          }
        }
        const p = projectPoint(wx, wy, z, basis);
        px[i] = p.sx;
        py[i] = p.sy;
      }
    }

    // 4. Optional Subtle Sea-Level Reference Plane & Equator
    if (state.layers.oceanGrid) {
      targetCtx.strokeStyle = T.oceanGrid;
      targetCtx.lineWidth = isExport ? 1.0 : 0.7;
      targetCtx.beginPath();
      const step = 4;
      for (let y = 0; y < rows; y += step) {
        const wy = (y / (rows - 1)) * MAP_H;
        const pA = projectPoint(0, wy, 0, basis);
        const pB = projectPoint(MAP_W, wy, 0, basis);
        targetCtx.moveTo(pA.sx, pA.sy);
        targetCtx.lineTo(pB.sx, pB.sy);
      }
      for (let x = 0; x < cols; x += step) {
        const wx = (x / (cols - 1)) * MAP_W;
        const pA = projectPoint(wx, 0, 0, basis);
        const pB = projectPoint(wx, MAP_H, 0, basis);
        targetCtx.moveTo(pA.sx, pA.sy);
        targetCtx.lineTo(pB.sx, pB.sy);
      }
      targetCtx.stroke();
    }

    // Equator reference line on World view
    if (state.sector === "world") {
      const eqY = DATA.meta.equatorY;
      targetCtx.save();
      targetCtx.strokeStyle = T.equator;
      targetCtx.lineWidth = isExport ? 1.8 : 1.15;
      targetCtx.setLineDash([8, 6, 2, 6]);
      targetCtx.beginPath();
      for (let s = 0; s <= 40; s++) {
        const wx = (s / 40) * MAP_W;
        const p = projectPoint(wx, eqY, 1.5, basis);
        if (s === 0) targetCtx.moveTo(p.sx, p.sy);
        else targetCtx.lineTo(p.sx, p.sy);
      }
      targetCtx.stroke();
      targetCtx.setLineDash([]);
      const eqLblPos = projectPoint(22, eqY - 12, 4, basis);
      targetCtx.font = `700 ${isExport ? 15 : 10}px Consolas, "Noto Sans TC", monospace`;
      targetCtx.fillStyle = T.labelSub;
      targetCtx.fillText("EQUATOR // 0°00'", eqLblPos.sx, eqLblPos.sy);
      targetCtx.restore();
    }

    // 5. PAINTER'S ALGORITHM: Depth-sorted 3D FUI Wireframe Terrain Mesh!
    // Determine traversal order from camera yaw so nearer ridges occlude farther valleys!
    const yStart = basis.cosY >= 0 ? 0 : rows - 2;
    const yEnd = basis.cosY >= 0 ? rows - 1 : -1;
    const yStep = basis.cosY >= 0 ? 1 : -1;

    const xStart = basis.sinY >= 0 ? cols - 2 : 0;
    const xEnd = basis.sinY >= 0 ? -1 : cols - 1;
    const xStep = basis.sinY >= 0 ? -1 : 1;

    const maxH = mesh.elevScale * 1.05;
    const selId = state.selectedId;
    const hovId = state.hoveredId;
    const lineW = isExport ? 1.25 : 0.78;

    targetCtx.lineJoin = "round";

    for (let y = yStart; y !== yEnd; y += yStep) {
      const r0 = y * cols;
      const r1 = (y + 1) * cols;
      for (let x = xStart; x !== xEnd; x += xStep) {
        const i00 = r0 + x;
        const i10 = i00 + 1;
        const i01 = r1 + x;
        const i11 = i01 + 1;

        if (!land[i00] && !land[i10] && !land[i01] && !land[i11]) continue;

        const avgH = (elev[i00] + elev[i10] + elev[i01] + elev[i11]) * 0.25;
        const normH = Math.max(0, Math.min(1, avgH / maxH));

        const rIdx = regGrid[i00] || regGrid[i10] || regGrid[i01] || regGrid[i11];
        const rid = rIdx ? mesh.idByIndex[rIdx] : null;
        const isSel = selId && rid === selId;
        const isHov = hovId && rid === hovId;
        const isVoid = rid && rid.indexOf("void") !== -1;

        // Occlusion fill (dark matte obsidian tinted subtly by elevation & active lock)
        const fillTint = isSel ? 0.24 : isHov ? 0.16 : isVoid ? 0.11 : 0.025 + normH * 0.055;
        const fr = Math.round(T.quadBaseFill[0] + T.primaryRgb[0] * fillTint);
        const fg = Math.round(T.quadBaseFill[1] + T.primaryRgb[1] * fillTint);
        const fb = Math.round(T.quadBaseFill[2] + T.primaryRgb[2] * fillTint);

        // Wireframe line color: monochromatic elevation gradient (Deep Theme -> Bright Neon -> Luminous White-Tint Peaks)
        const strokeT = isSel ? Math.min(1, normH * 0.6 + 0.52) : isHov ? Math.min(1, normH * 0.65 + 0.34) : Math.pow(normH, 0.85);
        const sc = lerpRgb(T.primaryRgb, T.peakRgb, strokeT);
        const alpha = isSel
          ? 0.96
          : isHov
          ? 0.88
          : isVoid
          ? 0.48 + normH * 0.44
          : 0.26 + normH * 0.68;

        targetCtx.beginPath();
        targetCtx.moveTo(px[i00], py[i00]);
        targetCtx.lineTo(px[i10], py[i10]);
        targetCtx.lineTo(px[i11], py[i11]);
        targetCtx.lineTo(px[i01], py[i01]);
        targetCtx.closePath();

        targetCtx.fillStyle = `rgba(${fr},${fg},${fb},0.94)`;
        targetCtx.fill();

        targetCtx.strokeStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},${alpha.toFixed(2)})`;
        targetCtx.lineWidth = isSel ? lineW * 1.35 : lineW;
        targetCtx.stroke();
      }
    }

    // 6. Elevated Sovereign Territory Border Contours (Crisp monochrome boundaries so countries are unmistakable without rainbow colors!)
    if (state.layers.borders) {
      mesh.borderPolys.forEach((bp) => {
        const isSel = selId && bp.id === selId;
        const isHov = hovId && bp.id === hovId;
        const isVoid = bp.category === "void";
        const isRuins = bp.category === "ruins";

        targetCtx.save();
        targetCtx.beginPath();
        for (let k = 0; k < bp.pts.length; k++) {
          const [wx, wy] = bp.pts[k];
          const wz = sampleElev(wx, wy) + (isSel ? 4.2 : 2.2);
          const p = projectPoint(wx, wy, wz, basis);
          if (k === 0) targetCtx.moveTo(p.sx, p.sy);
          else targetCtx.lineTo(p.sx, p.sy);
        }
        targetCtx.closePath();

        if (isVoid) targetCtx.setLineDash([6, 4]);
        else if (isRuins) targetCtx.setLineDash([10, 4]);

        if (isSel || isHov) {
          targetCtx.shadowColor = T.reticle;
          targetCtx.shadowBlur = isSel ? 14 : 8;
        }
        targetCtx.strokeStyle = isSel
          ? T.borderActive
          : isHov
          ? T.borderActive
          : isVoid
          ? T.borderVoid
          : isRuins
          ? T.borderRuins
          : T.borderMain;
        targetCtx.lineWidth = (isExport ? 2.1 : 1.45) * (isSel ? 1.65 : isHov ? 1.35 : 1);
        targetCtx.stroke();
        targetCtx.restore();
      });
    }

    // 7. Animated 3D Parabolic Diplomatic / Strategic Arcs on World Map
    if (state.sector === "world" && state.layers.routes) {
      DATA.routes.forEach((rt, idx) => {
        const [x1, y1] = rt.from;
        const [x2, y2] = rt.to;
        const z1 = sampleElev(x1, y1) + 4;
        const z2 = sampleElev(x2, y2) + 4;
        const arcPeak = 55 + Math.min(95, Math.hypot(x2 - x1, y2 - y1) * 0.22);

        targetCtx.save();
        targetCtx.beginPath();
        const segs = 28;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const wx = x1 + (x2 - x1) * t;
          const wy = y1 + (y2 - y1) * t;
          const wz = z1 * (1 - t) + z2 * t + Math.sin(t * Math.PI) * arcPeak;
          const p = projectPoint(wx, wy, wz, basis);
          if (s === 0) targetCtx.moveTo(p.sx, p.sy);
          else targetCtx.lineTo(p.sx, p.sy);
        }
        targetCtx.strokeStyle = rt.type === "hostile" ? T.routeHostile : T.route;
        targetCtx.lineWidth = isExport ? 1.6 : 1.1;
        targetCtx.setLineDash(rt.type === "hostile" ? [4, 4] : [6, 5]);
        targetCtx.stroke();
        targetCtx.setLineDash([]);

        // Travelling light pulse along 3D arc
        const prog = (time * 0.22 + idx * 0.19) % 1;
        const pxW = x1 + (x2 - x1) * prog;
        const pyW = y1 + (y2 - y1) * prog;
        const pzW = z1 * (1 - prog) + z2 * prog + Math.sin(prog * Math.PI) * arcPeak;
        const pp = projectPoint(pxW, pyW, pzW, basis);
        targetCtx.fillStyle = "#ffffff";
        targetCtx.shadowColor = T.reticle;
        targetCtx.shadowBlur = 10;
        targetCtx.beginPath();
        targetCtx.arc(pp.sx, pp.sy, isExport ? 3.5 : 2.5, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.restore();
      });
    }

    // 8. 3D Floating Vertical Holographic Pins & Crisp Labels
    if (state.layers.labels) {
      mesh.markers.forEach((mk) => {
        const baseZ = sampleElev(mk.x, mk.y);
        const pinH = mk.isContinent ? 46 : mk.isMinor ? 24 : 36;
        const pBase = projectPoint(mk.x, mk.y, baseZ, basis);
        const pTop = projectPoint(mk.x, mk.y, baseZ + pinH, basis);
        const isSel = selId && mk.id === selId;

        targetCtx.save();
        // Vertical holographic light stem
        targetCtx.strokeStyle = isSel ? "#ffffff" : T.labelSub;
        targetCtx.lineWidth = isExport ? 1.4 : 1.0;
        targetCtx.globalAlpha = isSel ? 0.95 : 0.62;
        targetCtx.beginPath();
        targetCtx.moveTo(pBase.sx, pBase.sy);
        targetCtx.lineTo(pTop.sx, pTop.sy);
        targetCtx.stroke();

        // Base surface anchor ring
        targetCtx.beginPath();
        targetCtx.arc(pBase.sx, pBase.sy, isExport ? 3.4 : 2.3, 0, Math.PI * 2);
        targetCtx.fillStyle = isSel ? "#ffffff" : T.reticle;
        targetCtx.fill();

        // Top floating diamond node
        const dSize = isExport ? 5 : 3.4;
        targetCtx.globalAlpha = 1;
        targetCtx.fillStyle = "#ffffff";
        targetCtx.beginPath();
        targetCtx.moveTo(pTop.sx, pTop.sy - dSize);
        targetCtx.lineTo(pTop.sx + dSize, pTop.sy);
        targetCtx.lineTo(pTop.sx, pTop.sy + dSize);
        targetCtx.lineTo(pTop.sx - dSize, pTop.sy);
        targetCtx.closePath();
        targetCtx.fill();

        // Minimal Sci-Fi Label
        const fontSize = isExport
          ? mk.isContinent ? 24 : mk.isMinor ? 16 : 19
          : mk.isContinent ? 15 : mk.isMinor ? 10.5 : 12.5;
        const subSize = isExport ? 12 : 8.5;

        targetCtx.textAlign = "center";
        targetCtx.font = `900 ${fontSize}px "Noto Sans TC", sans-serif`;
        targetCtx.lineWidth = isExport ? 5 : 3.5;
        targetCtx.strokeStyle = "rgba(4, 7, 13, 0.92)";
        targetCtx.strokeText(mk.title, pTop.sx, pTop.sy - (isExport ? 12 : 8));
        targetCtx.fillStyle = isSel ? "#ffffff" : T.labelMain;
        targetCtx.fillText(mk.title, pTop.sx, pTop.sy - (isExport ? 12 : 8));

        if (mk.sub && !mk.isMinor) {
          targetCtx.font = `700 ${subSize}px Consolas, monospace`;
          targetCtx.fillStyle = T.labelSub;
          targetCtx.fillText(mk.sub, pTop.sx, pTop.sy + (isExport ? 18 : 13));
        }
        targetCtx.restore();
      });
    }

    // 9. Target Lock Rotating FUI Reticle on Selected Territory
    if (selId) {
      const reg = regionLookup.get(selId);
      if (reg) {
        let tx = null, ty = null;
        if (state.sector === "world") {
          if (reg.parentSector === "world") {
            [tx, ty] = reg.beacon || reg.labelPos || [600, 420];
          } else if (reg.continentId) {
            const cont = DATA.continents[reg.continentId];
            const tr = parseTransform(cont.worldTransform);
            const [bx, by] = reg.beacon || reg.labelPos || [600, 420];
            tx = tr.tx + bx * tr.sc;
            ty = tr.ty + by * tr.sc;
            if (tx > MAP_W) tx -= MAP_W;
          }
        } else if (reg.parentSector === state.sector) {
          [tx, ty] = reg.beacon || reg.labelPos || [600, 420];
        }

        if (tx !== null && ty !== null) {
          const tz = sampleElev(tx, ty) + 12;
          const rp = projectPoint(tx, ty, tz, basis);
          targetCtx.save();
          targetCtx.translate(rp.sx, rp.sy);

          // Spinning outer dashed ring
          targetCtx.save();
          targetCtx.rotate(time * 0.65);
          targetCtx.strokeStyle = T.reticle;
          targetCtx.lineWidth = isExport ? 2.2 : 1.5;
          targetCtx.shadowColor = T.reticle;
          targetCtx.shadowBlur = 12;
          targetCtx.setLineDash([16, 8, 4, 8]);
          targetCtx.beginPath();
          targetCtx.arc(0, 0, isExport ? 46 : 32, 0, Math.PI * 2);
          targetCtx.stroke();
          targetCtx.restore();

          // Counter-spinning inner diamond
          targetCtx.save();
          targetCtx.rotate(-time * 0.9);
          targetCtx.strokeStyle = "#ffffff";
          targetCtx.globalAlpha = 0.72;
          targetCtx.lineWidth = isExport ? 1.5 : 1;
          const rIn = isExport ? 26 : 18;
          targetCtx.beginPath();
          targetCtx.moveTo(0, -rIn);
          targetCtx.lineTo(rIn, 0);
          targetCtx.lineTo(0, rIn);
          targetCtx.lineTo(-rIn, 0);
          targetCtx.closePath();
          targetCtx.stroke();
          targetCtx.restore();

          // Caliper brackets
          const cR = isExport ? 54 : 38;
          const cL = isExport ? 14 : 10;
          targetCtx.strokeStyle = T.reticle;
          targetCtx.lineWidth = isExport ? 2.2 : 1.6;
          targetCtx.beginPath();
          targetCtx.moveTo(-cR, -cR + cL); targetCtx.lineTo(-cR, -cR); targetCtx.lineTo(-cR + cL, -cR);
          targetCtx.moveTo(cR - cL, -cR); targetCtx.lineTo(cR, -cR); targetCtx.lineTo(cR, -cR + cL);
          targetCtx.moveTo(cR, cR - cL); targetCtx.lineTo(cR, cR); targetCtx.lineTo(cR - cL, cR);
          targetCtx.moveTo(-cR + cL, cR); targetCtx.lineTo(-cR, cR); targetCtx.lineTo(-cR, cR - cL);
          targetCtx.stroke();

          targetCtx.restore();
        }
      }
    }

    // 10. Subtle Live Mouse Crosshair
    if (!isExport && state.pointer.screenX >= 0 && state.pointer.screenY >= 0) {
      targetCtx.save();
      targetCtx.strokeStyle = T.fiducial;
      targetCtx.lineWidth = 0.8;
      targetCtx.setLineDash([4, 5]);
      targetCtx.beginPath();
      targetCtx.moveTo(0, state.pointer.screenY);
      targetCtx.lineTo(cw, state.pointer.screenY);
      targetCtx.moveTo(state.pointer.screenX, 0);
      targetCtx.lineTo(state.pointer.screenX, ch);
      targetCtx.stroke();
      targetCtx.restore();
    }
  }

  // ==================== ANIMATION LOOP ====================
  let rafId = 0;
  function resizeCanvas() {
    if (!els.canvas || !els.viewport) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = els.viewport.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (els.canvas.width !== Math.floor(w * dpr) || els.canvas.height !== Math.floor(h * dpr)) {
      els.canvas.width = Math.floor(w * dpr);
      els.canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function tick(ts) {
    state.time = ts * 0.001;

    if (state.autoOrbit && !state.pointer.down && state.layers.view3d) {
      state.cam.targetYaw = (state.cam.targetYaw + 0.18) % 360;
    }

    // Smooth camera spring interpolation
    const ease = 0.14;
    state.cam.yaw += (state.cam.targetYaw - state.cam.yaw) * ease;
    state.cam.pitch += (state.cam.targetPitch - state.cam.pitch) * ease;
    state.cam.zoom += (state.cam.targetZoom - state.cam.zoom) * ease;
    state.cam.panX += (state.cam.targetPanX - state.cam.panX) * ease;
    state.cam.panY += (state.cam.targetPanY - state.cam.panY) * ease;

    resizeCanvas();
    const rect = els.viewport.getBoundingClientRect();
    renderFrame(ctx, rect.width, rect.height, false);

    if (els.zoomReadout) els.zoomReadout.textContent = `${Math.round(state.cam.zoom * 100)}%`;
    if (els.angleReadout) {
      els.angleReadout.textContent = `PITCH ${Math.round(state.cam.pitch)}° // YAW ${Math.round(state.cam.yaw)}°`;
    }

    rafId = requestAnimationFrame(tick);
  }

  // ==================== PALETTE & CAMERA HELPERS ====================
  function setPalette(pal, persist = true) {
    const next = (pal === "red" || pal === "crimson") ? "red" : "blue";
    state.palette = next;
    document.documentElement.setAttribute("data-pgr-palette", next);
    if (persist) {
      try {
        localStorage.setItem("arelita_pgr_palette", next === "red" ? "crimson" : "blue");
      } catch (e) {}
    }
    document.querySelectorAll("[data-set-palette]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-set-palette") === next);
    });
    if (els.bottomModeLabel) {
      els.bottomModeLabel.textContent = next === "blue" ? "AZURE FUI GRID // BLUE EDITION" : "CRIMSON FUI GRID // RED EDITION";
    }
  }

  function resetCamera() {
    const meta = SECTOR_META[state.sector];
    state.cam.targetYaw = state.layers.view3d ? meta.defaultYaw : 0;
    state.cam.targetPitch = state.layers.view3d ? meta.defaultPitch : 0;
    state.cam.targetZoom = meta.defaultZoom;
    state.cam.targetPanX = 0;
    state.cam.targetPanY = 0;
  }

  function setView3D(enabled) {
    state.layers.view3d = enabled;
    const meta = SECTOR_META[state.sector];
    if (enabled) {
      state.cam.targetPitch = meta.defaultPitch;
      state.cam.targetYaw = meta.defaultYaw;
    } else {
      state.cam.targetPitch = 0;
      state.cam.targetYaw = 0;
      state.autoOrbit = false;
      document.getElementById("btnAutoOrbit")?.classList.remove("active");
    }
    const btnL = document.querySelector('[data-layer="view3d"]');
    if (btnL) {
      btnL.classList.toggle("active", enabled);
      const st = btnL.querySelector(".lt-state");
      if (st) st.textContent = enabled ? "3D" : "2D";
    }
    const btnTop = document.getElementById("btnTop3D");
    if (btnTop) {
      btnTop.classList.toggle("active", enabled);
      btnTop.textContent = enabled ? "🛸 3D地形網格" : "🗺️ 2D俯視網格";
    }
  }

  function setDragTool(mode) {
    state.dragTool = mode === "orbit" ? "orbit" : "pan";
    const btn = document.getElementById("btnToggleDragTool");
    if (btn) {
      btn.classList.toggle("active", state.dragTool === "orbit");
      btn.textContent = state.dragTool === "orbit" ? "🔄 拖曳：3D旋轉" : "✋ 拖曳：平移視角";
    }
  }

  // ==================== TOOLTIP & DOSSIER ====================
  function showTooltip(reg, clientX, clientY) {
    const tt = els.tooltip;
    const isWorldContinent = state.sector === "world" && reg.continentId;
    tt.innerHTML = `
      <div class="tt-code">${reg.code || "TERRAIN NODE"}</div>
      <div class="tt-name">${reg.name}</div>
      <div class="tt-en">${reg.en || ""}</div>
      <div class="tt-row">
        <span>領導／狀態</span>
        <strong>${(reg.leader || reg.status || "未知").slice(0, 18)}</strong>
      </div>
      <div class="tt-hint">${isWorldContinent ? "點擊鎖定檔案 ｜ 雙擊進入大陸 3D 精密網格" : "點擊鎖定目標並展開戰術檔案"}</div>
    `;
    tt.classList.remove("hidden");
    const rect = els.viewport.getBoundingClientRect();
    let x = clientX - rect.left + 16;
    let y = clientY - rect.top + 16;
    if (x + 255 > rect.width) x = clientX - rect.left - 250;
    if (y + 135 > rect.height) y = clientY - rect.top - 125;
    tt.style.left = `${Math.max(8, x)}px`;
    tt.style.top = `${Math.max(8, y)}px`;
  }

  function hideTooltip() {
    els.tooltip.classList.add("hidden");
  }

  function renderDossier() {
    const box = els.dossierScroll;
    if (!state.selectedId) {
      const meta = SECTOR_META[state.sector];
      const cont = state.sector !== "world" ? DATA.continents[state.sector] : null;
      const summary = cont ? cont.summary : meta.defaultDesc;
      const count = cont ? cont.regions.length : 25;
      box.innerHTML = `
        <div class="dossier-hero">
          <div class="dossier-code">${meta.code}</div>
          <div class="dossier-title">${cont ? cont.name : meta.defaultTitle}</div>
          <div class="dossier-en">${cont ? cont.en : meta.defaultEn}</div>
          <div class="dossier-swatch-bar">
            <span class="pulse-led"></span>
            <span>FUI GRID // 3D 地形網格已鎖定</span>
          </div>
          ${
            state.sector !== "world"
              ? `<button type="button" class="dossier-cta-btn" id="btnBackToWorld">◀ 返回現界全景星圖 WORLD</button>`
              : ""
          }
        </div>
        <div class="dossier-meta-grid">
          <div class="dossier-meta-item">
            <div class="dmi-label">MESH TOPOLOGY // 戰區規模</div>
            <div class="dmi-val">${state.sector === "world" ? "3 大主大陸・3 戰略島國・極地與遺忘之地" : `共標定 ${count} 處主權國／遺址／萬寂虛域`}</div>
          </div>
          <div class="dossier-meta-item">
            <div class="dmi-label">3D CONTROLS // 視角操作</div>
            <div class="dmi-val">左鍵平移・右鍵／Shift拖曳旋轉 3D 視角・滾輪縮放</div>
          </div>
        </div>
        <div class="dossier-section">
          <div class="dossier-sec-title">INTELLIGENCE BRIEF // 戰區總覽</div>
          <p class="dossier-desc">${summary.replace(/\n/g, "<br/>")}</p>
        </div>
        <div class="dossier-section">
          <div class="dossier-sec-title">HOTKEYS // 快捷鍵</div>
          <div class="dossier-tags">
            <span class="dossier-tag">1~4 切換戰區</span>
            <span class="dossier-tag">B 湛藍版 / R 緋紅版</span>
            <span class="dossier-tag">V 切換3D/2D</span>
            <span class="dossier-tag">O 自動緩旋</span>
            <span class="dossier-tag">0 重置視角</span>
          </div>
        </div>
      `;
      document.getElementById("btnBackToWorld")?.addEventListener("click", () => switchSector("world"));
      return;
    }

    const reg = regionLookup.get(state.selectedId);
    if (!reg) return;

    const canDrillDown = state.sector === "world" && reg.continentId;
    const diploHtml =
      reg.diplomacy && reg.diplomacy.length
        ? `<div class="dossier-section">
            <div class="dossier-sec-title">DIPLOMATIC MATRIX // 外交與勢力關係</div>
            <div class="dossier-diplo-list">
              ${reg.diplomacy
                .map((d) => `<div class="diplo-row"><span>${d.target}</span><span class="diplo-pill ${d.tone}">${d.rel}</span></div>`)
                .join("")}
            </div>
          </div>`
        : "";

    const landmarksHtml =
      reg.landmarks && reg.landmarks.length
        ? `<div class="dossier-section">
            <div class="dossier-sec-title">KEY LANDMARKS // 戰略地標與節點</div>
            <ul class="landmark-list">${reg.landmarks.map((l) => `<li>◈ ${l}</li>`).join("")}</ul>
          </div>`
        : "";

    box.innerHTML = `
      <div class="dossier-hero">
        <div class="dossier-code">${reg.code || "TERRITORY NODE"}</div>
        <div class="dossier-title">${reg.name}</div>
        <div class="dossier-en">${reg.en || ""}</div>
        <div class="dossier-swatch-bar">
          <span class="pulse-led"></span>
          <span>${reg.status || "主權領域"}</span>
        </div>
        ${
          canDrillDown
            ? `<button type="button" class="dossier-cta-btn" id="btnDrillDown">進入「${reg.continentName}」3D 精密掃描 ▶</button>`
            : state.sector !== "world"
            ? `<button type="button" class="dossier-cta-btn" id="btnBackToWorld">◀ 返回現界全景星圖 WORLD</button>`
            : ""
        }
      </div>

      <div class="dossier-meta-grid">
        <div class="dossier-meta-item">
          <div class="dmi-label">SOVEREIGN / LEADER // 領導者</div>
          <div class="dmi-val">${reg.leader || "未公開／無政權"}</div>
        </div>
        <div class="dossier-meta-item">
          <div class="dmi-label">GEOGRAPHIC SECTOR // 所屬方位</div>
          <div class="dmi-val">${reg.realm || "--"}</div>
        </div>
        <div class="dossier-meta-item">
          <div class="dmi-label">COORDINATES // 定位座標</div>
          <div class="dmi-val">${reg.coords || "--"}</div>
        </div>
      </div>

      <div class="dossier-section">
        <div class="dossier-sec-title">STRATEGIC PROFILE // 詳細設定檔案</div>
        <p class="dossier-desc">${reg.summary || ""}</p>
      </div>

      ${
        reg.tags && reg.tags.length
          ? `<div class="dossier-section">
              <div class="dossier-sec-title">CLASSIFICATION TAGS // 特徵標記</div>
              <div class="dossier-tags">${reg.tags.map((t) => `<span class="dossier-tag"># ${t}</span>`).join("")}</div>
            </div>`
          : ""
      }
      ${diploHtml}
      ${landmarksHtml}
    `;

    document.getElementById("btnDrillDown")?.addEventListener("click", () => switchSector(reg.continentId, reg.id));
    document.getElementById("btnBackToWorld")?.addEventListener("click", () => switchSector("world"));
  }

  // ==================== LEFT TERRITORY LIST ====================
  function renderTerritoryList() {
    const q = state.searchQuery.trim().toLowerCase();
    const groups = [];

    if (state.sector === "world") {
      groups.push({
        label: "戰略島國與禁域 // ISLANDS & RIM",
        items: ["mofeng", "dragon", "ramstrel", "forgotten", "polar_north", "polar_south"].map((id) => regionLookup.get(id))
      });
      Object.values(DATA.continents).forEach((cont) => {
        groups.push({
          label: `${cont.name} // ${cont.en.split(" ")[0]}`,
          items: cont.regions.map((r) => regionLookup.get(r.id))
        });
      });
    } else {
      const cont = DATA.continents[state.sector];
      groups.push({
        label: `${cont.name} 轄區 // ${cont.regions.length} NODES`,
        items: cont.regions.map((r) => regionLookup.get(r.id))
      });
    }

    const catMap = { nation: "主權國", island: "島國", ruins: "遺址", void: "虛域", polar: "極地", forbidden: "禁區" };
    let html = "";
    groups.forEach((grp) => {
      const filtered = grp.items.filter((it) => {
        if (!q) return true;
        const hay = `${it.name} ${it.shortName} ${it.en || ""} ${it.leader || ""} ${(it.tags || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      });
      if (!filtered.length) return;
      html += `<div class="territory-group-label"><span>${grp.label}</span><span>${filtered.length}</span></div>`;
      filtered.forEach((it) => {
        const isActive = state.selectedId === it.id;
        html += `
          <button type="button" class="territory-card${isActive ? " active" : ""}" data-select-id="${it.id}">
            <div class="tc-left">
              <div class="tc-name">${it.name}</div>
              <div class="tc-meta">${it.leader || it.status || it.code}</div>
            </div>
            <span class="tc-badge">${catMap[it.category] || "區域"}</span>
          </button>
        `;
      });
    });

    els.territoryList.innerHTML =
      html || `<div style="padding:18px;font-size:0.78rem;color:var(--holo-text-muted);text-align:center;">查無符合條件之戰區節點</div>`;

    els.territoryList.querySelectorAll("[data-select-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectRegion(btn.getAttribute("data-select-id"), true);
      });
    });
  }

  function selectRegion(id, focusCamera = false) {
    state.selectedId = id;
    if (els.rightPanel.classList.contains("collapsed")) {
      els.rightPanel.classList.remove("collapsed");
    }
    renderDossier();
    renderTerritoryList();

    if (focusCamera && mesh) {
      const reg = regionLookup.get(id);
      if (reg) {
        let tx = null, ty = null;
        if (state.sector === "world") {
          if (reg.parentSector === "world") [tx, ty] = reg.beacon || reg.labelPos || [600, 420];
          else if (reg.continentId) {
            const tr = parseTransform(DATA.continents[reg.continentId].worldTransform);
            const [bx, by] = reg.beacon || reg.labelPos || [600, 420];
            tx = tr.tx + bx * tr.sc;
            ty = tr.ty + by * tr.sc;
            if (tx > MAP_W) tx -= MAP_W;
          }
        } else if (reg.beacon) {
          [tx, ty] = reg.beacon;
        }
        if (tx !== null && ty !== null) {
          const rect = els.viewport.getBoundingClientRect();
          const targetZoom = state.sector === "world" ? 1.55 : 1.4;
          const oldZoom = state.cam.zoom;
          const oldPanX = state.cam.panX;
          const oldPanY = state.cam.panY;
          state.cam.zoom = targetZoom;
          state.cam.panX = 0;
          state.cam.panY = 0;
          const b = getCameraBasis(rect.width, rect.height);
          const p = projectPoint(tx, ty, sampleElev(tx, ty), b);
          state.cam.targetZoom = targetZoom;
          state.cam.targetPanX = rect.width * 0.5 - p.sx;
          state.cam.targetPanY = rect.height * 0.52 - p.sy;
          state.cam.zoom = oldZoom;
          state.cam.panX = oldPanX;
          state.cam.panY = oldPanY;
        }
      }
    }
  }

  function switchSector(sectorId, preselectId = null) {
    if (!SECTOR_META[sectorId]) return;
    state.sector = sectorId;
    state.selectedId = preselectId;
    state.hoveredId = null;
    hideTooltip();

    const meta = SECTOR_META[sectorId];
    els.hudCode.textContent = meta.code;
    els.hudTitle.textContent = meta.title;
    els.hudEn.textContent = meta.en;
    els.watermark.textContent = meta.watermark;

    document.querySelectorAll(".sector-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-sector") === sectorId);
    });

    buildSectorMesh(sectorId);
    state.cam.yaw = state.layers.view3d ? meta.defaultYaw : 0;
    state.cam.pitch = state.layers.view3d ? meta.defaultPitch : 0;
    state.cam.zoom = meta.defaultZoom;
    state.cam.panX = 0;
    state.cam.panY = 0;
    resetCamera();

    renderDossier();
    renderTerritoryList();
  }

  // ==================== HIGH-RES 2400x1680 PNG EXPORT ====================
  function exportMapPng() {
    const expCanvas = document.createElement("canvas");
    expCanvas.width = 2400;
    expCanvas.height = 1680;
    const ectx = expCanvas.getContext("2d");

    // Re-project and render directly at 2400x1680!
    renderFrame(ectx, 2400, 1680, true);

    const T = getTheme();
    ectx.fillStyle = T.labelSub;
    ectx.font = 'bold 26px Consolas, "Noto Sans TC", monospace';
    ectx.fillText(`ARELITA // FUI GRID — ${SECTOR_META[state.sector].title} [${state.palette.toUpperCase()} EDITION]`, 48, 1628);

    const a = document.createElement("a");
    a.download = `ARELITA_FUIGRID_${state.sector.toUpperCase()}_${state.palette.toUpperCase()}.png`;
    a.href = expCanvas.toDataURL("image/png");
    a.click();
  }

  // ==================== EVENTS ====================
  function bindEvents() {
    document.querySelectorAll(".sector-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchSector(btn.getAttribute("data-sector")));
    });

    document.querySelectorAll("[data-set-palette]").forEach((btn) => {
      btn.addEventListener("click", () => setPalette(btn.getAttribute("data-set-palette")));
    });

    document.querySelectorAll("[data-layer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-layer");
        if (key === "view3d") {
          setView3D(!state.layers.view3d);
          return;
        }
        state.layers[key] = !state.layers[key];
        btn.classList.toggle("active", state.layers[key]);
        const st = btn.querySelector(".lt-state");
        if (st) st.textContent = state.layers[key] ? "ON" : "OFF";
      });
    });

    document.getElementById("btnTop3D")?.addEventListener("click", () => setView3D(!state.layers.view3d));
    document.getElementById("btnToggleDragTool")?.addEventListener("click", () => {
      setDragTool(state.dragTool === "pan" ? "orbit" : "pan");
    });
    document.getElementById("btnAutoOrbit")?.addEventListener("click", (e) => {
      if (!state.layers.view3d) setView3D(true);
      state.autoOrbit = !state.autoOrbit;
      e.currentTarget.classList.toggle("active", state.autoOrbit);
    });

    document.getElementById("btnToggleLeftPanel")?.addEventListener("click", () => els.leftPanel.classList.toggle("collapsed"));
    document.getElementById("btnToggleRightPanel")?.addEventListener("click", () => els.rightPanel.classList.toggle("collapsed"));
    document.getElementById("btnExportPng")?.addEventListener("click", exportMapPng);

    els.searchInput?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderTerritoryList();
    });

    document.getElementById("btnZoomIn")?.addEventListener("click", () => {
      state.cam.targetZoom = Math.min(4.2, state.cam.targetZoom * 1.24);
    });
    document.getElementById("btnZoomOut")?.addEventListener("click", () => {
      state.cam.targetZoom = Math.max(0.58, state.cam.targetZoom * 0.8);
    });
    document.getElementById("btnZoomReset")?.addEventListener("click", resetCamera);

    // Canvas Mouse & Wheel Interactions
    els.viewport.addEventListener("contextmenu", (e) => e.preventDefault());

    els.viewport.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const f = e.deltaY < 0 ? 1.13 : 0.88;
        state.cam.targetZoom = Math.max(0.58, Math.min(4.2, state.cam.targetZoom * f));
      },
      { passive: false }
    );

    els.viewport.addEventListener("mousedown", (e) => {
      state.pointer.down = true;
      state.pointer.btn = e.button;
      state.pointer.lastX = e.clientX;
      state.pointer.lastY = e.clientY;
      state.pointer.moved = false;
      els.viewport.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (e) => {
      const rect = els.viewport.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;

      if (state.pointer.down) {
        const dx = e.clientX - state.pointer.lastX;
        const dy = e.clientY - state.pointer.lastY;
        if (Math.hypot(dx, dy) > 2) state.pointer.moved = true;
        state.pointer.lastX = e.clientX;
        state.pointer.lastY = e.clientY;

        const isOrbit = state.pointer.btn === 2 || e.shiftKey || state.dragTool === "orbit";
        if (isOrbit) {
          if (!state.layers.view3d) setView3D(true);
          state.cam.targetYaw += dx * 0.35;
          state.cam.targetPitch = Math.max(8, Math.min(68, state.cam.targetPitch + dy * 0.3));
        } else {
          state.cam.targetPanX += dx;
          state.cam.targetPanY += dy;
        }
        hideTooltip();
        return;
      }

      if (inside) {
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        state.pointer.screenX = mx;
        state.pointer.screenY = my;

        const ll = screenToFlatCoords(mx, my, rect.width, rect.height);
        if (els.coordLat && els.coordLon) {
          els.coordLat.textContent = `${Math.abs(ll.lat).toFixed(2)}°${ll.lat >= 0 ? "N" : "S"}`;
          els.coordLon.textContent = `${Math.abs(ll.lon).toFixed(2)}°${ll.lon >= 0 ? "E" : "W"}`;
        }

        const hitId = pickRegionAtScreen(mx, my, rect.width, rect.height);
        state.hoveredId = hitId;
        els.viewport.style.cursor = hitId ? "pointer" : "grab";
        if (hitId) {
          const reg = regionLookup.get(hitId);
          if (reg) showTooltip(reg, e.clientX, e.clientY);
        } else {
          hideTooltip();
        }
      } else {
        state.pointer.screenX = -1;
        state.pointer.screenY = -1;
        state.hoveredId = null;
        hideTooltip();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (!state.pointer.down) return;
      const wasMoved = state.pointer.moved;
      const btn = state.pointer.btn;
      state.pointer.down = false;
      els.viewport.classList.remove("is-dragging");

      if (!wasMoved && btn === 0) {
        const rect = els.viewport.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const hitId = pickRegionAtScreen(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
          if (hitId) {
            selectRegion(hitId, false);
          } else if (state.selectedId) {
            state.selectedId = null;
            renderDossier();
            renderTerritoryList();
          }
        }
      }
    });

    els.viewport.addEventListener("dblclick", (e) => {
      if (state.sector !== "world") return;
      const rect = els.viewport.getBoundingClientRect();
      const hitId = pickRegionAtScreen(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
      if (hitId) {
        const reg = regionLookup.get(hitId);
        if (reg && reg.continentId) switchSector(reg.continentId);
      }
    });

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "1") switchSector("world");
      else if (e.key === "2") switchSector("aelria");
      else if (e.key === "3") switchSector("balofil");
      else if (e.key === "4") switchSector("elmant");
      else if (e.key.toLowerCase() === "b") setPalette("blue");
      else if (e.key.toLowerCase() === "r") setPalette("red");
      else if (e.key.toLowerCase() === "v") setView3D(!state.layers.view3d);
      else if (e.key.toLowerCase() === "o") document.getElementById("btnAutoOrbit")?.click();
      else if (e.key === "0") resetCamera();
      else if (e.key === "Escape") {
        state.selectedId = null;
        renderDossier();
        renderTerritoryList();
      }
    });
  }

  // ==================== INIT ====================
  function init() {
    indexRegions();

    const params = new URLSearchParams(window.location.search);
    const urlPal = params.get("palette") || params.get("theme");
    const forcedDefault = document.documentElement.getAttribute("data-default-palette");
    if (urlPal === "blue" || urlPal === "red") setPalette(urlPal, false);
    else if (forcedDefault === "blue" || forcedDefault === "red") setPalette(forcedDefault, false);
    else setPalette(state.palette, false);

    bindEvents();

    const urlSector = params.get("sector");
    switchSector(SECTOR_META[urlSector] ? urlSector : "world");

    if (params.get("view") === "2d") setView3D(false);

    if (window.innerWidth <= 860) {
      els.leftPanel.classList.add("collapsed");
      els.rightPanel.classList.add("collapsed");
    }

    resizeCanvas();
    const rect = els.viewport.getBoundingClientRect();
    renderFrame(ctx, rect.width, rect.height, false);
    rafId = requestAnimationFrame(tick);
  }

  init();
})();
