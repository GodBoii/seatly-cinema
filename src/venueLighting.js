import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// The court markings remain on the diffuse layer. A second, transparent
// pass reflects the roof and stands through the timber's clear finish.
export function courtLights(group, distance) {
  for (const x of [-9, 0, 9])
    for (const side of [-1, 1]) {
      const beam = new T.SpotLight(0xfff3db, 355, 27, 0.87, 0.76, 2);
      beam.position.set(x, 12.73, -distance + side * 6);
      beam.target.position.set(x, -0.8, -distance + side * 2);
      group.add(beam, beam.target);
    }
  if (navigator.deviceMemory <= 4) return;
  const shader = Reflector.ReflectorShader;
  const gloss = new Reflector(new T.PlaneGeometry(28, 15), {
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
    shader: {
      ...shader,
      vertexShader: shader.vertexShader
        .replace("void main()", "varying vec3 viewRay; void main()")
        .replace(
          "vUv =",
          "viewRay = cameraPosition - (modelMatrix*vec4(position,1.)).xyz; vUv =",
        ),
      fragmentShader: `
      varying vec4 vUv;
      varying vec3 viewRay;
      uniform sampler2D tDiffuse;
      void main(){
        vec2 uv=vUv.xy/vUv.w;
        vec3 reflected=vec3(0.);
        for(int j=-3;j<=3;j++){
          reflected+=texture2D(tDiffuse,uv+vec2(0.,float(j)*.0029)).rgb;
        }
        float f=pow(1.-abs(normalize(viewRay).y),4.);
        gl_FragColor=vec4(reflected/7.,.045+.32*f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    },
  });
  gloss.material.transparent = true;
  gloss.material.depthWrite = false;
  gloss.rotation.x = -Math.PI / 2;
  gloss.position.set(0, -0.822, -distance);
  group.add(gloss);
}

export function theatreLights(v, spill) {
  const { scene, canvas, part } = v;
  // Wall lights are visible sources. Fade their glow toward the perimeter.
  const halo = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,214,128,.48)");
    g.addColorStop(0.28, "rgba(255,158,66,.15)");
    g.addColorStop(1, "rgba(255,112,39,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  halo.transparent = true;
  halo.depthWrite = false;
  halo.blending = T.AdditiveBlending;
  // Approximate the spill profile measured along the wall, preserving the dark baffles.
  const wash = canvas(256, 512, (c) => {
    for (let y = 0; y < 512; y++) {
      const t = Math.abs(y - 256) / 256;
      const radius = 11 + 111 * t;
      const gradient = c.createLinearGradient(128 - radius, 0, 128 + radius, 0);
      const alpha = 0.43 * (1 - t) ** 2;
      for (const [u, f] of [
        [0, 0],
        [0.15, 0.29],
        [0.5, 1],
        [0.85, 0.29],
        [1, 0],
      ])
        gradient.addColorStop(u, "rgba(255,174,85," + alpha * f + ")");
      c.fillStyle = gradient;
      c.fillRect(0, y, 256, 1);
    }
  });
  wash.transparent = true;
  wash.depthWrite = false;
  wash.blending = T.AdditiveBlending;
  const plane = new T.PlaneGeometry();
  for (const k of [-1, 1]) {
    for (let i = 1; i < 9; i += 2)
      part(
        plane,
        k * 6.18,
        4.12,
        i * 1.98 - 10,
        2.57,
        6.74,
        1,
        "white",
        0,
        Math.PI / 2,
        0,
        wash,
      );
    for (let i = 1; i < 9; i += 2)
      part(
        plane,
        k * 5.951,
        4.12,
        i * 1.98 - 10,
        1.04,
        2.16,
        1,
        "white",
        0,
        Math.PI / 2,
        0,
        halo,
      );
    for (const z of [-2.6, 3.3]) {
      const down = new T.SpotLight(0xffbc79, 46, 11, 0.67, 0.85, 2);
      down.position.set(k * 4.54, 7.77, z);
      down.target.position.set(k * 3.1, 1, z);
      scene.add(down, down.target);
    }
  }
  // Reflected light from the screen over the first few rows.
  const bounce = new T.SpotLight(spill, 128, 20, 0.78, 0.9, 2);
  bounce.position.set(0, 5.2, -10.8);
  bounce.target.position.set(0, 1.2, -2);
  scene.add(bounce, bounce.target);
}
