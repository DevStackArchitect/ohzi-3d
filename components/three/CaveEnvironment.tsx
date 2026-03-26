"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const TUNNEL_POINTS = [
  new THREE.Vector3(0, 0, 25),
  new THREE.Vector3(0, 0, 18),
  new THREE.Vector3(0, 0.5, 12),
  new THREE.Vector3(1, 0.3, 6),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(-1, 0.5, -6),
  new THREE.Vector3(0, 1, -12),
  new THREE.Vector3(1, 0.5, -18),
  new THREE.Vector3(0, 0, -25),
  new THREE.Vector3(0, -0.5, -32),
  new THREE.Vector3(0, 0, -40),
  new THREE.Vector3(0, 0, -45),
];

function CaveTunnel() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(TUNNEL_POINTS);
    const tubeGeo = new THREE.TubeGeometry(curve, 200, 4.5, 32, false);

    const pos = tubeGeo.attributes.position;
    const normals = tubeGeo.attributes.normal;

    for (let i = 0; i < normals.count; i++) {
      normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i));
    }

    const index = tubeGeo.index;
    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i);
        const c = index.getX(i + 2);
        index.setX(i, c);
        index.setX(i + 2, a);
      }
    }

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const noise =
        Math.sin(x * 2.3 + z * 0.5) * 0.08 +
        Math.sin(y * 3.1 + z * 0.7) * 0.06 +
        Math.sin(z * 0.3) * 0.1;
      const nx = normals.getX(i);
      const ny = normals.getY(i);
      const nz = normals.getZ(i);
      pos.setXYZ(i, x + nx * noise, y + ny * noise, z + nz * noise);
    }

    tubeGeo.computeVertexNormals();
    return tubeGeo;
  }, []);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor1: { value: new THREE.Color("#00ffcc") },
          uColor2: { value: new THREE.Color("#8833ff") },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vDepth;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mvPos.z;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          varying vec2 vUv;
          varying float vDepth;

          void main() {
            // Ring lines traveling along the tunnel
            float ringFreq = 60.0;
            float ringVal = abs(fract(vUv.y * ringFreq - uTime * 0.08) - 0.5);
            float ringLine = 1.0 - smoothstep(0.0, 0.035, ringVal);

            // Longitudinal lines (run along the length)
            float lonFreq = 24.0;
            float lonVal = abs(fract(vUv.x * lonFreq) - 0.5);
            float lonLine = 1.0 - smoothstep(0.0, 0.025, lonVal);

            float grid = max(ringLine * 0.8, lonLine * 0.35);

            // Energy pulse wave
            float pulse = sin(vUv.y * 40.0 - uTime * 3.0) * 0.5 + 0.5;
            pulse = pow(pulse, 12.0) * 0.4;

            // Secondary slower pulse
            float pulse2 = sin(vUv.y * 15.0 + uTime * 1.2) * 0.5 + 0.5;
            pulse2 = pow(pulse2, 6.0) * 0.15;

            // Color gradient along tunnel length
            vec3 lineColor = mix(uColor1, uColor2, vUv.y);

            // Fog falloff with depth
            float fogFactor = 1.0 - smoothstep(5.0, 40.0, vDepth);

            // Dark base + grid + pulses
            vec3 base = vec3(0.01, 0.01, 0.03);
            vec3 glow = lineColor * (grid + pulse + pulse2);
            vec3 finalColor = (base + glow) * fogFactor;

            gl_FragColor = vec4(finalColor, 1.0);
          }
        `,
        side: THREE.FrontSide,
      }),
    []
  );

  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const mat = meshRef.current?.material as THREE.ShaderMaterial | undefined;
    if (mat) mat.uniforms.uTime.value = clock.elapsedTime;
  });

  return <mesh ref={meshRef} geometry={geometry} material={shaderMat} />;
}

function EnergyRing({
  position,
  color,
  radius,
  speed,
  phaseOffset,
}: {
  position: [number, number, number];
  color: string;
  radius: number;
  speed: number;
  phaseOffset: number;
}) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const scale = 1 + Math.sin(t * speed + phaseOffset) * 0.06;
    ref.current.scale.setScalar(scale);
    (ref.current.material as THREE.MeshBasicMaterial).opacity =
      0.15 + Math.sin(t * speed * 1.5 + phaseOffset) * 0.1;
  });

  return (
    <mesh ref={ref} position={position}>
      <torusGeometry args={[radius, 0.02, 8, 80]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.2}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

function EventHorizon() {
  const ringRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.15;
      const s = 1 + Math.sin(t * 0.8) * 0.03;
      ringRef.current.scale.setScalar(s);
    }
    if (glowRef.current) {
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.06 + Math.sin(t * 1.2) * 0.03;
    }
  });

  return (
    <group position={[0, 0, 20]}>
      {/* Bright ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[4.5, 0.06, 16, 100]} />
        <meshBasicMaterial
          color="#00ffcc"
          transparent
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Outer glow disc */}
      <mesh ref={glowRef} rotation={[0, 0, 0]}>
        <ringGeometry args={[3.5, 6, 64]} />
        <meshBasicMaterial
          color="#6622ff"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

const ENERGY_RINGS = [
  { z: 16, color: "#00ffcc", radius: 4.4, speed: 0.6, phase: 0 },
  { z: 12, color: "#00ddff", radius: 4.3, speed: 0.8, phase: 1.2 },
  { z: 7, color: "#4488ff", radius: 4.4, speed: 0.5, phase: 2.4 },
  { z: 2, color: "#6644ff", radius: 4.5, speed: 0.7, phase: 0.6 },
  { z: -4, color: "#8833ff", radius: 4.3, speed: 0.9, phase: 1.8 },
  { z: -10, color: "#00ffcc", radius: 4.4, speed: 0.6, phase: 3.0 },
  { z: -16, color: "#4488ff", radius: 4.5, speed: 0.8, phase: 0.3 },
  { z: -22, color: "#6644ff", radius: 4.3, speed: 0.5, phase: 2.1 },
  { z: -28, color: "#8833ff", radius: 4.4, speed: 0.7, phase: 1.5 },
  { z: -34, color: "#00ddff", radius: 4.5, speed: 0.9, phase: 0.9 },
];

const CRYSTALS: {
  position: [number, number, number];
  color: string;
  scale: number;
}[] = [
  { position: [-3.2, -1.5, 8], color: "#00ffcc", scale: 0.7 },
  { position: [2.8, 2, 4], color: "#6644ff", scale: 0.5 },
  { position: [-2.5, -2, -2], color: "#00ddff", scale: 0.9 },
  { position: [3, 1.8, -8], color: "#8833ff", scale: 0.6 },
  { position: [-3, -1.2, -14], color: "#00ffcc", scale: 0.8 },
  { position: [2.5, 2.2, -18], color: "#4488ff", scale: 0.4 },
  { position: [-2, -1.8, -24], color: "#6644ff", scale: 0.7 },
  { position: [2.8, 1, -30], color: "#00ffcc", scale: 0.5 },
  { position: [-1.5, 2.5, -36], color: "#8833ff", scale: 1.0 },
  { position: [1.8, -2, -10], color: "#00ddff", scale: 0.6 },
];

function Crystal({
  position,
  color,
  scale = 1,
}: {
  position: [number, number, number];
  color: string;
  scale?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const speed = 0.3 + (((position[0] * 7 + position[2] * 13) % 1) * 0.5);
  const phase = ((position[1] * 11 + position[0] * 3) % 1) * Math.PI * 2;

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * speed;
      ref.current.position.y =
        position[1] + Math.sin(clock.elapsedTime * 0.5 + phase) * 0.15;
    }
  });

  return (
    <mesh ref={ref} position={position} scale={scale}>
      <icosahedronGeometry args={[0.3, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.0}
        roughness={0.15}
        metalness={0.6}
        transparent
        opacity={0.85}
      />
    </mesh>
  );
}

export default function CaveEnvironment() {
  return (
    <group>
      <CaveTunnel />
      <EventHorizon />
      {ENERGY_RINGS.map((ring, i) => (
        <EnergyRing
          key={i}
          position={[0, 0, ring.z]}
          color={ring.color}
          radius={ring.radius}
          speed={ring.speed}
          phaseOffset={ring.phase}
        />
      ))}
      {CRYSTALS.map((crystal, i) => (
        <Crystal key={i} {...crystal} />
      ))}
      <fog attach="fog" args={["#0a0a0f", 5, 35]} />
    </group>
  );
}
