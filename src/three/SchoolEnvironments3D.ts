import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { addOutlinedMesh, createToonMat, INK_CSS } from "./ToonCharacter3D";

/** Procedural high-res translucent tile texture so Reflector shines cleanly underneath! */
function createHallwayTileOverlayTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e6dcd0";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile-to-tile color warmth variation
  const cells = 4;
  const sz = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const tint = ((x * 7 + y * 13) % 5) - 2;
      ctx.fillStyle = `rgb(${232 + tint * 3}, ${222 + tint * 3}, ${210 + tint * 2})`;
      ctx.fillRect(x * sz + 2, y * sz + 2, sz - 4, sz - 4);
    }
  }
  ctx.strokeStyle = "rgba(155, 138, 122, 0.55)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sz, 0);
    ctx.lineTo(i * sz, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * sz);
    ctx.lineTo(512, i * sz);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 15);
  return tex;
}

/** Sunlit blue sky + puffy white clouds + sunlit green trees outside hallway windows */
function createSunlitOutsideTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#7ecbf7");
  sky.addColorStop(0.55, "#c4ebff");
  sky.addColorStop(1, "#fff6da");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit clouds
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (const [cx, cy, r] of [
    [130, 125, 58],
    [185, 115, 72],
    [245, 130, 54],
    [390, 165, 62],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm schoolyard brick building silhouette in distance
  ctx.fillStyle = "#e8c49a";
  ctx.fillRect(20, 310, 180, 130);
  ctx.fillStyle = "#c97654";
  ctx.fillRect(15, 295, 190, 22);

  // Lush layered bright green trees
  const treeCircles: [number, number, number, string][] = [
    [85, 430, 95, "#67b856"],
    [210, 405, 115, "#82cf5e"],
    [340, 425, 108, "#6cb954"],
    [455, 395, 105, "#8ed868"],
    [155, 465, 92, "#9be270"],
    [395, 468, 95, "#74c258"],
  ];
  for (const [tx, ty, tr, col] of treeCircles) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Framed Saturn Space Poster above the crimson lockers (exact full_10s.jpg!) */
function createSpacePosterTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#222052";
  ctx.fillRect(0, 0, 256, 360);
  ctx.fillStyle = "#ffffff";
  for (const [sx, sy, sr] of [
    [38, 48, 3],
    [210, 62, 4],
    [72, 290, 3],
    [195, 260, 3],
    [150, 42, 2.5],
    [45, 190, 2.5],
    [220, 315, 3.5],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(128, 175);
  ctx.rotate(-0.42);
  ctx.strokeStyle = "#fce29a";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, 95, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f2b64b";
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fce29a";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, 95, 26, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Mint-green bathroom ceramic tile wall texture with peach accent stripe + dark teal baseboard (exact full_65s.jpg!) */
function createBathroomWallTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext("2d")!;
  bctx.fillStyle = "#ffffff";
  bctx.fillRect(0, 0, 512, 512);

  // Upper crisp warm-white ceramic wall (0..186)
  ctx.fillStyle = "#eff5f0";
  ctx.fillRect(0, 0, 512, 186);

  // Warm peach accent stripe (186..206) — iconic @clipsztick bathroom detail!
  ctx.fillStyle = "#f0a976";
  ctx.fillRect(0, 186, 512, 20);

  // Base mint-green fill below peach stripe so there is zero unpainted gap!
  ctx.fillStyle = "#b4dac8";
  ctx.fillRect(0, 206, 512, 272);

  // Lower mint-green glazed tiles (206..478) with subtle tile-to-tile variation!
  const cols = 8;
  const tileW = 512 / cols;
  for (let y = 0; y < 512; y += tileW) {
    for (let x = 0; x < 512; x += tileW) {
      if (y >= 192 && y < 478) {
        const v = ((x * 3 + y * 5) % 7) - 3;
        ctx.fillStyle = `rgb(${178 + v * 3}, ${216 + v * 3}, ${200 + v * 2})`;
        const ty = Math.max(206, y);
        ctx.fillRect(x, ty, tileW, Math.min(478, y + tileW) - ty);
      } else if (y < 186) {
        const v = ((x * 5 + y * 7) % 5) - 2;
        ctx.fillStyle = `rgb(${238 + v * 2}, ${244 + v * 2}, ${239 + v * 2})`;
        ctx.fillRect(x, y, tileW, Math.min(186, y + tileW) - y);
      }
    }
  }

  // Crisp light grout lines on both albedo & bump!
  ctx.strokeStyle = "rgba(130, 165, 152, 0.45)";
  ctx.lineWidth = 3;
  bctx.strokeStyle = "#444444";
  bctx.lineWidth = 4;
  for (let i = 0; i <= cols; i++) {
    const p = i * tileW;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 478); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(p, 0); bctx.lineTo(p, 478); bctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, p); bctx.lineTo(512, p); bctx.stroke();
  }

  // Re-draw clean peach band over grout
  ctx.fillStyle = "#f0a976";
  ctx.fillRect(0, 188, 512, 18);

  // Dark teal baseboard molding along bottom (478..512)!
  ctx.fillStyle = "#486b66";
  ctx.fillRect(0, 478, 512, 34);
  ctx.fillStyle = "#365450";
  ctx.fillRect(0, 478, 512, 5);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(3, 1);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  return { map, bumpMap };
}

/** Beveled mint-gray square bathroom floor tiles (semi-transparent overlay over Reflector!) */
function createBathroomFloorTileTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const cells = 4;
  const sz = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const v = ((x * 11 + y * 7) % 5) - 2;
      ctx.fillStyle = `rgb(${156 + v * 5}, ${188 + v * 5}, ${178 + v * 4})`;
      ctx.fillRect(x * sz, y * sz, sz, sz);
      // Soft beveled inner highlight
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 4;
      ctx.strokeRect(x * sz + 5, y * sz + 5, sz - 10, sz - 10);
    }
  }
  ctx.strokeStyle = "rgba(92, 122, 114, 0.72)";
  ctx.lineWidth = 5;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath(); ctx.moveTo(i * sz, 0); ctx.lineTo(i * sz, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * sz); ctx.lineTo(512, i * sz); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/** Detailed warm oak wood door texture with wood grain, purple restroom plaque, and brushed aluminum kickplate */
