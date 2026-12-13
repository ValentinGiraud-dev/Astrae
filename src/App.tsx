import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

function App() {
  return (
    <>
      <Canvas camera={{ position: [0, 0, 10] }}>
        <mesh>
          <sphereGeometry />
          <meshStandardMaterial color="red" />
        </mesh>
        <ambientLight intensity={0.5} />
        <OrbitControls />
      </Canvas>
    </>
  );
}

export default App;
