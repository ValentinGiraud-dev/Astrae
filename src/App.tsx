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
        {/* Lumière d'ambiance bleutée venant « du ciel » (haut) et violacée « du sol » (bas) :
            la face nuit n'est pas d'un noir plat, elle prend une teinte froide, plus « peinte ». */}
        <hemisphereLight args={["#9fd4ff", "#3a2a55", 0.25]} />
        <Sun />
        <OrbitControls />
      </Canvas>
    </>
  );
}

export default App;
