import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Sample the existing depth buffer for short-range contact shadows. No second
// geometry pass is needed, and stationary previews do not run a render loop.
export function contactLighting(renderer, camera) {
  const gl = renderer.getContext();
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  if (!hdr) return null;
  const samples = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    gl.RGBA16F,
    gl.SAMPLES,
  );
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: samples.includes(4) ? 4 : 0,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      colour: { value: target.texture },
      depth: { value: target.depthTexture },
      pixel: { value: new T.Vector2() },
      inverseProjection: { value: camera.projectionMatrixInverse },
      strength: { value: 1 },
    },
    vertexShader: `
     varying vec2 screen;
     void main(){screen=uv; gl_Position=vec4(position.xy,0.,1.);}
   `,
    fragmentShader: `
     uniform sampler2D colour,depth;
     uniform vec2 pixel;
     uniform mat4 inverseProjection;
     uniform float strength;
     varying vec2 screen;
     vec3 point(vec2 uv){
        vec4 p=inverseProjection*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
        return p.xyz/p.w;
     }
     vec3 slope(vec3 p,vec2 delta){
       vec3 a=point(screen+delta)-p,b=p-point(screen-delta);
       return abs(a.z)<abs(b.z)?a:b;
     }
     float occlusion(vec3 p){
       vec3 n=cross(slope(p,vec2(pixel.x,0.)),slope(p,vec2(0.,pixel.y)));
       n/=max(length(n),1.e-10);
       float radius=clamp(-p.z*.083,.21,1.18);
       float reach=clamp(radius/(-2.*p.z*inverseProjection[1][1]*pixel.y),4.,72.);
       float sum=0.;
       float rotation=6.283*fract(dot(floor(gl_FragCoord.xy),vec2(.25,.625)));
       vec2 dir=vec2(cos(rotation),sin(rotation));
       for(int i=0;i<20;i++){
         float k=(float(i)+.6)/20.;
         vec2 uv=screen+pixel*floor(dir*(1.5+reach*k*k)+.5);
         vec3 v=point(uv)-p;
         float d=max(length(v),.0001);
         sum+=max(0.,dot(n,v)/d-.095)*(1.-smoothstep(.01,radius,d));
         dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
       }
       return max(.42,1.-sum*strength/20.);
     }
     void main(){
       vec4 c=texture2D(colour,screen);
       vec3 p=point(screen);
       if(p.z> -65. && c.a>.1){
         c.rgb*=occlusion(p);
       }
       if(c.a>.1){
         // Approximate light scatter from the brightest surfaces using the
         // already resolved HDR frame. Avoid bleeding onto transparent UI.
         vec3 local=textureLod(colour,screen,2.6).rgb;
         vec3 broad=textureLod(colour,screen,4.5).rgb;
         vec3 bloom=max(local-.67,0.)*.095+max(broad-.42,0.)*.082;
         c.rgb+=min(bloom,vec3(.16));
         float luma=dot(c.rgb,vec3(.2126,.7152,.0722));
         c.rgb=mix(c.rgb*vec3(.91,.957,1.035),c.rgb*vec3(1.054,1.02,.98),smoothstep(.025,.62,luma));
         c.rgb*=1.-.33*dot(screen-.5,screen-.5);
         // A soft shoulder retains the shape of bright paint and polished trim.
         vec3 high=max(c.rgb-.735,0.);
         c.rgb=min(c.rgb,vec3(.735))+high/(1.+high*3.77);
       }
       gl_FragColor=c;
       #include <colorspace_fragment>
     }
   `,
  });
  const quad = new FullScreenQuad(material);
  return {
    draw(scene, exterior) {
      const { width, height } = renderer.domElement;
      target.setSize(width, height);
      material.uniforms.pixel.value.set(1 / width, 1 / height);
      material.uniforms.strength.value = exterior ? 2.1 : 1.92;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      quad.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
