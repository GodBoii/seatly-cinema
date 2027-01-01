import { stands } from "./stands";
import { courtLights, theatreLights } from "./venueLighting";
import * as T from "three";
import { surface } from "./finishes";

export function auditorium(v, film) {
  const { box, curve, cyl, top, base, canvas, glow, metal, scene } = v;
  const brass = "#ca995c",
    black = "#100e17",
    velvet = v.scan("velour_velvet");
  const exit = canvas(256, 92, (c) => {
    c.fillStyle = "#077855";
    c.fillRect(0, 0, 256, 92);
    c.fillStyle = "#dcfff0";
    c.font = "bold 64px Arial";
    c.fillText("EXIT →", 20, 69);
  });
  const spill = [0x7abaff, 0xb6d6ff, 0xff834c][film];
  theatreLights(v, spill);
  const speaker = surface("floor");
  const oak = v.scan("teak_veneer", true);
  const perforation = canvas(256, 256, (c) => {
    c.fillStyle = "#66636a";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#13111a";
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        c.beginPath();
        c.arc(x * 8 + 2 + (y % 2) * 4, y * 8 + 4, 2.6, 0, Math.PI * 2);
        c.fill();
      }
  });
  speaker.map = perforation.map;
  speaker.map.wrapS = speaker.map.wrapT = T.RepeatWrapping;
  speaker.map.repeat.set(3, 4);
  perforation.dispose();
  // Three-sided proscenium, fluted timber wings and an illuminated stage lip.
  for (const k of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const edge = 5.04 + j * 0.068;
      box(
        k * edge,
        3.62,
        -10.913 - j * 0.023,
        0.061,
        5.84 + j * 0.15,
        0.118,
        j === 1 ? brass : "#16141b",
        0,
        0,
        0,
        j === 1 ? metal : velvet,
      );
      box(
        0,
        3.6 + k * (2.85 + j * 0.066),
        -10.92 - j * 0.02,
        10.35 + j * 0.13,
        0.058,
        0.121,
        j === 1 ? brass : "#17151a",
        0,
        0,
        0,
        j === 1 ? metal : velvet,
      );
    }
    for (let j = 0; j < 9; j++) {
      box(
        k * (5.375 + j * 0.095),
        3.82,
        -10.41 + j * 0.114,
        0.078,
        7.54,
        0.109,
        j % 3 ? "#74422e" : "#a36b43",
        0,
        -k * 0.49,
        0,
        oak,
      );
    }
    for (let j = 0; j < 7; j++) {
      const z = -3.8 + j * 1.42;
      box(
        k * 6.115,
        1.78 + j * 0.29,
        z,
        0.115,
        0.064,
        1.406,
        brass,
        0,
        0,
        0,
        metal,
      );
      for (let n = 0; n < 8; n++)
        box(
          k * 6.164,
          0.87 + j * 0.29,
          z - 0.619 + n * 0.177,
          0.111,
          1.76,
          0.151,
          "#683e31",
          0,
          0,
          0,
          oak,
        );
    }
  }
  for (let j = 0; j < 3; j++) {
    box(
      0,
      0.118 + j * 0.114,
      -9.425 - j * 0.29,
      10.43,
      0.046,
      0.037,
      "#764531",
      0,
      0,
      0,
      oak,
    );
    box(
      0,
      0.097 + j * 0.114,
      -9.402 - j * 0.29,
      10.28,
      0.012,
      0.009,
      "#ffad47",
      0,
      0,
      0,
      glow,
    );
  }
  for (let i = 0; i < 15; i++)
    box(
      0,
      6.72 + i * 0.077,
      -10.83,
      10.78,
      0.054,
      0.104,
      i % 3 ? "#492d26" : "#744631",
      0,
      0,
      0,
      oak,
    );

  for (const k of [-1, 1]) {
    for (let i = 0; i < 46; i++) {
      const x = k * (5.08 + i * 0.032);
      cyl(
        x,
        3.68,
        -10.76 + 0.083 * Math.sin(i * 0.54),
        0.154,
        7.6,
        0.154,
        "#73152a",
        0,
        0,
        0,
        velvet,
      );
    }
    for (let i = 0; i < 9; i++) {
      const z = i * 1.98 - 10;
      box(k * 6.54, 3.6, z, 0.46, 8.7, 1.975, black);
      for (let j = 0; j < 3; j++) {
        box(
          k * 6.26,
          4,
          z - 0.61 + j * 0.61,
          0.13,
          7.9,
          0.593,
          j === 1 ? "#42363d" : "#292530",
          0,
          0,
          0,
          velvet,
        );
      }
      for (const dx of [-1, 1])
        box(
          k * 6.17,
          4,
          z + dx * 0.92,
          0.077,
          7.91,
          0.022,
          brass,
          0,
          0,
          0,
          metal,
        );
      if (i === 1) {
        box(k * 6.14, 1.16, z, 0.14, 2.34, 1.45, black);
        box(k * 6.05, 1.08, z, 0.05, 0.046, 1.25, brass, 0, 0, 0, metal);
        box(k * 6.02, 2.58, z, 0.016, 0.235, 0.68, "white", 0, 0, 0, exit);
      }
      if (i % 2 === 0) {
        curve(k * 6.08, 5.56, z, 0.434, 0.83, 0.59, black, 0, 0, -k * 0.19);
        box(
          k * 5.859,
          5.512,
          z,
          0.02,
          0.745,
          0.533,
          "#282631",
          0,
          0,
          -k * 0.19,
          speaker,
        );
      } else {
        box(k * 6.135, 4.12, z, 0.129, 1.06, 0.29, brass, 0, 0, 0, metal);
        for (const d of [-1, 1])
          cyl(
            k * 6.034,
            4.12,
            z + d * 0.082,
            0.056,
            0.877,
            0.056,
            "#ffcb84",
            0,
            0,
            0,
            glow,
          );
        for (const dy of [-0.529, 0.529])
          box(
            k * 6.024,
            4.12 + dy,
            z,
            0.23,
            0.089,
            0.356,
            "#97633d",
            0,
            0,
            0,
            metal,
          );
        const light = new T.PointLight(0xffa253, 8.6, 4.8);
        light.position.set(k * 5.84, 4.12, z);
        scene.add(light);
      }
    }
    for (let i = 0; i < 3; i++) {
      box(k * (5.98 - i * 0.16), 7.5 + i * 0.16, -2, 0.38, 0.24, 18, black);
      box(
        k * (5.8 - i * 0.16),
        7.41 + i * 0.16,
        -2,
        0.033,
        0.037,
        18,
        "#ffa94e",
        0,
        0,
        0,
        glow,
      );
    }
  }
  box(0, 3.7, -11.47, 14, 8.6, 0.32, black);
  for (let j = 0; j < 3; j++)
    box(0, 0.08 + j * 0.114, -10.1 - j * 0.29, 10.55, 0.151, 1.32, black);
  const wash = new T.PointLight(spill, 34, 14);
  wash.position.set(0, 3, -9.3);
  scene.add(wash);
  top();
  box(0, 4, 7.39, 13, 9, 0.37, black);
  box(0, 5.65, 7.17, 3, 0.69, 0.21, "#2a2b35");
  cyl(0, 5.65, 7.04, 0.2, 0.16, 0.2, "#edf6ff", 1.57, 0, 0, glow);
  box(0, 8.2, 0, 14, 0.38, 25, black);
  for (let bay = 0; bay < 4; bay++) {
    const w = 9.65 - bay * 1.03,
      d = 15.2 - bay * 1.17;
    for (const k of [-1, 1]) {
      box(
        k * w * 0.5,
        7.729 + bay * 0.035,
        -1.41,
        0.129,
        0.183,
        d,
        "#473835",
        0,
        0,
        0,
        oak,
      );
      box(
        k * (w * 0.5 - 0.07),
        7.75 + bay * 0.035,
        -1.41,
        0.014,
        0.035,
        d,
        bay % 2 ? brass : "#fcad56",
        0,
        0,
        0,
        bay % 2 ? metal : glow,
      );
      box(
        0,
        7.729 + bay * 0.035,
        -1.41 + k * d * 0.5,
        w,
        0.183,
        0.131,
        "#573a2e",
        0,
        0,
        0,
        oak,
      );
    }
  }
  for (let j = -5; j <= 3; j++) {
    box(0, 7.94, 2 * j, 12.4, 0.16, 1.94, "#24212c", 0, 0, 0, velvet);
    for (const k of [-1, 1]) {
      box(k * 3.64, 7.84, j * 2, 0.69, 0.12, 0.67, "#0f0f14", 0, 0, 0, speaker);
      cyl(
        k * 4.54,
        7.819,
        j * 2,
        0.092,
        0.095,
        0.092,
        "#ffe9b4",
        0,
        0,
        0,
        glow,
      );
    }
  }
  base();
}

