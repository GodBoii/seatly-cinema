import { balconyLevels, boxCenter } from "./data.js";
import * as T from "three";

// A shared pleated panel, pivoted at each jamb so the fabric gathers at the wings.
function drapery({ canvas, bowlGroup }) {
  const cloth = canvas(1024, 512, (c, w, h) => {
    const spot = c.createRadialGradient(w, h * 0.6, 0, w, h * 0.6, w * 1.04);
    spot.addColorStop(0, "#ff4824");
    spot.addColorStop(0.42, "#d31517");
    spot.addColorStop(0.8, "#74061b");
    spot.addColorStop(1, "#300311");
    c.fillStyle = spot;
    c.fillRect(0, 0, w, h);
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#17000be8");
    shade.addColorStop(0.35, "#21000821");
    shade.addColorStop(0.8, "#21000800");
    shade.addColorStop(1, "#250014bd");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#bf7736";
    for (const y of [h - 10, h - 7]) c.fillRect(0, y, w, 1.5);
  });
  const geo = new T.PlaneGeometry(5.76, 6.68, 240, 24);
  const pos = geo.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 5.76 + 0.5,
      v = pos.getY(i) / 6.68 + 0.5;
    const phase =
      u * 81 + 0.55 * Math.sin(28 * u) + 0.42 * Math.sin(16 * u + v * 3);
    const fold = Math.sin(phase) + 0.18 * Math.sin(phase * 2);
    const light = 0.13 + 0.88 * ((1 + Math.sin(phase - 0.73)) / 2) ** 0.65;
    colors.push(light, light, light);
    pos.setXYZ(i, 5.76 * u, pos.getY(i) + 0.026 * fold * (1 - v), 0.11 * fold);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  cloth.vertexColors = true;
  const panels = [-1, 1].map((side) => {
    const panel = new T.Mesh(geo, cloth);
    panel.position.set(-side * 5.74, 3.79, -10.44);
    panel.scale.x = side;
    bowlGroup.add(panel);
    return panel;
  });
  return (openness) => {
    panels[0].scale.x = -(1 - 0.89 * openness);
    panels[1].scale.x = -panels[0].scale.x;
  };
}

function giltPanels(canvas) {
  return canvas(512, 128, (c, w, h) => {
    const wood = c.createLinearGradient(0, 0, 0, h);
    for (const [offset, color] of [
      [0, "#301513"],
      [0.15, "#854026"],
      [0.55, "#4a191a"],
      [1, "#240d12"],
    ])
      wood.addColorStop(offset, color);
    c.fillStyle = wood;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#bc8041";
    c.lineWidth = 3;
    c.strokeRect(5, 8, 502, 112);
    c.strokeRect(12, 15, 488, 98);
    c.translate(256, 64);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let i = 0; i < 3; i++) {
        const x = 38 + i * 63;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 62, -74, x + 80, 48, x + 27, 22);
        c.bezierCurveTo(x + 3, 7, x + 46, -16, x + 43, 9);
        c.stroke();
      }
      c.restore();
    }
    c.fillStyle = "#ebb266";
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.beginPath();
      c.ellipse(0, 21, 5, 18, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
}

export function dressCircle(v) {
  const { box, cyl, part, canvas, glow, metal } = v;
  const face = giltPanels(canvas),
    plane = new T.PlaneGeometry();
  const halo = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffecaf");
    g.addColorStop(0.21, "#ffa24e66");
    g.addColorStop(1, "#ef600000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  halo.transparent = true;
  halo.depthWrite = false;
  halo.blending = T.AdditiveBlending;
  const gold = "#dd9f54",
    amber = "#ffbe65";
  for (const side of [-1, 1]) {
    for (const [level, y] of balconyLevels.entries()) {
      v.deck(level + 1);
      for (let bay = 0; bay < 6; bay++) {
        const z = boxCenter(bay);
        box(side * 5.75, y - 0.4, z, 1.18, 0.2, 2.8, "#421822");
        box(side * 5.23, y, z, 0.14, 0.6, 2.8, "#421822");
        box(side * 6.16, y + 1.5, z, 0.09, 2.39, 2.8, "#210d19");
        for (const offset of [-0.34, 0.34, 0.6]) {
          box(
            side * 5.14,
            y + offset,
            z,
            0.17,
            0.075,
            2.8,
            gold,
            0,
            0,
            0,
            metal,
          );
          box(
            side * 5.05,
            y + offset,
            z,
            0.018,
            0.016,
            2.8,
            offset === 0.6 ? "#bd8341" : amber,
            0,
            0,
            0,
            glow,
          );
        }
        for (const shift of [-0.7, 0.7])
          part(
            plane,
            side * 5.15,
            y,
            z + shift,
            1.39,
            0.55,
            1,
            "white",
            0,
            Math.PI / 2,
            0,
            face,
          );
        for (let i = -5; i <= 5; i++)
          cyl(
            side * 5.15,
            y + 0.47,
            z + i * 0.25,
            0.035,
            0.24,
            0.035,
            gold,
            0,
            0,
            0,
            metal,
          );
        cyl(
          side * 5.99,
          y + 1.49,
          z - 1.4,
          0.17,
          2.26,
          0.17,
          "#8c5035",
          0,
          0,
          0,
          metal,
        );
        for (const dy of [0.47, 0.58, 2.32, 2.4])
          cyl(
            side * 5.99,
            y + dy,
            z - 1.4,
            0.28,
            0.065,
            0.28,
            gold,
            0,
            0,
            0,
            metal,
          );
        cyl(
          side * 5.89,
          y + 1.58,
          z - 1.4,
          0.14,
          0.22,
          0.14,
          "#fff2cb",
          0,
          0,
          0,
          glow,
        );
        part(
          plane,
          side * 5.78,
          y + 1.58,
          z - 1.4,
          1.15,
          1.35,
          1,
          "white",
          0,
          Math.PI / 2,
          0,
          halo,
        );
      }
    }
    v.base();
    for (let i = 0; i < 4; i++) {
      const x = 5.77 + i * 0.1;
      cyl(side * x, 3.83, -10.29, 0.11, 7.58, 0.11, gold, 0, 0, 0, metal);
      box(side * x, 3.8, -10.22, 0.025, 7.3, 0.022, "#d5893e", 0, 0, 0, glow);
    }
  }
  for (const y of [7.19, 7.72]) {
    box(0, y, -10.28, 12.3, 0.11, 0.22, gold, 0, 0, 0, metal);
    box(0, y - 0.04, -10.15, 12.3, 0.021, 0.03, amber, 0, 0, 0, glow);
  }
  for (let i = -4; i <= 4; i++)
    part(plane, i * 1.28, 7.45, -10.25, 1.28, 0.44, 1, "white", 0, 0, 0, face);
  const houseLight = new T.PointLight(0xffd4ae, 48, 13);
  houseLight.position.set(0, 6.8, 2);
  v.scene.add(houseLight);
  return drapery(v);
}
