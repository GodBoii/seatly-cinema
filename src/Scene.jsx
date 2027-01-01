import { contactLighting } from "./contactLighting";
import { assets } from "./assets";
import React, { useLayoutEffect, useRef, useState } from "react";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { build, vector } from "./models";
export default function Scene(props) {
  const [files, setFiles] = useState(null);
  useLayoutEffect(() => {
    let live = true;
    assets(props.type, props.model)
      .then((data) => {
        if (live) setFiles(data);
      })
      .catch((error) => {
        console.error(error);
        if (live) setFiles([]);
      });
    return () => {
      live = false;
    };
  }, [props.type]);
  return files ? (
    <World {...props} files={files} />
  ) : (
    <span>Preparing model…</span>
  );
}
function World(props) {
  const lastDeck = useRef(props.deck),
    ref = useRef(null),
    state = useRef(props);
  state.current = props;
  const { model, type: t, cam, focus, deck, selected, taken } = props;
  useLayoutEffect(() => {
    const rail = t === 1;
    const canvas = ref.current;
    const context = canvas.getContext("webgl2", {
      powerPreference: "high-performance",
      antialias: true,
      alpha: true,
    });
    if (!context) {
      props.unavailable();
      return;
    }
    const renderer = new T.WebGLRenderer({
      canvas,
      context,
      antialias: true,
      alpha: true,
    });
    renderer.localClippingEnabled = t < 4;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(48, 1, 0.028, 1000);
    const outdoor = t >= 1 && t <= 4;
    let env;
    if (!outdoor) {
      const gen = new T.PMREMGenerator(renderer),
        room = new RoomEnvironment();
      env = gen.fromScene(room, 0.04);
      scene.environment = env.texture;

      gen.dispose();
      room.dispose();
    }
    scene.environmentIntensity = t < 4 ? 0.65 : t >= 6 ? 0.21 : 0.36;
    const hemis = new T.HemisphereLight(
      0xfffaff,
      0x939bb7,
      t < 4 ? 0.91 : t >= 6 ? 0.47 : 0.89,
    );
    scene.add(hemis);
    const sun = new T.DirectionalLight(
      t === 6 ? 0xff88ef : 0xffefd6,
      t === 7 ? 0.7 : t === 6 ? 0.66 : t < 4 ? 1.18 : 1.75,
    );
    sun.position.set(-6, 11, -5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -11,
      right: 11,
      top: 12,
      bottom: -12,
      near: 0.1,
      far: 38,
    });
    sun.shadow.normalBias = 0.014;
    sun.shadow.bias = -0.00018;
    scene.add(sun);
    if (t === 4) {
      // Cover the entire bowl, including the cantilevered roof casting onto the pitch.
      sun.target.position.set(0, 0, -model.distance);
      scene.add(sun.target);
      sun.position.copy(sun.target.position).add(vector(88, 76, 47));
      Object.assign(sun.shadow.camera, {
        left: -102,
        right: 102,
        top: 94,
        bottom: -94,
        far: 265,
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = 0.048;
      sun.shadow.radius = 1.4;
      sun.intensity = 1.12;
      sun.color.set(0xe2edff);
      for (const side of [-1, 1])
        for (const end of [-1, 1]) {
          const lamp = new T.SpotLight(0xf6fbff, 4700, 116, 0.89, 0.83, 2);
          lamp.position.set(side * 46, 28, end * 37 - model.distance);
          lamp.target.position.set(side * 22, -0.8, end * 12 - model.distance);
          scene.add(lamp, lamp.target);
        }
      hemis.intensity = 0.61;
      hemis.color.set(0xbdd5ff);
    }
    if (t === 5 || t === 7) {
      const cinema = t === 7;
      scene.environmentIntensity = cinema ? 0.067 : 0.15;
      hemis.intensity = cinema ? 0.14 : 0.42;
      hemis.color.set(cinema ? 0xffcba6 : 0xc2d6f9);
      sun.color.set(cinema ? 0xffc193 : 0xfff6ed);
      sun.position.set(3, cinema ? 6 : 9, cinema ? 4 : -2);
      sun.intensity = cinema ? 0.43 : 0.87;
      sun.shadow.radius = 3.2;
    }
    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = 2;
    controls.maxDistance = 65;
    controls.maxPolarAngle = 1.48;
    controls.enablePan = true;
    controls.enableDamping = true;
    controls.dampingFactor = 0.11;
    controls.zoomToCursor = true;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    let highlighted = -1;
    let wide = false;
    let disposed = false,
      frame,
      fly,
      hover = null,
      active = null,
      drag,
      yaw = 0,
      pitch = 0,
      initial = true;
    const schedule = () => {
      if (!disposed && !frame) frame = requestAnimationFrame(draw);
    };
    const container = new T.Group();
    scene.add(container);
    const world = build(
      container,
      t,
      model,
      schedule,
      props.files[1],
      props.files[0],
    );
    const fleet = null;
    const lowMemory = navigator.deviceMemory <= 4;
    const lighting = !lowMemory ? contactLighting(renderer, camera) : null;
    function renderView() {
      if (!lowMemory) fleet?.reflect?.(renderer);
      if (lighting && canvas.width * canvas.height <= 3200000)
        lighting.draw(scene, fleet?.group.visible);
      else renderer.render(scene, camera);
    }
    function reveal() {
      if (reduced.matches || !canvas.parentElement) return;
      renderView();
      const sheet = document.createElement("canvas");
      sheet.className = "wipe";
      sheet.width = canvas.width;
      sheet.height = canvas.height;
      sheet.getContext("2d").drawImage(canvas, 0, 0);
      canvas.parentElement.querySelector(".wipe")?.remove();
      canvas.after(sheet);
      sheet.onanimationend = () => sheet.remove();
    }
    function displayExterior(value) {
      if (!fleet) return;
      container.visible = !value;
      fleet.group.visible = value;
      if (fleet.overhead) fleet.overhead.visible = value;
      if (fleet.yard) {
        fleet.yard.visible = value;
        if (t === 3) fleet.yard.position.y = value ? 0 : -1.04;
      }
      sun.position.set(...(value ? [10, 12, -10] : [-6, 11, -5]));
      sun.color.set(0xffefd6);
      hemis.color.set(0xfffaff);
      scene.fog =
        value && t > 0
          ? new T.FogExp2(
              t === 3 ? 0x9ecbea : model.bed ? 0xffc780 : 0xb1d5ea,
              rail ? 0.0125 : 0.0095,
            )
          : null;
      if (fleet.cutaway) fleet.cutaway.visible = !value;
      if (t === 3) {
        sun.position.set(14, 8, 6);
        sun.color.set(0xffcf9f);
        sun.intensity = value ? 1.07 : 1.2;
        hemis.color.set(0x8eadff);
        hemis.intensity = value ? 0.68 : 0.86;
        scene.environmentIntensity = value ? 0.87 : 0.58;
        scene.fog = new T.FogExp2(0x475b81, 0.008);
      }
      if (model.bed) scene.environmentIntensity = value ? 0.48 : 0.24;
      if (rail || model.publicBus) {
        sun.position.set(13, 10, -7);
        sun.intensity = value ? 2.41 : 1.64;
        sun.color.set(0xffe4bb);
        hemis.color.set(0xb7d1ff);
        hemis.intensity = value ? 0.43 : 0.46;
        scene.environmentIntensity = value ? 0.87 : 0.52;
      }
      if (model.bed) {
        hemis.color.set(value ? 0xfad6bf : 0xffcfa9);
        sun.position.set(12, 5, 4);
        sun.color.set(0xffb376);
        sun.intensity = value ? 2.17 : 0.82;
        hemis.intensity = value ? 0.48 : 0.31;
      }
      if (t === 0) {
        sun.position.set(10, 8, -8);
        sun.intensity = value ? 1.67 : 1.14;
        hemis.color.set(0xbfcfff);
        hemis.intensity = value ? 0.51 : 0.28;
        scene.environmentIntensity = value ? 0.42 : 0.245;
      }
      controls.maxPolarAngle = value && t > 0 ? 1.42 : 1.48;
      sun.shadow.camera.left = sun.shadow.camera.bottom = value ? -22 : -12;
      sun.shadow.camera.right = sun.shadow.camera.top = value ? 22 : 12;
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
    }
    const range = () =>
      [
        36,
        model.local ? 13.85 : 16.7,
        model.publicBus ? 13 : 15,
        [24, 19, 17][model.section] ?? 24,
        184,
        87,
        83,
        29,
      ][t] *
      Math.max(
        t !== 3 && model.section % 2 ? 1.28 : 1,
        (t === 3
          ? 1.03
          : t === 7
            ? 0.74
            : t === 0 && camera.aspect < 1
              ? 1.52
              : 1.25) / camera.aspect,
      );
    function distant() {
      if (model.publicBus) {
        const narrow = camera.aspect < 1;
        return [
          narrow
            ? vector(4.29, 1.98, -16.18)
            : vector(9.05, 2.084, -10.386).addScaledVector(
                vector(0.68, 0.15, -0.82),
                Math.max(0, 1.49 - camera.aspect) * 6,
              ),
          vector(0, 0.68, narrow ? -4.24 : -1.73),
        ];
      }
      if (model.bed) {
        const slim = camera.aspect < 1;
        return [
          slim
            ? vector(5.1, 2.24, -18.2)
            : vector(9.88, 2.57, -12.46).addScaledVector(
                vector(0.68, 0.16, -0.82),
                Math.max(0, 1.44 - camera.aspect) * 7,
              ),
          vector(0, 0.69, slim ? -5.52 : -2.49),
        ];
      }
      if (rail && camera.aspect >= 1.22) {
        return [
          vector(6.2, 1.55, -18.9).addScaledVector(
            vector(0.72, 0.14, -0.74),
            Math.max(0, 1.54 - camera.aspect) * 6,
          ),
          vector(0, 0.61, model.local ? -7.83 : -9.07),
        ];
      }
      if (rail && camera.aspect < 1.22) {
        const factor = Math.min(1, camera.aspect / 1.22);
        return [
          vector(4.15 + factor * 3.7, 2.32, -24.5),
          vector(0, 0.8, model.local ? -8.83 : -10.6),
        ];
      }
      const target =
        t < 4
          ? vector(
              0,
              t === 3 ? (model.section ? 1.3 : 2.2) : 0.66,
              model.local ? -6.53 : rail ? -8.07 : 0,
            )
          : vector(0, 0, t === 7 ? -2.7 : -model.distance);
      const dir =
        t === 0
          ? vector(0.82, 0.258, -0.7)
          : rail
            ? vector(0.681, 0.156, -1.16)
            : t < 4
              ? vector(0.84, t === 3 ? 0.36 : 0.195, -0.91)
              : vector(0.018, 1, t === 6 ? 0.65 : t === 7 ? 0.54 : 0.39);
      return [
        target.clone().add(dir.normalize().multiplyScalar(range())),
        target,
      ];
    }
    const sky = new T.TextureLoader().load(
      outdoor
        ? "/materials/" +
            (t === 3 || t === 4
              ? "qwantani_dusk_2_puresky"
              : model.bed
                ? "industrial_sunset_02_puresky"
                : rail
                  ? "kloofendal_38d_partly_cloudy_puresky"
                  : "kloppenheim_06_puresky") +
            ".webp"
        : "/views.png",
      (texture) => {
        if (disposed) return;
        if (outdoor) {
          // Keep the full panorama for the horizon. Blurred reflections need
          // fewer samples and a smaller prefiltered environment on the GPU.
          const image = document.createElement("canvas");
          image.width = lowMemory ? 512 : 1024;
          image.height = image.width / 2;
          image
            .getContext("2d")
            .drawImage(texture.image, 0, 0, image.width, image.height);
          env = new T.CanvasTexture(image);
          env.mapping = T.EquirectangularReflectionMapping;
          env.colorSpace = T.SRGBColorSpace;
          scene.environment = env;
          if (lowMemory) {
            texture.image = image;
            texture.needsUpdate = true;
          }
        }
        schedule();
      },
    );
    sky.colorSpace = T.SRGBColorSpace;
    if (outdoor) {
      sky.mapping = T.EquirectangularReflectionMapping;

      scene.backgroundRotation.y = scene.environmentRotation.y =
        t === 3 ? -0.46 : t === 4 ? 2.48 : rail ? -0.63 : 1.72;
      scene.backgroundIntensity = t === 3 ? 0.48 : t === 4 ? 0.12 : 1.07;
    }
    const freeSky = null;

    function shell(phase) {
      displayExterior(false);
      state.current.setHover(null);
      world.roof.visible = phase;
      world.berthLights?.(phase ? active : null);
      if (fleet?.yard) fleet.yard.visible = true;
      if (fleet?.overhead) fleet.overhead.visible = phase;
      if (t < 3) world.bowl.visible = !phase;
      world.rear.visible = phase;
      world.upper.visible =
        t === 7 || state.current.deck === 1 || (phase && t === 2);
      if (t === 7) world.gallery.visible = phase || state.current.deck !== 1;
      scene.background = (t > 0 && t < 4) || (t === 4 && active) ? sky : null;
      renderer.shadowMap.needsUpdate = true;
      schedule();
    }
    function colors() {
      const { taken, selected } = state.current;
      for (const { mesh, list } of world.pieces) {
        list.forEach(({ seat: s, color }, i) => {
          if (!s) return;
          const off = s.blocked || taken.includes(s.id);
          const c = off
            ? "#6d707b"
            : selected.includes(s.id)
              ? "#ffac13"
              : hover === s
                ? "#64daff"
                : color;
          const tint = new T.Color(c);
          if (t === 7 && !active && state.current.deck && !s.deck)
            tint.multiplyScalar(0.27);
          if (t === 7 && !active && s.deck === 2 && state.current.deck === 2)
            tint.multiplyScalar(2.6);
          mesh.setColorAt(i, tint);
        });
        mesh.instanceColor.needsUpdate = true;
      }
      schedule();
    }
    const direction = () =>
      vector(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        -Math.cos(yaw) * Math.cos(pitch),
      );
    let curtain = 0;
    function move(pos, aim, fov, duration) {
      controls.enabled = false;
      fly = {
        pos,
        aim,
        fov,
        start: performance.now(),
        duration: reduced.matches ? 0 : duration,
        curtain,
        from: camera.position.clone(),
        old: camera.quaternion.clone(),
        angle: camera.fov,
        to: new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().lookAt(pos, aim, camera.up),
        ),
      };
      schedule();
    }
    function overview(animate = true) {
      highlightStand(-1);
      if (fleet?.group.visible && animate) reveal();
      wide = false;
      state.current.setWide(false);
      active = null;
      shell(false);
      hover = null;
      colors();
      const narrow = camera.aspect < 1;
      const dist = Math.max(15.8, (t >= 4 ? 17 : 11) / camera.aspect);
      controls.maxDistance = 65;
      if (t === 7 && state.current.deck) {
        const height = model.seats.find((s) => s.deck === state.current.deck).y;
        const distance = Math.max(18.9, 15.6 / camera.aspect);
        move(
          vector(0, height + distance, 4.2),
          vector(0, height, 1.25),
          49,
          animate ? 820 : 0,
        );
        return;
      }
      const eye = model.publicBus
        ? narrow
          ? vector(0, 16.6, 2.21)
          : vector(6.68, 10.4, 2.97).multiplyScalar(
              Math.max(1, 1.35 / camera.aspect),
            )
        : model.bed
          ? narrow
            ? vector(0, 21.7 + state.current.deck * 1.15, 2.15)
            : vector(8, 13 + state.current.deck * 1.15, 3.2).multiplyScalar(
                Math.max(1, 1.3 / camera.aspect),
              )
          : t === 0
            ? narrow
              ? vector(0.3, 21.7, 3)
              : vector(9.5, 12, 1.8)
            : t < 4
              ? narrow
                ? vector(0.2, rail ? 25 : 21, 3.2)
                : vector(10, 16, 4).multiplyScalar(
                    Math.max(1, 1.32 / camera.aspect),
                  )
              : t === 7
                ? narrow
                  ? vector(0, dist * 0.82, dist * 0.58)
                  : vector(0, dist * 0.72, dist * 0.89)
                : vector(0, dist * 0.88 + 2.2, dist * 0.54);
      move(
        eye,
        vector(
          0,
          t < 4 ? state.current.deck * 1.15 + 0.3 : 1.45,
          t === 7 ? -1.6 : 0,
        ),
        49,
        animate ? 1020 : 0,
      );
    }
    function preview(s) {
      highlightStand(-1);
      wide = false;
      state.current.setWide(false);
      hover = null;
      active = s;
      shell(false);
      colors();
      let eye = vector(s.x, s.y + (model.bed ? 0.85 : 1.17), s.z - 0.015);
      let aim =
        t < 4
          ? vector(s.x, eye.y - 0.12, s.z - 1)
          : vector(
              0,
              [0, 0, 0, 0, 0, 1.66, 3.6, 3.6][t],
              [0, 0, 0, 0, -model.distance, -model.distance, -22, -11][t],
            );

      if (t === 7 && s.deck) {
        eye.set(s.x - Math.sign(s.x) * 0.58, s.y + 1.29, s.z - 0.12);
      }
      if (t === 3) {
        eye.y = 1.26;
        aim = vector(
          s.x - Math.sign(s.x) * (s.side === "Aisle" ? 0.59 : 0.27),
          1.21,
          s.z - 1,
        );
      }
      if (rail && !model.local && s.side === "Aisle")
        aim = vector(
          s.x - Math.sign(s.x) * 0.72,
          eye.y + (s.r === 0 ? 0.17 : 0.028),
          s.z - 1,
        );
      if (t === 0 && s.side !== "Window")
        aim = vector(
          s.x - Math.sign(s.x) * (s.side === "Aisle" ? 0.52 : 0.21),
          eye.y - 0.07,
          s.z - 1,
        );
      if (t < 4 && !model.local && !model.bed && s.side === "Window")
        aim = vector(
          s.x + Math.sign(s.x) * 1.4,
          eye.y - 0.12,
          s.z - (t === 0 ? 0.65 : rail ? 0.74 : 0.91),
        );
      if (model.publicBus) {
        const dx =
          s.side === "Window"
            ? Math.sign(s.x) * 0.82
            : s.side === "Aisle"
              ? s.c === 1
                ? 0.623
                : -0.623
              : -0.163;
        aim = vector(s.x + dx, eye.y - 0.062, s.z - 1);
      }
      if (model.local) {
        const facing = s.r % 2 === 0 ? 1 : -1;
        eye.z = s.z + facing * 0.055;
        aim = vector(
          s.x +
            Math.sign(s.x) *
              (s.side === "Window" ? 1.04 : s.side === "Aisle" ? -0.48 : -0.2),
          eye.y + 0.051,
          s.z + facing * (s.side === "Window" ? 0.63 : 1.24),
        );
      }
      if (model.bed) {
        eye = vector(s.x, s.y + 0.793, s.z + 0.46);
        aim = vector(
          s.x + [-0.54, -0.876, 0.548][s.c],
          eye.y - 0.085,
          s.z - 0.59,
        );
      }
      const v = aim.clone().sub(eye).normalize();
      yaw = Math.atan2(v.x, -v.z);
      pitch = Math.asin(v.y);
      move(
        eye,
        aim,
        t < 4
          ? 74
          : t === 6
            ? 67
            : t === 7
              ? Math.min(108, Math.max(76, 54 / camera.aspect))
              : t === 5
                ? 74
                : 69,
        1250,
      );
    }
    let elapsed = 0,
      lastFrame = 0,
      ambientTimer;
    function updateEnvironment(now) {
      const beams = world.bowl.userData.beamTime;
      const visible = (wide || active) && !document.hidden;
      if (
        !visible ||
        lowMemory ||
        reduced.matches ||
        !(fleet?.update || beams || freeSky)
      ) {
        lastFrame = 0;
        return;
      }
      elapsed += lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      fleet?.update?.(elapsed);
      freeSky?.update(elapsed);
      if (beams) beams.value = elapsed;
      // Orbit controls and flights own the normal frame loop. Only wake a
      // stationary, visible preview for ambient movement.
      if (!fly && !ambientTimer)
        ambientTimer = setTimeout(() => {
          ambientTimer = 0;
          schedule();
        }, 33);
    }
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", schedule);
    function draw(now) {
      frame = 0;
      if (fly) {
        const f = fly,
          p = f.duration
            ? Math.min(1, Math.max(0, (now - f.start) / f.duration))
            : 1,
          u = p * p * (3 - 2 * p);
        if (world.setCurtain) {
          curtain = T.MathUtils.lerp(f.curtain, active ? 1 : 0, u);
          world.setCurtain(curtain);
        }
        camera.position.lerpVectors(f.from, f.pos, u);
        if (active && f.duration) {
          const rise = Math.sin(Math.PI * u);
          camera.position.y += rise * (t < 4 ? 0.62 : 1.25);
          if (t >= 4) camera.position.x += rise * (active.x > 0 ? -1 : 1) * 1.2;
          // Enclose the view only after the camera has crossed the roof.
          if (
            p > 0.81 &&
            !world.roof.visible &&
            camera.position.y < (t === 7 ? 7 : t < 4 ? 2.17 : 10)
          )
            shell(true);
        }
        camera.quaternion.slerpQuaternions(f.old, f.to, u);
        // Keep the stage in frame while the camera rises above the rows.
        if (t === 7 && active && f.curtain < 1 && p < 1) {
          const travel = camera.quaternion.clone();
          camera.lookAt(f.aim);
          camera.quaternion.slerp(travel, 1 - Math.sin(Math.PI * u));
        }
        camera.fov = T.MathUtils.lerp(f.angle, f.fov, u);
        camera.updateProjectionMatrix();
        if (p >= 1) {
          fly = null;
          if (active) {
            if (!world.roof.visible) shell(true);
          } else {
            controls.target.copy(f.aim);
            controls.enabled = true;
            controls.update();
          }
        } else schedule();
      } else if (controls.enabled && controls.update()) schedule();
      updateEnvironment(now);
      renderView();
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      // Keep multisampled render targets bounded on high-DPI displays.
      const budget = lowMemory ? 2200000 : 5400000;
      renderer.setDrawingBufferSize(
        w,
        h,
        Math.min(
          devicePixelRatio,
          2.5,
          Math.sqrt(budget / (w * h)),
          renderer.capabilities.maxTextureSize / Math.max(w, h),
        ),
      );
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!initial && !active && !fly) {
        if (wide) move(...distant(), 51, 300);
        else overview(false);
      }
      if (initial) {
        initial = false;
        if (state.current.skipOpening?.current && !state.current.focus) {
          state.current.skipOpening.current = false;
          const [pos, aim] = distant();
          camera.position.copy(pos);
          camera.lookAt(aim);
          overview(true);
        } else if (state.current.focus) {
          state.current.skipOpening.current = false;
          camera.position.set(0, 15, 9);
          camera.lookAt(0, 0, 0);
          preview(state.current.focus);
        } else {
          shell(t < 4);
          world.rear.visible = t !== 7;
          const [pos, target] = distant();
          camera.position.copy(pos);
          camera.lookAt(target);
          displayExterior(true);
          renderView();
          wide = true;
          state.current.setWide(true);
          controls.maxDistance = range() * 1.65;
          controls.target.copy(target);
          controls.update();
        }
      }
      schedule();
    }
    const ray = new T.Raycaster();

    function highlightStand(index) {
      if (!world.bowl.userData.standSurfaces || index === highlighted) return;
      highlighted = index;
      world.bowl.userData.standSurfaces.forEach((surface, i) =>
        surface.emissive.set(i === index ? 0xe69128 : 0),
      );
      canvas.style.cursor = index < 0 ? "grab" : "pointer";
      state.current.onStandHover(index);
      schedule();
    }
    function standAt(e) {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      const localRay = ray.ray
        .clone()
        .applyMatrix4(world.bowl.matrixWorld.clone().invert());
      const target = vector();
      const football = t === 4,
        halfWidth = football ? 58 : 20,
        halfDepth = football ? 38 : 12;
      // Intersect a stepped volume for each tier instead of thousands of seat meshes.
      const bounds = new T.Box3();
      let index = -1,
        best = Infinity;
      for (let i = 0; i < 4; i++) {
        const width = i % 2 ? halfDepth : halfWidth,
          depth = i % 2 ? halfWidth : halfDepth;
        const sign = i < 2 ? 1 : -1;
        for (let row = 0; row < (football ? 32 : 18); row++) {
          const upper = row >= (football ? 15 : 10);
          const r = row * 0.78 + (upper ? 1.1 : 0),
            y = row * 0.44 + (upper ? 2.45 : 0);
          const along = width + r * 0.81,
            perpendicular = (depth + r) * sign;
          bounds.setFromCenterAndSize(
            vector(
              i % 2 ? perpendicular : 0,
              y + 0.31,
              (i % 2 ? 0 : perpendicular) - (football ? 43 : 17),
            ),
            vector(i % 2 ? 0.87 : 2 * along, 1, i % 2 ? 2 * along : 0.87),
          );
          if (localRay.intersectBox(bounds, target)) {
            const d = localRay.origin.distanceToSquared(target);
            if (d < best) {
              best = d;
              index = i;
            }
          }
        }
      }
      return index;
    }
    function pick(e) {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      let dist = Infinity,
        best;
      for (const s of model.seats) {
        if (s.deck !== state.current.deck) continue;
        const ext =
          t === 7 && s.deck
            ? vector(0.98, 1.25, 1.03)
            : model.bed
              ? vector(0.584, 0.52, 1.924)
              : vector(
                  t === 7
                    ? 0.9
                    : t === 0
                      ? 0.505
                      : model.local
                        ? 0.446
                        : model.publicBus
                          ? model.cols === 5
                            ? 0.395
                            : 0.472
                          : 0.56,
                  t < 4 ? 1.22 : 1,
                  0.64,
                );
        const hit = ray.ray.intersectBox(
          new T.Box3().setFromCenterAndSize(
            vector(s.x, s.y + ext.y / 2, s.z),
            ext,
          ),
          vector(),
        );
        if (hit && hit.distanceTo(camera.position) < dist) {
          dist = hit.distanceTo(camera.position);
          best = s;
        }
      }
      return best && !best.blocked && !state.current.taken.includes(best.id)
        ? best
        : null;
    }
    const events = {
      pointerdown: (e) => {
        drag = {
          x: e.clientX,
          y: e.clientY,
          startX: e.clientX,
          startY: e.clientY,
        };
        canvas.setPointerCapture(e.pointerId);
      },
      pointermove: (e) => {
        if (world.bowl.userData.standSurfaces && wide && !drag) {
          highlightStand(standAt(e));
          return;
        }
        if (fly || wide) return;
        if (drag && active) {
          yaw -= (e.clientX - drag.x) * 0.006;
          pitch = T.MathUtils.clamp(
            pitch + (e.clientY - drag.y) * 0.006,
            -1.36,
            1.36,
          );
          drag.x = e.clientX;
          drag.y = e.clientY;
          camera.lookAt(camera.position.clone().add(direction()));
          schedule();
        } else if (!active && !drag) {
          const s = pick(e);
          if (s !== hover) {
            hover = s;
            state.current.setHover(s);
            canvas.style.cursor = s ? "pointer" : "grab";
            colors();
          }
        }
      },
      pointerup: (e) => {
        if (
          wide &&
          world.bowl.userData.standSurfaces &&
          drag &&
          Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6
        ) {
          const index = standAt(e);
          if (index >= 0) {
            highlightStand(-1);
            if (index === model.section) overview();
            else state.current.chooseStand(index);
          }
        }
        if (
          drag &&
          !wide &&
          !active &&
          !fly &&
          Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6
        ) {
          const s = pick(e);
          if (s) state.current.inspect(s);
        }
        drag = null;
      },
      pointercancel: () => (drag = null),
      pointerleave: () => {
        highlightStand(-1);
        state.current.setHover(null);
        hover = null;
        colors();
      },
      webglcontextlost: () => state.current.unavailable(),
    };
    Object.entries(events).forEach(([k, f]) => canvas.addEventListener(k, f));
    controls.addEventListener("change", schedule);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    colors();
    cam.current = {
      exterior: () => {
        if (fleet && !fleet.group.visible) reveal();
        wide = true;
        state.current.setWide(true);
        shell(t < 4);
        world.rear.visible = t !== 7;
        displayExterior(true);
        controls.maxDistance = range() * 1.65;
        move(...distant(), 51, 1150);
      },
      reset: () => {
        overview();
      },
      preview,
      colors,
      zoom(scale) {
        if (fly) return;
        if (active) {
          camera.fov = T.MathUtils.clamp(camera.fov * scale, 28, 108);
          camera.updateProjectionMatrix();
        } else {
          camera.position
            .sub(controls.target)
            .multiplyScalar(scale)
            .add(controls.target);
          controls.update();
        }
        schedule();
      },
    };
    return () => {
      disposed = true;
      clearTimeout(ambientTimer);
      document.removeEventListener("visibilitychange", schedule);
      reduced.removeEventListener("change", schedule);
      canvas.parentElement?.querySelector(".wipe")?.remove();
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      Object.entries(events).forEach(([k, f]) =>
        canvas.removeEventListener(k, f),
      );
      world.dispose();
      fleet?.dispose();
      sun.shadow.dispose();
      freeSky?.dispose();
      sky.dispose();
      env?.dispose();
      lighting?.dispose();
      renderer.dispose();
      cam.current = null;
    };
  }, [model]);
  useLayoutEffect(() => {
    if (focus) cam.current?.preview(focus);
  }, [focus]);
  useLayoutEffect(() => {
    cam.current?.colors();
  }, [selected, taken]);
  useLayoutEffect(() => {
    if (
      (model.bed || t === 7) &&
      cam.current &&
      !focus &&
      deck !== lastDeck.current
    )
      cam.current.reset();
    lastDeck.current = deck;
  }, [deck]);
  return (
    <div className="scene">
      <canvas ref={ref} aria-label="Interactive 3D seat preview" />
    </div>
  );
}
