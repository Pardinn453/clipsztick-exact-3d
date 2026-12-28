import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  CharacterPreset,
  createToonCharacter3D,
  toonBlink,
  ToonCharacter3D,
} from "./ToonCharacter3D";
import {
  buildBathroomWorld3D,
  buildHallwayWorld3D,
  drawMacroEyeReflection16x9,
  drawMacroFootprintPaper16x9,
} from "./SchoolEnvironments3D";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function easeOutCubic(t: number) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}
function easeInOutCubic(t: number) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

type StageHandle = {
  renderFrame: (frame: number, fps: number) => void;
  dispose: () => void;
};

function buildClipsztickExactStage(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): StageHandle {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3e5d2);
  const fog = new THREE.FogExp2(0xf3e5d2, 0.012);
  scene.fog = fog;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.36;

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);

  // ---- Lighting Rig ----
  const hemi = new THREE.HemisphereLight(0xfff8ec, 0x76645a, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4df, 1.75);
  keyLight.position.set(-7, 9, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 38;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.48);
  fillLight.position.set(5, 4, 4);
  scene.add(fillLight);

  // ---- Worlds ----
  const hallway = buildHallwayWorld3D();
  scene.add(hallway.group);

  const bathroom = buildBathroomWorld3D();
  scene.add(bathroom.group);

  // 16:9 Full-Frame Graphic Macro World (Eye Reflection & "46" Bootprint Paper)
  const macroGroup = new THREE.Group();
  scene.add(macroGroup);
  const macroCanvas = document.createElement("canvas");
  macroCanvas.width = 1280;
  macroCanvas.height = 720;
  const macroCtx = macroCanvas.getContext("2d")!;
  const macroTex = new THREE.CanvasTexture(macroCanvas);
  macroTex.colorSpace = THREE.SRGBColorSpace;
  const macroPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 3.6),
    new THREE.MeshBasicMaterial({ map: macroTex })
  );
  macroGroup.add(macroPlane);

  // ---- Spawn ALL REAL 3D TOON CHARACTERS ----
  const allChars: ToonCharacter3D[] = [];
  const spawn = (preset: CharacterPreset, parent: THREE.Object3D) => {
    const c = createToonCharacter3D(preset);
    parent.add(c.root);
    allChars.push(c);
    return c;
  };

  // Hallway Cast
  const hBoy = spawn("blue_boy", hallway.group);
  const hBully = spawn("bully", hallway.group);
  const hPurple = spawn("purple_friend", hallway.group);
  const hGreen = spawn("green_friend", hallway.group);
  const hPasserby = spawn("student_passerby", hallway.group);
  const hCrowdPresets: CharacterPreset[] = [
    "student_beanie",
    "student_glasses",
    "student_curly",
    "student_blonde",
    "student_ponytail",
    "student_beanie",
  ];
  const hCrowd = hCrowdPresets.map((p) => spawn(p, hallway.group));

  // Bathroom Cast
  const bBoy = spawn("blue_boy", bathroom.group);
  const bBully = spawn("bully", bathroom.group);
  const bPurple = spawn("purple_friend", bathroom.group);
  const bGreen = spawn("green_friend", bathroom.group);

  function hideAllCast() {
    allChars.forEach((c) => (c.root.visible = false));
  }

  function renderFrame(frame: number, fps: number) {
    const t = frame / fps;

    // 1. DETERMINISTIC RESET EVERY FRAME
    hallway.group.visible = false;
    bathroom.group.visible = false;
    macroGroup.visible = false;
    hallway.flyingPages.forEach((p) => (p.visible = false));
    hallway.droppedBackpack.visible = false;
    hallway.floorNotebookSheet.visible = false;
    bathroom.macroCrushArm.visible = false;
    bathroom.macroSmoothArm.visible = false;
    bathroom.doorWholePivot.visible = true;
    bathroom.doorWholePivot.rotation.set(0, 0, 0);
    bathroom.doorBottomHalf.visible = false;
    bathroom.doorTopBreakPivot.visible = false;
    bathroom.woodSplinters.forEach((s) => (s.visible = false));
    bathroom.counterPhone.visible = false;
    hideAllCast();

    camera.fov = 42;
    camera.up.set(0, 1, 0);
    camera.rotation.set(0, 0, 0);
    renderer.toneMappingExposure = 0.96;

    // =========================================================================
    // ACT 1 & 2: SUNLIT RED-LOCKER SCHOOL HALLWAY (Frames 0 - 620 & 675 - 720)
    // =========================================================================
    if (frame < 620 || (frame >= 675 && frame < 720)) {
      hallway.group.visible = true;
      scene.background = new THREE.Color(0xf3e5d2);
      fog.color.setHex(0xf3e5d2);
      fog.density = 0.011;
      hemi.color.setHex(0xfff7e8);
      hemi.groundColor.setHex(0x7c6659);
      hemi.intensity = 0.78;
      keyLight.position.set(-7, 9, 5);
      keyLight.color.setHex(0xfff3d8);
      keyLight.intensity = 1.75;

      // Populate 6 real 3D students lined along the left sunlit window wall (exact full_22s.jpg!)
      hCrowd.forEach((st, idx) => {
        st.root.visible = true;
        st.root.position.set(-1.68 + (idx % 2) * 0.24, 0, -0.4 - idx * 1.85);
        st.root.rotation.y = 1.25 - (idx % 2) * 0.2;
        st.update({
          mood: frame >= 175 ? "shocked" : "neutral",
          pose: "idle",
          blink: toonBlink(t, idx * 0.9),
          lookX: 0.4,
          headYaw: Math.sin(t * 1.4 + idx) * 0.08,
          t,
        });
      });

      // -----------------------------------------------------------------------
      // SHOT 1 (0 - 150, 0.0 - 5.0s): LOW FLOOR FOOT-TRACKING -> LEG WIPE -> ORBIT TILT UP + BULLY STALKING!
      // (Exact strip_0_12s.jpg Rows 1 - 4!)
      // -----------------------------------------------------------------------
      if (frame < 150) {
        const walkZ = lerp(-4.2, -0.5, frame / 150);

        // Phase A (0..55): Medium-low tracking in front of Blue Hoodie Boy + passerby walking past camera
        // Phase B (55..98): Swoop low watching his 3D sneakers step across glossy reflective floor + quick foreground leg wipe
        // Phase C (98..150): Orbit smoothly up to 3/4 side of Blue Hoodie Boy as Varsity Bully stalks closer behind him!
        if (frame < 55) {
          const p = frame / 55;
          camera.position.set(lerp(0.2, 0.65, p), lerp(0.95, 0.42, p), walkZ + lerp(2.6, 1.9, p));
          camera.lookAt(0.78, lerp(0.88, 0.36, p), walkZ);
        } else if (frame < 98) {
          const p = easeInOutCubic((frame - 55) / 43);
          camera.position.set(lerp(0.65, -0.55, p), lerp(0.42, 0.56, p), walkZ + lerp(1.9, 1.65, p));
          camera.lookAt(0.85, lerp(0.36, 0.85, p), walkZ);
        } else {
          const p = easeInOutCubic((frame - 98) / 52);
          camera.position.set(lerp(-0.55, -0.22, p), lerp(0.56, 1.38, p), walkZ + lerp(1.65, 2.25, p));
          camera.lookAt(0.75, lerp(0.85, 1.28, p), walkZ - 0.2);
        }

        hBoy.root.visible = true;
        if (hBoy.backpackGroup) hBoy.backpackGroup.visible = true;
        hBoy.root.position.set(0.88, 0, walkZ);
        hBoy.root.rotation.y = 0.05;
        hBoy.update({
          mood: "shy",
          pose: "walk",
          walkPhase: t * 8.4,
          walkAmp: 1.0,
          blink: toonBlink(t, 0.2),
          lookX: -0.15,
          lookY: -0.2,
          headPitch: 0.08,
          t,
        });

        // Foreground passerby doing parallax leg-wipe across the right/front edge (exact strip_0_12s.jpg Row 1-2!)
        if (frame < 88) {
          hPasserby.root.visible = true;
          hPasserby.root.position.set(lerp(1.55, -1.65, frame / 88), 0, walkZ + 1.15);
          hPasserby.root.rotation.y = -0.35;
          hPasserby.update({
            mood: "neutral",
            pose: "walk",
            walkPhase: t * 9.8 + 1.5,
            walkAmp: 1.0,
            t,
          });
        }

        // Varsity Bully stalking rapidly down the sunlit corridor behind Blue Hoodie Boy (frames 85..150!)
        if (frame >= 82) {
          const bp = easeInOutCubic((frame - 82) / 68);
          hBully.root.visible = true;
          hBully.root.position.set(lerp(-0.25, 0.35, bp), 0, walkZ - lerp(6.2, 1.25, bp));
          hBully.root.rotation.y = 0.14;
          hBully.update({
            mood: "smug",
            pose: "walk",
            walkPhase: t * 10.2,
            walkAmp: 1.0,
            blink: toonBlink(t, 1.1),
            lookX: 0.25,
            t,
          });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 2 (150 - 270, 5.0 - 9.0s): GRABS BACKPACK & SHOVES HIM INTO 3D RED LOCKERS + FLYING PAGES!
      // (EXACT clip_0_16s.mp4 00:00 - 00:02!!)
      // -----------------------------------------------------------------------
      else if (frame < 270) {
        const shoveFrame = 178;
        const slamFrame = 204;
        const isShoving = frame >= shoveFrame;
        const isSlammed = frame >= slamFrame;
        const shoveP = easeOutCubic(clamp((frame - shoveFrame) / (slamFrame - shoveFrame), 0, 1));
        const slamDt = isSlammed ? (frame - slamFrame) / fps : 0;
        const shake = isSlammed && slamDt < 0.38 ? Math.sin(frame * 4.2) * 0.065 * (1 - slamDt / 0.38) : 0;

        camera.position.set(
          lerp(-1.05, -0.75, shoveP) + shake,
          1.34 + shake * 0.5,
          lerp(1.45, 1.75, shoveP)
        );
        camera.lookAt(lerp(0.62, 1.18, shoveP), 1.15, -0.78);

        // Varsity Bully in 3/4 side profile turning right -> grabbing backpack -> full-body shove!
        hBully.root.visible = true;
        hBully.root.position.set(lerp(0.28, 0.42, shoveP), 0, -0.68);
        hBully.root.rotation.y = 1.28; // 3/4 profile facing right toward Blue Hoodie Boy & red lockers!
        hBully.update({
          mood: isShoving ? "angry" : "smug",
          pose: isShoving ? "bully_shove" : "bully_grab",
          blink: toonBlink(t, 0.8),
          mouthOpen: isShoving ? 0.5 : 0,
          t,
        });

        // Blue Hoodie Boy yanked & hurled backward against the 3D crimson lockers!
        hBoy.root.visible = true;
        if (hBoy.backpackGroup) hBoy.backpackGroup.visible = !isSlammed;
        hBoy.root.position.set(lerp(0.95, 1.56, shoveP), 0, -0.78);
        hBoy.root.rotation.y = lerp(0.55, -1.25, shoveP);
        hBoy.update({
          mood: isSlammed ? "annoyed" : "shocked",
          pose: isSlammed ? "pinned_locker" : "shoved_back",
          poseBlend: isShoving ? 1 : 0.6,
          blink: isSlammed && slamDt < 0.25 ? 1 : 0,
          mouthOpen: isSlammed ? 0 : 0.45,
          sweat: 0.7,
          t,
        });

        // Dropped backpack tumbles beside his sneakers right on locker impact!
        if (isSlammed) {
          hallway.droppedBackpack.visible = true;
          hallway.droppedBackpack.position.set(1.18, Math.max(0, 0.35 - slamDt * 1.4), -0.45);
          hallway.droppedBackpack.rotation.set(0.18, 0.45, 0.12);

          // 10 Lined Notebook Pages bursting & fluttering past the camera lens! (Exact clip_0_16s.mp4 00:02!)
          hallway.flyingPages.forEach((pg, idx) => {
            pg.visible = true;
            const a = ((idx * 47) % 360) * (Math.PI / 180);
            const y = Math.max(0.04, 1.95 + (idx % 3) * 0.28 - slamDt * (0.62 + (idx % 4) * 0.15));
            pg.position.set(
              1.12 + Math.cos(a) * (0.25 + slamDt * 0.85) + Math.sin(t * 4.5 + idx) * 0.16,
              y,
              -0.35 + Math.sin(a) * (0.3 + slamDt * 0.75) + (idx < 2 ? slamDt * 1.2 : 0)
            );
            pg.rotation.set(t * 2.4 + idx, t * 3.1 + idx, Math.sin(t * 4 + idx) * 0.5);
          });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 3 (270 - 375, 9.0 - 12.5s): POWER LOW-ANGLE BULLY -> REVERSE BOY CLOSEUP -> WIDE CORRIDOR!
      // (EXACT clip_0_16s.mp4 00:03 - 00:06!!)
      // -----------------------------------------------------------------------
      else if (frame < 375) {
        hallway.droppedBackpack.visible = true;
        hallway.droppedBackpack.position.set(1.22, 0, -0.42);
        hallway.droppedBackpack.rotation.set(0.1, 0.3, 0);

        hBoy.root.visible = true;
        if (hBoy.backpackGroup) hBoy.backpackGroup.visible = false;
        hBoy.root.position.set(1.56, 0, -0.78);
        hBoy.root.rotation.y = -1.35;

        hBully.root.visible = true;
        hBully.root.position.set(0.48, 0, -0.78);
        hBully.root.rotation.y = 1.42;

        if (frame < 318) {
          // 3A: Iconic LOW-ANGLE POWER SHOT looking UP at bully with hands on hips against sunlit windows!
          const p = (frame - 270) / 48;
          camera.position.set(lerp(1.68, 1.48, p), 1.38, lerp(0.55, 0.35, p));
          camera.lookAt(0.45, 1.55, -0.78);
          hBully.root.rotation.y = 0.72;
          hBully.update({
            mood: "angry",
            pose: "hands_hips",
            mouthOpen: 0.35 + Math.abs(Math.sin(t * 11)) * 0.45,
            headPitch: 0.04,
            t,
          });
          hBoy.update({ mood: "nervous", pose: "pinned_locker", t });
        } else if (frame < 346) {
          // 3B: Reverse close-up on Blue Hoodie Boy blinking nervously against crimson lockers!
          const p = (frame - 318) / 28;
          camera.position.set(0.62, 1.32, -0.18);
          camera.lookAt(1.52, 1.26, -0.78);
          hBoy.root.rotation.y = -0.85;
          hBoy.update({
            mood: "nervous",
            pose: "pinned_locker",
            blink: p > 0.35 && p < 0.72 ? Math.sin(((p - 0.35) / 0.37) * Math.PI) : 0,
            headPitch: p > 0.45 ? 0.14 : 0.02,
            t,
          });
          hBully.update({ mood: "smug", pose: "hands_hips", t });
        } else {
          // 3C: Wide corridor shot showing tall bully looming over Blue Hoodie Boy + left-wall students!
          camera.position.set(-0.35, 1.52, 2.35);
          camera.lookAt(0.75, 1.25, -1.6);
          hBully.update({ mood: "smug", pose: "hands_hips", t });
          hBoy.update({ mood: "nervous", pose: "pinned_locker", t });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 4 (375 - 465, 12.5 - 15.5s): 3D TROPHY SHOWCASE PAN -> BULLY CREW CROWDS IN!
      // (EXACT strip_12_36s.jpg Row 2 - 3!)
      // -----------------------------------------------------------------------
      else if (frame < 465) {
        if (frame < 418) {
          // Smooth documentary pan across 3D wooden Trophy Showcase (football, golden cups, hanging medals!)
          const p = easeInOutCubic((frame - 375) / 43);
          camera.position.set(0.15, 2.35, lerp(-4.3, -6.4, p));
          camera.lookAt(-2.25, 2.32, lerp(-4.7, -6.1, p));
        } else {
          // Cut back to Bully + Purple & Green friends closing in on Blue Hoodie Boy!
          const p = easeOutCubic((frame - 418) / 47);
          camera.position.set(lerp(-0.95, -0.65, p), 1.55, lerp(1.55, 1.15, p));
          camera.lookAt(0.75, 1.22, -0.85);

          hBoy.root.visible = true;
          if (hBoy.backpackGroup) hBoy.backpackGroup.visible = false;
          hBoy.root.position.set(1.56, 0, -0.78);
          hBoy.root.rotation.y = -1.25;
          hBoy.update({ mood: "sad_tears", pose: "pinned_locker", tears: 0.4, sweat: 0.5, t });

          hBully.root.visible = true;
          hBully.root.position.set(0.55, 0, -0.78);
          hBully.root.rotation.y = 0.35;
          hBully.update({ mood: "smug", pose: "hands_hips", headYaw: 0.28, t });

          hPurple.root.visible = true;
          hPurple.root.position.set(lerp(-0.55, -0.05, p), 0, -1.35);
          hPurple.root.rotation.y = 0.65;
          hPurple.update({ mood: "smug", pose: "idle", t });

          hGreen.root.visible = true;
          hGreen.root.position.set(lerp(-0.35, 0.25, p), 0, -1.78);
          hGreen.root.rotation.y = 0.45;
          hGreen.update({ mood: "laughing", pose: "point_laugh", mouthOpen: 0.7, t });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 5 (465 - 570, 15.5 - 19.0s): COLLAR GRAB -> REAL 3D MACRO FIST CLENCH!
      // (EXACT strip_12_36s.jpg Row 6 & strip_36_84s.jpg Row 1!!)
      // -----------------------------------------------------------------------
      else if (frame < 570) {
        hBoy.root.visible = true;
        if (hBoy.backpackGroup) hBoy.backpackGroup.visible = false;
        hBoy.root.position.set(1.56, 0, -0.78);
        hBoy.root.rotation.y = -1.35;

        hBully.root.visible = true;
        hBully.root.position.set(0.75, 0, -0.68);
        hBully.root.rotation.y = 1.45;

        if (frame < 512) {
          camera.position.set(0.18, 1.42, 0.72);
          camera.lookAt(1.38, 1.24, -0.78);
          hBully.update({ mood: "angry", pose: "collar_grab", t });
          hBoy.update({
            mood: "sad_tears",
            pose: "pinned_locker",
            tears: 0.6,
            sweat: 0.7,
            bruise: true,
            fistClench: 0.25,
            t,
          });
        } else {
          // REAL 3D MACRO CLOSE-UP on Blue Hoodie Boy's hanging right 3D 5-fingered hand curling into a trembling fist!
          const clench = easeInOutCubic(clamp((frame - 516) / 38, 0, 1));
          const tremor = clench > 0.6 ? Math.sin(frame * 4.5) * 0.008 * clench : 0;
          hBully.root.visible = false;
          hBoy.root.rotation.y = -1.57;
          hBoy.update({
            mood: "determined",
            pose: "idle",
            fistClench: clench,
            t,
          });
          // Right hanging cuff & 5-finger fist sit cleanly at (x=1.56, y=0.52, z=-0.48)!
          camera.fov = 34;
          camera.position.set(0.78 + tremor, 0.56 + tremor * 0.5, -0.44);
          camera.lookAt(1.56, 0.52, -0.50);
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 6A (570 - 620, 19.0 - 20.67s): PURPLE FRIEND HOLDING 3D ORANGE SMARTPHONE FILMING!
      // (EXACT full_40s.jpg!)
      // -----------------------------------------------------------------------
      else if (frame < 620) {
        const p = (frame - 570) / 50;
        camera.fov = 38;
        camera.position.set(lerp(0.22, 0.08, p), 1.42, lerp(0.55, 0.32, p));
        camera.lookAt(-0.42, 1.38, -1.25);

        // Bully angry face & cream shoulder framing RIGHT foreground edge (exact full_40s.jpg!)
        hBully.root.visible = true;
        hBully.root.position.set(0.42, 0, -0.45);
        hBully.root.rotation.y = 0.25;
        hBully.update({ mood: "angry", pose: "collar_grab", t });

        // Purple Friend CRYSTAL CLEAR on left-center holding the bright 3D orange smartphone right beside his eye!
        hPurple.root.visible = true;
        hPurple.root.position.set(-0.56, 0, -1.35);
        hPurple.root.rotation.y = 0.45;
        hPurple.update({ mood: "smug", pose: "film_phone", t });

        hGreen.root.visible = false;
      }

      // -----------------------------------------------------------------------
      // SHOT 7A (675 - 720, 22.5 - 24.0s): SNEAKER STOMPING ON NOTEBOOK SHEET ON FLOOR!
      // (EXACT strip_36_84s.jpg Row 2!)
      // -----------------------------------------------------------------------
      else {
        const stompP = easeOutCubic(clamp((frame - 680) / 14, 0, 1));
        const jolt = frame >= 694 && frame < 704 ? Math.sin(frame * 4.5) * 0.03 : 0;
        camera.fov = 34;
        camera.position.set(0.45, 0.24 + jolt, 0.18);
        camera.lookAt(0.45, 0.14, -1.2);

        hallway.floorNotebookSheet.visible = true;
        hBully.root.visible = true;
        hBully.root.position.set(0.55, lerp(0.26, 0, stompP), -1.22);
        hBully.root.rotation.y = 0.05;
        hBully.update({ mood: "smug", pose: "idle", t });
      }
    }

    // =========================================================================
    // 16:9 GRAPHIC MACRO CUTAWAYS: EYE REFLECTION (620-675) & "46" PAPER (720-780)
    // =========================================================================
    else if (frame < 675 || frame < 780) {
      macroGroup.visible = true;
      scene.background = new THREE.Color(0xdfd4c6);
      fog.density = 0;
      camera.fov = 40;
      camera.position.set(0, 0, 4.94);
      camera.lookAt(0, 0, 0);

      if (frame < 675) {
        const zp = easeOutCubic((frame - 620) / 55);
        drawMacroEyeReflection16x9(macroCtx, zp, t);
      } else {
        const reach = easeInOutCubic(clamp((frame - 734) / 38, 0, 1));
        drawMacroFootprintPaper16x9(macroCtx, reach);
      }
      macroTex.needsUpdate = true;
    }

    // =========================================================================
    // ACT 3, 4 & 5: COOL MINT-GREEN MIRROR BATHROOM + 3D BAR CRUSH/STRAIGHTEN + FRACTURING OAK DOOR!
    // (Frames 780 - 1560, 26.0s - 52.0s)
    // =========================================================================
    else {
      bathroom.group.visible = true;
      scene.background = new THREE.Color(0xdcf0e6);
      fog.color.setHex(0xdcf0e6);
      fog.density = 0.01;
      hemi.color.setHex(0xf2fffb);
      hemi.groundColor.setHex(0x6c8a7e);
      hemi.intensity = 0.82;
      keyLight.position.set(2.5, 6.2, 3.2);
      keyLight.color.setHex(0xf7fffd);
      keyLight.intensity = 1.48;

      // Steel Handrail vertex-deformation timeline:
      // 0..1065: straight (0)
      // 1065..1145: crushed & twisted (0 -> 1)
      // 1145..1180: held twisted (1)
      // 1180..1225: straightened right back with one hand (1 -> 0)!!
      let crush01 = 0;
      if (frame >= 1065 && frame < 1145) {
        crush01 = easeInOutCubic((frame - 1065) / 72);
      } else if (frame >= 1145 && frame < 1180) {
        crush01 = 1;
      } else if (frame >= 1180 && frame < 1225) {
        crush01 = 1 - easeInOutCubic((frame - 1180) / 38);
      }
      bathroom.deformSteelHandrail(crush01);

      // -----------------------------------------------------------------------
      // SHOT 8 (780 - 945, 26.0 - 31.5s): REAL 3D REFLECTOR MIRROR REVEAL!
      // (EXACT strip_36_84s.jpg Row 3, 4 & 6!!)
      // -----------------------------------------------------------------------
      if (frame < 945) {
        const doorOpenP = easeOutCubic(clamp((frame - 862) / 30, 0, 1));
        const bullyInP = easeOutCubic(clamp((frame - 875) / 52, 0, 1));
        const p = (frame - 780) / 165;

        // OTS behind Blue Hoodie Boy's 3D hood looking straight into the REAL Reflector bathroom mirror!
        camera.position.set(lerp(-1.18, -0.96, p), 1.48, lerp(0.18, -0.05, p));
        camera.lookAt(0.05, 1.42, -2.6);

        bBoy.root.visible = true;
        if (bBoy.backpackGroup) bBoy.backpackGroup.visible = false;
        bBoy.root.position.set(-0.62, 0, -1.25);
        bBoy.root.rotation.y = Math.PI; // facing straight at the mirror!
        bBoy.update({
          mood: frame >= 878 ? "shocked" : "sad_tears",
          pose: frame < 855 ? "wash_face" : "idle",
          blink: toonBlink(t, 0.3),
          lookX: frame >= 878 ? 0.55 : 0,
          tears: 0.85,
          sweat: frame >= 878 ? 0.8 : 0.3,
          bruise: true,
          t,
        });

        // REAL oak bathroom door behind him swings open — visible LIVE INSIDE THE REFLECTOR MIRROR!
        bathroom.doorWholePivot.rotation.y = lerp(0, -1.35, doorOpenP);

        if (frame >= 868) {
          bBully.root.visible = true;
          bBully.root.position.set(lerp(0.12, 0.45, bullyInP), 0, lerp(3.45, 1.35, bullyInP));
          bBully.root.rotation.y = Math.PI; // walking toward Blue Hoodie Boy (facing mirror!)
          bBully.update({
            mood: "smug",
            pose: bullyInP < 0.92 ? "walk" : "hands_hips",
            walkPhase: t * 8.6,
            walkAmp: bullyInP < 0.92 ? 1 : 0,
            blink: toonBlink(t, 1.2),
            t,
          });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 9 (945 - 1065, 31.5 - 35.5s): BULLIES LAUGHING OVER VIDEO -> BLUE BOY GRIPPING STEEL RAIL!
      // (EXACT clip_108_132s.mp4 00:02 - 00:08!!)
      // -----------------------------------------------------------------------
      else if (frame < 1065) {
        bathroom.counterPhone.visible = true;

        if (frame < 1005) {
          // Shot 9A (clip_108_132s.mp4 00:02!): OTS behind Blue Boy gripping stall -> 3 bullies huddled laughing over orange phone!
          camera.position.set(-1.35, 1.48, -1.15);
          camera.lookAt(0.45, 1.38, 1.65);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = false;
          bBoy.root.position.set(-1.05, 0, 0.15);
          bBoy.root.rotation.y = 0.25;
          bBoy.update({ mood: "sad_tears", pose: "grip_bar_left", tears: 0.7, sweat: 0.85, bruise: true, t });

          bPurple.root.visible = true;
          bPurple.root.position.set(0.42, 0, 1.55);
          bPurple.root.rotation.y = Math.PI - 0.15;
          bPurple.update({ mood: "smug", pose: "huddle_phone", t });

          bBully.root.visible = true;
          bBully.root.position.set(-0.22, 0, 1.68);
          bBully.root.rotation.y = Math.PI + 0.35;
          bBully.update({ mood: "laughing", pose: "idle", headPitch: 0.2, mouthOpen: 0.5, t });

          bGreen.root.visible = true;
          bGreen.root.position.set(1.02, 0, 1.68);
          bGreen.root.rotation.y = Math.PI - 0.35;
          bGreen.update({ mood: "laughing", pose: "idle", headPitch: 0.2, mouthOpen: 0.7, t });
        } else {
          // Shot 9B (clip_108_132s.mp4 00:04 - 00:07!): Slow dolly-in on Blue Boy alone, sweating, gripping steel rail!
          const p = easeInOutCubic((frame - 1005) / 60);
          camera.position.set(lerp(-0.12, -0.35, p), lerp(1.42, 1.34, p), lerp(2.28, 1.68, p));
          camera.lookAt(-0.88, 1.26, 0.45);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = false;
          bBoy.root.position.set(-0.92, 0, 0.48);
          bBoy.root.rotation.y = 0.08;
          bBoy.update({
            mood: "sad_tears",
            pose: "grip_bar_left",
            blink: p < 0.25 ? 0.9 : toonBlink(t, 0.1),
            tears: 0.85,
            sweat: 1.0,
            bruise: true,
            t,
          });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 10 (1065 - 1290, 35.5 - 43.0s): CRUSH BAR -> TWISTED REVEAL -> STRAIGHTEN -> THUMB SMOOTH -> SQUINT CHECK!
      // (EXACT clip_108_132s.mp4 00:09 - 00:17!!)
      // -----------------------------------------------------------------------
      else if (frame < 1290) {
        if (frame < 1145) {
          // 10A (full_120s.jpg!): REAL 3D MACRO Blue Hoodie Arm & 5-Finger Fist crushing & twisting the 3D chrome bar!
          const p = (frame - 1065) / 80;
          const tremor = crush01 > 0.06 && crush01 < 0.96 ? Math.sin(frame * 4.8) * 0.014 * crush01 : 0;
          camera.fov = 34;
          camera.position.set(lerp(-0.15, -0.28, p) + tremor, 1.28 + tremor * 0.6, lerp(0.55, 0.34, p));
          camera.lookAt(-1.62, 1.24, 0.32);

          bathroom.macroCrushArm.visible = true;
          bathroom.macroCrushArm.position.set(-1.54, 1.24 + tremor * 0.6, 0.56 + tremor * 0.5);
        } else if (frame < 1180) {
          // 10B (clip_108_132s.mp4 00:12!): Dramatic hold on the mangled twisted steel bar on the lavender stall!
          camera.fov = 36;
          camera.position.set(-0.18, 1.38, 0.62);
          camera.lookAt(-1.65, 1.24, 0.48);
        } else if (frame < 1225) {
          // 10C (clip_108_132s.mp4 00:13 - 00:14!): Blue Hoodie Boy smoothly straightens the twisted bar with one hand!
          const sp = easeInOutCubic((frame - 1180) / 45);
          camera.position.set(-0.15, 1.46, 1.85);
          camera.lookAt(-1.15, 1.25, 0.42);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = false;
          bBoy.root.position.set(-0.88, 0, 0.82);
          bBoy.root.rotation.y = -1.92; // facing left-back toward lavender stall & steel bar!
          bBoy.update({
            mood: "neutral",
            pose: "straighten_bar",
            poseBlend: sp,
            sweat: 0.75,
            bruise: true,
            t,
          });
        } else if (frame < 1256) {
          // 10D (clip_108_132s.mp4 00:15!): Macro close-up of his hand gliding along the shiny chrome bar smoothing it!
          const sp = easeInOutCubic((frame - 1225) / 31);
          camera.fov = 34;
          camera.position.set(-0.42, 1.28, 0.48);
          camera.lookAt(-1.62, 1.24, 0.48);

          bathroom.macroSmoothArm.visible = true;
          bathroom.macroSmoothArm.position.set(-1.55, 1.24, lerp(0.15, 0.78, sp));
        } else {
          // 10E (clip_108_132s.mp4 00:16 - 00:17!): Blue Hoodie Boy squinting one eye checking that the rail is straight!
          camera.position.set(-0.85, 1.38, 1.92);
          camera.lookAt(-0.92, 1.26, 0.35);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = false;
          bBoy.root.position.set(-0.92, 0, 0.42);
          bBoy.root.rotation.y = 0.08;
          bBoy.update({
            mood: "squint_check",
            pose: "idle",
            headRoll: -0.06,
            sweat: 0.65,
            bruise: true,
            t,
          });
        }
      }

      // -----------------------------------------------------------------------
      // SHOT 11 (1290 - 1560, 43.0 - 52.0s): CALM EXIT -> ANNOYED DOOR SLAM -> DOOR CRACKS IN HALF!!
      // (EXACT clip_108_132s.mp4 00:18 - 00:23!!)
      // -----------------------------------------------------------------------
      else {
        if (frame < 1372) {
          // 11A (clip_108_132s.mp4 00:18 - 00:19!): Walking calmly out the oak door into the bright red-locker hall!
          const p = easeInOutCubic((frame - 1290) / 82);
          camera.position.set(-0.18, 1.56, lerp(0.15, 0.45, p));
          camera.lookAt(0.0, 1.35, 3.2);

          bathroom.doorWholePivot.rotation.y = lerp(0, -1.28, easeOutCubic(clamp((frame - 1300) / 28, 0, 1)));

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = true;
          bBoy.root.position.set(0.05, 0, lerp(1.75, 3.65, p));
          bBoy.root.rotation.y = 0.0; // back facing camera walking out into hallway!
          bBoy.update({
            mood: "neutral",
            pose: frame < 1326 ? "door_push_open" : "walk",
            walkPhase: t * 8.2,
            walkAmp: frame < 1315 ? 0.4 : 1.0,
            t,
          });
        } else if (frame < 1425) {
          // 11B (clip_108_132s.mp4 00:20!): Close-up front view — slightly annoyed, swinging arm to SLAM the door!
          const p = easeInOutCubic((frame - 1372) / 53);
          camera.fov = 38;
          camera.position.set(-0.15, 1.38, 4.95);
          camera.lookAt(0.05, 1.28, 3.35);

          bathroom.doorWholePivot.rotation.y = lerp(-1.28, -0.35, p);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = true;
          bBoy.root.position.set(0.12, 0, 3.55);
          bBoy.root.rotation.y = Math.PI - 0.15; // facing camera in hallway, annoyed!
          bBoy.update({
            mood: "annoyed",
            pose: "door_slam_back",
            sweat: 0.6,
            bruise: true,
            t,
          });
        } else {
          // 11C (clip_108_132s.mp4 00:21 - 00:23!): Wide bathroom view — DOOR SLAMS -> CRACKS DIAGONALLY -> UPPER HALF FALLS INTO HALLWAY!!
          const crackFrame = 1456;
          const isCracked = frame >= crackFrame;
          const crackDt = isCracked ? (frame - crackFrame) / fps : 0;
          const slamShake =
            frame >= 1444 && frame < 1468 ? Math.sin(frame * 4.8) * 0.055 * (1 - (frame - 1444) / 24) : 0;

          camera.position.set(0.0 + slamShake, 1.56 + slamShake * 0.5, -0.45);
          camera.lookAt(0.0, 1.38, 2.85);

          bBoy.root.visible = true;
          if (bBoy.backpackGroup) bBoy.backpackGroup.visible = true;
          bBoy.root.position.set(-0.22, 0, 3.65);
          bBoy.root.rotation.y = isCracked ? Math.PI + 0.45 : Math.PI;
          bBoy.update({
            mood: isCracked ? "shocked" : "annoyed",
            pose: "idle",
            headYaw: isCracked ? -0.35 : 0,
            sweat: 0.8,
            bruise: true,
            t,
          });

          if (!isCracked) {
            const slamP = easeOutCubic(clamp((frame - 1425) / 20, 0, 1));
            bathroom.doorWholePivot.visible = true;
            bathroom.doorWholePivot.rotation.y = lerp(-0.55, 0, slamP);
          } else {
            // SNAP!! Swap to two-piece jagged oak door — upper half with restroom sign falls flat into the hallway!
            bathroom.doorWholePivot.visible = false;
            bathroom.doorBottomHalf.visible = true;
            bathroom.doorTopBreakPivot.visible = true;

            const fallP = easeInOutCubic(clamp(crackDt / 0.55, 0, 1));
            // Upper half tips backward (+X rotation) and drops onto the crimson-locker hallway floor!
            bathroom.doorTopBreakPivot.position.set(-0.78, -fallP * 0.45, 2.76 + fallP * 0.65);
            bathroom.doorTopBreakPivot.rotation.set(fallP * 1.48, 0, -fallP * 0.08);

            // Flying wood splinters erupting right along the jagged fracture crack!
            bathroom.woodSplinters.forEach((sp, idx) => {
              sp.visible = crackDt < 1.25;
              const a = ((idx * 59) % 360) * (Math.PI / 180);
              sp.position.set(
                -0.1 + Math.cos(a) * crackDt * 1.35,
                Math.max(0.05, 1.55 + Math.sin(a) * crackDt * 1.1 - 4.6 * crackDt * crackDt),
                2.68 - crackDt * (0.85 + (idx % 3) * 0.35)
              );
              sp.rotation.set(crackDt * 9 + idx, crackDt * 7, idx);
            });
          }
        }
      }
    }

    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function dispose() {
    allChars.forEach((c) => c.dispose());
    hallway.dispose();
    bathroom.dispose();
    macroTex.dispose();
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return { renderFrame, dispose };
}

export const ClipsztickExactStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<StageHandle | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handle = buildClipsztickExactStage(canvas, width, height);
    stageRef.current = handle;
    handle.renderFrame(frame, fps);
    return () => {
      handle.dispose();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);

  useMemo(() => {
    if (stageRef.current) stageRef.current.renderFrame(frame, fps);
  }, [frame, fps]);

  useEffect(() => {
    if (stageRef.current) stageRef.current.renderFrame(frame, fps);
  }, [frame, fps]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width: "100%", height: "100%", display: "block" }}
    />
  );
};
