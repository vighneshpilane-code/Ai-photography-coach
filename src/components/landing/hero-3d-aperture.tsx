"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";

function ApertureRingMesh() {
  const groupRef = useRef<Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.z = state.clock.elapsedTime * 0.25;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.6) * 0.16;
    groupRef.current.rotation.y = Math.cos(state.clock.elapsedTime * 0.5) * 0.16;
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <torusGeometry args={[1.4, 0.08, 16, 64]} />
        <meshStandardMaterial color="#8b5cf6" emissive="#4c1d95" metalness={0.75} roughness={0.2} />
      </mesh>
      <mesh rotation={[0.25, 0.2, 0]}>
        <torusGeometry args={[1.05, 0.05, 16, 48]} />
        <meshStandardMaterial color="#ff6b6b" emissive="#991b1b" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color="#3b82f6"
          emissive="#1d4ed8"
          metalness={0.65}
          roughness={0.15}
        />
      </mesh>
    </group>
  );
}

function StaticFallbackOrb() {
  return (
    <div aria-hidden="true" className="flex h-full w-full items-center justify-center opacity-75">
      <svg width="110" height="110" viewBox="0 0 128 128" fill="none">
        <circle cx="64" cy="64" r="50" stroke="#8b5cf6" strokeWidth="3" strokeDasharray="10 6" />
        <circle cx="64" cy="64" r="34" stroke="#ff6b6b" strokeWidth="2.5" />
        <circle cx="64" cy="64" r="14" fill="#3b82f6" fillOpacity="0.65" />
      </svg>
    </div>
  );
}

/**
 * Lazy-loaded lightweight 3D camera aperture element with automatic fallback
 * on reduced-motion or low-power / no-WebGL environments.
 */
export function Hero3DAperture() {
  const [canRenderWebGl, setCanRenderWebGl] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (gl) {
        setCanRenderWebGl(true);
      }
    } catch {
      setCanRenderWebGl(false);
    }
  }, []);

  if (!canRenderWebGl) {
    return <StaticFallbackOrb />;
  }

  return (
    <div className="h-full w-full" aria-hidden="true">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 4.2], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 4, 5]} intensity={1.4} color="#ffffff" />
        <pointLight position={[-3, -2, 3]} intensity={1.2} color="#ff6b6b" />
        <ApertureRingMesh />
      </Canvas>
    </div>
  );
}
