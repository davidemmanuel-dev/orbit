import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import Earth from "./Earth";
import Stars from "./Stars";

export default function SpaceScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.5], fov: 45 }}
      dpr={[1, 1.25]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
      }}
    >
      <color attach="background" args={["#02040a"]} />

      <ambientLight intensity={0.35} />

      <directionalLight position={[-4, 2, 5]} intensity={2.5} color="#dceaff" />

      <pointLight position={[3, -2, -3]} intensity={0.8} color="#168cff" />

      <Stars />
      <Suspense fallback={null}>
        <Earth />
      </Suspense>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.05}
      />
    </Canvas>
  );
}