function createOakWoodTexture(withRestroomSign = false, withKickplate = false): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#c9965d";
  ctx.fillRect(0, 0, 512, 1024);

  // Natural wood grain streaks
  for (let i = 0; i < 65; i++) {
    const gx = (i * 19) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(145, 92, 42, 0.14)" : "rgba(245, 205, 148, 0.14)";
    ctx.fillRect(gx, 0, 4 + (i % 6), 1024);
  }
  // Subtle curved wood knot waves
  ctx.strokeStyle = "rgba(128, 78, 32, 0.22)";
  ctx.lineWidth = 3;
  for (let k = 0; k < 8; k++) {
    ctx.beginPath();
    ctx.moveTo(40 + k * 58, 0);
    ctx.bezierCurveTo(60 + k * 58, 340, 20 + k * 58, 680, 45 + k * 58, 1024);
    ctx.stroke();
  }

  // Door outer panel trim
  ctx.strokeStyle = "#8a5a2c";
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 988);

  if (withRestroomSign) {
    // Iconic dark-indigo bathroom icon plaque (exact clip_108_132s.mp4 00:21!)
    ctx.fillStyle = "#4a3366";
    ctx.strokeStyle = "#f2eff8";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(178, 140, 156, 178, 14);
    ctx.fill();
    ctx.stroke();
    // White restroom stick figure icon
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(256, 184, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(230, 208, 52, 54, 10);
    ctx.fill();
    ctx.fillRect(238, 258, 14, 42);
    ctx.fillRect(260, 258, 14, 42);
  }

  if (withKickplate) {
    // Brushed aluminum bottom kickplate (exact full_65s.jpg & clip_108_132s.mp4 00:21!)
    const g = ctx.createLinearGradient(0, 860, 512, 1010);
    g.addColorStop(0, "#bfc8d1");
    g.addColorStop(0.5, "#dbe2e8");
    g.addColorStop(1, "#a7b3bf");
    ctx.fillStyle = g;
    ctx.fillRect(22, 872, 468, 134);
    ctx.strokeStyle = "#7a8794";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 872, 468, 134);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft diagonal golden sunlight shaft texture */
function createSunbeamTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, "rgba(255, 240, 195, 0.55)");
  g.addColorStop(0.55, "rgba(255, 232, 172, 0.24)");
  g.addColorStop(1, "rgba(255, 224, 150, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Warm golden diagonal sunlight patches across the glossy floor & red lockers */
function createFloorSunPatchTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 1024);
  for (let i = 0; i < 5; i++) {
    const y = 70 + i * 195;
    const grd = ctx.createLinearGradient(0, y, 512, y + 120);
    grd.addColorStop(0, "rgba(255, 244, 200, 0.65)");
    grd.addColorStop(0.65, "rgba(255, 234, 172, 0.42)");
    grd.addColorStop(1, "rgba(255, 220, 140, 0.0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + 68);
    ctx.lineTo(512, y + 178);
    ctx.lineTo(0, y + 115);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** High-resolution 16:9 Macro Eye Reflection Canvas (exact strip_36_84s.jpg Row 2!) */
export function drawMacroEyeReflection16x9(ctx: CanvasRenderingContext2D, zoom01: number, t: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Soft white-to-lavender anime head gradient
  const bg = ctx.createRadialGradient(W * 0.48, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.65);
  bg.addColorStop(0, "#ffffff");
  bg.addColorStop(0.75, "#f3f1fb");
  bg.addColorStop(1, "#dfdcf2");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.53;
  const cy = H * 0.54;
  const sc = 1 + zoom01 * 0.14;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);

  // Hint of left eye edge on far left (exact strip_36_84s.jpg Row 2 framing!)
  ctx.fillStyle = INK_CSS;
  ctx.beginPath();
  ctx.ellipse(-W * 0.52, 8, 95, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Giant glossy indigo eye
  ctx.beginPath();
  ctx.ellipse(0, 12, 118, 162, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#221454";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK_CSS;
  ctx.stroke();

  // Deep violet iris glow
  const iris = ctx.createRadialGradient(0, 48, 15, 0, 32, 125);
  iris.addColorStop(0, "#4c32a8");
  iris.addColorStop(0.7, "#2a1966");
  iris.addColorStop(1, "#180f3d");
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(0, 22, 96, 134, 0, 0, Math.PI * 2);
  ctx.fill();

  // Worried curved eyebrow above eye
  ctx.strokeStyle = INK_CSS;
  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-160, -172);
  ctx.quadraticCurveTo(0, -210, 165, -162);
  ctx.stroke();

  // Iconic dual white catchlights
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-42, -55, 34, 42, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(38, 72, 14, 0, Math.PI * 2);
  ctx.fill();

  // BRIGHT ORANGE SMARTPHONE REFLECTED CLEARLY INSIDE HIS PUPIL! (Exact strip_36_84s.jpg!)
  ctx.save();
  ctx.translate(22, 14);
  ctx.rotate(0.08);
  const pulse = 1 + Math.sin(t * 10) * 0.03;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#ff852b";
  ctx.strokeStyle = "#fff1e0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-24, -40, 48, 80, 9);
  ctx.fill();
  ctx.stroke();
  // Camera island + glowing red REC dot
  ctx.fillStyle = "#b8450a";
  ctx.beginPath();
  ctx.roundRect(-16, -32, 20, 24, 4);
  ctx.fill();
  ctx.fillStyle = "#ff2b2b";
  ctx.beginPath();
  ctx.arc(10, -22, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/** High-resolution 16:9 Macro "46" Footprint on Graph Notebook Paper (exact strip_36_84s.jpg Row 3!) */
export function drawMacroFootprintPaper16x9(ctx: CanvasRenderingContext2D, handReach01: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  // Soft sunlit hallway tile backdrop behind the notebook page!
  ctx.fillStyle = "#dfd4c6";
  ctx.fillRect(0, 0, W, H);

  // Graph-paper notebook sheet centered cleanly in 16:9!
  const px = W * 0.28;
  const py = -12;
  const pw = W * 0.44;
  const ph = H + 24;

  ctx.save();
  ctx.shadowColor = "rgba(30, 20, 69, 0.22)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#fbfcff";
  ctx.strokeStyle = INK_CSS;
  ctx.lineWidth = 6;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);
  ctx.restore();

  // Crisp pale-blue graph grid
  ctx.strokeStyle = "rgba(135, 182, 224, 0.42)";
  ctx.lineWidth = 2;
  const step = 36;
  for (let x = px + step; x < px + pw; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = step; y < H; y += step) {
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + pw, y); ctx.stroke();
  }
  // Pink-red vertical margin line
  ctx.strokeStyle = "rgba(235, 118, 128, 0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 68, 0);
  ctx.lineTo(px + 68, H);
  ctx.stroke();

  // Blue ink geometry triangle doodle top-left!
  ctx.strokeStyle = "#3555a8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px + 92, 115);
  ctx.lineTo(px + 178, 115);
  ctx.lineTo(px + 135, 28);
  ctx.closePath();
  ctx.stroke();

  // Bold sneaker sole bootprint with chevrons & size "46" right in the center!
  const fx = W * 0.51;
  ctx.save();
  ctx.translate(fx, H * 0.5);
  ctx.strokeStyle = "#2b2438";
  ctx.fillStyle = "#2b2438";
  ctx.lineWidth = 10;
  // Forefoot sole oval
  ctx.beginPath();
  ctx.ellipse(0, -145, 125, 200, -0.04, 0, Math.PI * 2);
  ctx.stroke();
  // Chevron treads
  for (let i = 0; i < 4; i++) {
    const cy = -245 + i * 68;
    ctx.beginPath();
    ctx.moveTo(-78, cy + 28);
    ctx.lineTo(0, cy - 16);
    ctx.lineTo(78, cy + 28);
    ctx.lineWidth = 22;
    ctx.stroke();
  }
  // Heel oval
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(6, 200, 96, 138, 0.04, 0, Math.PI * 2);
  ctx.stroke();
  // Size "46" stamp!
  ctx.font = "900 72px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("46", 4, 152);
  ctx.restore();

  // Blue Hoodie Boy's sleeved hand gently entering from bottom-left to pick up the paper!
  const reach = handReach01;
  ctx.save();
  ctx.translate(px - 190 + reach * 215, H - 60 - reach * 120);
  ctx.rotate(-0.55);
  // Blue hoodie cuff
  ctx.fillStyle = "#1668f6";
  ctx.strokeStyle = INK_CSS;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-240, -54, 175, 108, 22);
  ctx.fill();
  ctx.stroke();
  // Soft white 5-fingered reaching hand
  ctx.fillStyle = "#fafaff";
  ctx.beginPath();
  ctx.ellipse(-20, 0, 68, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Reaching index finger & thumb gripping page edge!
  ctx.beginPath();
  ctx.roundRect(18, -36, 118, 34, 17);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-8, -74, 42, 74, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export interface HallwayWorld3D {
  group: THREE.Group;
  flyingPages: THREE.Mesh[];
  droppedBackpack: THREE.Group;
  floorNotebookSheet: THREE.Mesh;
  dispose: () => void;
}

export function buildHallwayWorld3D(): HallwayWorld3D {
  const group = new THREE.Group();

  const tileOverlayTex = createHallwayTileOverlayTexture();
  const outsideTex = createSunlitOutsideTexture();
  const spacePosterTex = createSpacePosterTexture();
  const sunbeamTex = createSunbeamTexture();
  const floorSunTex = createFloorSunPatchTexture();

  // 1. REAL MIRROR-GLOSS REFLECTIVE SCHOOL CORRIDOR FLOOR! (Exact full_10s.jpg & full_22s.jpg!)
  const floorReflector = new Reflector(new THREE.PlaneGeometry(6.8, 36), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0xd8cec2,
  });
  floorReflector.rotation.x = -Math.PI / 2;
  floorReflector.position.set(0, 0, -6);
  group.add(floorReflector);

  // Translucent glossy ceramic tile overlay directly above Reflector so reflections gleam through tiles!
  const floorOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 36),
    new THREE.MeshStandardMaterial({
      map: tileOverlayTex,
      transparent: true,
      opacity: 0.66,
      roughness: 0.24,
      metalness: 0.08,
    })
  );
  floorOverlay.rotation.x = -Math.PI / 2;
  floorOverlay.position.set(0, 0.005, -6);
  floorOverlay.receiveShadow = true;
  group.add(floorOverlay);

  // Warm golden afternoon sunlight patches streaming diagonally across the glossy floor!
  const floorSun = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 28),
    new THREE.MeshBasicMaterial({
      map: floorSunTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  floorSun.rotation.x = -Math.PI / 2;
  floorSun.position.set(0.3, 0.012, -5.5);
  group.add(floorSun);

  // 2. ACOUSTIC GRID CEILING + GLOWING RECESSED LIGHT PANELS
  const wallCreamMat = new THREE.MeshStandardMaterial({ color: 0xf1e4d1, roughness: 0.86 });
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 36),
    new THREE.MeshStandardMaterial({ color: 0xeee4d6, roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.45, -6);
  group.add(ceiling);

  for (let lz = 4; lz >= -20; lz -= 3.6) {
    const lampFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.06, 1.85),
      new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.7 })
    );
    lampFrame.position.set(0, 4.44, lz);
    group.add(lampFrame);
    const lampGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.75),
      new THREE.MeshBasicMaterial({ color: 0xfffef8 })
    );
    lampGlow.rotation.x = Math.PI / 2;
    lampGlow.position.set(0, 4.405, lz);
    group.add(lampGlow);
  }

  // 3. RIGHT WALL (x = +2.38): REAL 3D INDIVIDUAL DOUBLE-TIER CRIMSON STEEL LOCKERS!
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.0), wallCreamMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.55, 2.4, -6);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const lockerBodyMat = new THREE.MeshStandardMaterial({ color: 0x8f1422, roughness: 0.45, metalness: 0.15 });
  const lockerDoorMat = new THREE.MeshStandardMaterial({ color: 0xd62438, roughness: 0.36, metalness: 0.18 });
  const darkPlinthMat = new THREE.MeshStandardMaterial({ color: 0x2b1d28, roughness: 0.7 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.22, metalness: 0.82 });
  const ventMat = new THREE.MeshBasicMaterial({ color: 0x5c0c16 });
  const nameplateMat = new THREE.MeshBasicMaterial({ color: 0xf4eee6 });

  // Continuous recessed dark base plinth + main cabinet carcass
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 28), darkPlinthMat);
  plinth.position.set(2.26, 0.07, -6);
  group.add(plinth);
  const carcass = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.86, 28), lockerBodyMat);
  carcass.position.set(2.28, 1.57, -6);
  carcass.receiveShadow = true;
  group.add(carcass);

  // 22 REAL 3D individual double-tier crimson locker columns!
  const lockerW = 0.92;
  for (let i = 0; i < 24; i++) {
    const lz = 4.2 - i * lockerW;
    for (const tierY of [0.85, 2.28]) {
      // Slightly proud 3D beveled locker door panel
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.36, lockerW - 0.045), lockerDoorMat);
      door.position.set(1.99, tierY, lz);
      door.castShadow = true;
      door.receiveShadow = true;
      group.add(door);

      // 3D recessed chrome handle recess + vertical silver pull!
      const handleRecess = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.095), chromeMat);
      handleRecess.position.set(1.955, tierY + 0.05, lz + 0.31);
      group.add(handleRecess);

      // 3D white nameplate strip
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.22), nameplateMat);
      plate.position.set(1.96, tierY + 0.35, lz);
      group.add(plate);

      // 3D louver ventilation slots (top & bottom of every door!)
      for (let v = 0; v < 4; v++) {
        const slotTop = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.44), ventMat);
        slotTop.position.set(1.96, tierY + 0.47 + v * 0.046, lz);
        group.add(slotTop);
        const slotBot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.44), ventMat);
        slotBot.position.set(1.96, tierY - 0.36 - v * 0.046, lz);
        group.add(slotBot);
      }
    }
  }

  // Cardboard boxes, cute potted green plant & framed Saturn Space Poster above lockers!
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.08),
    new THREE.MeshStandardMaterial({ map: spacePosterTex, roughness: 0.45 })
  );
  poster.rotation.y = -Math.PI / 2;
  poster.position.set(2.53, 3.62, -2.4);
  group.add(poster);

  const cardboardMat = new THREE.MeshStandardMaterial({ color: 0xc99c6e, roughness: 0.85 });
  for (const [bz, bw, bh] of [
    [-0.9, 0.72, 0.42],
    [-6.2, 0.86, 0.46],
    [-11.5, 0.68, 0.38],
  ]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.48, bh, bw), cardboardMat);
    box.position.set(2.26, 3.0 + bh * 0.5, bz);
    box.castShadow = true;
    group.add(box);
  }

  // Cute potted green plant on top of the lockers (exact full_10s.jpg!)
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.1, 0.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xc46b42, roughness: 0.7 })
  );
  pot.position.set(2.24, 3.1, -3.55);
  group.add(pot);
  const leafMat = createToonMat(0x4cb855);
  for (let lf = 0; lf < 5; lf++) {
    const a = (lf / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 8), leafMat);
    leaf.position.set(2.24 + Math.cos(a) * 0.08, 3.3, -3.55 + Math.sin(a) * 0.08);
    leaf.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
    group.add(leaf);
  }

  // 4. LEFT WALL (x = -2.42): TALL SUNLIT WINDOWS, SLATTED RADIATORS & 3D WOODEN TROPHY CASE!
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.0), wallCreamMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.5, 2.4, -6);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const frameWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.48 });
  const radMat = new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.55 });
  for (let wz = 3.2; wz >= -15; wz -= 4.3) {
    // Skip window right where Trophy Showcase sits around z = -5.4
    if (Math.abs(wz - -5.4) < 1.6) continue;
    const winOuter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.38, 2.68), frameWhiteMat);
    winOuter.position.set(-2.45, 2.68, wz);
    group.add(winOuter);

    const winSky = new THREE.Mesh(
      new THREE.PlaneGeometry(2.44, 2.14),
      new THREE.MeshBasicMaterial({ map: outsideTex })
    );
    winSky.rotation.y = Math.PI / 2;
    winSky.position.set(-2.34, 2.68, wz);
    group.add(winSky);

    // Crisp 3D window crossbars
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.18, 0.08), frameWhiteMat);
    mv.position.set(-2.32, 2.68, wz);
    group.add(mv);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.48), frameWhiteMat);
    mh.position.set(-2.32, 2.68, wz);
    group.add(mh);

    // 3D slatted radiator underneath window
    const radBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 1.95), radMat);
    radBody.position.set(-2.36, 0.52, wz);
    radBody.castShadow = true;
    group.add(radBody);
    for (let r = -0.82; r <= 0.82; r += 0.16) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.05), frameWhiteMat);
      fin.position.set(-2.34, 0.52, wz + r);
      group.add(fin);
    }

    // Soft diagonal golden sunlight shaft streaming across the corridor!
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.2),
      new THREE.MeshBasicMaterial({
        map: sunbeamTex,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beam.position.set(-0.4, 2.0, wz);
    beam.rotation.z = 0.62;
    group.add(beam);
  }

  // 3D WOODEN GLASS TROPHY SHOWCASE (EXACT strip_12_36s.jpg Row 2!)
  const trophyCase = new THREE.Group();
  trophyCase.position.set(-2.32, 2.38, -5.4);
  group.add(trophyCase);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c445, roughness: 0.22, metalness: 0.85 });

  const tcBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 2.85), new THREE.MeshStandardMaterial({ color: 0x6b1d32, roughness: 0.75 }));
  trophyCase.add(tcBack);
  const tcTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 2.95), woodMat); tcTop.position.set(0.24, 0.82, 0); trophyCase.add(tcTop);
  const tcBot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 2.95), woodMat); tcBot.position.set(0.24, -0.82, 0); trophyCase.add(tcBot);
  const tcMid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.56, 0.08), woodMat); tcMid.position.set(0.22, 0, -0.15); trophyCase.add(tcMid);

  // 3D Brown Football sitting on top of the wooden trophy case!
  const fbGeo = new THREE.SphereGeometry(0.2, 18, 14);
  fbGeo.scale(0.85, 0.88, 1.48);
  const football = addOutlinedMesh(trophyCase, fbGeo, createToonMat(0x7c3e26), 0.008, true);
  football.position.set(0.22, 1.04, 0.65);

  // Golden Trophy Cups inside cabinet!
  for (const tz of [0.85, -0.78]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0x3b261d }));
    ped.position.set(0.24, -0.7, tz);
    trophyCase.add(ped);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.08, 0.46, 18), goldMat);
    cup.position.set(0.24, -0.38, tz);
    trophyCase.add(cup);
  }
  // Hanging green & white ribbon medals!
  const medalCols = [0x2fa85b, 0xf2f4f8, 0xf5c445];
  for (let m = 0; m < 3; m++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.07), new THREE.MeshStandardMaterial({ color: medalCols[m] }));
    rib.position.set(0.08, 0.42, -0.45 - m * 0.28);
    trophyCase.add(rib);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 18), goldMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(0.08, 0.14, -0.45 - m * 0.28);
    trophyCase.add(disc);
  }

  // 5. FAR SUNLIT EXIT DOUBLE DOORS + GREEN EXIT SIGN!
  const farWall = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 5.0), wallCreamMat);
  farWall.position.set(0, 2.4, -18.5);
  group.add(farWall);
  const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.85, 0.16), woodMat);
  exitFrame.position.set(0, 1.42, -18.42);
  group.add(exitFrame);
  const exitGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 2.6), new THREE.MeshBasicMaterial({ map: outsideTex }));
  exitGlass.position.set(0, 1.44, -18.32);
  group.add(exitGlass);
  const exitMidBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.65, 0.12), woodMat);
  exitMidBar.position.set(0, 1.44, -18.3);
  group.add(exitMidBar);
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0x38d97c }));
  exitSign.position.set(0, 3.12, -18.35);
  group.add(exitSign);

  // 6. PROPS: 10 Lined Flying Notebook Pages + Dropped Backpack + Floor Paper for Boot Stomp!
  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = 256;
  pageCanvas.height = 320;
  const pctx = pageCanvas.getContext("2d")!;
  pctx.fillStyle = "#fcfaf2";
  pctx.fillRect(0, 0, 256, 320);
  pctx.strokeStyle = "#8aa8d6";
  pctx.lineWidth = 2;
  for (let py = 32; py < 300; py += 20) {
    pctx.beginPath(); pctx.moveTo(22, py); pctx.lineTo(234, py); pctx.stroke();
  }
  pctx.strokeStyle = "#3a4a78";
  pctx.lineWidth = 4;
  for (let py = 46; py < 260; py += 40) {
    pctx.beginPath(); pctx.moveTo(34, py); pctx.lineTo(190 + (py % 30), py); pctx.stroke();
  }
  const pageTex = new THREE.CanvasTexture(pageCanvas);
  pageTex.colorSpace = THREE.SRGBColorSpace;
  const pageMat = new THREE.MeshStandardMaterial({ map: pageTex, side: THREE.DoubleSide, roughness: 0.72 });

  const flyingPages: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), pageMat);
    pg.visible = false;
    group.add(pg);
    flyingPages.push(pg);
  }

  // Floor sheet for Shot 7 sneaker stomp!
  const floorNotebookSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.54), pageMat);
  floorNotebookSheet.rotation.x = -Math.PI / 2;
  floorNotebookSheet.position.set(0.45, 0.018, -1.2);
  floorNotebookSheet.visible = false;
  group.add(floorNotebookSheet);

  // Dropped navy backpack on corridor floor beside Blue Hoodie Boy (exact clip_0_16s.mp4 00:02!)
  const droppedBackpack = new THREE.Group();
  const dbBody = addOutlinedMesh(
    droppedBackpack,
    new THREE.SphereGeometry(0.22, 18, 14).scale(0.88, 1.15, 0.62),
    createToonMat(0x1c2c52),
    0.01,
    true
  );
  dbBody.position.set(0, 0.24, 0);
  droppedBackpack.visible = false;
  group.add(droppedBackpack);

  function dispose() {
    tileOverlayTex.dispose();
    outsideTex.dispose();
    spacePosterTex.dispose();
    sunbeamTex.dispose();
    floorSunTex.dispose();
    pageTex.dispose();
  }

  return { group, flyingPages, droppedBackpack, floorNotebookSheet, dispose };
}

