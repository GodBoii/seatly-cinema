import { spectators } from "./spectators";
import * as T from "three";
// Each side runs around one quarter of a rounded rectangle. Straight sections
// keep the booked seats aligned with the field, including the end stands.
export function stands(v, football, distance, a, b, section, concrete, ribbon) {
  const { box, metal, glow, canvas } = v;
  const standSurfaces = [];
  const placeFan = spectators(v, football);
  const apronLight = canvas(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "rgba(255,179,83,.55)");
    g.addColorStop(0.45, "rgba(255,171,63,.21)");
    g.addColorStop(1, "rgba(253,152,55,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  apronLight.transparent = true;
  apronLight.depthWrite = false;
  apronLight.blending = T.AdditiveBlending;
  const poolGeometry = new T.PlaneGeometry();
  const lampColour = new T.Color(0xffcd89).multiplyScalar(3);
  const signage = football ? "#fb403a" : "#58a0ff";

  v.bowlGroup.userData.standSurfaces = standSurfaces;
  const selected = [1, 3, 0, 2][section];
  const radius = football ? 9 : 6;
  const rows = football ? 32 : 18,
    split = football ? 15 : 10;
  const ringY = split * 0.44,
    topY = rows * 0.44 + 2.45;
  const dark = "#151923",
    steel = "#9aa5b0",
    trim = football ? "#c21f32" : "#1971b4";
  const colours = football
    ? ["#c71a2f", "#a61931", "#ba122b", "#d62434"]
    : ["#1063a9", "#15559c", "#145298", "#2265a9"];
  const exit = canvas(256, 64, (c) => {
    c.fillStyle = "#08654a";
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = "white";
    c.textAlign = "center";
    c.font = "bold 43px Arial";
    c.fillText("EXIT  ↑", 128, 47);
  });
  const leds = canvas(1024, 80, (c) => {
    c.fillStyle = football ? "#710d23" : "#092b51";
    c.fillRect(0, 0, 1024, 80);
    c.fillStyle = trim;
    for (let i = 0; i < 24; i++) {
      c.beginPath();
      c.moveTo(i * 48, 0);
      c.lineTo(i * 48 + 36, 80);
      c.lineTo(i * 48 + 46, 80);
      c.lineTo(i * 48 + 10, 0);
      c.fill();
    }
    c.fillStyle = "#111729";
    c.fillRect(183, 0, 658, 80);
    c.fillStyle = "#ffffff";
    c.font = "bold 44px Arial";
    c.textAlign = "center";
    c.fillText(
      football ? "C R E S C E N T    F C" : "H A R B O U R    A R E N A",
      512,
      56,
    );
  });
  for (let side = 0; side < 4; side++) {
    const along = side < 2,
      sign = side % 2 ? 1 : -1,
      near = side === selected;
    const shell = new T.MeshStandardMaterial({
      roughness: 0.42,
      metalness: 0.032,
    });
    const index = [2, 0, 3, 1][side];
    standSurfaces[index] = shell;
    const span = (along ? a : b) - radius,
      depth = (along ? b : a) - radius;
    const baseAngle = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][side];
    // p measures arc length outwards from the midline of a stand.
    function segment(p, r, y, w, h, d, colour, material, offset = 0, tilt = 0) {
      const dir = Math.sign(p);
      const turn = (dir * Math.max(0, Math.abs(p) - span)) / r;
      const angle = baseAngle + turn;
      const edge = Math.max(-span, Math.min(p, span));
      const x =
        (along ? edge * sign : depth * sign) + Math.sin(angle) * (r + offset);
      const z =
        (along ? depth * sign : -edge * sign) +
        Math.cos(angle) * (r + offset) -
        distance;
      if (material === apronLight) {
        v.part(
          poolGeometry,
          x,
          y,
          z,
          w,
          d,
          1,
          "white",
          -Math.PI / 2,
          0,
          0,
          material,
        );
      } else box(x, y, z, w, h, d, colour, 0, angle, tilt, material);
    }
    for (let row = 0; row < rows; row++) {
      const upper = row >= split;
      const r = radius + row * 0.78 + (upper ? 1.1 : 0);
      const y = row * 0.44 + (upper ? 2.45 : 0);
      const length = span + (r * Math.PI) / 4;
      const n = Math.floor(length / 0.62),
        pitch = length / (n + 0.5);
      if (near && row >= 13) v.rear();
      else v.bowl();
      for (let i = -n; i <= n; i++) {
        const p = i * pitch;
        if (near && row < 13 && Math.abs(p) < 7.35) continue;
        const lane = Math.round(i / 18) * 18,
          off = i - lane;
        const portal =
          row >= 4 &&
          row < 9 &&
          Math.abs(off) < 3 &&
          Math.abs(lane * pitch) < span - 1;
        if (portal) {
          if (row === 4 && off === 0) {
            segment(p, r, y + 1.06, 3.12, 2.36, 0.23, dark, undefined, 0.28);
            segment(p, r, y + 2.22, 3.45, 0.29, 1.12, "#97968f", concrete);
            segment(p, r, y + 2.21, 1.05, 0.25, 0.04, "white", exit, -0.589);
            for (const s of [-1, 1])
              segment(
                p + s * 1.56,
                r,
                y + 1,
                0.17,
                2.13,
                0.91,
                "#83888d",
                concrete,
              );
          }
          continue;
        }
        if (off === 0) {
          segment(p, r, y + 0.03, pitch, 0.1, 0.82, "#a6a2a0", concrete);
          segment(p, r, y + 0.064, pitch, 0.05, 0.056, "#edc581", glow, -0.36);
          if (row % 4 !== 0) {
            segment(p, r, y + 0.47, 0.043, 0.92, 0.043, steel, metal);
            segment(p, r, y + 0.92, 0.05, 0.05, 0.8, steel, metal);
          }
          continue;
        }
        if (!near || Math.abs(p) > 8.2 || row >= 14) {
          const angle =
            baseAngle + (Math.sign(p) * Math.max(0, Math.abs(p) - span)) / r;
          const edge = Math.max(-span, Math.min(p, span));
          const x = (along ? edge * sign : depth * sign) + Math.sin(angle) * r;
          const z =
            (along ? depth * sign : -edge * sign) +
            Math.cos(angle) * r -
            distance;
          placeFan(x, y, z, angle, side * 100000 + row * 547 + i);
        }
        const col = colours[Math.abs((i * 5 + row * 3 + row * i) % 19) % 4];
        segment(p, r, y + 0.296, 0.52, 0.117, 0.49, col, shell, -0.056);
        segment(p, r, y + 0.566, 0.525, 0.55, 0.104, col, shell, 0.183);
      }
      // Short facets follow the curve without visible slits between concrete slabs.
      const tiles = Math.ceil(length / 1.45);
      for (let j = -tiles; j < tiles; j++) {
        const w = length / tiles,
          p = (j + 0.5) * w;
        if (near && row < 13 && Math.abs(p) < 7.04) continue;
        segment(p, r, y - 0.232, w * 1.078, 0.47, 0.81, "#41424b", concrete);
        if (row === 0) segment(p, r, y - 0.53, w * 1.09, 1, 0.42, dark);
      }
    }
    if (near) v.rear();
    else v.bowl();
    const ring = (r, width, draw) => {
      const len = span + (Math.PI * r) / 4,
        count = Math.ceil(len / width);
      for (let i = -count; i < count; i++)
        draw(((i + 0.5) * len) / count, len / count, i);
    };
    const mid = radius + split * 0.78;
    ring(mid, 3.2, (p, w, i) => {
      segment(p, mid, ringY + 0.96, w * 1.03, 2.64, 0.58, dark);
      segment(
        p,
        mid,
        ringY + 0.85,
        w * 0.96,
        1.28,
        0.093,
        i % 5 === 0 ? "#daa063" : "#344555",
        metal,
        -0.35,
      );
      segment(p, mid, ringY + 1.94, w * 1.04, 0.76, 1.73, dark);
      segment(p, mid, ringY + 2.41, w * 1.04, 0.063, 1.7, steel, metal);
      segment(p, mid, ringY + 0.085, w * 1.04, 0.117, 0.95, trim);
    });
    ring(mid, 8, (p, w) =>
      segment(
        p,
        mid,
        ringY + 1.96,
        w * 1.008,
        0.625,
        0.086,
        "white",
        leds,
        -0.91,
      ),
    );
    const outer = radius + rows * 0.78 + 1.14;
    const inset = football ? 11 : 6.7;
    const roof = outer - inset;
    // Street-level apron, service road, turnstiles and canopy fins.
    const apron = football ? 9 : 6.5;
    ring(outer + apron * 0.5, 2.8, (p, w, i) => {
      const r = outer + apron * 0.5;
      segment(p, r, -1.28, w * 1.24, 0.42, apron + 0.5, "#474c54", concrete);
      segment(
        p,
        r,
        -1.04,
        w * 1.15,
        0.088,
        0.19,
        "#92959a",
        concrete,
        apron * 0.5,
      );
      segment(
        p,
        r,
        -1.38,
        w * 1.48,
        0.38,
        4.4,
        "#222631",
        concrete,
        apron * 0.5 + 2.3,
      );
      segment(
        p,
        r,
        -1.16,
        w * 0.51,
        0.015,
        0.096,
        "#969595",
        undefined,
        apron * 0.5 + 2.3,
      );
      if (i % 4 === 0) {
        segment(p, r, -1.03, 9, 0.01, 9, "white", apronLight, apron * 0.33);
        segment(p, r, 3.746, 0.51, 0.074, 0.38, lampColour, glow, apron * 0.33);
        segment(p, r, 1.31, 0.097, 4.73, 0.096, steel, metal, apron * 0.33);
        segment(p, r, 3.7, 0.69, 0.092, 0.56, dark, metal, apron * 0.33);
        segment(p, r, 3.64, 0.603, 0.042, 0.514, "#ffd599", glow, apron * 0.33);
        segment(
          p,
          r,
          0.44,
          0.73,
          2.45,
          0.052,
          trim,
          undefined,
          apron * 0.33 - 0.12,
        );
      } else {
        segment(
          p,
          r,
          -0.83,
          w * 0.73,
          0.51,
          1.11,
          "#61666b",
          concrete,
          apron * 0.31,
        );
        segment(
          p,
          r,
          -0.32,
          w * 0.66,
          0.63,
          0.91,
          i % 3 ? "#28443d" : "#415c44",
          undefined,
          apron * 0.31,
        );
      }
    });
    ring(outer, 2.3, (p, w, i) => {
      segment(
        p,
        outer,
        topY * 0.52,
        0.135,
        topY + 1.55,
        0.47,
        steel,
        metal,
        0.31,
      );
      segment(
        p,
        outer,
        topY * 0.53,
        0.075,
        topY - 0.76,
        0.11,
        signage,
        glow,
        0.591,
      );
      segment(p, outer, 3.96, w * 1.13, 0.07, 0.1, signage, glow, 3.04);
      segment(p, outer, 1.21, w * 0.93, 4.48, 0.16, "#4c5863", metal, 0.29);
      for (const h of [0, 2.32, 3.47])
        segment(p, outer, h, w * 1.025, 0.084, 0.41, steel, metal, 0.356);
      segment(p, outer, 3.86, w * 1.11, 0.26, 3.1, "#343941", metal, 1.47);
      segment(p, outer, 3.84, w * 1.12, 0.129, 0.15, trim, undefined, 3.08);
      if (i % 4 === 0) {
        segment(p, outer, 2.84, w * 0.92, 0.55, 0.056, "white", ribbon, 0.491);
        for (const h of [-0.14, 0.72])
          segment(p, outer, h, w * 0.87, 0.07, 0.12, steel, metal, 1.14);
      }
    });
    ring(outer, 2.5, (p, w, i) => {
      segment(
        p,
        outer,
        topY + 4.04,
        w * 1.03,
        0.083,
        0.27,
        football ? "#fe9278" : "#52bcff",
        glow,
      );
      if (i % 4 === 0)
        segment(
          p,
          outer,
          topY + 4.055,
          0.065,
          0.053,
          inset,
          football ? "#ff7e57" : "#88caff",
          glow,
          -inset * 0.5,
        );
      segment(p, outer, topY * 0.5, w * 1.02, topY + 1.8, 0.43, dark);
      segment(
        p,
        outer,
        topY + 1.98,
        w * 1.03,
        3.65,
        0.39,
        i % 3 ? "#273342" : "#374351",
        metal,
      );
      segment(
        p,
        outer,
        topY + 3.84,
        w * 1.022,
        0.25,
        inset + 1.05,
        "#343d4e",
        metal,
        -inset * 0.5,
      );
      segment(
        p,
        outer,
        topY + 4.01,
        0.049,
        0.096,
        inset + 0.91,
        steel,
        metal,
        -inset * 0.5,
      );
      segment(
        p,
        outer,
        topY + 3.46,
        0.11,
        0.21,
        inset + 0.55,
        steel,
        metal,
        -inset * 0.5,
      );
    });
    ring(roof, 2.1, (p, w, i) => {
      for (const h of [2.37, 3.57])
        segment(p, roof, topY + h, w * 1.02, 0.11, 0.145, steel, metal);
      segment(
        p,
        roof,
        topY + 2.99,
        Math.hypot(w, 1.2),
        0.078,
        0.083,
        steel,
        metal,
        0,
        (i % 2 ? 1 : -1) * Math.atan2(1.2, w),
      );
      segment(p, roof, topY + 2.12, w * 1.02, 0.081, 0.14, "#d4e5ff", glow);
      segment(
        p,
        roof,
        topY + 3.81,
        w * 1.04,
        0.115,
        0.18,
        football ? "#ff7465" : "#74bcff",
        glow,
      );
      segment(p, roof, topY + 3.98, w * 1.04, 0.044, 0.14, "#fff0d5", glow);
      if (i % 3 !== 0) return;
      segment(p, roof, topY + 1.76, 1.94, 0.58, 0.34, dark);
      for (let j = -3; j <= 3; j++)
        for (const h of [1.63, 1.88])
          segment(
            p + j * 0.259,
            roof,
            topY + h,
            0.214,
            0.201,
            0.073,
            "#fff9de",
            glow,
            -0.21,
          );
    });
    if (!football)
      ring(outer, 7, (p, w) =>
        segment(p, outer, topY + 0.46, w, 0.64, 0.1, "white", ribbon, -0.28),
      );
  }
  v.bowl();
}
