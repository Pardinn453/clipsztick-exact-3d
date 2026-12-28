import * as THREE from "three";

export const INK_HEX = 0x1e1445;
export const INK_CSS = "#1e1445";

export type CharacterPreset =
  | "blue_boy"
  | "bully"
  | "purple_friend"
  | "green_friend"
  | "student_beanie"
  | "student_glasses"
  | "student_curly"
  | "student_blonde"
  | "student_ponytail"
  | "student_passerby";

export type FaceMood =
  | "shy"
  | "nervous"
  | "shocked"
  | "sad_tears"
  | "determined"
  | "squint_check"
  | "annoyed"
  | "smug"
  | "angry"
  | "laughing"
  | "terrified"
  | "neutral";

export type BodyPose =
  | "idle"
  | "walk"
  | "shoved_back"
  | "pinned_locker"
  | "bully_grab"
  | "bully_shove"
  | "hands_hips"
  | "collar_grab"
  | "film_phone"
  | "point_laugh"
  | "huddle_phone"
  | "wash_face"
  | "grip_bar_right"
  | "grip_bar_left"
  | "straighten_bar"
  | "door_push_open"
  | "door_slam_back"
  | "terrified_hands_up"
  | "crouch_pickup";

export interface Character3DState {
  mood: FaceMood;
  pose: BodyPose;
  walkPhase?: number;
  walkAmp?: number;
  lookX?: number; // -1..1
  lookY?: number; // -1..1
  headYaw?: number; // radians
  headPitch?: number; // radians
  headRoll?: number; // radians
  blink?: number; // 0..1
  mouthOpen?: number; // 0..1
  tears?: number; // 0..1
  sweat?: number; // 0..1
  bruise?: boolean;
  fistClench?: number; // 0 (open splayed) .. 1 (tight fist)
  poseBlend?: number; // 0..1 sub-animation driver
  t: number;
}

/** Shared 3-band smooth anime toon gradient texture (warm lit -> clean mid -> crisp cel shadow) */
let sharedToonGradient: THREE.DataTexture | null = null;
export function getAnimeToonGradient(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;
  // 16-texel stepped-smooth ramp so white heads get that lush @clipsztick spherical shading!
  const width = 16;
  const data = new Uint8Array(width * 4);
  for (let i = 0; i < width; i++) {
    let v: number;
    if (i < 5) v = 168; // rich soft anime shadow (never muddy black!)
    else if (i < 7) v = 205; // soft transition band
    else if (i < 13) v = 248; // clean bright anime lit tone
    else v = 255; // crisp specular highlight rim
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = Math.min(255, v + (i < 6 ? 18 : 0)); // subtle cool lavender bounce in shadows!
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, width, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

export function createToonMat(color: number, emissive = 0x000000, emissiveIntensity = 0): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getAnimeToonGradient(),
    emissive,
    emissiveIntensity,
  });
}

/** Smooth normal-extruded BackSide indigo outline material (uniform crisp Grease-Pencil ink!) */
const outlineMatCache = new Map<number, THREE.ShaderMaterial>();
export function getOutlineMaterial(thickness: number): THREE.ShaderMaterial {
  const key = Math.round(thickness * 10000);
  const existing = outlineMatCache.get(key);
  if (existing) return existing;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(INK_HEX) },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 pos = position + normalize(normal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
  outlineMatCache.set(key, mat);
  return mat;
}

/** Add a toon mesh paired with a razor-crisp thin indigo inverted-hull outline */
export function addOutlinedMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  outlineThickness = 0.013,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  if (outlineThickness > 0) {
    const outline = new THREE.Mesh(geo, getOutlineMaterial(outlineThickness));
    outline.castShadow = false;
    outline.receiveShadow = false;
    mesh.add(outline);
  }
  parent.add(mesh);
  return mesh;
}

/** Natural periodic double-blink helper */
export function toonBlink(t: number, offset = 0): number {
  const cyc = (t + offset) % 3.5;
  if (cyc > 3.34) return Math.sin(((cyc - 3.34) / 0.16) * Math.PI);
  return 0;
}

/** Build a smooth baggy hoodie / jacket LatheGeometry profile */
function buildHoodieTorsoGeometry(
  height: number,
  topR: number,
  midR: number,
  botR: number,
  squashZ: number
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(botR * 0.88, 0.01),
    new THREE.Vector2(botR, height * 0.08),
    new THREE.Vector2(botR * 1.04, height * 0.22),
    new THREE.Vector2(midR, height * 0.56),
    new THREE.Vector2(topR * 1.05, height * 0.85),
    new THREE.Vector2(topR * 0.72, height * 0.97),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(1.0, 1.0, squashZ);
  geo.computeVertexNormals();
  return geo;
}

/** Build a sculpted 3D 5-fingered anime hand whose 4 fingers + thumb can curl into a fist or splay open! */
interface Hand3D {
  group: THREE.Group;
  fingers: THREE.Group[];
  thumb: THREE.Group;
  phoneMesh?: THREE.Group;
  setClench: (clench01: number, splay?: number) => void;
}

