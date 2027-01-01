import * as T from "three";

// Poly Haven CC0 scans. Tile size in metres, mean channel intensity,
// surface contrast, relief depth and dry roughness.
const scans = {
  asphalt_03: [3, 0.32, 3.7, 0.011, 0.78],
  gravel_floor: [2.35, 0.73, 2.4, 0.026, 0.92],
  teak_veneer: [2.2, 0.74, 1.7, 0.002, 0.38],
  concrete_floor_02: [3, 0.49, 1.45, 0.007, 0.82],
  grass_ground: [6, 0.46, 1.85, 0.023, 0.91],
  velour_velvet: [1.45, 0.73, 3.8, 0.003, 0.86],
  leather_red_02_rough: [0.46, 0.45, 1.95, 0.0019, 0.39],
};

// Project in local metres so imported upholstery without UVs and scaled
// instances keep the same grain density. Offset each plank by its position.
export function scanned(name, refresh, textures, alongZ = false) {
  const [size, mean, contrast, depth, roughness] = scans[name];
  const map = new T.TextureLoader().load(
    "/materials/" + name + ".webp",
    refresh,
  );
  textures.push(map);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  const cloth = name === "velour_velvet" || name === "leather_red_02_rough";
  const m = cloth
    ? new T.MeshPhysicalMaterial({
        sheen: 0.66,
        sheenColor: 0x826668,
        sheenRoughness: 0.74,
      })
    : new T.MeshStandardMaterial();
  m.roughness = roughness;
  m.bumpMap = map;
  m.bumpScale = depth;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `
 #include <uv_vertex>
 vec3 localMetres=position;
 vec2 shift=vec2(0.);
 #ifdef USE_INSTANCING
   localMetres*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   shift=instanceMatrix[3].xz*vec2(.716,.381);
 #endif
 vec3 a=abs(normal);
 vec2 plane=a.y>max(a.x,a.z)?localMetres.xz:(a.x>a.z?localMetres.zy:localMetres.xy);
 vBumpMapUv=${alongZ ? "plane.yx" : "plane"}/${size.toFixed(3)}+shift;
 `,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
 #include <roughnessmap_fragment>
 float grain=texture2D(bumpMap,vBumpMapUv).r-${mean};
 diffuseColor.rgb*=clamp(1.+grain*${contrast},.36,1.65);
 roughnessFactor=clamp(roughnessFactor+grain*.56,.12,1.);
 `,
    );
  };
  m.customProgramCacheKey = () => name + alongZ;
  return m;
}
