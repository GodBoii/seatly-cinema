import { productionRig } from "./productionRig";
import { auditorium, stadium } from "./venueDetails";
import { surface } from "./finishes";
import * as T from "three";
export function venue(v, t, model) {
  const { box, curve, glow, top, base, canvas, sign, part, cyl, scene } = v;
  const dark = "#171a25",
    steel = "#535768",
    warm = "#ffce8e";
  const cinema = t === 7,
    concert = t === 6,
    football = t === 4;
  const pitch = model.seats[model.cols].z - model.seats[0].z;
  const floorSurface = cinema
    ? v.scan("velour_velvet")
    : concert
      ? surface("stone")
      : v.scan("concrete_floor_02");
  const width = cinema ? 12.6 : 14;
  for (let r = 0; r < model.rows; r++) {
    const { z, y } = model.seats[r * model.cols];
    box(
      0,
      y / 2 - 0.28,
      z,
      width,
      y + 0.55,
      pitch + 0.004,
      cinema ? "#421b29" : "#777880",
      0,
      0,
      0,
      floorSurface,
    );
    for (let x of [0, width / 2 - 0.35, -width / 2 + 0.35]) {
      box(
        x,
        y - 0.155,
        z - pitch * 0.603,
        0.65,
        0.156,
        pitch * 0.22,
        cinema ? "#311524" : "#616269",
        0,
        0,
        0,
        floorSurface,
      );
      for (const j of [0, 1]) {
        box(
          x,
          y - 0.076 * j,
          z - pitch * (0.5 + 0.21 * j),
          0.66,
          0.022,
          0.067,
          cinema ? "#b78753" : "#f1c16e",
          0,
          0,
          0,
          v.metal,
        );
        for (const k of [-1, 1])
          box(
            x + k * 0.237,
            y + 0.011 - 0.076 * j,
            z - pitch * (0.5 + 0.21 * j),
            0.123,
            0.016,
            0.025,
            warm,
            0,
            0,
            0,
            glow,
          );
      }
      if (cinema) {
        for (const k of [-1, 1]) {
          box(
            x + k * 0.295,
            y + 0.002,
            z,
            0.021,
            0.009,
            pitch - 0.036,
            "#a16d49",
            0,
            0,
            0,
            v.metal,
          );
          for (let j = -2; j <= 2; j++)
            box(
              x + k * 0.236,
              y + 0.003,
              z + j * 0.25,
              0.029,
              0.01,
              0.029,
              "#b18059",
              0,
              0.785,
              0,
              v.metal,
            );
        }
      }
      if (!cinema && x !== 0) {
        cyl(x, y + 0.481, z, 0.052, 0.98, 0.052, "#bbc4cf", 0, 0, 0, v.metal);
        cyl(
          x,
          y + 0.95,
          z,
          0.062,
          Math.hypot(pitch, 0.42),
          0.062,
          "#c5ccd2",
          Math.atan2(pitch, 0.42),
          0,
          0,
          v.metal,
        );
        cyl(x, y + 0.04, z, 0.168, 0.053, 0.168, steel, 0, 0, 0, v.metal);
      }
    }
  }
  if (!concert) {
    if (cinema) top();
    const back = model.seats[model.rows * model.cols - 1],
      edge = back.z + pitch * 0.5;
    const rail = cinema ? "#aa7b48" : "#acb8c0";
    for (let i = -6; i <= 6; i++) {
      const x = (i * (width - 0.28)) / 12;
      cyl(x, back.y + 0.55, edge, 0.045, 1.1, 0.045, rail, 0, 0, 0, v.metal);
      cyl(
        x,
        back.y + 0.039,
        edge,
        0.135,
        0.069,
        0.135,
        steel,
        0,
        0,
        0,
        v.metal,
      );
    }
    for (const h of [0.36, 0.7, 1.1])
      cyl(
        0,
        back.y + h,
        edge,
        0.048,
        width,
        0.048,
        rail,
        0,
        0,
        Math.PI / 2,
        v.metal,
      );
    for (const k of [-1, 1]) {
      box(
        k * (width / 2 - 0.15),
        back.y / 2 - 0.28,
        edge + 0.035,
        0.24,
        back.y + 0.55,
        0.14,
        steel,
        0,
        0,
        0,
        v.metal,
      );
    }
    for (let j = 0; j <= back.y; j += 0.48)
      box(0, j - 0.24, edge + 0.018, width, 0.021, 0.031, steel);
    if (cinema) base();
  }
  if (cinema || concert) {
    const Z = cinema ? -11 : -22,
      W = cinema ? 10 : 14;
    box(0, -0.29, Z / 2, cinema ? 13 : 37, 0.5, -Z + 3, dark);
    if (cinema) {
      box(0, 3.6, Z - 0.3, W + 0.55, 6.2, 0.48, "#080815");
      const screen = new T.PlaneGeometry(W, 5.6, 72, 1);
      const pts = screen.attributes.position;
      for (let i = 0; i < pts.count; i++) pts.setZ(i, 0.006 * pts.getX(i) ** 2);
      screen.computeVertexNormals();
      const image = new T.TextureLoader().load(
        "/materials/frames.webp",
        v.refresh,
      );
      image.colorSpace = T.SRGBColorSpace;
      image.anisotropy = 8;
      image.repeat.set(0.992, 0.321);
      image.offset.set(0.004, (2 - model.trip) / 3 + 0.006);
      const projection = new T.MeshBasicMaterial({ map: image });
      projection.color.multiplyScalar(1.33);
      part(screen, 0, 3.6, Z, 1, 1, 1, "white", 0, 0, 0, projection);
      auditorium(v, model.trip);
    } else {
      productionRig(v, model.trip);
      for (const k of [-1, 1]) {
        for (let r = 0; r < 12; r++)
          for (let j = 0; j < 17; j++) {
            const x = k * (2.3 + j * 0.68),
              z = -16.3 + r * 0.92;
            curve(x, 0.64, z, 0.54, 0.59, 0.132, "#381e47");
            box(x, 0.36, z - 0.17, 0.51, 0.092, 0.39, "#261532");
            for (const side of [-1, 1]) {
              box(
                x + side * 0.205,
                0.166,
                z - 0.152,
                0.028,
                0.367,
                0.035,
                "#718092",
                -0.38,
                0,
                0,
                v.metal,
              );
              box(
                x + side * 0.205,
                0.166,
                z - 0.151,
                0.028,
                0.367,
                0.035,
                "#718092",
                0.38,
                0,
                0,
                v.metal,
              );
            }
          }
        const lamp = new T.PointLight(k > 0 ? 0x612bff : 0xff167c, 108, 24);
        lamp.position.set(k * 5, 4, -16);
        scene.add(lamp);
      }
    }
    if (cinema) return;
  }
  v.bowl();
  const distance = football ? 43 : concert ? 16 : 17;
  const a = football ? 58 : concert ? 22 : 20,
    b = football ? 38 : concert ? 13 : 12;
  if (!concert)
    stadium(v, football, distance, a, b, model.section, floorSurface);
  box(
    0,
    -1.5,
    -distance,
    2 * a + 32,
    1,
    2 * b + 32,
    football ? "#245832" : "#102751",
    0,
    0,
    0,
    floorSurface,
  );
  if (!football && !concert) {
    top();
    box(0, 9.2, -distance, 4.8, 2.5, 4.8, "#080b16");
    for (const dy of [-1, 1]) {
      box(
        0,
        9.2 + dy * 1.26,
        -distance,
        4.96,
        0.062,
        4.96,
        "#7bbefc",
        0,
        0,
        0,
        glow,
      );
      box(
        0,
        9.2 + dy * 1.37,
        -distance,
        5.04,
        0.136,
        5.04,
        "#253040",
        0,
        0,
        0,
        v.metal,
      );
    }
    for (const k of [-1, 1]) {
      for (const sign of [-1, 1]) {
        cyl(
          k * 2.11,
          13.3,
          -distance + sign * 2.11,
          0.043,
          5.56,
          0.043,
          "#91949b",
          0,
          0,
          0,
          v.metal,
        );
      }
    }
    const score = canvas(640, 240, (c, w, h) => {
      c.fillStyle = "#131e3b";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "white";
      c.font = "bold 46px Arial";
      c.textAlign = "center";
      c.fillText("HOME        00:00        AWAY", 320, 68);
      c.font = "bold 116px Arial";
      c.fillStyle = "#ffab41";
      c.fillText("00      00", 320, 194);
    });
    for (const k of [-1, 1]) {
      box(
        0,
        9.2,
        -distance + k * 2.43,
        4.76,
        2.35,
        0.06,
        "white",
        0,
        k < 0 ? Math.PI : 0,
        0,
        score,
      );
      box(
        k * 2.43,
        9.2,
        -distance,
        4.76,
        2.35,
        0.06,
        "white",
        0,
        (k * Math.PI) / 2,
        0,
        score,
      );
      cyl(k * 1.25, 13.5, -distance, 0.12, 7, 0.12, steel);
    }
    v.bowl();
  }
  if (!concert) {
    const w = football ? 105 : 28,
      h = football ? 68 : 15;
    const floor = canvas(2048, 1200, (ctx, W, H) => {
      ctx.scale(W / w, H / h);
      ctx.fillStyle = football ? "#558839" : "#dcb481";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < (football ? 14 : 92); i++) {
        ctx.fillStyle = i % 2 ? "#ffffff19" : "#1500000a";
        ctx.fillRect(
          (w * i) / (football ? 14 : 92),
          0,
          w / (football ? 14 : 92),
          h,
        );
      }
      let seed = 813;
      const random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < 28000; i++) {
        ctx.fillStyle = random() > 0.5 ? "#ffffff18" : "#00000014";
        ctx.fillRect(
          random() * w,
          random() * h,
          football ? 0.17 : 0.16,
          football ? 0.13 : 0.009,
        );
      }
      if (!football) {
        for (let i = 0; i < 92; i++)
          for (let j = 0; j < 13; j++) {
            ctx.fillStyle = (i + j) % 3 ? "#69371319" : "#ffeba62b";
            ctx.fillRect(
              (i * w) / 92,
              (j + (i % 3) * 0.3) * 1.32,
              w / 92 - 0.008,
              1.303,
            );
          }
      }
      ctx.lineWidth = football ? 0.19 : 0.08;
      ctx.strokeStyle = "#fff";
      ctx.strokeRect(0.1, 0.1, w - 0.2, h - 0.2);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      function ring(x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ring(w / 2, h / 2, football ? 9.15 : 1.8);
      if (!football) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.beginPath();
        ctx.arc(0, 0, 1.74, 0, Math.PI * 2);
        ctx.fillStyle = "#152a50";
        ctx.fill();
        ctx.fillStyle = "#f5dfae";
        ctx.beginPath();
        ctx.moveTo(-1.41, -0.79);
        ctx.lineTo(1.23, -0.79);
        ctx.lineTo(0.86, -0.27);
        ctx.lineTo(-0.16, -0.27);
        ctx.lineTo(-0.02, 0.02);
        ctx.lineTo(0.68, 0.02);
        ctx.lineTo(0.34, 0.47);
        ctx.lineTo(0.03, 0.47);
        ctx.lineTo(-0.36, 1.19);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      for (let k of [-1, 1]) {
        const x = k === 1 ? 0 : w;
        if (football) {
          ctx.strokeRect(x, h / 2 - 20, k * 16.5, 40);
          ctx.strokeRect(x, h / 2 - 9, k * 5.5, 18);
          ring(x + k * 11, h / 2, 0.19);
          const angle = k > 0 ? 0 : Math.PI;
          ctx.beginPath();
          ctx.arc(x + k * 11, h / 2, 9.15, angle - 0.924, angle + 0.924);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#153878";
          ctx.fillRect(x, 5.05, k * 5.8, 4.9);
          ctx.strokeRect(x, 5.05, k * 5.8, 4.9);
          ring(x + k * 5.8, 7.5, 1.8);
          const corner = 6.6,
            r = 6.75,
            angle = Math.asin(corner / r);
          const hoop = x + k * 1.575,
            heading = k > 0 ? 0 : Math.PI;
          ctx.beginPath();
          ctx.moveTo(x, 7.5 - k * corner);
          ctx.arc(hoop, 7.5, r, heading - angle, heading + angle);
          ctx.lineTo(x, 7.5 + k * corner);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(hoop, 7.5, 1.3, heading - Math.PI / 2, heading + Math.PI / 2);
          ctx.stroke();
          for (const sign of [-1, 1])
            for (const pos of [1.75, 2.65, 3.55, 4.45])
              ctx.fillRect(x + k * pos, 7.5 + sign * 2.45, 0.057, sign * 0.2);
        }
      }
    });
    const finish = v.scan(football ? "grass_ground" : "teak_veneer");
    if (!football) finish.roughness = 0.29;
    finish.map = floor.map;
    floor.dispose();
    box(0, -0.87, -distance, w, 0.08, h, "white", 0, 0, 0, finish);
    const backboard =
      !football &&
      new T.MeshStandardMaterial({
        transparent: true,
        opacity: 0.31,
        roughness: 0.15,
        depthWrite: false,
      });
    for (let k of [-1, 1]) {
      const X = (k * w) / 2;
      if (football) {
        for (let j of [-1, 1])
          box(X, 0.4, -distance + j * 3.66, 0.15, 2.45, 0.15, "white");
        box(X, 1.64, -distance, 0.16, 0.15, 7.5, "white");
        for (let i = 0; i <= 40; i++)
          box(
            X + k * 1.3,
            0.41,
            -distance - 3.65 + i * 0.1825,
            0.012,
            2.4,
            0.012,
            "white",
          );
        for (let i = 0; i <= 16; i++)
          box(
            X + k * 1.3,
            -0.8 + i * 0.15,
            -distance,
            0.012,
            0.012,
            7.3,
            "white",
          );
      } else {
        box(X + k * 0.6, 0.9, -distance, 0.43, 3.5, 0.44, "#143859");
        box(X - k * 0.3, 2.65, -distance, 2, 0.22, 0.25, steel);
        box(
          X - k * 1.25,
          2.74,
          -distance,
          0.08,
          1.05,
          1.82,
          "#bddbee",
          0,
          0,
          0,
          backboard,
        );
        part(
          new T.TorusGeometry(0.25, 0.028, 8, 28),
          X - k * 1.52,
          2.24,
          -distance,
          1,
          1,
          1,
          "#ff480d",
          1.57,
        );
      }
    }
  }
  if (!concert) {
    if (!football) {
      top();
      box(0, 17, -distance, 78, 0.5, 77, dark);
    }
    base();
    return;
  }
  for (let side = 1; side < 4; side++) {
    const near = side === [1, 3, 0, 2][model.section];
    if (near) v.rear();
    else v.bowl();
    const along = side < 2,
      k = side % 2 ? 1 : -1,
      span = along ? a : b;
    for (let row = 0; row < 15; row++) {
      const dist = (along ? b : a) + row * 0.75,
        y = row * 0.46;
      const block = (p, dy, W, H, D, material, color, setback = 0) => {
        if (near && row < 14 && Math.abs(p) < 7.05 + W / 2) {
          const clipped = Math.abs(p) + W / 2 - 7.05;
          if (clipped <= 0) return;
          p = Math.sign(p) * (7.05 + clipped / 2);
          W = clipped;
        }
        const offset = dist + setback;
        const x = along ? p : k * offset,
          z = -distance + (along ? k * offset : p);
        box(
          x,
          y + dy,
          z,
          along ? W : D,
          H,
          along ? D : W,
          color,
          0,
          0,
          0,
          material,
        );
      };
      const n = Math.floor((span + row * 0.75) / 0.65);
      for (let j = -n; j <= n; j++) {
        if (j % 16 === 0) {
          block(j * 0.65, 0.013, 0.62, 0.03, 0.72, floorSurface, "#aaabae");
          block(j * 0.65, 0.032, 0.62, 0.012, 0.054, glow, "#f3cf89");
          continue;
        }
        block(j * 0.65, 0.46, 0.55, 0.63, 0.4, undefined, "#33264c");
      }
      for (let j = -n; j < n; j += 16) {
        const cells = Math.min(n - j, 16),
          mid = (j + cells / 2) * 0.65;
        block(mid, -0.21, cells * 0.65, 0.49, 0.78, undefined, dark);
        if (row === 0 || row === 10)
          block(mid, 0.28, cells * 0.65, 0.93, 0.86, sign, "white");
      }
    }
    const height = 11,
      reach = (along ? b : a) + 10;
    for (let j = -span - 10; j <= span + 10; j += 2) {
      const x = along ? j : k * reach,
        z = -distance + (along ? k * reach : j);
      box(x, height, z, along ? 2 : 6, 0.42, along ? 6 : 2, "#242c39");
      box(
        x,
        height + 0.24,
        z,
        along ? 0.049 : 6,
        0.092,
        along ? 6 : 0.049,
        steel,
      );
      box(
        x,
        height + 0.29,
        z,
        along ? 2 : 0.12,
        0.03,
        along ? 0.12 : 2,
        "#65728a",
      );
      box(x, height - 1, z, along ? 2 : 0.24, 0.26, along ? 0.24 : 2, steel);
      box(x, height - 0.53, z, 0.11, 1.11, 0.11, steel);
      box(x, height - 2.5, z, 0.16, 4.88, 0.16, steel);
      box(
        x,
        height - 0.36,
        z,
        along ? 1.8 : 0.21,
        0.31,
        along ? 0.21 : 1.8,
        "#f5a2ff",
        0,
        0,
        0,
        glow,
      );
    }
  }
  base();
  if (!football) {
    top();
    box(0, 17, -distance, 78, 0.5, 77, dark);
    base();
  }
}