function buildHand3D(isLeft: boolean, handMat: THREE.Material, withPhone = false): Hand3D {
  const sign = isLeft ? -1 : 1;
  const group = new THREE.Group();

  // Plump rounded palm
  const palmGeo = new THREE.SphereGeometry(0.048, 16, 14);
  palmGeo.scale(0.95, 1.08, 0.62);
  addOutlinedMesh(group, palmGeo, handMat, 0.0085, true);

  // 4 Articulated 3D fingers!
  const fingers: THREE.Group[] = [];
  const fingerOffsets = [-0.032, -0.011, 0.011, 0.031];
  const fingerLens = [0.056, 0.064, 0.062, 0.052];
  for (let i = 0; i < 4; i++) {
    const fPivot = new THREE.Group();
    fPivot.position.set(fingerOffsets[i] * sign, -0.036, 0.004);
    const fGeo = new THREE.CapsuleGeometry(0.0125, fingerLens[i] * 0.52, 8, 12);
    const fMesh = addOutlinedMesh(fPivot, fGeo, handMat, 0.007, false);
    fMesh.position.set(0, -fingerLens[i] * 0.45, 0);
    group.add(fPivot);
    fingers.push(fPivot);
  }

  // Articulated 3D thumb!
  const thumb = new THREE.Group();
  thumb.position.set(-0.044 * sign, -0.01, 0.016);
  const tGeo = new THREE.CapsuleGeometry(0.014, 0.036, 8, 12);
  const tMesh = addOutlinedMesh(thumb, tGeo, handMat, 0.0075, false);
  tMesh.position.set(-0.016 * sign, -0.022, 0.006);
  tMesh.rotation.z = -0.55 * sign;
  group.add(thumb);

  let phoneMesh: THREE.Group | undefined;
  if (withPhone) {
    phoneMesh = new THREE.Group();
    const caseGeo = new THREE.BoxGeometry(0.11, 0.19, 0.022);
    const caseMat = createToonMat(0xff7e26);
    addOutlinedMesh(phoneMesh, caseGeo, caseMat, 0.007, true);
    const camMod = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.046, 0.008),
      createToonMat(0xc45010)
    );
    camMod.position.set(-0.02, 0.052, 0.012);
    phoneMesh.add(camMod);
    for (const ly of [0.062, 0.042]) {
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.006, 12),
        new THREE.MeshBasicMaterial({ color: 0x1e1445 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(-0.02, ly, 0.016);
      phoneMesh.add(lens);
    }
    phoneMesh.position.set(0.0, -0.02, 0.042);
    phoneMesh.visible = false;
    group.add(phoneMesh);
  }

  function setClench(clench01: number, splay = 0) {
    for (let i = 0; i < 4; i++) {
      // Curl inward toward palm (+X rotation curls forward/inward)
      fingers[i].rotation.x = clench01 * 1.85;
      fingers[i].rotation.z = (i - 1.5) * 0.17 * (1 - clench01) * (1 + splay) * sign;
    }
    thumb.rotation.x = clench01 * 0.85;
    thumb.rotation.z = (clench01 * 0.95 - splay * 0.35) * sign;
  }

  return { group, fingers, thumb, phoneMesh, setClench };
}

/** Build a 3D anime sneaker with sole, toe cap, and accent stripe */
function buildSneaker3D(bodyColor: number, stripeColor: number): THREE.Group {
  const g = new THREE.Group();
  const soleMat = createToonMat(0xf4f4fa);
  const upperMat = createToonMat(bodyColor);
  const stripeMat = createToonMat(stripeColor);

  // Rounded shoe upper (smooth capsule stretched forward along +Z)
  const upperGeo = new THREE.SphereGeometry(0.066, 18, 14);
  upperGeo.scale(0.95, 0.65, 1.85);
  const upper = addOutlinedMesh(g, upperGeo, upperMat, 0.009, true);
  upper.position.set(0, 0.045, 0.045);

  // Crisp white rubber sole
  const soleGeo = new THREE.CylinderGeometry(0.065, 0.068, 0.024, 18);
  soleGeo.scale(0.98, 1.0, 1.88);
  const sole = addOutlinedMesh(g, soleGeo, soleMat, 0.008, true);
  sole.position.set(0, 0.014, 0.046);

  // White toe cap + colored lace band
  const bandGeo = new THREE.SphereGeometry(0.05, 14, 10);
  bandGeo.scale(1.05, 0.35, 0.55);
  const band = new THREE.Mesh(bandGeo, stripeMat);
  band.position.set(0, 0.072, 0.058);
  g.add(band);

  return g;
}