export interface BathroomWorld3D {
  group: THREE.Group;
  steelHandrail: THREE.Mesh;
  deformSteelHandrail: (crush01: number) => void;
  doorWholePivot: THREE.Group;
  doorBottomHalf: THREE.Mesh;
  doorTopBreakPivot: THREE.Group;
  woodSplinters: THREE.Mesh[];
  counterPhone: THREE.Group;
  macroCrushArm: THREE.Group;
  macroSmoothArm: THREE.Group;
  dispose: () => void;
}

export function buildBathroomWorld3D(): BathroomWorld3D {
  const group = new THREE.Group();

  const wallTex = createBathroomWallTexture();
  const floorTileTex = createBathroomFloorTileTexture();
  const oakDoorTex = createOakWoodTexture(true, true);
  const oakHalfTopTex = createOakWoodTexture(true, false);
  const oakHalfBotTex = createOakWoodTexture(false, true);

  const bathWallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.42,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe0e8f0,
    roughness: 0.18,
    metalness: 0.88,
    envMapIntensity: 1.4,
  });
  const lavenderMat = new THREE.MeshStandardMaterial({ color: 0xb99fd4, roughness: 0.56 });
  const lavenderTrimMat = new THREE.MeshStandardMaterial({ color: 0x8d72ab, roughness: 0.52 });

  // 1. REAL REFLECTIVE GLOSSY BATHROOM FLOOR! (Exact full_65s.jpg!)
  const bathReflector = new Reflector(new THREE.PlaneGeometry(8.6, 8.6), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0xaec9be,
  });
  bathReflector.rotation.x = -Math.PI / 2;
  group.add(bathReflector);

  const bathFloorTiles = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 8.6),
    new THREE.MeshStandardMaterial({
      map: floorTileTex,
      transparent: true,
      opacity: 0.72,
      roughness: 0.25,
      metalness: 0.08,
    })
  );
  bathFloorTiles.rotation.x = -Math.PI / 2;
  bathFloorTiles.position.y = 0.004;
  bathFloorTiles.receiveShadow = true;
  group.add(bathFloorTiles);

  // Ceiling + cool fluorescent lights
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), new THREE.MeshStandardMaterial({ color: 0xe6f0ea }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 4.25;
  group.add(ceil);
  const fluo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.75), new THREE.MeshBasicMaterial({ color: 0xfafffe }));
  fluo.rotation.x = Math.PI / 2;
  fluo.position.set(0, 4.23, -0.3);
  group.add(fluo);

  // 2. FOUR TILED WALLS (Sink Wall z=-2.65, Right Wall x=+2.95, Left Wall x=-2.95, Door Wall z=+2.85)
  const sinkWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3), bathWallMat);
  sinkWall.position.set(0, 2.15, -2.65);
  sinkWall.receiveShadow = true;
  group.add(sinkWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3), bathWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.95, 2.15, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3), bathWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.95, 2.15, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // High frosted transom windows on right wall (exact clip_108_132s.mp4 00:04!)
  for (const wz of [-1.2, 0.0, 1.2]) {
    const tf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.95), new THREE.MeshStandardMaterial({ color: 0xdce6e0 }));
    tf.position.set(2.92, 3.55, wz);
    group.add(tf);
    const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.54), new THREE.MeshBasicMaterial({ color: 0xf7fff9 }));
    tg.rotation.y = -Math.PI / 2;
    tg.position.set(2.87, 3.55, wz);
    group.add(tg);
  }

  // Door wall at z = +2.85 with open doorway (-0.78..+0.78, y: 0..2.98)
  const dwL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.3, 0.22), bathWallMat);
  dwL.position.set(-1.98, 2.15, 2.85);
  group.add(dwL);
  const dwR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.3, 0.22), bathWallMat);
  dwR.position.set(1.98, 2.15, 2.85);
  group.add(dwR);
  const dwT = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 0.22), bathWallMat);
  dwT.position.set(0, 3.64, 2.85);
  group.add(dwT);

  // Bright warm sunlit crimson red-locker hallway visible RIGHT OUTSIDE the bathroom door! (Exact clip_108_132s.mp4 00:18 & 00:23!)
  const outsideFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xe6d6c3, roughness: 0.3 })
  );
  outsideFloor.rotation.x = -Math.PI / 2;
  outsideFloor.position.set(0, 0.006, 4.9);
  group.add(outsideFloor);

  const outsideHallWall = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xf2e4d0, roughness: 0.85 })
  );
  outsideHallWall.rotation.y = Math.PI;
  outsideHallWall.position.set(0, 2.1, 6.2);
  group.add(outsideHallWall);

  // Real 3D red lockers right outside the bathroom door!
  const outLockerMat = new THREE.MeshStandardMaterial({ color: 0xd62438, roughness: 0.36 });
  for (let i = -2; i <= 2; i++) {
    const ld = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.75, 0.45), outLockerMat);
    ld.position.set(i * 0.9, 1.4, 5.85);
    group.add(ld);
    const lh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.04), chromeMat);
    lh.position.set(i * 0.9 + 0.26, 1.55, 5.6);
    group.add(lh);
  }

  // 3. REAL WORKING 3D BATHROOM MIRROR (THREE.Reflector!!) ABOVE VANITY SINK COUNTER!
  const mirrorReflector = new Reflector(new THREE.PlaneGeometry(4.4, 2.05), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 512,
    color: 0xdff2ec,
  });
  mirrorReflector.position.set(0, 2.24, -2.58);
  group.add(mirrorReflector);

  // Brushed-chrome perimeter mirror frame
  const mfT = new THREE.Mesh(new THREE.BoxGeometry(4.54, 0.08, 0.08), chromeMat); mfT.position.set(0, 3.28, -2.56); group.add(mfT);
  const mfB = new THREE.Mesh(new THREE.BoxGeometry(4.54, 0.08, 0.08), chromeMat); mfB.position.set(0, 1.22, -2.56); group.add(mfB);
  const mfL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.14, 0.08), chromeMat); mfL.position.set(-2.23, 2.24, -2.56); group.add(mfL);
  const mfR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.14, 0.08), chromeMat); mfR.position.set(2.23, 2.24, -2.56); group.add(mfR);

  // Long pale-mint vanity counter + 2 oval ceramic sinks + curved chrome gooseneck faucets + yellow soap!
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.16, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xcbe3da, roughness: 0.3 })
  );
  counterTop.position.set(0, 1.08, -2.08);
  counterTop.receiveShadow = true;
  counterTop.castShadow = true;
  group.add(counterTop);

  const counterApron = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.42, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xaec9be, roughness: 0.48 })
  );
  counterApron.position.set(0, 0.78, -2.14);
  group.add(counterApron);

  for (const sx of [-1.15, 0.95]) {
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.32, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xfafffe, roughness: 0.18 })
    );
    basin.position.set(sx, 1.13, -1.98);
    group.add(basin);
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 12, 22, Math.PI), chromeMat);
    faucet.rotation.y = Math.PI / 2;
    faucet.position.set(sx, 1.28, -2.35);
    group.add(faucet);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.16, 14), chromeMat);
    stem.position.set(sx, 1.22, -2.48);
    group.add(stem);
  }

  // Yellow liquid soap bottle sitting between sinks
  const soap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: 0xf7d264, roughness: 0.32 })
  );
  soap.position.set(-0.08, 1.28, -2.3);
  group.add(soap);

  // Orange smartphone propped on vanity counter recording (exact strip_84_132s.jpg Row 1!)
  const counterPhone = new THREE.Group();
  const cpCase = addOutlinedMesh(counterPhone, new THREE.BoxGeometry(0.32, 0.18, 0.035), createToonMat(0xff7e26), 0.007, true);
  cpCase.position.set(0, 0.09, 0);
  const cpScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.145), new THREE.MeshBasicMaterial({ color: 0xc2e6da }));
  cpScreen.position.set(0, 0.09, 0.019);
  counterPhone.add(cpScreen);
  counterPhone.position.set(1.75, 1.16, -1.86);
  counterPhone.rotation.y = -0.38;
  group.add(counterPhone);

  // 4. REAL 3D PASTEL-LAVENDER BATHROOM STALL CUBICLES (EXACT full_65s.jpg & clip_108_132s.mp4!)
  const stallGroup = new THREE.Group();
  group.add(stallGroup);

  // Main stall front panel facing +X (x = -1.78, z = -0.5..+1.75) raised on metal legs!
  const stallPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.38, 2.35), lavenderMat);
  stallPanel.position.set(-1.78, 1.54, 0.55);
  stallPanel.castShadow = true;
  stallPanel.receiveShadow = true;
  stallGroup.add(stallPanel);

  // Vertical darker-lavender pilaster divider posts + raised feet!
  for (const pz of [-0.62, 1.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.52, 0.16), lavenderTrimMat);
    post.position.set(-1.78, 1.56, pz);
    post.castShadow = true;
    stallGroup.add(post);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 12), lavenderTrimMat);
    leg.position.set(-1.78, 0.17, pz);
    stallGroup.add(leg);
  }
  // Side stall partition wall
  const stallSide = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.38, 0.12), lavenderMat);
  stallSide.position.set(-2.36, 1.54, -0.62);
  stallGroup.add(stallSide);

  // Mounting flanges for the stainless-steel handrail on the pastel-lavender stall wall!
  for (const rz of [-0.28, 1.24]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.032, 22), chromeMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(-1.71, 1.24, rz);
    group.add(flange);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 14), chromeMat);
    stem.rotation.z = Math.PI / 2;
    stem.position.set(-1.63, 1.24, rz);
    group.add(stem);
  }

  // REAL 3D DEFORMABLE CHROME STEEL HANDRAIL (smoothly twists into deep helical grooves & straightens back!)
  const barLen = 1.56;
  const barGeo = new THREE.CylinderGeometry(0.046, 0.046, barLen, 28, 72, false);
  barGeo.rotateX(Math.PI / 2); // along Z
  const barBasePos = new Float32Array(barGeo.attributes.position.array);
  const steelHandrail = new THREE.Mesh(barGeo, chromeMat);
  steelHandrail.position.set(-1.55, 1.24, 0.48);
  steelHandrail.castShadow = true;
  group.add(steelHandrail);

  function deformSteelHandrail(crush01: number) {
    const pos = barGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = barBasePos[i];
      const by = barBasePos[i + 1];
      const bz = barBasePos[i + 2]; // -0.78..+0.78

      // Wide dramatic helical crush zone spanning from fist all the way across center of bar!
      const dist = Math.abs(bz + 0.06);
      const zone = Math.max(0, 1 - dist / 0.62);
      const smooth = zone * zone * (3 - 2 * zone);
      const amt = smooth * crush01;

      // Iconic deep helical candy-wrapper twists matching full_120s.jpg & clip_108_132s.mp4 00:12!
      const ripple = Math.sin(bz * 36.0) * 0.56 * amt;
      const pinch = 1.0 - amt * 0.42 + ripple * 0.42;
      const twist = bz * 14.5 * amt;
      const cT = Math.cos(twist);
      const sT = Math.sin(twist);

      const rx = (bx * cT - by * sT) * pinch;
      const ry = (bx * sT + by * cT) * (pinch * (1 - 0.18 * amt));
      const sag = -amt * 0.048 + Math.sin(bz * 22) * 0.026 * amt;

      arr[i] = rx - amt * 0.025;
      arr[i + 1] = ry + sag;
      arr[i + 2] = bz;
    }
    pos.needsUpdate = true;
    barGeo.computeVertexNormals();
  }

  // 5. REAL 3D MACRO BLUE HOODIE ARM + 5-FINGER FIST GRIPPING THE STEEL BAR (EXACT full_120s.jpg!)
  const macroCrushArm = new THREE.Group();
  const sleeveBlueMat = createToonMat(0x1668f6);
  const cuffBlueMat = createToonMat(0x0f54cf);
  const whiteHandMat = createToonMat(0xfafaff);
  // Forearm entering from left (+Z) toward the bar!
  const mSleeve = addOutlinedMesh(
    macroCrushArm,
    new THREE.CapsuleGeometry(0.115, 0.72, 14, 22).rotateX(Math.PI / 2),
    sleeveBlueMat,
    0.012,
    true
  );
  mSleeve.position.set(0, 0, 0.56);
  const mCuff = addOutlinedMesh(
    macroCrushArm,
    new THREE.CylinderGeometry(0.112, 0.106, 0.11, 20).rotateX(Math.PI / 2),
    cuffBlueMat,
    0.01,
    true
  );
  mCuff.position.set(0, 0, 0.15);
  // 4 curled 3D knuckles wrapping tightly around the chrome bar!
  for (let i = 0; i < 4; i++) {
    const f = addOutlinedMesh(
      macroCrushArm,
      new THREE.CapsuleGeometry(0.032, 0.095, 10, 14),
      whiteHandMat,
      0.009,
      true
    );
    f.position.set(0.042, -0.01, 0.055 - i * 0.062);
    macroCrushArm.add(f);
  }
  // Thumb locked fiercely over top!
  const mThumb = addOutlinedMesh(
    macroCrushArm,
    new THREE.CapsuleGeometry(0.034, 0.11, 10, 14).rotateX(Math.PI / 2 - 0.52),
    whiteHandMat,
    0.009,
    true
  );
  mThumb.position.set(0.055, 0.072, -0.02);
  macroCrushArm.position.set(-1.55, 1.24, 0.58);
  macroCrushArm.visible = false;
  group.add(macroCrushArm);

  // 3D Macro Smooth-with-Thumb Hand sliding along the straightened bar (EXACT clip_108_132s.mp4 00:15!)
  const macroSmoothArm = new THREE.Group();
  const sSleeve = addOutlinedMesh(
    macroSmoothArm,
    new THREE.CapsuleGeometry(0.1, 0.72, 14, 20).rotateX(Math.PI / 2),
    sleeveBlueMat,
    0.011,
    true
  );
  sSleeve.position.set(0, -0.18, -0.52);
  sSleeve.rotation.x = 0.42;
  const sHand = addOutlinedMesh(
    macroSmoothArm,
    new THREE.SphereGeometry(0.088, 16, 14).scale(0.85, 0.72, 1.35),
    whiteHandMat,
    0.009,
    true
  );
  sHand.position.set(0.03, 0.02, -0.04);
  macroSmoothArm.position.set(-1.55, 1.24, 0.45);
  macroSmoothArm.visible = false;
  group.add(macroSmoothArm);

  // 6. REAL 3D TWO-PIECE FRACTURING OAK BATHROOM DOOR (EXACT clip_108_132s.mp4 00:18–00:23!)
  const doorWholePivot = new THREE.Group();
  doorWholePivot.position.set(-0.78, 0, 2.82); // hinged on left edge (x = -0.78)
  group.add(doorWholePivot);

  const wholeLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.54, 2.94, 0.12),
    new THREE.MeshStandardMaterial({ map: oakDoorTex, roughness: 0.58 })
  );
  wholeLeaf.position.set(0.77, 1.47, 0);
  wholeLeaf.castShadow = true;
  doorWholePivot.add(wholeLeaf);

  // Chrome lever handle on intact door
  const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), chromeMat);
  leverBase.position.set(1.34, 1.36, 0);
  doorWholePivot.add(leverBase);
  const leverBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), chromeMat);
  leverBar.position.set(1.24, 1.36, 0);
  doorWholePivot.add(leverBar);

  // FRACTURED TWO-PIECE DOOR (solid DoubleSide ShapeGeometry + wood slab thickness so both halves render 100% opaque!)
  function normalizeShapeUV(geo: THREE.BufferGeometry) {
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, p.getX(i) / 1.54, p.getY(i) / 2.94);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
  }

  // Bottom jagged half stays standing solidly in the doorframe with aluminum kickplate!
  const botShape = new THREE.Shape();
  botShape.moveTo(0, 0);
  botShape.lineTo(1.54, 0);
  botShape.lineTo(1.54, 2.48);
  botShape.lineTo(1.22, 1.98);
  botShape.lineTo(0.98, 1.78);
  botShape.lineTo(0.68, 1.36);
  botShape.lineTo(0.32, 0.94);
  botShape.lineTo(0, 0.58);
  botShape.closePath();
  const botFaceGeo = new THREE.ShapeGeometry(botShape);
  normalizeShapeUV(botFaceGeo);
  const botMat = new THREE.MeshStandardMaterial({
    map: oakHalfBotTex,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const doorBottomHalf = new THREE.Mesh(botFaceGeo, botMat);
  doorBottomHalf.position.set(-0.78, 0, 2.78);
  // Add back face & subtle wood edge thickness
  const botBack = new THREE.Mesh(botFaceGeo, botMat);
  botBack.position.z = 0.1;
  doorBottomHalf.add(botBack);
  doorBottomHalf.visible = false;
  group.add(doorBottomHalf);

  // Top jagged half (with purple restroom plaque!) CRACKS & TUMBLES OUTWARD into the red-locker hallway!
  const topShape = new THREE.Shape();
  topShape.moveTo(0, 0.62);
  topShape.lineTo(0.32, 0.98);
  topShape.lineTo(0.68, 1.40);
  topShape.lineTo(0.98, 1.82);
  topShape.lineTo(1.22, 2.02);
  topShape.lineTo(1.54, 2.52);
  topShape.lineTo(1.54, 2.94);
  topShape.lineTo(0, 2.94);
  topShape.closePath();
  const topFaceGeo = new THREE.ShapeGeometry(topShape);
  normalizeShapeUV(topFaceGeo);
  const topMat = new THREE.MeshStandardMaterial({
    map: oakHalfTopTex,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const doorTopBreakPivot = new THREE.Group();
  doorTopBreakPivot.position.set(-0.78, 0, 2.78);
  const topHalfMesh = new THREE.Mesh(topFaceGeo, topMat);
  topHalfMesh.castShadow = true;
  doorTopBreakPivot.add(topHalfMesh);
  const topBack = new THREE.Mesh(topFaceGeo, topMat);
  topBack.position.z = 0.1;
  doorTopBreakPivot.add(topBack);
  doorTopBreakPivot.visible = false;
  group.add(doorTopBreakPivot);

  // Flying wood splinters when the oak door cracks in half!
  const splinterMat = new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.65 });
  const woodSplinters: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.05), splinterMat);
    sp.visible = false;
    group.add(sp);
    woodSplinters.push(sp);
  }

  function dispose() {
    wallTex.map.dispose();
    wallTex.bumpMap.dispose();
    floorTileTex.dispose();
    oakDoorTex.dispose();
    oakHalfTopTex.dispose();
    oakHalfBotTex.dispose();
  }

  return {
    group,
    steelHandrail,
    deformSteelHandrail,
    doorWholePivot,
    doorBottomHalf,
    doorTopBreakPivot,
    woodSplinters,
    counterPhone,
    macroCrushArm,
    macroSmoothArm,
    dispose,
  };
}
