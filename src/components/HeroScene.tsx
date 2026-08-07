import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

const REPORT_PIN_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#22d3ee', '#84cc16'];

function GlobePins({ count = 28 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);

  const pins = useMemo(() => {
    const items: { pos: [number, number, number]; color: string; scale: number }[] = [];
    const radius = 2.02;
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);
      items.push({
        pos: [x, y, z],
        color: REPORT_PIN_COLORS[i % REPORT_PIN_COLORS.length],
        scale: 0.04 + Math.random() * 0.06,
      });
    }
    return items;
  }, [count]);

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <group ref={group}>
      {pins.map((p, i) => (
        <mesh key={i} position={p.pos} scale={p.scale}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={1.4}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function Globe() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshStandardMaterial
          color="#0d1426"
          emissive="#06b6d4"
          emissiveIntensity={0.18}
          metalness={0.4}
          roughness={0.6}
          wireframe
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.98, 64, 64]} />
        <meshStandardMaterial
          color="#06243a"
          emissive="#0891b2"
          emissiveIntensity={0.12}
          metalness={0.2}
          roughness={0.9}
          transparent
          opacity={0.55}
        />
      </mesh>
      <GlobePins />
    </group>
  );
}

function OrbitingDot({ radius = 3.2, speed = 0.6, color = '#6ae7ff', tilt = 0 }: {
  radius?: number; speed?: number; color?: string; tilt?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() * speed;
    ref.current.position.set(
      Math.cos(t) * radius,
      Math.sin(t * 0.7 + tilt) * 0.6,
      Math.sin(t) * radius,
    );
  });
  return (
    <mesh ref={ref} scale={0.06}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} toneMapped={false} />
    </mesh>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 50 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.2} color="#6ae7ff" />
      <pointLight position={[-5, -3, -4]} intensity={0.8} color="#84cc16" />
      <Stars radius={50} depth={30} count={1800} factor={3} fade speed={1} />
      <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.4}>
        <Globe />
      </Float>
      <OrbitingDot color="#6ae7ff" speed={0.6} tilt={0} />
      <OrbitingDot color="#84cc16" speed={0.45} tilt={1.6} radius={3.6} />
      <OrbitingDot color="#f59e0b" speed={0.8} tilt={3.1} radius={2.9} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.4}
        rotateSpeed={0.5}
      />
    </Canvas>
  );
}
