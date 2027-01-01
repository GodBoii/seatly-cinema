import * as T from "three";

// Shared, tileable height fields. A fixed seed keeps the finish stable across
// camera changes and gives close surfaces real highlights from the scene lights.
const tiles = new Map();
function grain(style) {
  if (tiles.has(style)) return tiles.get(style);
  const size = 256,
    pixels = new Uint8Array(size * size);
  let seed = 84729;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < size; y++) {
    const streak = random() - 0.5;
    for (let x = 0; x < size; x++) {
      const n = random() - 0.5;
      let h = n * 0.42;
      if (style === "brush") h = 0.46 * streak + 0.12 * n;
      if (style === "weave")
        h =
          0.26 * Math.sin((x * Math.PI) / 2) * Math.cos((y * Math.PI) / 2) +
          n * 0.25;
      if (style === "tread") {
        const a = ((x + y + 512) % 32) - 16,
          b = ((x - y + 512) % 32) - 16;
        h = n * 0.17 + (Math.abs(a) < 3 && Math.abs(b) < 12 ? 0.32 : -0.26);
      }
      if (style === "stone")
        h = 0.52 * n + 0.12 * Math.sin(x * 0.098) * Math.cos(y * 0.196);
      pixels[y * size + x] = Math.floor(255 * (0.5 + h));
    }
  }
  const tex = new T.DataTexture(pixels, size, size, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tiles.set(style, tex);
  return tex;
}

export function finish(material, style, scale, depth, roughness, metalness) {
  material.roughness = roughness;
  material.metalness = metalness;
  material.bumpMap = grain(style);
  material.bumpScale = depth;
  // The generated GLBs have no UVs. Project in metres, including the scale
  // of each instance, so a long rail has the same grain as a short handle.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `
      #include <uv_vertex>
      vec3 metric=position;
      #ifdef USE_INSTANCING
        metric*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif
      vec3 axis=abs(normal);
      vBumpMapUv=(axis.y>max(axis.x,axis.z)?metric.xz:axis.x>axis.z?metric.zy:metric.xy)*${scale.toFixed(3)};
    `,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
      #include <roughnessmap_fragment>
      float grainHeight=texture2D(bumpMap,vBumpMapUv).r-.5;
      roughnessFactor=clamp(roughnessFactor+grainHeight*.19,.06,1.);
      diffuseColor.rgb*=1.+grainHeight*${style === "stone" ? "0.64" : style === "weave" ? "0.4" : "0.12"};
    `,
    );
  };
  material.customProgramCacheKey = () => style + scale;
  return material;
}

export function surface(style) {
  const m = new T.MeshStandardMaterial();
  switch (style) {
    case "steel":
      return finish(m, "brush", 1.8, 0.0018, 0.29, 0.83);
    case "fabric":
      return finish(m, "weave", 4, 0.0028, 0.84, 0);
    case "vinyl":
      return finish(m, "grain", 4, 0.0014, 0.43, 0.04);
    case "floor":
      return finish(m, "tread", 2.3, 0.0035, 0.56, 0.48);
    case "stone":
      return finish(m, "stone", 0.9, 0.005, 0.86, 0.02);
    case "carpet":
      return finish(m, "weave", 2, 0.004, 0.96, 0);
    default:
      return finish(m, "grain", 1.2, 0.0006, 0.48, 0.07);
  }
}

export function vehicleFinish(material) {
  const code = material.name.replace(/^wing_/, "");
  if (
    ["screen", "curtainGlass", "visor", "glass", "tint", "windscreen"].includes(
      code,
    )
  ) {
    material.metalness = 0.26;
    material.roughness = 0.115;
    material.envMapIntensity = 0.78;
  } else if (
    [
      "inox",
      "aluminium",
      "steel",
      "chrome",
      "wheel",
      "spring",
      "graphite",
    ].includes(code)
  ) {
    const bright = code === "chrome",
      aged = ["wheel", "spring", "graphite"].includes(code);
    finish(
      material,
      "brush",
      1.3,
      bright ? 0.0006 : 0.002,
      bright ? 0.16 : aged ? 0.51 : 0.32,
      bright ? 0.96 : aged ? 0.64 : 0.82,
    );
  } else if (["tyre", "rubber", "seal", "trim"].includes(code)) {
    finish(material, "grain", 3, 0.0019, 0.77, 0.015);
  } else if (!material.emissive?.getHex()) {
    finish(
      material,
      "grain",
      1.25,
      0.00048,
      code === "enamel" ? 0.38 : 0.26,
      0.16,
    );
  }
  return material;
}
