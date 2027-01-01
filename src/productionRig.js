import * as T from "three";
import { trips } from "./data";
import { surface } from "./finishes";

// One indexed grid per beam colour. The axial gradient keeps the bright
// lamp end visible while the far end dissolves into the stage haze.
function shaft(colour, time) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { light: { value: new T.Color(colour) }, time },
    vertexShader: `varying vec2 beam;
   uniform float time;
   varying float edge;
   void main(){
      beam=uv;
      vec4 p=instanceMatrix*vec4(position,1.);
      // Sweep around the fixed fixture, with a wider arc at the far end.
      p.x+=sin(time*.67+instanceMatrix[3].x*.26)*(1.-uv.y)*2.6;
      vec3 eye=(modelViewMatrix*p).xyz;
      edge=abs(dot(normalize(normalMatrix*mat3(instanceMatrix)*vec3(normal.x,0.,normal.z)),normalize(-eye)));
      gl_Position=projectionMatrix*vec4(eye,1.);
   }`,
    fragmentShader: `varying vec2 beam;varying float edge;uniform vec3 light;
   void main(){
     float fade=beam.y*beam.y*smoothstep(.04,.82,edge);
     gl_FragColor=vec4(light,fade*.29);
     #include <colorspace_fragment>
   }`,
  });
}