/** Draw razor-sharp expressive anime face onto 512x512 transparent canvas mapped to curved 3D head sphere! */
function drawDynamicFace(
  ctx: CanvasRenderingContext2D,
  preset: CharacterPreset,
  st: Character3DState
) {
  ctx.clearRect(0, 0, 512, 512);
  const mood = st.mood;
  const lookX = (st.lookX ?? 0) * 18;
  const lookY = (st.lookY ?? 0) * 12;
  const blink = st.blink ?? 0;
  const mouthOpen = st.mouthOpen ?? 0;

  const cx = 256 + lookX * 0.65;
  const eyeY = 258 + lookY * 0.5;
  const eyeSep = preset === "bully" ? 84 : 76;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Soft cheek blush (shy) or purple cheek bruise (after shove / bathroom!)
  if (st.bruise) {
    const grd = ctx.createRadialGradient(cx + 92, eyeY + 66, 6, cx + 92, eyeY + 66, 44);
    grd.addColorStop(0, "rgba(128, 72, 178, 0.78)");
    grd.addColorStop(0.6, "rgba(155, 104, 204, 0.42)");
    grd.addColorStop(1, "rgba(155, 104, 204, 0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(cx + 92, eyeY + 66, 42, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (preset === "blue_boy" && (mood === "shy" || mood === "nervous")) {
    ctx.fillStyle = "rgba(255, 152, 176, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx - 104, eyeY + 56, 28, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 104, eyeY + 56, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- EYES ----
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeSep;
    const isSquintClosed = mood === "squint_check" && side === 1;

    if (mood === "laughing") {
      ctx.strokeStyle = INK_CSS;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 10, 34, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (isSquintClosed) {
      ctx.strokeStyle = INK_CSS;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(ex - 32, eyeY - 14);
      ctx.lineTo(ex + 28, eyeY + 2);
      ctx.lineTo(ex - 30, eyeY + 22);
      ctx.stroke();
    } else if (mood === "terrified") {
      // Wide white horror saucers + tiny shivering pinpoint pupils!
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = INK_CSS;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 46, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK_CSS;
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.4, eyeY + lookY * 0.3, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (blink > 0.72) {
      ctx.strokeStyle = INK_CSS;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(ex - 32, eyeY + 6);
      ctx.quadraticCurveTo(ex, eyeY + 16, ex + 32, eyeY + 6);
      ctx.stroke();
    } else {
      // Iconic @clipsztick glossy indigo-black anime eyes (clean half-lid clip — zero white box artifact!)
      const isBully = preset === "bully" || preset === "purple_friend";
      const rx = isBully ? 34 : 35;
      const ry = (isBully ? 34 : 46) * (1 - blink * 0.8);
      const halfLid = (mood === "smug" || mood === "angry" || isBully) && mood !== "shocked";

      ctx.save();
      if (halfLid) {
        ctx.beginPath();
        ctx.rect(ex - rx - 8, eyeY - ry * 0.32, (rx + 8) * 2, ry * 2.2);
        ctx.clip();
      }
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, rx, Math.max(5, ry), 0, 0, Math.PI * 2);
      ctx.fillStyle = INK_CSS;
      ctx.fill();

      // Subtle indigo iris sheen at lower half
      ctx.fillStyle = "#3c2a85";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + ry * 0.35, rx * 0.62, ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dual anime catchlights
      if (ry > 14) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - rx * 0.3 + lookX * 0.18, eyeY - ry * 0.12 + lookY * 0.14, rx * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + rx * 0.3 + lookX * 0.12, eyeY + ry * 0.32 + lookY * 0.1, rx * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // ---- EYEBROWS ----
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = preset === "bully" ? 17 : 14;
    const by = eyeY - 58;
    ctx.beginPath();
    if (mood === "angry" || mood === "determined" || mood === "annoyed") {
      ctx.moveTo(ex - side * 34, by + 16);
      ctx.lineTo(ex + side * 32, by - 10);
    } else if (mood === "smug") {
      if (side === -1) {
        ctx.moveTo(ex - 34, by + 8);
        ctx.lineTo(ex + 32, by + 12);
      } else {
        ctx.moveTo(ex - 30, by + 4);
        ctx.quadraticCurveTo(ex + 4, by - 20, ex + 34, by + 4);
      }
    } else if (mood === "shy" || mood === "nervous" || mood === "sad_tears" || mood === "shocked") {
      ctx.moveTo(ex - side * 34, by - 10);
      ctx.lineTo(ex + side * 32, by + 14);
    } else {
      ctx.moveTo(ex - 32, by);
      ctx.lineTo(ex + 32, by);
    }
    ctx.stroke();
  }

  // Glasses for background students!
  if (preset === "student_glasses") {
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 7;
    ctx.strokeRect(cx - 102, eyeY - 30, 76, 58);
    ctx.strokeRect(cx + 26, eyeY - 30, 76, 58);
    ctx.beginPath();
    ctx.moveTo(cx - 26, eyeY - 4);
    ctx.lineTo(cx + 26, eyeY - 4);
    ctx.stroke();
  }

  // ---- MOUTH ----
  const my = eyeY + 74;
  ctx.strokeStyle = INK_CSS;
  ctx.fillStyle = INK_CSS;
  ctx.lineWidth = 10;
  if (mood === "terrified") {
    ctx.fillStyle = "#3a1628";
    ctx.beginPath();
    ctx.ellipse(cx, my + 8, 30, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === "laughing") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx - 38, my - 6);
    ctx.lineTo(cx + 38, my - 6);
    ctx.quadraticCurveTo(cx, my + 38 + mouthOpen * 16, cx - 38, my - 6);
    ctx.fill();
    ctx.stroke();
  } else if (mood === "smug") {
    ctx.beginPath();
    ctx.moveTo(cx - 24, my + 2);
    ctx.quadraticCurveTo(cx + 4, my + 18, cx + 28, my - 6);
    ctx.stroke();
  } else if (mood === "angry" || mood === "annoyed") {
    if (mouthOpen > 0.25) {
      ctx.fillStyle = "#3a1628";
      ctx.beginPath();
      ctx.ellipse(cx, my + 4, 24, 14 + mouthOpen * 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 26, my + 8);
      ctx.quadraticCurveTo(cx, my - 6, cx + 26, my + 8);
      ctx.stroke();
    }
  } else if (mood === "shocked") {
    ctx.beginPath();
    ctx.ellipse(cx, my + 6, 13, 16 + mouthOpen * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === "sad_tears" || mood === "nervous") {
    ctx.beginPath();
    ctx.moveTo(cx - 18, my + 6);
    ctx.quadraticCurveTo(cx, my - 4, cx + 18, my + 6);
    ctx.stroke();
  } else {
    // Classic minimalist @clipsztick horizontal dash / tiny 'o' mouth!
    ctx.beginPath();
    ctx.moveTo(cx - 16, my + 2);
    ctx.lineTo(cx + 16, my + 2);
    ctx.stroke();
  }

  // ---- GLOSSY TEARS & WATER / SWEAT DROPS (EXACT full_65s.jpg & clip_108_132s.mp4!) ----
  if ((st.tears ?? 0) > 0.1) {
    const a = st.tears ?? 0;
    ctx.fillStyle = `rgba(116, 212, 255, ${0.88 * a})`;
    ctx.strokeStyle = `rgba(30, 20, 69, ${0.65 * a})`;
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      const tx = cx + side * (eyeSep + 28);
      const ty = eyeY + 26 + ((st.t * 28) % 14);
      ctx.beginPath();
      ctx.moveTo(tx, ty - 14);
      ctx.quadraticCurveTo(tx + 12, ty + 6, tx, ty + 14);
      ctx.quadraticCurveTo(tx - 12, ty + 6, tx, ty - 14);
      ctx.fill();
      ctx.stroke();
    }
  }

  if ((st.sweat ?? 0) > 0.1) {
    const a = st.sweat ?? 0;
    const dropPositions =
      a > 0.7
        ? [
            [-95, -55],
            [102, -48],
            [-18, -88],
            [52, -84],
          ]
        : [[102, -48]];
    ctx.fillStyle = `rgba(155, 224, 255, ${0.92 * a})`;
    ctx.strokeStyle = INK_CSS;
    ctx.lineWidth = 4.5;
    for (const [dx, dy] of dropPositions) {
      const sx = cx + dx;
      const sy = eyeY + dy + Math.sin(st.t * 4 + dx) * 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16);
      ctx.quadraticCurveTo(sx + 12, sy + 6, sx, sy + 14);
      ctx.quadraticCurveTo(sx - 12, sy + 6, sx, sy - 16);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export interface ToonCharacter3D {
  preset: CharacterPreset;
  root: THREE.Group;
  pelvis: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftHand: Hand3D;
  rightHand: Hand3D;
  backpackGroup?: THREE.Group;
  update: (state: Character3DState) => void;
  dispose: () => void;
}

export function createToonCharacter3D(preset: CharacterPreset): ToonCharacter3D {
  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  root.add(pelvis);

  // Palette & exact @clipsztick proportions per character!
  const isBully = preset === "bully";
  const isBoy = preset === "blue_boy";
  const isPurple = preset === "purple_friend";
  const isGreen = preset === "green_friend";

  const scaleFactor = isBully ? 1.18 : isBoy ? 0.94 : isPurple || isGreen ? 1.04 : 1.0;

  const palette = {
    blue_boy: { torso: 0x1668f6, sleeve: 0x1668f6, cuff: 0x0f54cf, pants: 0x1e2c6b, shoe: 0x1e2c6b, shoeStripe: 0x3b8dff, hair: 0x000000 },
    bully: { torso: 0x741827, sleeve: 0xede3cb, cuff: 0x741827, pants: 0x262433, shoe: 0x741827, shoeStripe: 0xf4f0e8, hair: 0x42211d },
    purple_friend: { torso: 0x6f31cf, sleeve: 0x6f31cf, cuff: 0x5722aa, pants: 0x2a273c, shoe: 0x5722aa, shoeStripe: 0xffffff, hair: 0x1d1633 },
    green_friend: { torso: 0xebf2ec, sleeve: 0x2ca85c, cuff: 0x1e8446, pants: 0x46515c, shoe: 0x2ca85c, shoeStripe: 0xffffff, hair: 0xd9b84a },
    student_beanie: { torso: 0x2e8268, sleeve: 0x2e8268, cuff: 0x226450, pants: 0x5a5049, shoe: 0x3e3b4a, shoeStripe: 0xffffff, hair: 0xe6c84f },
    student_glasses: { torso: 0x3a7d5c, sleeve: 0x3a7d5c, cuff: 0x2a5f45, pants: 0x393c4f, shoe: 0x2f3344, shoeStripe: 0xffffff, hair: 0x523125 },
    student_curly: { torso: 0xd9d2c9, sleeve: 0xd9d2c9, cuff: 0xbcb3a8, pants: 0x34384a, shoe: 0x34384a, shoeStripe: 0xffffff, hair: 0x5c3626 },
    student_blonde: { torso: 0x7c8f8a, sleeve: 0x7c8f8a, cuff: 0x60726d, pants: 0x3e4252, shoe: 0x3e4252, shoeStripe: 0xffffff, hair: 0xe8cc6b },
    student_ponytail: { torso: 0xc98a7c, sleeve: 0xc98a7c, cuff: 0xa66b5e, pants: 0x383a4d, shoe: 0x383a4d, shoeStripe: 0xffffff, hair: 0x221b2b },
    student_passerby: { torso: 0xbcb8c8, sleeve: 0xbcb8c8, cuff: 0x9995a8, pants: 0x2e7562, shoe: 0x2e7562, shoeStripe: 0xffffff, hair: 0x4a2f22 },
  }[preset];

  const whiteHeadMat = createToonMat(0xfafaff);
  const handMat = createToonMat(0xfafaff);
  const torsoMat = createToonMat(palette.torso);
  const sleeveMat = createToonMat(palette.sleeve);
  const cuffMat = createToonMat(palette.cuff);
  const pantsMat = createToonMat(palette.pants);
  const hairMat = createToonMat(palette.hair);

  // Dimensions in character-local units (pelvis at hip height y = 0.54)
  const hipY = 0.54;
  pelvis.position.set(0, hipY, 0);

  // ---- TORSO GROUP ----
  const torsoGroup = new THREE.Group();
  pelvis.add(torsoGroup);

  const torsoH = isBully ? 0.64 : 0.60;
  const torsoGeo = isBully
    ? buildHoodieTorsoGeometry(torsoH, 0.255, 0.225, 0.195, 0.68) // athletic V-taper varsity!
    : isBoy
      ? buildHoodieTorsoGeometry(torsoH, 0.195, 0.235, 0.245, 0.78) // plush oversized baggy hoodie!
      : buildHoodieTorsoGeometry(torsoH, 0.205, 0.215, 0.21, 0.72);
  addOutlinedMesh(torsoGroup, torsoGeo, torsoMat, 0.014, true);

  let backpackGroup: THREE.Group | undefined;

  // ---- CHARACTER-SPECIFIC 3D CLOTHING DETAILS ----
  if (isBoy) {
    // 3D Sculpted Ribbed Bottom Band on Hoodie
    const hemGeo = new THREE.TorusGeometry(0.215, 0.032, 12, 28);
    hemGeo.rotateX(Math.PI / 2);
    hemGeo.scale(1.04, 1.0, 0.78);
    const hem = addOutlinedMesh(torsoGroup, hemGeo, cuffMat, 0.01, true);
    hem.position.set(0, 0.05, 0);

    // 3D Raised Kangaroo Pocket on front of hoodie!
    const pktGeo = new THREE.SphereGeometry(0.145, 18, 14);
    pktGeo.scale(1.08, 0.78, 0.36);
    const pkt = addOutlinedMesh(torsoGroup, pktGeo, createToonMat(0x115be0), 0.009, false);
    pkt.position.set(0, 0.22, 0.155);

    // 3D Sculpted Hoodie Collar wrapping around neck + drooping back hood!
    const collarGeo = new THREE.TorusGeometry(0.145, 0.052, 14, 24);
    collarGeo.rotateX(Math.PI / 2 + 0.18);
    collarGeo.scale(1.06, 1.0, 0.96);
    const collar = addOutlinedMesh(torsoGroup, collarGeo, createToonMat(0x125ce6), 0.011, true);
    collar.position.set(0, torsoH - 0.02, -0.015);

    const hoodBackGeo = new THREE.SphereGeometry(0.155, 18, 14);
    hoodBackGeo.scale(1.05, 0.85, 0.78);
    const hoodBack = addOutlinedMesh(torsoGroup, hoodBackGeo, createToonMat(0x0f50cc), 0.011, true);
    hoodBack.position.set(0, torsoH - 0.07, -0.115);

    // 3D Wavy Sky-Blue Hoodie Drawstrings!
    const stringMat = createToonMat(0x52e5ff);
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.045, torsoH - 0.04, 0.15),
        new THREE.Vector3(side * 0.068, torsoH - 0.13, 0.185),
        new THREE.Vector3(side * 0.042, torsoH - 0.22, 0.195),
        new THREE.Vector3(side * 0.062, torsoH - 0.30, 0.192),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.013, 10, false);
      addOutlinedMesh(torsoGroup, tubeGeo, stringMat, 0.006, false);
      // Aglet tip
      const tipGeo = new THREE.CapsuleGeometry(0.016, 0.025, 6, 10);
      const tip = addOutlinedMesh(torsoGroup, tipGeo, createToonMat(0x88f0ff), 0.006, false);
      tip.position.set(side * 0.062, torsoH - 0.32, 0.192);
    }

    // 3D Dark-Navy School Backpack on back!
    backpackGroup = new THREE.Group();
    const bpMat = createToonMat(0x1c2c52);
    const bpMainGeo = new THREE.SphereGeometry(0.19, 18, 16);
    bpMainGeo.scale(0.88, 1.15, 0.56);
    const bpMain = addOutlinedMesh(backpackGroup, bpMainGeo, bpMat, 0.011, true);
    bpMain.position.set(0, 0.30, -0.205);
    const bpPocketGeo = new THREE.SphereGeometry(0.125, 16, 12);
    bpPocketGeo.scale(0.95, 0.72, 0.42);
    const bpPocket = addOutlinedMesh(backpackGroup, bpPocketGeo, createToonMat(0x283e6e), 0.009, false);
    bpPocket.position.set(0, 0.21, -0.275);
    torsoGroup.add(backpackGroup);
  } else if (isBully) {
    // 3D Varsity Jacket Ribbed Collar & Striped Waistband!
    const vCollar = addOutlinedMesh(
      torsoGroup,
      new THREE.TorusGeometry(0.145, 0.032, 10, 24).rotateX(Math.PI / 2),
      createToonMat(0xede3cb),
      0.009,
      false
    );
    vCollar.position.set(0, torsoH - 0.01, 0);

    for (const wy of [0.045, 0.085]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.195, 0.012, 8, 28).rotateX(Math.PI / 2).scale(1.03, 1.0, 0.69),
        createToonMat(0xf4eee0)
      );
      band.position.set(0, wy, 0);
      torsoGroup.add(band);
    }

    // White snap buttons down front placket!
    for (let b = 0; b < 5; b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), createToonMat(0xf8f6f0));
      btn.position.set(0, 0.14 + b * 0.105, 0.155 + (b < 3 ? 0.004 : -0.008));
      torsoGroup.add(btn);
    }
    // White Varsity Crest Shield on left chest!
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.088, 0.018),
      createToonMat(0xf5f0e2)
    );
    crest.position.set(0.095, 0.44, 0.145);
    crest.rotation.y = 0.25;
    torsoGroup.add(crest);
    const slash = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.014, 0.022),
      createToonMat(0xc72235)
    );
    slash.position.set(0.095, 0.44, 0.147);
    slash.rotation.set(0, 0.25, 0.65);
    torsoGroup.add(slash);

    // Angled white welt pockets!
    for (const side of [-1, 1]) {
      const welt = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.016), createToonMat(0xf4eee0));
      welt.position.set(side * 0.125, 0.22, 0.142);
      welt.rotation.set(0, side * 0.35, side * -0.28);
      torsoGroup.add(welt);
    }
  } else if (isPurple) {
    // Open Purple Jacket showing crisp white T-shirt front panel!
    const teeGeo = new THREE.CylinderGeometry(0.075, 0.085, torsoH * 0.88, 16);
    teeGeo.scale(1.0, 1.0, 0.42);
    const tee = new THREE.Mesh(teeGeo, createToonMat(0xf7f5ff));
    tee.position.set(0, torsoH * 0.47, 0.125);
    torsoGroup.add(tee);
  } else if (isGreen) {
    // Green chest stripe on cream sporty sweater!
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.214, 0.218, 0.12, 24).scale(1.0, 1.0, 0.73),
      createToonMat(0x2ca85c)
    );
    stripe.position.set(0, torsoH * 0.56, 0);
    torsoGroup.add(stripe);
  }

  // ---- HEAD GROUP (REAL 3D SPHERE + CURVED DYNAMIC FACE CAP + SCULPTED 3D HAIR!) ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, torsoH + 0.23, 0.01);
  torsoGroup.add(headGroup);

  const headRadius = isBully ? 0.255 : 0.258;
  const headGeo = new THREE.SphereGeometry(headRadius, 32, 26);
  headGeo.scale(1.0, 1.03, 0.96);
  const headMesh = addOutlinedMesh(headGroup, headGeo, whiteHeadMat, 0.014, true);
  headMesh.receiveShadow = false; // silky smooth anime white sphere with zero shadow-map contour rings!

  // Curved spherical front patch for razor-sharp live animated anime face!
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d")!;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  // Front spherical cap spanning phi [PI/2 - 0.88 .. PI/2 + 0.88], theta [PI/2 - 0.85 .. PI/2 + 0.85]
  const faceCapGeo = new THREE.SphereGeometry(
    headRadius + 0.005,
    24,
    20,
    Math.PI * 0.5 - 0.95,
    1.9,
    Math.PI * 0.5 - 0.92,
    1.84
  );
  faceCapGeo.scale(1.0, 1.03, 0.96);
  const faceCapMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceCap = new THREE.Mesh(faceCapGeo, faceCapMat);
  headGroup.add(faceCap);

  // Sculpted 3D Hair Caps matching `@clipsztick` characters (tilted cleanly BACK over crown, crisp forehead hairline!)
  if (isBully) {
    const hGeo = new THREE.SphereGeometry(headRadius * 1.045, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.48);
    hGeo.scale(1.0, 1.05, 0.98);
    const hair = addOutlinedMesh(headGroup, hGeo, hairMat, 0.012, true);
    hair.receiveShadow = false;
    hair.rotation.x = -0.18;
    hair.position.set(0, 0.048, -0.025);
  } else if (isPurple) {
    const hGeo = new THREE.SphereGeometry(headRadius * 1.05, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.48);
    hGeo.scale(1.0, 1.05, 0.99);
    const hair = addOutlinedMesh(headGroup, hGeo, hairMat, 0.012, true);
    hair.receiveShadow = false;
    hair.rotation.x = -0.12;
    hair.position.set(0, 0.052, -0.022);
  } else if (isGreen || preset === "student_beanie" || preset === "student_glasses") {
    const hGeo = new THREE.SphereGeometry(headRadius * 1.06, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.44);
    const hair = addOutlinedMesh(headGroup, hGeo, hairMat, 0.012, true);
    hair.receiveShadow = false;
    hair.rotation.x = -0.1;
    hair.position.set(0, 0.052, -0.016);
  } else if (preset === "student_curly") {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const puff = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.11, 14, 12), hairMat, 0.01, false);
      puff.receiveShadow = false;
      puff.position.set(Math.cos(a) * 0.16, 0.18 + (i % 2) * 0.04, Math.sin(a) * 0.15 - 0.02);
    }
  } else if (preset === "student_blonde" || preset === "student_ponytail") {
    const hGeo = new THREE.SphereGeometry(headRadius * 1.06, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.50);
    const hair = addOutlinedMesh(headGroup, hGeo, hairMat, 0.012, true);
    hair.receiveShadow = false;
    hair.rotation.x = -0.16;
    hair.position.set(0, 0.048, -0.026);
    if (preset === "student_ponytail") {
      const bun = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.11, 14, 12), hairMat, 0.01, true);
      bun.position.set(0, 0.26, -0.09);
    }
  }

  // ---- TWO-BONE 3D ARMS (SHOULDER -> UPPER ARM -> ELBOW -> FOREARM -> CUFF -> 5-FINGER HAND!) ----
  const shoulderX = isBully ? 0.295 : isBoy ? 0.265 : 0.25;
  const shoulderY = torsoH - 0.08;
  const armR = isBully ? 0.08 : isBoy ? 0.074 : 0.066;
  const upperArmLen = isBully ? 0.24 : 0.21;
  const foreArmLen = isBully ? 0.23 : 0.20;

  function buildArm(isLeft: boolean) {
    const sign = isLeft ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sign * shoulderX, shoulderY, 0.0);
    torsoGroup.add(shoulder);

    // Smooth shoulder cap + upper sleeve
    const upGeo = new THREE.CapsuleGeometry(armR, upperArmLen * 0.58, 12, 18);
    const upMesh = addOutlinedMesh(shoulder, upGeo, sleeveMat, 0.011, true);
    upMesh.position.set(0, -upperArmLen * 0.45, 0);

    const elbow = new THREE.Group();
    elbow.position.set(0, -upperArmLen, 0);
    shoulder.add(elbow);

    const foreGeo = new THREE.CapsuleGeometry(armR * 0.94, foreArmLen * 0.58, 12, 18);
    const foreMesh = addOutlinedMesh(elbow, foreGeo, sleeveMat, 0.011, true);
    foreMesh.position.set(0, -foreArmLen * 0.45, 0);

    // Ribbed sleeve cuff!
    const cuffGeo = new THREE.CylinderGeometry(armR * 0.96, armR * 0.92, 0.055, 18);
    const cuffMesh = addOutlinedMesh(elbow, cuffGeo, cuffMat, 0.0095, false);
    cuffMesh.position.set(0, -foreArmLen + 0.01, 0);

    const hand = buildHand3D(isLeft, handMat, !isLeft && isPurple);
    hand.group.position.set(0, -foreArmLen - 0.045, 0);
    elbow.add(hand.group);

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(true);
  const rightArm = buildArm(false);

  // ---- TWO-BONE 3D LEGS (HIP -> THIGH -> KNEE -> SHIN -> 3D SNEAKER!) ----
  const hipOffsetX = isBully ? 0.105 : 0.095;
  const legR = isBully ? 0.072 : 0.066;
  const thighLen = 0.25;
  const shinLen = 0.24;

  function buildLeg(isLeft: boolean) {
    const sign = isLeft ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(sign * hipOffsetX, 0.02, 0);
    pelvis.add(hip);

    const thighGeo = new THREE.CapsuleGeometry(legR, thighLen * 0.58, 10, 16);
    const thigh = addOutlinedMesh(hip, thighGeo, pantsMat, 0.011, true);
    thigh.position.set(0, -thighLen * 0.48, 0);

    // Bold varsity cream racing stripe down outer leg!
    if (isBully) {
      const stMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, thighLen * 0.95, 0.032),
        createToonMat(0xf4eee0)
      );
      stMesh.position.set(sign * (legR - 0.002), -thighLen * 0.48, 0);
      hip.add(stMesh);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -thighLen, 0);
    hip.add(knee);

    const shinGeo = new THREE.CapsuleGeometry(legR * 0.94, shinLen * 0.58, 10, 16);
    const shin = addOutlinedMesh(knee, shinGeo, pantsMat, 0.011, true);
    shin.position.set(0, -shinLen * 0.48, 0);

    if (isBully) {
      const stMesh2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, shinLen * 0.95, 0.032),
        createToonMat(0xf4eee0)
      );
      stMesh2.position.set(sign * (legR * 0.94 - 0.002), -shinLen * 0.48, 0);
      knee.add(stMesh2);
    }

    const sneaker = buildSneaker3D(palette.shoe, palette.shoeStripe);
    sneaker.position.set(0, -shinLen - 0.03, 0);
    knee.add(sneaker);

    return { hip, knee };
  }

  const leftLeg = buildLeg(true);
  const rightLeg = buildLeg(false);

  root.scale.setScalar(scaleFactor);

  // ---- REAL-TIME 3D PROCEDURAL KINEMATICS & EXPRESSIVE ACTING ----
  function update(st: Character3DState) {
    const t = st.t;
    const walkPhase = st.walkPhase ?? 0;
    const walkAmp = st.walkAmp ?? 0;
    const blend = st.poseBlend ?? 1;

    // 1. Update live expressive face on 3D head sphere
    drawDynamicFace(faceCtx, preset, st);
    faceTex.needsUpdate = true;

    // 2. Reset joints cleanly every frame (100% deterministic!)
    pelvis.position.set(0, hipY, 0);
    pelvis.rotation.set(0, 0, 0);
    torsoGroup.rotation.set(0, 0, 0);
    headGroup.rotation.set(st.headPitch ?? 0, st.headYaw ?? 0, st.headRoll ?? 0);

    leftArm.shoulder.rotation.set(0, 0, -0.16);
    leftArm.elbow.rotation.set(-0.14, 0, 0);
    rightArm.shoulder.rotation.set(0, 0, 0.16);
    rightArm.elbow.rotation.set(-0.14, 0, 0);

    leftLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);

    if (rightArm.hand.phoneMesh) rightArm.hand.phoneMesh.visible = false;
    leftArm.hand.setClench(st.fistClench ?? 0.15, 0);
    rightArm.hand.setClench(st.fistClench ?? 0.15, 0);

    // Subtle idle living breath
    const breath = Math.sin(t * 2.6) * 0.012;
    torsoGroup.scale.set(1 + breath * 0.35, 1 + breath, 1);

    // 3. REAL TWO-BONE 3D WALK CYCLE (knees bend backward, pelvis bobs, torso counter-twists!)
    if (st.pose === "walk" || walkAmp > 0.02) {
      const sL = Math.sin(walkPhase);
      const sR = Math.sin(walkPhase + Math.PI);
      const liftL = Math.max(0, Math.cos(walkPhase));
      const liftR = Math.max(0, Math.cos(walkPhase + Math.PI));

      // Double-frequency natural bounce & hip sway
      pelvis.position.y = hipY + Math.abs(Math.sin(walkPhase)) * 0.048 * walkAmp;
      pelvis.rotation.z = Math.sin(walkPhase) * 0.04 * walkAmp;
      torsoGroup.rotation.y = -Math.sin(walkPhase) * 0.09 * walkAmp;
      torsoGroup.rotation.x = (isBoy ? 0.09 : 0.05) * walkAmp;

      // Thigh swing + REAL backward knee bend on swing phase!
      leftLeg.hip.rotation.x = -sL * 0.56 * walkAmp;
      leftLeg.knee.rotation.x = liftL * 0.72 * walkAmp;
      rightLeg.hip.rotation.x = -sR * 0.56 * walkAmp;
      rightLeg.knee.rotation.x = liftR * 0.72 * walkAmp;

      // Natural counter-swinging bent arms!
      leftArm.shoulder.rotation.x = sL * 0.44 * walkAmp;
      leftArm.elbow.rotation.x = -(0.22 + Math.max(0, -sL) * 0.42) * walkAmp;
      rightArm.shoulder.rotation.x = sR * 0.44 * walkAmp;
      rightArm.elbow.rotation.x = -(0.22 + Math.max(0, -sR) * 0.42) * walkAmp;
    }

    // 4. SIGNATURE @CLIPSZTICK 3D ACTING POSES!
    switch (st.pose) {
      case "shoved_back": {
        pelvis.position.y = hipY - 0.04;
        torsoGroup.rotation.x = -0.34 * blend;
        headGroup.rotation.x += 0.24 * blend;
        leftArm.shoulder.rotation.set(-1.35 * blend, 0.2, -0.38);
        leftArm.elbow.rotation.set(-0.22, 0, 0);
        rightArm.shoulder.rotation.set(-1.42 * blend, -0.2, 0.38);
        rightArm.elbow.rotation.set(-0.18, 0, 0);
        leftArm.hand.setClench(0, 0.85);
        rightArm.hand.setClench(0, 0.85);
        leftLeg.hip.rotation.x = -0.38 * blend;
        leftLeg.knee.rotation.x = 0.42 * blend;
        rightLeg.hip.rotation.x = 0.24 * blend;
        rightLeg.knee.rotation.x = 0.22 * blend;
        break;
      }
      case "pinned_locker": {
        torsoGroup.rotation.x = -0.14;
        leftArm.shoulder.rotation.set(-0.18, 0, -0.22);
        leftArm.elbow.rotation.set(-0.42, 0, 0);
        rightArm.shoulder.rotation.set(-0.18, 0, 0.22);
        rightArm.elbow.rotation.set(-0.42, 0, 0);
        leftArm.hand.setClench(st.fistClench ?? 0.35, 0.2);
        rightArm.hand.setClench(st.fistClench ?? 0.35, 0.2);
        break;
      }
      case "bully_grab": {
        torsoGroup.rotation.x = 0.18;
        leftArm.shoulder.rotation.set(-1.25, -0.12, -0.1);
        leftArm.elbow.rotation.set(-0.35, 0, 0);
        rightArm.shoulder.rotation.set(-1.25, 0.12, 0.1);
        rightArm.elbow.rotation.set(-0.35, 0, 0);
        leftArm.hand.setClench(0.95);
        rightArm.hand.setClench(0.95);
        break;
      }
      case "bully_shove": {
        torsoGroup.rotation.x = 0.26;
        leftArm.shoulder.rotation.set(-1.52, -0.06, -0.1);
        leftArm.elbow.rotation.set(-0.12, 0, 0);
        rightArm.shoulder.rotation.set(-1.52, 0.06, 0.1);
        rightArm.elbow.rotation.set(-0.12, 0, 0);
        leftArm.hand.setClench(0.1, 0.65);
        rightArm.hand.setClench(0.1, 0.65);
        leftLeg.hip.rotation.x = -0.35;
        leftLeg.knee.rotation.x = 0.32;
        rightLeg.hip.rotation.x = 0.32;
        break;
      }
      case "hands_hips": {
        // Exact full_22s.jpg! Broad varsity elbows flared WIDE outward, fists planted firmly on hips!
        torsoGroup.rotation.x = -0.05;
        leftArm.shoulder.rotation.set(0.05, 0, -0.68);
        leftArm.elbow.rotation.set(-0.22, 0, 1.24);
        rightArm.shoulder.rotation.set(0.05, 0, 0.68);
        rightArm.elbow.rotation.set(-0.22, 0, -1.24);
        leftArm.hand.setClench(0.92);
        rightArm.hand.setClench(0.92);
        leftLeg.hip.rotation.z = -0.08;
        rightLeg.hip.rotation.z = 0.08;
        break;
      }
      case "collar_grab": {
        torsoGroup.rotation.x = 0.14;
        rightArm.shoulder.rotation.set(-1.38, 0.15, 0.12);
        rightArm.elbow.rotation.set(-0.28, 0, 0);
        rightArm.hand.setClench(1.0);
        leftArm.shoulder.rotation.set(0.08, 0, -0.58);
        leftArm.elbow.rotation.set(-0.2, 0, 1.05);
        leftArm.hand.setClench(0.85);
        break;
      }
      case "film_phone": {
        // Exact full_40s.jpg! Purple friend holding up the bright 3D orange smartphone right beside his eye!
        rightArm.shoulder.rotation.set(-1.58, 0.12, 0.16);
        rightArm.elbow.rotation.set(-1.05, 0, -0.18);
        rightArm.hand.setClench(0.85);
        if (rightArm.hand.phoneMesh) rightArm.hand.phoneMesh.visible = true;
        leftArm.shoulder.rotation.set(0.06, 0, -0.18);
        leftArm.elbow.rotation.set(-0.2, 0, 0);
        break;
      }
      case "huddle_phone": {
        torsoGroup.rotation.x = 0.16;
        headGroup.rotation.x += 0.26;
        rightArm.shoulder.rotation.set(-1.05, -0.22, 0.1);
        rightArm.elbow.rotation.set(-0.85, 0, -0.22);
        leftArm.shoulder.rotation.set(-0.92, 0.25, -0.12);
        leftArm.elbow.rotation.set(-0.75, 0, 0.2);
        if (rightArm.hand.phoneMesh) {
          rightArm.hand.phoneMesh.visible = true;
          rightArm.hand.phoneMesh.rotation.x = -0.6;
        }
        break;
      }
      case "point_laugh": {
        torsoGroup.rotation.x = -0.06 + Math.sin(t * 9) * 0.04;
        rightArm.shoulder.rotation.set(-1.25, -0.15, 0.18);
        rightArm.elbow.rotation.set(-0.18, 0, 0);
        leftArm.shoulder.rotation.set(-0.45, 0.2, -0.38);
        leftArm.elbow.rotation.set(-1.05, 0, 0.4);
        break;
      }
      case "wash_face": {
        const splash = Math.sin(t * 7.5);
        torsoGroup.rotation.x = 0.24;
        headGroup.rotation.x += 0.18 + splash * 0.06;
        leftArm.shoulder.rotation.set(-1.25 + splash * 0.14, 0.28, -0.15);
        leftArm.elbow.rotation.set(-1.12, 0, 0.22);
        rightArm.shoulder.rotation.set(-1.25 - splash * 0.14, -0.28, 0.15);
        rightArm.elbow.rotation.set(-1.12, 0, -0.22);
        break;
      }
      case "grip_bar_right": {
        rightArm.shoulder.rotation.set(-0.12, 0, 1.48);
        rightArm.elbow.rotation.set(0, 0, 0.05);
        rightArm.hand.setClench(1.0);
        leftArm.shoulder.rotation.set(0.05, 0, -0.18);
        leftArm.elbow.rotation.set(-0.2, 0, 0);
        break;
      }
      case "grip_bar_left": {
        leftArm.shoulder.rotation.set(-0.12, 0, -1.48);
        leftArm.elbow.rotation.set(0, 0, -0.05);
        leftArm.hand.setClench(1.0);
        rightArm.shoulder.rotation.set(0.05, 0, 0.18);
        rightArm.elbow.rotation.set(-0.2, 0, 0);
        break;
      }
      case "straighten_bar": {
        torsoGroup.rotation.x = 0.12;
        rightArm.shoulder.rotation.set(-1.32, 0.12 - blend * 0.22, 0.12);
        rightArm.elbow.rotation.set(-0.16, 0, 0);
        rightArm.hand.setClench(0.88);
        break;
      }
      case "door_push_open": {
        rightArm.shoulder.rotation.set(-1.25, 0.1, 0.12);
        rightArm.elbow.rotation.set(-0.25, 0, 0);
        rightArm.hand.setClench(0.7);
        break;
      }
      case "door_slam_back": {
        torsoGroup.rotation.y = -0.18;
        rightArm.shoulder.rotation.set(-0.35, -0.32, 1.32);
        rightArm.elbow.rotation.set(-0.12, 0, 0);
        rightArm.hand.setClench(0.65);
        break;
      }
      case "terrified_hands_up": {
        const shiver = Math.sin(t * 28) * 0.04;
        torsoGroup.rotation.x = -0.1;
        leftArm.shoulder.rotation.set(-1.45 + shiver, 0.12, -0.45);
        leftArm.elbow.rotation.set(-0.85, 0, 0);
        rightArm.shoulder.rotation.set(-1.45 - shiver, -0.12, 0.45);
        rightArm.elbow.rotation.set(-0.85, 0, 0);
        leftArm.hand.setClench(0, 0.8);
        rightArm.hand.setClench(0, 0.8);
        break;
      }
      case "crouch_pickup": {
        pelvis.position.y = hipY - 0.22;
        torsoGroup.rotation.x = 0.58;
        leftLeg.hip.rotation.x = -1.1;
        leftLeg.knee.rotation.x = 1.35;
        rightLeg.hip.rotation.x = -0.95;
        rightLeg.knee.rotation.x = 1.25;
        leftArm.shoulder.rotation.set(-0.85, 0.22, 0.15);
        leftArm.elbow.rotation.set(-0.35, 0, 0);
        rightArm.shoulder.rotation.set(-0.92, -0.22, -0.15);
        rightArm.elbow.rotation.set(-0.35, 0, 0);
        break;
      }
      default:
        break;
    }
  }

  function dispose() {
    faceTex.dispose();
  }

  return {
    preset,
    root,
    pelvis,
    torsoGroup,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftHand: leftArm.hand,
    rightHand: rightArm.hand,
    backpackGroup,
    update,
    dispose,
  };
}
