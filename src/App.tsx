import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import Planet from "./scene/Planet";
import Sun from "./scene/Sun";
import { Leva } from "leva";
import { isConfigMode } from "./ui/debug";

function App() {
  return (
    <>
      <Leva hidden={!isConfigMode} />
      <Canvas camera={{ position: [0, 0, 10] }} gl={{ antialias: true }}>
        <color attach="background" args={["black"]} />
        <Stars />
        <Planet segments={32} seed={123456} />
        <ambientLight intensity={0.1} />
        <Sun />
        <OrbitControls />
      </Canvas>
    </>
  );
}

export default App;
