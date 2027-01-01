import * as T from "three";

// A small set of seated poses shares geometry across the non-bookable
// sections. Baked vertex colour separates clothing, hair and skin in one draw.
function spectator(seed, team) {
  const positions = [],
    colours = [],
    indices = [];
  let randomSeed = seed * 324413 + 37;
  const random = () =>
    (randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) /
    4294967296;
  const skin = [
    "#c3875e",
    "#77452f",
    "#bd7450",
    "#824427",
    "#ac6945",
    "#e5ac84",
  ][seed % 6];
  const top =
    seed % 3 === 0
      ? ["#ddd7c5", "#202635", "#f2a52e", "#98afac", "#40304d"][seed % 5]
      : team;
  const hair = seed % 7 === 0 ? "#60564a" : "#191519";
  // Elliptical cross-sections on a shared vertical axis.
  function loft(profile, color, segments = 7) {
    const shade = new T.Color(color);
    let start;
    for (const [y, x, z, w, d] of profile) {
      const first = positions.length / 3;
      for (let i = 0; i < segments; i++) {
        const a = (i * 2 * Math.PI) / segments;
        positions.push(x + w * Math.sin(a), y, z + d * Math.cos(a));
        colours.push(shade.r, shade.g, shade.b);
        if (start !== undefined) {
          const j = (i + 1) % segments;
          indices.push(
            start + i,
            start + j,
            first + i,
            first + i,
            start + j,
            first + j,
          );
        }
      }
      start = first;
    }
  }
  const lean = 0.04 + random() * 0.12,
    shift = (random() - 0.5) * 0.103;
  loft(
    [
      [0.32, 0, -0.07, 0.159, 0.12],
      [0.61, 0, -0.08 - lean * 0.47, 0.156, 0.123],
      [0.818, shift, -0.09 - lean, 0.214, 0.115],
      [0.872, shift, -0.11 - lean, 0.091, 0.07],
    ],
    top,
  );
  const z = -0.116 - lean;
  loft(
    [
      [0.83, shift, z, 0.062, 0.069],
      [0.927, shift, z - 0.026, 0.092, 0.111],
      [1.046, shift, z, 0.103, 0.115],
      [1.12, shift, z, 0.059, 0.073],
    ],
    skin,
  );
  loft(
    [
      [1.012, shift, z + 0.012, 0.107, 0.119],
      [1.105, shift, z, 0.095, 0.108],
      [1.15, shift, z, 0.002, 0.002],
    ],
    hair,
  );
  if (seed % 4 === 0)
    loft(
      [
        [1.039, shift, z - 0.04, 0.126, 0.159],
        [1.07, shift, z, 0.112, 0.133],
        [1.154, shift, z, 0.031, 0.044],
      ],
      top,
    );
  for (const k of [-1, 1]) {
    const a = k * 0.107;
    loft(
      [
        [0.025, a, -0.39, 0.071, 0.109],
        [0.083, a, -0.39, 0.071, 0.11],
        [0.13, a, -0.35, 0.05, 0.055],
      ],
      "#b8b5ab",
      5,
    );
    loft(
      [
        [0.09, a, -0.35, 0.06, 0.06],
        [0.35, a, -0.33, 0.076, 0.096],
        [0.456, a, -0.188, 0.084, 0.211],
        [0.485, a, -0.18, 0.081, 0.143],
      ],
      "#272b35",
      5,
    );
    const hand = seed % 5 === 0 && k === 1;
    const elbow = shift + k * 0.204;
    loft(
      [
        [0.63, elbow, -0.147 - lean, 0.065, 0.067],
        [0.817, elbow, z, 0.071, 0.081],
        [0.838, shift + k * 0.155, z, 0.046, 0.065],
      ],
      top,
      5,
    );
    if (hand)
      loft(
        [
          [0.63, elbow, z, 0.052, 0.05],
          [0.77, k * 0.31, z - 0.077, 0.055, 0.062],
          [1.28, k * 0.36, z - 0.085, 0.036, 0.044],
          [1.351, k * 0.36, z - 0.08, 0.022, 0.024],
        ],
        skin,
        5,
      );
    else
      loft(
        [
          [0.46, a, -0.311, 0.041, 0.049],
          [0.514, elbow, -0.244 - lean, 0.05, 0.048],
          [0.65, elbow, -0.15 - lean, 0.054, 0.056],
        ],
        skin,
        5,
      );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function spectators(v, football) {
  const poses = Array.from({ length: 14 }, (_, i) =>
    spectator(i, football ? "#df273b" : "#2376bc"),
  );
  const fabric = new T.MeshLambertMaterial({ vertexColors: true });
  const density = navigator.deviceMemory <= 4 ? 0.34 : 0.77;
  return (x, y, z, angle, seed) => {
    const f = Math.sin(seed * 371.911) * 43758.545;
    const n = f - Math.floor(f);
    if (n > density) return;
    const pose = poses[Math.floor((poses.length * n) / density)];
    const height = 0.92 + (0.16 * (Math.abs(seed * 13) % 37)) / 37;
    v.part(
      pose,
      x,
      y,
      z,
      0.95,
      height,
      1,
      seed % 3 ? "#e4dedc" : "white",
      0,
      angle + (n - 0.4) * 0.33,
      0,
      fabric,
    );
  };
}
