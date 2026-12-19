import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { CoffeeCup, Steam, makeCoffeeTexture, useBeanGeometry, useBeanMaterial } from './parts';

const damp = THREE.MathUtils.damp;

/** Deterministic pseudo-random so bean layout is stable across renders. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

type Bean = { home: THREE.Vector3; pos: THREE.Vector3; vel: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; scale: number; phase: number };

function Beans({ count, animate, spread }: { count: number; animate: boolean; spread: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useBeanGeometry();
  const mat = useBeanMaterial();
  const pointer = useRef(new THREE.Vector3(99, 99, 0));
  const { camera } = useThree();

  const beans = useMemo<Bean[]>(() => {
    const r = rng(42);
    return Array.from({ length: count }, (_, i) => {
      // A loose ring around the cup, inside the arched frame
      const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const rad = (1.65 + r() * 1.25) * spread;
      const home = new THREE.Vector3(Math.cos(a) * rad, -0.35 + r() * (spread < 1 ? 1.9 : 2.6), Math.sin(a) * rad * 0.45 - 0.75);
      return {
        home,
        pos: home.clone().add(new THREE.Vector3(0, -4 - r() * 3, 0)),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
        spin: new THREE.Vector3((r() - 0.5) * 0.6, (r() - 0.5) * 0.8, (r() - 0.5) * 0.4),
        scale: (0.36 + r() * 0.3) * (spread < 1 ? 0.85 : 1),
        phase: r() * Math.PI * 2,
      };
    });
  }, [count, spread]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);

  useFrame((state, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const step = Math.min(dt, 1 / 30);
    // pointer projected onto the z=0 plane in the cup group's space
    ray.setFromCamera(state.pointer, camera);
    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (hit && mesh.parent) pointer.current.copy(mesh.parent.worldToLocal(hit));

    beans.forEach((b, i) => {
      if (animate) {
        const target = b.home.clone();
        target.y += Math.sin(t * 0.8 + b.phase) * 0.18;
        target.x += Math.cos(t * 0.5 + b.phase) * 0.08;
        // spring toward home (physics-inspired: velocity + damping)
        const force = target.sub(b.pos).multiplyScalar(5.5);
        // pointer repulsion
        const away = b.pos.clone().sub(pointer.current);
        away.z *= 0.3;
        const d = away.length();
        if (d < 1.3) force.add(away.normalize().multiplyScalar((1.3 - d) * 26));
        b.vel.addScaledVector(force, step).multiplyScalar(Math.pow(0.04, step));
        b.pos.addScaledVector(b.vel, step);
        b.rot.x += b.spin.x * step + b.vel.y * step * 0.4;
        b.rot.y += b.spin.y * step;
        b.rot.z += b.spin.z * step + b.vel.x * step * 0.4;
      } else {
        b.pos.copy(b.home);
      }
      dummy.position.copy(b.pos);
      dummy.rotation.copy(b.rot);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />;
}

function Rig({ animate }: { animate: boolean }) {
  const cup = useRef<THREE.Group>(null);
  const surface = useRef<THREE.Mesh>(null);
  const { viewport, camera, size } = useThree();
  const texture = useMemo(() => makeCoffeeTexture({ art: true, size: 1024 }), []);
  const small = size.width < 420;
  const enter = useRef(animate ? 0 : 1);

  useFrame((state, dt) => {
    const g = cup.current;
    if (!g) return;
    const scroll = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    if (animate) enter.current = Math.min(1, enter.current + dt / 2.2);
    const e = 1 - Math.pow(1 - enter.current, 4); // easeOutQuart

    // The canvas is the arched frame: centre the cup and fit saucer (~2.6 units wide) and
    // cup (~1.2 units tall) inside it, resting a little below the middle so the steam has room
    const fit = Math.min(viewport.width * 0.66 / 2.6, viewport.height * 0.36 / 1.2);
    const baseX = 0;
    const baseY = 0.25 - viewport.height * 0.12 - fit * 0.45;
    const px = animate ? state.pointer.x : 0;
    const py = animate ? state.pointer.y : 0;

    g.position.x = damp(g.position.x, baseX + px * 0.15, 4, dt);
    g.position.y = damp(g.position.y, baseY - (1 - e) * 2.5 + scroll * 0.4, 4, dt);
    const s = fit * (0.82 + e * 0.18);
    g.scale.setScalar(damp(g.scale.x, s, 5, dt));
    g.rotation.y = damp(g.rotation.y, -0.5 + px * 0.35 + (1 - e) * -1.4 + scroll * 0.8, 3, dt);
    g.rotation.x = damp(g.rotation.x, 0.06 - py * 0.12, 3, dt);
    if (surface.current && animate) surface.current.rotation.z += dt * 0.04;

    // Scroll: camera rises and leans in to look into the cup
    camera.position.y = damp(camera.position.y, 1.2 + scroll * 2.2, 4, dt);
    camera.position.z = damp(camera.position.z, 7.4 - scroll * 1.6, 4, dt);
    camera.lookAt(0, 0.25 + scroll * 0.3, 0);
  });

  return (
    <group ref={cup}>
      <CoffeeCup texture={texture} fill={0.86} surfaceRef={surface} />
      <Steam y={1.05} animate={animate} opacity={0.5} />
      <Beans count={small ? 12 : 18} animate={animate} spread={1} />
      <ContactShadows position={[0, -0.13, 0]} opacity={0.55} scale={7} blur={2.6} far={2.5} color="#120804" frames={animate ? Infinity : 1} />
    </group>
  );
}

export default function HeroScene({ animate = true, onReady }: { animate?: boolean; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [dpr, setDpr] = useState<[number, number]>([1, 1.75]);

  // Pause rendering when the hero is off-screen
  useEffect(() => {
    if (!wrap.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={dpr}
        frameloop={visible ? (animate ? 'always' : 'demand') : 'never'}
        camera={{ position: [0, 1.2, 7.4], fov: 34, near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          onReady?.();
        }}
        aria-hidden
      >
        <PerformanceMonitor onDecline={() => setDpr([1, 1])} />
        <ambientLight intensity={0.25} color="#ffe8cf" />
        <directionalLight position={[-4, 6, 5]} intensity={2.2} color="#ffe2c0" />
        <directionalLight position={[5, 2, -4]} intensity={1.6} color="#d08a4c" />
        <pointLight position={[0, 3, 2]} intensity={6} distance={8} color="#ffd9a8" />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={3} color="#fff1df" position={[-3, 3, 4]} scale={[4, 2, 1]} />
          <Lightformer form="rect" intensity={2} color="#e0a46a" position={[4, 1, -2]} scale={[3, 3, 1]} />
          <Lightformer form="circle" intensity={1.5} color="#ffffff" position={[0, 5, 0]} scale={2} />
        </Environment>
        <Rig animate={animate} />
      </Canvas>
    </div>
  );
}
