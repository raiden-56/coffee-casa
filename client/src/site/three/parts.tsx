/**
 * Procedural coffee-scene building blocks — no external models or HDR downloads.
 * All geometry is generated once and memoised; materials are physically based.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Cup profile
// ---------------------------------------------------------------------------
const OUTER = new THREE.CubicBezierCurve(new THREE.Vector2(0.6, 0.05), new THREE.Vector2(0.64, 0.62), new THREE.Vector2(0.99, 0.66), new THREE.Vector2(1.0, 1.08));
const INNER = new THREE.CubicBezierCurve(new THREE.Vector2(0.955, 1.08), new THREE.Vector2(0.94, 0.7), new THREE.Vector2(0.6, 0.62), new THREE.Vector2(0.55, 0.13));

export const CUP_RIM_Y = 1.1;

function sampleRadius(curve: THREE.CubicBezierCurve, y: number) {
  const pts = curve.getSpacedPoints(80);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if ((y - a.y) * (y - b.y) <= 0) {
      const t = (y - a.y) / (b.y - a.y || 1);
      return a.x + (b.x - a.x) * t;
    }
  }
  return pts[pts.length - 1].x;
}
export const innerRadiusAt = (y: number) => sampleRadius(INNER, y);
export const outerRadiusAt = (y: number) => sampleRadius(OUTER, y);

export function useCupGeometry() {
  return useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.5, 0),
      new THREE.Vector2(0.57, 0.012),
      ...OUTER.getPoints(48),
      new THREE.Vector2(0.997, 1.1),
      new THREE.Vector2(0.978, 1.104),
      new THREE.Vector2(0.96, 1.095),
      ...INNER.getPoints(48),
      new THREE.Vector2(0.45, 0.13),
      new THREE.Vector2(0, 0.13),
    ];
    const cup = new THREE.LatheGeometry(pts, 128);
    cup.computeVertexNormals();

    // Ear-shaped handle that meets the wall
    const top = 0.9;
    const bottom = 0.34;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(outerRadiusAt(top) - 0.04, top, 0),
      new THREE.Vector3(outerRadiusAt(top) + 0.32, top + 0.04, 0),
      new THREE.Vector3(outerRadiusAt(top) + 0.5, top - 0.2, 0),
      new THREE.Vector3(outerRadiusAt(bottom) + 0.52, bottom + 0.1, 0),
      new THREE.Vector3(outerRadiusAt(bottom) + 0.22, bottom - 0.04, 0),
      new THREE.Vector3(outerRadiusAt(bottom) - 0.04, bottom, 0),
    ]);
    const handle = new THREE.TubeGeometry(curve, 96, 0.068, 20, false);
    handle.scale(1, 1, 0.78);

    const saucerPts = [
      new THREE.Vector2(0, 0.02),
      new THREE.Vector2(0.6, 0.02),
      new THREE.Vector2(0.66, 0),
      new THREE.Vector2(0.74, 0),
      new THREE.Vector2(0.8, 0.05),
      new THREE.Vector2(1.25, 0.1),
      new THREE.Vector2(1.52, 0.19),
      new THREE.Vector2(1.66, 0.25),
      new THREE.Vector2(1.67, 0.27),
      new THREE.Vector2(1.63, 0.275),
      new THREE.Vector2(1.5, 0.23),
      new THREE.Vector2(1.22, 0.15),
      new THREE.Vector2(0.72, 0.11),
      new THREE.Vector2(0, 0.11),
    ];
    const saucer = new THREE.LatheGeometry(saucerPts, 128);
    saucer.computeVertexNormals();
    return { cup, handle, saucer };
  }, []);
}

export function useCeramic(color = '#f3ebe0') {
  return useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.3,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        sheen: 0.2,
        sheenColor: new THREE.Color('#fff4e6'),
      }),
    [color],
  );
}

// ---------------------------------------------------------------------------
// Coffee surface (crema + latte art) as a canvas texture
// ---------------------------------------------------------------------------
export function makeCoffeeTexture({ art = true, size = 512 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const s = size / 2;
  const g = ctx.createRadialGradient(s, s, 0, s, s, s);
  if (art) {
    g.addColorStop(0, '#b98257');
    g.addColorStop(0.55, '#8e5532');
    g.addColorStop(0.86, '#5c311b');
    g.addColorStop(1, '#3a1d10');
  } else {
    g.addColorStop(0, '#7a4423');
    g.addColorStop(0.7, '#4d2614');
    g.addColorStop(1, '#2a140b');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // crema speckle
  for (let i = 0; i < 2200; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * s;
    ctx.fillStyle = `rgba(${art ? '235,200,160' : '190,120,70'},${Math.random() * 0.12})`;
    ctx.beginPath();
    ctx.arc(s + Math.cos(a) * r, s + Math.sin(a) * r, Math.random() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (art) {
    // Rosetta: crescent "smiles" that shrink toward the top, a small heart, and a thin pulled-through stem
    ctx.save();
    ctx.translate(s, s);
    ctx.filter = `blur(${size / 300}px)`;
    ctx.fillStyle = '#fbf3e6';
    const leaves = 8;
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      const y = s * 0.5 - t * s * 0.86; // bottom (wide) → top (narrow)
      const w = s * (0.56 - t * 0.38);
      const h = s * (0.16 - t * 0.06);
      ctx.beginPath();
      ctx.moveTo(-w, y - h * 0.35);
      ctx.bezierCurveTo(-w * 0.55, y + h * 1.25, w * 0.55, y + h * 1.25, w, y - h * 0.35);
      ctx.bezierCurveTo(w * 0.5, y + h * 0.45, -w * 0.5, y + h * 0.45, -w, y - h * 0.35);
      ctx.fill();
    }
    // heart cap
    const hy = -s * 0.5;
    const hs = s * 0.13;
    ctx.beginPath();
    ctx.moveTo(0, hy + hs * 1.1);
    ctx.bezierCurveTo(-hs * 1.6, hy + hs * 0.2, -hs * 0.9, hy - hs * 1.1, 0, hy - hs * 0.35);
    ctx.bezierCurveTo(hs * 0.9, hy - hs * 1.1, hs * 1.6, hy + hs * 0.2, 0, hy + hs * 1.1);
    ctx.fill();
    // stem
    ctx.filter = 'none';
    ctx.strokeStyle = 'rgba(142,85,50,0.9)';
    ctx.lineWidth = size / 260;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.62);
    ctx.lineTo(0, hy + hs * 0.6);
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------------
// Coffee bean geometry: flattened ellipsoid with a centre crease
// ---------------------------------------------------------------------------
export function useBeanGeometry() {
  return useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 40, 28);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // flat side on +z, crease along y on that side
      if (v.z > 0) {
        v.z *= 0.45;
        const crease = Math.exp(-(v.x * v.x) / 0.012) * 0.32 * Math.min(1, v.z * 4);
        v.z -= crease;
      } else {
        v.z *= 0.8;
      }
      // a gentle S-curve to the crease line
      v.x += Math.sin(v.y * 2.2) * 0.05;
      p.setXYZ(i, v.x * 0.34, v.y * 0.47, v.z * 0.3);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);
}

export function useBeanMaterial() {
  return useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#4a2717',
        roughness: 0.42,
        clearcoat: 0.55,
        clearcoatRoughness: 0.35,
        sheen: 0.4,
        sheenColor: new THREE.Color('#8a4a24'),
      }),
    [],
  );
}

// ---------------------------------------------------------------------------
// Steam: noise-driven wisps on camera-facing planes
// ---------------------------------------------------------------------------
const steamVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime * 0.6 + uSeed;
    p.x += (sin(p.y * 2.1 - t * 1.7) * 0.13 + sin(p.y * 4.7 - t * 2.4) * 0.05) * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const steamFragment = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    float t = uTime * 0.32;
    vec2 q = vec2(vUv.x * 2.6 + uSeed * 3.1, vUv.y * 1.9 - t * 1.4);
    float n = fbm(q + fbm(q * 1.7 + t) * 0.6);
    float wisp = smoothstep(0.45, 0.82, n);
    float edge = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x);
    float vfade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.4, vUv.y);
    gl_FragColor = vec4(uColor, wisp * edge * vfade * uOpacity);
  }
`;

export function Steam({ count = 3, height = 2.6, width = 1.3, opacity = 0.55, y = 1.1, animate = true }: { count?: number; height?: number; width?: number; opacity?: number; y?: number; animate?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const materials = useMemo(
    () =>
      Array.from({ length: count }, (_, i) =>
        new THREE.ShaderMaterial({
          vertexShader: steamVertex,
          fragmentShader: steamFragment,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: { value: i * 3.7 },
            uSeed: { value: i * 1.37 + 0.4 },
            uOpacity: { value: opacity * (1 - i * 0.15) },
            uColor: { value: new THREE.Color('#fff6ea') },
          },
        }),
      ),
    [count, opacity],
  );
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 1, 48);
    g.translate(0, height / 2, 0);
    return g;
  }, [width, height]);

  useFrame(({ camera }, dt) => {
    if (!group.current) return;
    if (animate) for (const m of materials) m.uniforms.uTime.value += dt;
    // face the camera around the vertical axis only
    group.current.children.forEach((child, i) => {
      const wp = child.getWorldPosition(new THREE.Vector3());
      child.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) + i * 0.25;
    });
  });

  return (
    <group ref={group} position={[0, y, 0]}>
      {materials.map((m, i) => (
        <mesh key={i} geometry={geo} material={m} position={[(i - (count - 1) / 2) * 0.18, 0, (i % 2) * 0.1]} scale={[1 - i * 0.12, 1 + i * 0.1, 1]} />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Cup assembly
// ---------------------------------------------------------------------------
export function CoffeeCup({
  fill = 0.82,
  texture,
  surfaceRef,
  liquidColor,
}: {
  /** 0..1 fill height inside the cup */
  fill?: number;
  texture?: THREE.Texture;
  surfaceRef?: React.RefObject<THREE.Mesh | null>;
  liquidColor?: string;
}) {
  const { cup, handle, saucer } = useCupGeometry();
  const ceramic = useCeramic();
  const fallbackTex = useMemo(() => (texture ? null : makeCoffeeTexture()), [texture]);
  const y = 0.13 + fill * (1.04 - 0.13);
  const r = innerRadiusAt(y) - 0.004;
  return (
    <group>
      <mesh geometry={saucer} material={ceramic} position={[0, -0.12, 0]} />
      <group position={[0, 0, 0]}>
        <mesh geometry={cup} material={ceramic} />
        <mesh geometry={handle} material={ceramic} />
        {/* gilt rim */}
        <mesh position={[0, CUP_RIM_Y - 0.003, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.98, 0.011, 12, 160]} />
          <meshStandardMaterial color="#c99a5c" metalness={1} roughness={0.28} />
        </mesh>
        {fill > 0.01 && (
          <mesh ref={surfaceRef} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[r, 96]} />
            <meshPhysicalMaterial
              map={texture ?? fallbackTex ?? undefined}
              color={liquidColor ?? '#ffffff'}
              roughness={0.22}
              clearcoat={0.7}
              clearcoatRoughness={0.15}
              transparent={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}
