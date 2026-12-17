import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useMemo, useRef, useEffect } from "react";
import { CanvasTexture, Group, MathUtils, SRGBColorSpace } from "three";
type Props = { decline: boolean; done: boolean };
function Plastic({ decline, done }: Props) {
  const ref = useRef<Group>(null);
  const face = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const g = canvas.getContext("2d")!,
      fill = g.createLinearGradient(0, 0, 970, 620);
    fill.addColorStop(0, "#7fb9ff");
    fill.addColorStop(0.24, "#2d65ff");
    fill.addColorStop(0.64, "#0c279e");
    fill.addColorStop(1, "#071438");
    g.beginPath();
    g.roundRect(0, 0, 1024, 640, 14);
    g.clip();
    g.fillStyle = fill;
    g.fillRect(0, 0, 1024, 640);
    g.strokeStyle = "#ccedff48";
    g.lineWidth = 2;
    for (let i = 0; i < 42; i++) {
      g.beginPath();
      g.ellipse(940, 200, 150 + i * 10, 145 + i * 4, -0.8, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "#fff";
    g.font = "bold 65px Sora, sans-serif";
    g.fillText("Finora", 66, 114);
    g.font = "32px Sora, sans-serif";
    g.fillText("DEMO", 826, 103);
    g.font = "52px monospace";
    g.fillText("••••  ••••  ••••  " + (decline ? "0002" : "4242"), 70, 436);
    g.font = "26px Sora, sans-serif";
    g.fillText("FINORA   /   PRO", 70, 562);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [decline]);
  useEffect(() => () => face.dispose(), [face]);
  useFrame(({ pointer, clock }, dt) => {
    const m = ref.current!,
      t = clock.elapsedTime;
    m.rotation.y = MathUtils.damp(
      m.rotation.y,
      done ? 0 : -0.18 + pointer.x * 0.38,
      6,
      dt,
    );
    m.rotation.x = MathUtils.damp(
      m.rotation.x,
      done ? 0 : 0.1 - pointer.y * 0.26,
      6,
      dt,
    );
    m.rotation.z = MathUtils.damp(
      m.rotation.z,
      done ? 0 : 0.14 + Math.sin(t * 0.9) * 0.025,
      5,
      dt,
    );
  });
  return (
    <group ref={ref} rotation={[0, -0.5, 0.12]}>
      <RoundedBox args={[3.2, 2, 0.062]} radius={0.031} smoothness={5}>
        <meshStandardMaterial color="#16348a" roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 0, 0.0315]}>
        <planeGeometry args={[3.2, 2]} />
        <meshStandardMaterial map={face} alphaTest={0.4} roughness={0.42} />
      </mesh>
      <RoundedBox
        position={[-1.19, 0.15, 0.036]}
        args={[0.4, 0.296, 0.022]}
        radius={0.011}
      >
        <meshStandardMaterial
          color="#efd4a5"
          metalness={0.38}
          roughness={0.24}
        />
      </RoundedBox>
      {[0, 0.065, -0.065].map((y) => (
        <mesh key={y} position={[-1.19, 0.15 + y, 0.048]}>
          <boxGeometry args={[0.39, 0.005, 0.001]} />
          <meshBasicMaterial color="#956f46" />
        </mesh>
      ))}
    </group>
  );
}
export default function Card(props: Props) {
  const poster = <img src="/media/membership.png" alt="" />;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return poster;
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.1], fov: 32 }}
      fallback={poster}
    >
      <ambientLight intensity={1.7} />
      <directionalLight position={[-3, 4, 5]} intensity={2.1} />
      <Plastic {...props} />
    </Canvas>
  );
}
