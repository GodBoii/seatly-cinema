import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { vehicleFinish } from "./finishes";

let recliner;
export async function assets() {
  if (!recliner) {
    const { scene } = await new GLTFLoader().loadAsync("/models/recliner.glb");
    scene.updateMatrixWorld();
    scene.traverse((o) => {
      if (o.isMesh) vehicleFinish(o.material);
    });
    recliner = scene;
  }
  return [null, recliner];
}
