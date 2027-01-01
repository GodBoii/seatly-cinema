import { scanned } from "./scans";
import { surface } from "./finishes";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { dressCircle } from "./dressCircle";
import { venue } from "./venue";
export const vector = (...args) => new T.Vector3(...args);
export function build(scene, type, model, refresh, recliner, vehicleModel) {
  const batches = new Map(),
    pieces = [],
    textures = [],
    geometry = {},
    materials = {};
  const detailed = type !== 6;
  const metal = detailed
    ? surface("steel")
    : new T.MeshStandardMaterial({
        roughness: 0.28,
        metalness: 0.72,
      });
  const satin = detailed
    ? surface("paint")
    : new T.MeshStandardMaterial({ roughness: 0.54, metalness: 0.1 });
  const glow = new T.MeshBasicMaterial();
  const unit = new T.BoxGeometry(),
    soft = new RoundedBoxGeometry(1, 1, 1, detailed ? 2 : 1, 0.18),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 36);
  const rear = new T.Group(),
    bowl = new T.Group(),
    cabin = new T.Group(),
    roof = new T.Group(),
    upper = new T.Group(),
    gallery = new T.Group(),
    layers = [cabin, upper, gallery];
  scene.add(cabin, roof, upper, rear, bowl);
  if (type === 7) scene.add(gallery);
  let parent = cabin;
  function part(
    g,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    rx = 0,
    ry = 0,
    rz = 0,
    m = satin,
    seat = null,
  ) {
    const key = [parent.id, g.id, m.id].join(".");
    if (!batches.has(key)) batches.set(key, { parent, g, m, list: [] });
    const obj = new T.Object3D();
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    batches.get(key).list.push({ matrix: obj.matrix, color, seat });
  }
  const box = (...p) => part(unit, ...p),
    curve = (...p) => part(soft, ...p),
    cyl = (...p) => part(round, ...p);
  function photo(i) {
    if (!materials[i]) {
      const map = new T.TextureLoader().load("/views.png", refresh);
      map.colorSpace = T.SRGBColorSpace;
      map.repeat.set(0.496, 0.494);
      map.offset.set((i % 2) * 0.5 + 0.002, i >= 2 ? 0.003 : 0.503);
      textures.push(map);
      materials[i] = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
    }
    return materials[i];
  }
  function canvas(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    textures.push(map);
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  }
  const sign = canvas(1024, 128, (c, w, h) => {
    c.fillStyle = "#102045";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "white";
    c.font = "bold 74px Arial";
    c.textAlign = "center";
    c.fillText(
      type === 4
        ? "C R E S C E N T"
        : type === 5
          ? "F A L C O N S"
          : "S E A T L Y    /    3 D",
      512,
      91,
    );
  });
  const view = {
    refresh,
    scan: (name, alongZ) => scanned(name, refresh, textures, alongZ),
    bowlGroup: bowl,
    box,
    curve,
    cyl,
    part,
    metal,
    glow,
    satin,
    photo,
    canvas,
    sign,
    deck: (level) => (parent = layers[level]),
    bowl: () => (parent = bowl),
    rear: () => (parent = rear),
    top: () => (parent = roof),
    base: () => (parent = cabin),
    scene,
  };
  {
    venue(view, type, model);
    if (model.section) {
      const angle = (-model.section * Math.PI) / 2,
        d = type === 4 ? 43 : 17;
      for (const group of [bowl, rear, roof]) {
        group.rotation.y = angle;
        group.position.set(
          d * Math.sin(angle),
          0,
          d * Math.cos(angle) - model.distance,
        );
      }
    }
  }
  const setCurtain = type === 7 ? dressCircle(view) : null;
  if (type <= 2 && !model.bed) {
    // Separate pools of light along the length of the passenger aisle.
    const length = model.local ? 7 : type === 1 ? 6 : type === 0 ? 5.3 : 4.1;
    for (let j = -2; j <= 2; j++) {
      const lamp = new T.SpotLight(
        type === 0 ? 0xffd8b6 : 0xfff4da,
        type === 0 ? 3.4 : 4.75,
        4.1,
        1.17,
        0.88,
        2,
      );
      lamp.position.set(
        0,
        type === 0 ? 2.125 : type === 1 ? 2.24 : 2.05,
        (j * length) / 2,
      );
      lamp.target.position.set(0, 0.35, (j * length) / 2);
      roof.add(lamp, lamp.target);
    }
  }
  const shadow = canvas(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, "rgba(0,0,0,.83)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
  });
  shadow.transparent = true;
  shadow.depthWrite = false;
  const contact = new T.PlaneGeometry(1, 1);
  const plates = new Map();
  function numberPlate(s) {
    if (!plates.has(s.c)) {
      const plate = canvas(128, 64, (c, w, h) => {
        c.fillStyle = "#222b35";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#fff4d3";
        c.font = "bold 44px Arial";
        c.textAlign = "center";
        c.fillText(String(s.c + 1).padStart(2, "0"), 64, 48);
      });
      plates.set(s.c, plate);
    }
    const cinema = type === 7;
    if (cinema) {
      const { x, y, z } = s;
      // Welt around the back pad and a brushed bezel enclosing the controls.
      for (const k of [-1, 1]) {
        curve(
          x + k * 0.231,
          y + 0.895,
          z + 0.374,
          0.012,
          0.35,
          0.016,
          "#53121b",
          0.152,
        );
        curve(
          x + k * 0.209,
          y + 0.884,
          z + 0.39,
          0.01,
          0.243,
          0.013,
          "#8d765e",
          0.152,
          0,
          0,
          metal,
        );
        cyl(
          x + k * 0.148,
          y + 0.647,
          z + 0.367,
          0.032,
          0.012,
          0.032,
          "#9c8668",
          Math.PI / 2,
          0,
          0,
          metal,
        );
        box(
          x + k * 0.148,
          y + 0.647,
          z + 0.375,
          0.012,
          0.003,
          0.003,
          "#ffe0a5",
          0,
          0,
          0,
          glow,
        );
      }
      for (let j = -10; j <= 10; j++)
        box(
          x + j * 0.021,
          y + 1.078,
          z + 0.382,
          0.012,
          0.002,
          0.004,
          "#c47666",
        );
      curve(x, y + 1.055, z + 0.382, 0.43, 0.009, 0.013, "#46101b");
      curve(
        x,
        y + 0.785,
        z + 0.38,
        0.38,
        0.025,
        0.023,
        "#51483c",
        0.152,
        0,
        0,
        metal,
      );
    }
    box(
      s.x,
      s.y + (cinema ? 0.646 : 0.87),
      s.z + (cinema ? 0.379 : 0.382),
      0.091,
      0.045,
      0.012,
      "white",
      cinema ? 0 : 0.117,
      0,
      0,
      plates.get(s.c),
    );
  }
  for (const s of model.seats) {
    parent = layers[s.deck];
    if (type === 7 && s.deck) {
      // Compact swivel seats face the centre of the screen.
      const { x, y, z, yaw } = s;
      const pad = (offset, h, w, height, d, color, seat = null) => {
        curve(
          x + Math.sin(yaw) * offset,
          y + h,
          z + Math.cos(yaw) * offset,
          w,
          height,
          d,
          color,
          0,
          yaw,
          0,
          satin,
          seat,
        );
      };
      cyl(x, y + 0.23, z, 0.31, 0.46, 0.31, "#422629", 0, 0, 0, metal);
      pad(0, 0.48, 0.74, 0.2, 0.7, "#e32339", s);
      pad(0.31, 0.81, 0.76, 0.83, 0.2, "#c41930", s);
      pad(0.25, 1.09, 0.68, 0.24, 0.19, "#ee2841", s);
      for (const k of [-1, 1])
        curve(
          x + k * 0.39 * Math.cos(yaw),
          y + 0.64,
          z - k * 0.39 * Math.sin(yaw),
          0.09,
          0.14,
          0.64,
          "#a26839",
          0,
          yaw,
          0,
          metal,
        );
      continue;
    }
    if (type === 4 || type === 5 || type === 7) numberPlate(s);
    if (type !== 2)
      part(
        contact,
        s.x,
        s.y + 0.016,
        s.z,
        0.97,
        1,
        1,
        "white",
        -Math.PI / 2,
        0,
        0,
        shadow,
      );
    if (!recliner) {
      chair(view, s, type);
    } else
      recliner.traverse((o) => {
        if (!o.isMesh) return;
        const fabric = o.material.name === "upholstery";
        const key = "seat" + o.material.id;
        if (!materials[key])
          materials[key] = fabric
            ? view.scan("leather_red_02_rough")
            : o.material.clone();
        const keyG = "piece" + o.geometry.id;
        if (!geometry[keyG])
          geometry[keyG] = o.geometry.clone().applyMatrix4(o.matrixWorld);
        part(
          geometry[keyG],
          s.x,
          s.y,
          s.z,
          1,
          1,
          1,
          fabric ? (s.premium ? "#92112d" : "#c21731") : "white",
          0,
          0,
          0,
          materials[key],
          fabric ? s : null,
        );
      });
  }
  for (const { parent, g, m, list } of batches.values()) {
    const mesh = new T.InstancedMesh(g, m, list.length);
    list.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow =
      !m.transparent && m !== glow && (!m.map || m.isMeshStandardMaterial);
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (list.some((item) => item.seat)) pieces.push({ mesh, list });
  }
  return {
    bowl,
    rear,
    roof,
    upper,
    pieces,
    gallery,
    setCurtain,
    berthLights: view.berthLights,
    dispose() {
      const resources = new Set([
        metal,
        satin,
        glow,
        unit,
        round,
        soft,
        ...textures,
        sign,
      ]);
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.material) {
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
        }
        if (o.isInstancedMesh || o.isReflector) resources.add(o);
      });
      resources.forEach((o) => o.dispose());
    },
  };
}
function chair(
  { box, curve, cyl, metal, satin, photo, seatFabric = satin },
  s,
  t,
) {
  const { x, y, z, premium } = s;
  const fabric = [
    "#21477a",
    "#13647b",
    "#294c77",
    "#1c5e89",
    "#bf2436",
    "#1662b4",
    "#6e42a5",
    "#9e152d",
  ][t];
  const color = premium
    ? [
        "#573974",
        "#214276",
        "#386494",
        "#176266",
        "#912233",
        "#173e80",
        "#52258a",
        "#6f1025",
      ][t]
    : fabric;
  const black = "#161d29",
    silver = "#a6adb7";
  const cushion = (a, b, c, w, h, d, angle = 0) =>
    curve(x + a, y + b, z + c, w, h, d, color, angle, 0, 0, seatFabric, s);
  const w = [0.515, 0.63, 0, 0.58, 0.6, 0.6, 0.62, 0.8][t],
    h = t < 4 ? 1.27 : t === 7 ? 1.12 : 0.98;
  box(x, y + 0.2, z, w * 0.63, 0.4, 0.32, black);
  box(x, y + 0.04, z, w * 0.84, 0.06, 0.47, black);
  cushion(0, 0.45, -0.047, w, 0.16, 0.54);
  cushion(0, (h + 0.4) / 2, 0.24, w, h - 0.33, 0.16, 0.117);
  cushion(0, (h + 0.53) / 2, 0.156, w * 0.8, h - 0.55, 0.09, 0.117);
  curve(
    x,
    y + h - 0.085,
    z + (t === 1 ? 0.204 : 0.235),
    w * 0.89,
    0.225,
    0.24,
    t < 4 ? "#dfe4e9" : color,
    0.11,
    0,
    0,
    satin,
    t >= 4 ? s : null,
  );
  for (const side of [-1, 1]) {
    const edge = x + side * w * 0.5;
    box(edge, y + 0.47, z + 0.09, 0.045, 0.35, 0.08, silver, 0, 0, 0, metal);
    curve(edge, y + 0.64, z, 0.064, 0.065, 0.48, black);
    if (t === 7) {
      cushion(side * w * 0.5, 0.46, 0, 0.133, 0.38, 0.66);
      curve(edge, y + 0.666, z, 0.127, 0.059, 0.65, black);
    }
    if (t === 7) cyl(edge, y + 0.675, z - 0.16, 0.076, 0.024, 0.076, "#070707");
  }
  if (t === 4 || t === 5) {
    curve(x, y + 0.71, z + 0.335, 0.49, 0.47, 0.05, "#232832", 0.117);
    for (const k of [-1, 1]) {
      cyl(
        x + k * 0.238,
        y + 0.432,
        z + 0.196,
        0.077,
        0.067,
        0.077,
        silver,
        0,
        0,
        1.57,
        metal,
      );
      cyl(
        x + k * 0.19,
        y + 0.04,
        z - 0.14,
        0.039,
        0.04,
        0.039,
        silver,
        0,
        0,
        0,
        metal,
      );
      cyl(
        x + k * 0.189,
        y + 0.875,
        z + 0.38,
        0.021,
        0.018,
        0.021,
        silver,
        1.57,
        0,
        0,
        metal,
      );
    }
    for (let j = -3; j <= 3; j++)
      curve(
        x + j * 0.05,
        y + 0.72,
        z + 0.365,
        0.018,
        0.16,
        0.011,
        "#0e1420",
        0.117,
      );
  }
  if (t === 1 && !premium) {
    curve(x, y + 0.943, z + 0.362, 0.508, 0.34, 0.039, "#354352", 0.117);
    curve(x, y + 0.944, z + 0.38, 0.486, 0.319, 0.034, "#bcc7cf", 0.117);
    curve(x, y + 1.073, z + 0.421, 0.087, 0.034, 0.023, "#404952");
    box(x, y + 0.663, z + 0.352, 0.44, 0.145, 0.024, "#1f3349", 0.11);
    for (let i = 0; i < 6; i++)
      box(x, y + 0.607 + i * 0.021, z + 0.378, 0.406, 0.006, 0.012, "#455869");
    for (let j of [-1, 1])
      curve(
        x + j * 0.221,
        y + 0.801,
        z + 0.407,
        0.036,
        0.067,
        0.031,
        "#718294",
      );
  }
  if (t === 1 && premium) {
    curve(x, y + 0.946, z + 0.37, 0.425, 0.276, 0.043, black, 0.12);
    box(
      x,
      y + 0.946,
      z + 0.395,
      0.375,
      0.21,
      0.012,
      "white",
      0.12,
      0,
      0,
      photo(t),
    );
    curve(x, y + 0.667, z + 0.33, 0.42, 0.217, 0.034, "#687484", 0.12);
    box(x, y + 0.74, z + 0.36, 0.07, 0.028, 0.017, silver);
  }
}