export function stadium(v, football, distance, a, b, section, concrete) {
  const { box, cyl, metal, canvas, glow, part } = v;

  const steel = "#acb5bf",
    dark = "#1d2531";
  const ribbon = canvas(1024, 96, (c) => {
    c.fillStyle = football ? "#74142c" : "#123773";
    c.fillRect(0, 0, 1024, 96);
    c.fillStyle = "white";
    c.font = "bold 49px Arial";
    c.textAlign = "center";
    c.fillText(
      football
        ? "C R E S C E N T    /    F O O T B A L L"
        : "H A R B O U R    /    A R E N A",
      512,
      66,
    );
  });
  stands(v, football, distance, a, b, section, concrete, ribbon);
  if (!football) {
    courtLights(v.bowlGroup, distance);
    v.top();
    for (let j = -6; j <= 6; j++) {
      for (const dy of [0, 1.1])
        box(
          0,
          15.65 + dy,
          -distance + j * 3.6,
          62,
          0.117,
          0.145,
          steel,
          0,
          0,
          0,
          metal,
        );
      for (let i = -14; i <= 14; i++)
        box(
          i * 2,
          16.2,
          -distance + j * 3.6,
          2.32,
          0.092,
          0.107,
          steel,
          0,
          0,
          i % 2 ? 0.51 : -0.51,
          metal,
        );
    }
    for (const k of [-1, 1]) {
      box(0, 13.2, -distance + k * 6, 34, 0.16, 0.18, steel, 0, 0, 0, metal);
      for (let i = -7; i <= 7; i++) {
        cyl(
          i * 2,
          14.47,
          -distance + k * 6,
          0.037,
          2.75,
          0.037,
          steel,
          0,
          0,
          0,
          metal,
        );
        cyl(i * 2, 13, -distance + k * 6, 0.46, 0.43, 0.46, dark);
        cyl(
          i * 2,
          12.77,
          -distance + k * 6,
          0.4,
          0.044,
          0.4,
          "#fff7df",
          0,
          0,
          0,
          glow,
        );
      }
    }
    v.bowl();
  }
  if (football) {
    const score = canvas(1024, 352, (c) => {
      c.fillStyle = "#101d38";
      c.fillRect(0, 0, 1024, 352);
      c.textAlign = "center";
      c.fillStyle = "#ffd69b";
      c.font = "bold 48px Arial";
      c.fillText("C R E S C E N T    •    00:00", 512, 77);
      c.fillStyle = "white";
      c.font = "bold 100px Arial";
      c.fillText("HOME   0 – 0   AWAY", 512, 235);
    });
    for (const k of [-1, 1]) {
      if ((k === 1 && section === 0) || (k === -1 && section === 2)) v.rear();
      else v.bowl();
      box(0, 16.6, -distance + k * 53, 18, 6.7, 0.57, dark);
      box(
        0,
        16.6,
        -distance + k * 52.68,
        17.4,
        6,
        0.045,
        "white",
        0,
        k > 0 ? Math.PI : 0,
        0,
        score,
      );
      for (const j of [-1, 1]) {
        const x = j * 61,
          z = -distance + k * 39;
        cyl(x, 16, z, 0.51, 20, 0.51, steel, 0, 0, 0, metal);
        const aim = j * k * 0.72;
        box(x, 25, z, 8, 4, 0.48, dark, 0, aim);
        for (const h of [-2.14, 2.14])
          box(x, 25 + h, z, 8.27, 0.13, 0.68, steel, 0, aim, 0, metal);
        for (const sign of [-1, 1]) {
          cyl(x + sign * 0.58, 16, z, 0.079, 19, 0.079, steel, 0, 0, 0, metal);
          for (let n = 0; n < 8; n++)
            box(
              x + sign * 0.34,
              10.2 + n * 1.6,
              z,
              0.064,
              1.77,
              0.065,
              steel,
              0,
              0,
              n % 2 ? 0.398 : -0.398,
              metal,
            );
        }
        for (let r = -2; r <= 2; r++)
          for (let i = -5; i <= 5; i++) {
            box(
              x + i * 0.53 - j * 0.36,
              25 + r * 0.74,
              z - i * 0.465 * j * k - k * 0.45,
              0.52,
              0.54,
              0.17,
              new T.Color("#fffce5").multiplyScalar(5),
              0,
              aim,
              0,
              glow,
            );
          }
      }
    }
  }
  v.bowl();
  // Low perimeter boards and technical areas leave the first row clear.
  for (const k of [-1, 1]) {
    const edge = football ? 36 : 9;
    for (let i = -5; i <= 5; i++) {
      const x = (football ? 9.6 : 2.7) * i;
      const z = -distance + k * edge;
      box(x, -0.436, z, football ? 9.55 : 2.66, 0.79, 0.14, dark);
      for (const h of [-0.1, -0.69])
        box(
          x,
          h,
          z + k * 0.079,
          football ? 9.55 : 2.66,
          0.036,
          0.022,
          steel,
          0,
          0,
          0,
          metal,
        );
      for (let j = -1; j <= 1; j++)
        box(
          x + j * (football ? 3.1 : 0.8),
          -0.51,
          z + k * 0.194,
          0.061,
          0.86,
          0.062,
          steel,
          -k * 0.31,
          0,
          0,
          metal,
        );
      box(
        x,
        -0.436,
        z - k * 0.081,
        football ? 9.48 : 2.61,
        0.709,
        0.018,
        "white",
        0,
        k > 0 ? Math.PI : 0,
        0,
        ribbon,
      );
    }
    for (let i = -3; i <= 3; i++) {
      const x = k * (football ? 55 : 16.3),
        z = -distance + i * (football ? 9 : 2.5);
      box(x, -0.419, z, 0.17, 0.82, football ? 8.94 : 2.43, dark);
      box(
        x - k * 0.093,
        -0.419,
        z,
        0.021,
        0.721,
        football ? 8.88 : 2.39,
        "white",
        0,
        0,
        0,
        ribbon,
      );
    }
  }
  const net =
    !football && new T.CylinderGeometry(0.22, 0.127, 0.43, 16, 6, true);
  const mesh = !football && new T.MeshBasicMaterial({ wireframe: true });
  for (const k of [-1, 1]) {
    if (!football) {
      for (const j of [-1, 1]) {
        box(k * 12.75, 2.74, -distance + j * 0.91, 0.071, 1.1, 0.036, "white");
        box(k * 12.75, 2.74 + j * 0.53, -distance, 0.071, 0.036, 1.82, "white");
      }
      part(net, k * 12.48, 2.019, -distance, 1, 1, 1, "white", 0, 0, 0, mesh);
      for (const j of [-1, 1]) {
        box(
          k * 12.69,
          2.64,
          -distance + j * 0.394,
          0.028,
          0.66,
          0.043,
          "#cc3827",
        );
        box(
          k * 12.69,
          2.64 + j * 0.31,
          -distance,
          0.028,
          0.044,
          0.82,
          "#cc3827",
        );
      }
    } else {
      for (const side of [-1, 1]) {
        const x = k * 52.52,
          z = -distance + side * 34;
        cyl(x, -0.004, z, 0.048, 1.67, 0.048, "white");
        box(x + 0.18, 0.67, z, 0.41, 0.27, 0.017, "#ffba29");
        for (let r = 0; r <= 16; r++)
          box(
            x + k * 0.65,
            -0.8 + r * 0.15,
            -distance + side * 3.65,
            1.3,
            0.012,
            0.012,
            "white",
          );
      }
    }
  }
}
