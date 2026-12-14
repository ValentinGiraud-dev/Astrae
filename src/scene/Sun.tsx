import { SUN_POSITION } from "./lighting";

function Sun() {
  return <directionalLight position={SUN_POSITION} intensity={10} />;
}

export default Sun;
