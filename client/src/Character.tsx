import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  useGLTF,
  PerformanceMonitor,
} from "@react-three/drei";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  Component,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

function Sculpture({
  progress,
  chrome,
  active,
  onReady,
}: {
  progress: React.RefObject<number>;
  chrome: boolean;
  active: boolean;
  onReady: () => void;
}) {
  const { scene } = useGLTF("/media/" + (chrome ? "chrome" : "guide") + ".glb");
  const object = useMemo(() => clone(scene), [scene]);
  const group = useRef<THREE.Group>(null),
    cloud = useRef<THREE.Points>(null),
    aim = useRef({ x: 0, y: 0 }),
    elapsed = useRef(0),
    ready = useRef(false);
  const canvas = useThree((s) => s.gl.domElement);
  const viewport = useThree((s) => s.viewport);
  const rig = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    let skin: THREE.Mesh | undefined;
    object.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        skin = o;
        const mat = chrome
          ? new THREE.MeshStandardMaterial({
              color: "#8294b8",
              metalness: 0.96,
              roughness: 0.17,
            })
          : (o.material as THREE.MeshStandardMaterial).clone();
        mat.transparent = true;
        mat.side = THREE.FrontSide;
        if (!chrome) {
          mat.roughness = Math.max(0.7, mat.roughness);
          mat.metalness = 0;
        }
        mat.envMapIntensity = chrome ? 1.25 : 0.46;
        o.material = mat;
        mats.push(mat);
      }
    });
    const sampler = new MeshSurfaceSampler(skin!).build(),
      pos = new Float32Array(18000 * 3),
      v = new THREE.Vector3();
    for (let i = 0; i < pos.length; i += 3) {
      sampler.sample(v);
      v.toArray(pos, i);
    }
    return {
      mats,
      pos,
      head: object.getObjectByName("Head")!,
      neck: object.getObjectByName("Neck")!,
      torso: object.getObjectByName("Torso")!,
    };
  }, [object, chrome]);
  useEffect(() => {
    function move(e: PointerEvent) {
      if (!active) return;
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const narrow = box.width / box.height < 0.82 && !chrome;
      const x =
        (e.clientX - box.left) / box.width -
        (narrow ? (innerWidth < 640 ? 0.7 : 0.525) : 0.5);
      const y =
        (e.clientY - box.top) / box.height -
        (chrome ? 0.34 : narrow ? 0.46 : 0.27);
      aim.current.x = Math.tanh(x * 3.5);
      aim.current.y = Math.tanh(y * 3);
    }
    function reset() {
      aim.current = { x: 0, y: 0 };
    }
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("pointerup", touchEnd);
    window.addEventListener("pointercancel", reset);
    function touchEnd(e: PointerEvent) {
      if (e.pointerType !== "mouse") reset();
    }
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("pointerup", touchEnd);
      window.removeEventListener("pointercancel", reset);
      reset();
    };
  }, [active, canvas, chrome]);
  useEffect(() => () => rig.mats.forEach((m) => m.dispose()), [rig]);
  useFrame((_, dt) => {
    if (!active || !group.current || !cloud.current) return;
    const delta = Math.min(dt, 0.05);
    elapsed.current += delta;
    const time = elapsed.current,
      p = progress.current,
      blend = THREE.MathUtils.smoothstep(p, 0.095, 0.3),
      enter = THREE.MathUtils.smootherstep(time, 0, 1.18),
      follow =
        THREE.MathUtils.smoothstep(time, 0.14, 0.95) *
        (1 - THREE.MathUtils.smoothstep(p, 0.015, 0.17)),
      nod = Math.sin(Math.PI * THREE.MathUtils.smootherstep(time, 0.18, 1.05)),
      yaw =
        (chrome ? -0.16 : 0.14) * (1 - enter) +
        follow * (aim.current.x * 0.315 + Math.sin(time * 0.69) * 0.014),
      pitch =
        0.064 * nod +
        follow * (aim.current.y * 0.155 + Math.sin(time * 1.18) * 0.006);
    const damp = (from: number, to: number, k: number) =>
      THREE.MathUtils.damp(from, to, k, delta);
    rig.head.rotation.order = "YXZ";
    rig.head.rotation.y = damp(rig.head.rotation.y, yaw, 9);
    rig.head.rotation.x = damp(rig.head.rotation.x, pitch, 8);
    rig.head.rotation.z = damp(
      rig.head.rotation.z,
      (chrome ? 0 : -0.105) * (1 - blend) - yaw * 0.08,
      5,
    );
    rig.neck.rotation.y = damp(rig.neck.rotation.y, yaw * 0.26, 6);
    rig.neck.rotation.x = damp(rig.neck.rotation.x, pitch * 0.18, 5);
    rig.torso.rotation.y = damp(rig.torso.rotation.y, yaw * 0.105, 3.8);
    const mobile = viewport.width / viewport.height < 0.82 && !chrome;
    const scale = viewport.height * (mobile ? 0.285 : 0.395) * (1 + p * 0.65);
    group.current.scale.setScalar(scale);
    group.current.position.set(
      mobile ? viewport.width * (innerWidth < 640 ? 0.2 : 0.025) : 0,
      viewport.height * ((mobile ? -0.135 : -0.025) - 0.014 * (1 - enter)) +
        Math.sin(time * 1.3) * 0.0025,
      0,
    );
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    object.visible = blend < 0.995;
    rig.mats.forEach((m) => {
      m.opacity = 1 - blend;
      m.depthWrite = blend < 0.4;
    });
    cloud.current.visible = blend > 0.001;
    const m = cloud.current.material as THREE.ShaderMaterial;
    m.uniforms.opacity.value = blend * 0.94;
    m.uniforms.time.value = time;
    m.uniforms.spread.value = blend * (0.06 + 0.34 * p);
    m.uniforms.pixel.value = mobile ? 1.9 : 2.2;
    cloud.current.rotation.y = damp(
      cloud.current.rotation.y,
      blend * (Math.sin(time * 0.13) * 0.1 + aim.current.x * 0.07),
      5,
    );
  });
  return (
    <group ref={group}>
      <primitive object={object} />
      <points ref={cloud}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[rig.pos, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={useMemo(
            () => ({
              time: { value: 0 },
              spread: { value: 0 },
              opacity: { value: 0 },
              pixel: { value: 2 },
            }),
            [],
          )}
          vertexShader={`uniform float time,spread,pixel; varying float seed; void main(){seed=fract(sin(dot(position,vec3(12.9898,78.233,38.12)))*43758.5453);vec3 v=position;float drift=smoothstep(.57,1.,seed)*spread;v.x+=sin(position.y*4.+time*.38+seed*5.)*drift;v.z+=cos(position.x*4.+time*.31)*drift;v.y+=drift*seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);gl_PointSize=pixel*(.6+seed);}`}
          fragmentShader={`uniform float opacity;varying float seed;void main(){float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(.07,.22,.85),vec3(.48,.88,1.),seed),a*opacity*(.3+seed*.65));}`}
        />
      </points>
    </group>
  );
}
class Boundary extends Component<
  { children: ReactNode; fallback: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fallback();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function Character({
  progress,
  chrome = false,
}: {
  progress: React.RefObject<number>;
  chrome?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null),
    [active, setActive] = useState(true),
    [ready, setReady] = useState(false),
    [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, 1.5));
  const onReady = useMemo(() => () => setReady(true), []);
  useEffect(() => {
    const io = new IntersectionObserver(([v]) => setActive(v.isIntersecting));
    if (el.current) io.observe(el.current);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className={"stage-model " + (ready ? "loaded" : "")}
      ref={el}
      aria-hidden="true"
    >
      <img
        className="stage-poster"
        src={chrome ? "/media/chrome-poster.webp" : "/media/guide.webp"}
        alt=""
      />
      <Boundary fallback={() => setReady(false)}>
        <Canvas
          gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
          dpr={dpr}
          camera={{ position: [0, 0, 3.6], fov: 32 }}
          frameloop={active ? "always" : "never"}
          fallback={<span />}
        >
          <PerformanceMonitor
            onDecline={() => setDpr(1)}
            onFallback={() => setDpr(1)}
          />
          <ambientLight intensity={0.86} />
          <directionalLight position={[-3, 5, 4]} intensity={1.55} />
          <directionalLight
            position={[3, 2, -1]}
            color="#72a9ff"
            intensity={2.1}
          />
          <Suspense fallback={null}>
            <Environment resolution={128} frames={1}>
              <Lightformer
                intensity={2}
                scale={[4, 7, 1]}
                position={[-3, 2, 4]}
                rotation-y={0.6}
              />
              <Lightformer
                color="#436fff"
                intensity={8}
                scale={[1, 5, 1]}
                position={[3, 1, 2]}
                rotation-y={-0.8}
              />
            </Environment>
            <Sculpture
              progress={progress}
              chrome={chrome}
              active={active}
              onReady={onReady}
            />
          </Suspense>
        </Canvas>
      </Boundary>
    </div>
  );
}