export function productionRig(v, trip) {
  const { box, cyl, curve, part, metal, glow, canvas, scene } = v;
  const steel = "#8c939f",
    dark = "#11121c";
  const colours = ["#ff415e", "#26bcff", "#ff9926"];
  const tint = colours[trip];
  const accent = new T.Color(tint).multiplyScalar(3.6);
  const cold = new T.Color("#c6e6ff").multiplyScalar(4);
  const led = canvas(2048, 768, (c, w, h) => {
    c.fillStyle = "#090b1f";
    c.fillRect(0, 0, w, h);
    const gradient = c.createLinearGradient(0, 0, w, h);
    for (const [i, col] of [
      tint,
      "#6555fe",
      "#ffe6bd",
      tint,
      "#4819af",
    ].entries())
      gradient.addColorStop(i / 4, col);
    c.strokeStyle = gradient;
    c.lineWidth = 2;
    for (let n = 0; n < 128; n++) {
      c.beginPath();
      for (let i = 0; i <= w; i += 8)
        c.lineTo(
          i,
          h * 0.54 +
            Math.cos(i * 0.004 + n * 0.027) * 185 +
            Math.sin(i * 0.01 + n * 0.013) * 55 +
            (n - 64) * 3.6,
        );
      c.stroke();
    }
    c.fillStyle = "#080d2490";
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "900 italic 167px Arial";
    c.fillText(trips[6][trip].toUpperCase(), w / 2, 447, 1810);
    c.font = "bold 30px Arial";
    c.fillText("P U L S E     /     L I V E", w / 2, 533);
    for (let i = 0; i < h; i += 6) {
      c.fillStyle = "rgba(0,0,0,.26)";
      c.fillRect(0, i, w, 1);
    }
  });
  const towers = canvas(256, 1024, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, tint);
    grad.addColorStop(0.45, "#4615b3");
    grad.addColorStop(1, "#080826");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 27; j++) {
      c.strokeStyle = j % 3 ? "#ffefdb77" : "#ffffff";
      c.lineWidth = j % 3 ? 3 : 7;
      c.beginPath();
      c.arc(w / 2, h * 0.55, 38 + j * 21, 0, Math.PI * 2);
      c.stroke();
    }
  });
  box(0, 6, -24, 39, 15, 0.41, dark);
  box(0, 4.02, -22.14, 14.58, 6.17, 0.44, "#080811");
  box(0, 4.02, -21.891, 14, 5.65, 0.041, "white", 0, 0, 0, led);
  box(0, 0.18, -20, 22, 0.8, 6, dark);
  box(0, 0.18, -15, 2.9, 0.8, 7, dark);
  const truss = (x, y, z, w) => {
    for (const dy of [-0.24, 0.24])
      for (const dz of [-0.24, 0.24])
        cyl(
          x,
          y + dy,
          z + dz,
          0.065,
          w,
          0.065,
          steel,
          0,
          0,
          Math.PI / 2,
          metal,
        );
    for (let j = 0; j < w; j++) {
      for (const k of [-1, 1])
        box(
          x - w / 2 + j + 0.5,
          y,
          z + k * 0.24,
          1.12,
          0.038,
          0.04,
          steel,
          0,
          0,
          j % 2 ? 0.45 : -0.45,
          metal,
        );
    }
  };
  truss(0, 8.21, -21.5, 26);
  truss(0, 9.3, -17.8, 26);
  const beam = new T.CylinderGeometry(0.085, 1.4, 1, 24, 1, true);
  const time = { value: 0 };
  v.bowlGroup.userData.beamTime = time;
  const lamps = [shaft(tint, time), shaft("#69baff", time)];
  const grille = surface("floor");
  const ring = new T.TorusGeometry(0.16, 0.012, 6, 28);
  const floor = surface("floor");
  for (let j = 0; j < 10; j++) {
    box(
      0,
      0.592,
      -16.68 + j * 0.522,
      2.82,
      0.014,
      0.512,
      "#363243",
      0,
      0,
      0,
      floor,
    );
    for (const k of [-1, 1])
      for (const dx of [1.02, 1.34])
        cyl(
          k * dx,
          0.601,
          -16.52 + j * 0.522,
          0.032,
          0.016,
          0.032,
          "#acadb3",
          0,
          0,
          0,
          metal,
        );
  }
  for (let i = -6; i <= 6; i++) {
    box(
      i * 1.62,
      0.208,
      -16.972,
      1.59,
      0.73,
      0.062,
      "#171424",
      0,
      0,
      0,
      grille,
    );
    for (const dx of [-0.72, 0.72])
      box(
        i * 1.62 + dx,
        0.208,
        -16.933,
        0.037,
        0.73,
        0.021,
        steel,
        0,
        0,
        0,
        metal,
      );
  }
  const flare = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of [
      [0, 1],
      [0.13, 0.61],
      [0.43, 0.088],
      [1, 0],
    ])
      g.addColorStop(p, "rgba(255,255,255," + a + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  flare.transparent = true;
  flare.depthWrite = false;
  flare.blending = T.AdditiveBlending;
  const plane = new T.PlaneGeometry();
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = k * (8.12 + i * 1.37);
      box(
        x,
        4.23,
        -21.2 + i * 0.44,
        1.22,
        6.92 - i * 0.78,
        0.18,
        "white",
        0,
        -k * 0.17,
        0,
        towers,
      );
      box(
        x,
        4.23,
        -21.35 + i * 0.44,
        1.32,
        7.07 - i * 0.78,
        0.18,
        dark,
        0,
        -k * 0.17,
      );
    }
    for (const x of [7.45, 12.42]) {
      for (const dx of [-0.24, 0.24])
        cyl(k * x + dx, 4.22, -21.3, 0.068, 8.4, 0.068, steel, 0, 0, 0, metal);
      for (let j = 0; j < 15; j++)
        box(
          k * x,
          0.36 + j * 0.53,
          -21.3,
          0.72,
          0.041,
          0.05,
          steel,
          0,
          0,
          j % 2 ? 0.83 : -0.83,
          metal,
        );
    }
    for (let j = 0; j < 8; j++) {
      const x = k * 11.74,
        y = 7.73 - j * 0.596,
        z = -18.12 - 0.018 * j * j;
      curve(x, y, z, 1.34, 0.583, 0.98, dark, 0.032 * j);
      box(
        x,
        y,
        z + 0.493,
        1.25,
        0.51,
        0.04,
        "#303140",
        0.032 * j,
        0,
        0,
        grille,
      );
      for (const dx of [-0.41, 0.41])
        part(ring, x + dx, y, z + 0.522, 1, 1, 1, "#0a0a11");
    }
    for (let i = 0; i < 10; i++) {
      const x = k * (0.68 + i * 1.24),
        y = i % 2 ? 7.58 : 8.65,
        z = i % 2 ? -21.5 : -17.8;
      const pitch = 0.53 + 0.24 * Math.cos(i * 1.53),
        roll = k * (i * 0.115 - 0.53),
        length = 10.2;
      // Rotate a downward cone around its source and aim across the audience.
      const rotation = new T.Euler(-pitch, 0, roll);
      const centre = new T.Vector3(0, -length / 2, 0).applyEuler(rotation);
      const colour = i % 2 ? accent : cold;
      part(
        beam,
        x + centre.x,
        y + centre.y,
        z + centre.z,
        1,
        length,
        1,
        "white",
        -pitch,
        0,
        roll,
        lamps[i % 2 ? 0 : 1],
      );
      cyl(x, y, z, 0.43, 0.52, 0.43, "#202029", -pitch, 0, roll, metal);
      cyl(x, y - 0.15, z + 0.196, 0.28, 0.041, 0.28, colour, 1.57, 0, 0, glow);
      part(plane, x, y - 0.15, z + 0.31, 1.55, 1.55, 1, colour, 0, 0, 0, flare);
      box(x, y + 0.396, z, 0.08, 0.41, 0.082, steel, 0, 0, 0, metal);
    }
    for (let n = 0; n < 6; n++) {
      const x = k * (2.05 + n * 1.56);
      box(x, 0.84, -17.58, 1.06, 0.49, 0.67, dark, -0.27);
      box(x, 0.92, -17.26, 0.978, 0.425, 0.036, "#393948", -0.27, 0, 0, grille);
      part(plane, x, 0.67, -17, 1.48, 1.38, 1, accent, 0, 0, 0, flare);
    }
    const wash = new T.SpotLight(
      k > 0 ? tint : "#6b67ff",
      540,
      29,
      0.61,
      0.85,
      1.8,
    );
    wash.position.set(k * 7, 8.61, -17.4);
    wash.target.position.set(-k * 2, 0.5, -11.3);
    scene.add(wash, wash.target);
    for (let j = 0; j < 25; j++)
      box(
        k * 1.452,
        0.6,
        -17 + j * 0.22,
        0.048,
        0.034,
        0.184,
        j % 4 ? accent : cold,
        0,
        0,
        0,
        glow,
      );
  }
  for (let j = -22; j <= 22; j++)
    box(
      j * 0.48,
      0.624,
      -17.024,
      0.42,
      0.071,
      0.06,
      j % 4 ? accent : cold,
      0,
      0,
      0,
      glow,
    );
  // Backline on a two-level riser, chrome hardware and cymbal stands.
  box(0, 0.795, -19.87, 4.52, 0.421, 2.18, dark);
  cyl(0, 1.61, -19.4, 1.17, 0.82, 1.17, "#982720", Math.PI / 2);
  cyl(0, 1.61, -18.975, 1.095, 0.036, 1.095, "#111017", Math.PI / 2);
  part(ring, 0, 1.61, -18.944, 3.46, 3.46, 3.46, steel, 0, 0, 0, metal);
  for (const k of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = k * (0.46 + j * 0.57),
        h = 2.8 - 0.14 * j;
      cyl(x, 1.91, -19.53, 0.028, 1.92, 0.028, steel, 0, 0, 0, metal);
      cyl(x, h, -19.59, 0.79, 0.029, 0.79, "#d09b52", 0.05, 0, k * 0.12, metal);
      cyl(x, 2.19 - 0.22 * j, -19.41, 0.49, 0.39, 0.49, "#a9313e", 0.23);
    }
    for (let i = 0; i < 3; i++) {
      const x = k * (4.72 + i * 0.84);
      box(x, 1.22, -20, 0.81, 1.29, 0.55, "#15131c");
      box(x, 1.24, -19.71, 0.74, 1.18, 0.054, "#474352", 0, 0, 0, grille);
      for (let j = 0; j < 5; j++)
        cyl(
          x - 0.25 + j * 0.127,
          1.739,
          -19.66,
          0.043,
          0.04,
          0.043,
          steel,
          Math.PI / 2,
          0,
          0,
          metal,
        );
    }
  }
  cyl(0, 1.44, -15.54, 0.034, 1.69, 0.034, steel, 0, 0, 0, metal);
  cyl(0, 0.623, -15.54, 0.49, 0.059, 0.49, dark);
  cyl(0, 2.29, -15.54, 0.085, 0.29, 0.085, dark, 1.28);
  v.top();
  for (let i = 0; i < 6; i++) {
    truss(0, 12, -19 + i * 4.8, 42);
    for (const x of [-17, 17])
      cyl(x, 14.33, -19 + i * 4.8, 0.05, 4.71, 0.05, steel, 0, 0, 0, metal);
  }
  v.base();
}
