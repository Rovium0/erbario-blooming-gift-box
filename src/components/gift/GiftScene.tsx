import { ContactShadows, Environment, Lightformer, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import carta from "@/assets/carta.jpg.asset.json";
import paglia from "@/assets/paglia.jpg.asset.json";
import parete from "@/assets/parete.jpg.asset.json";
import { BOWS, LINES, POTPOURRI, PRODUCT_BY_ID, type BowId, type PotpourriId } from "@/lib/gift/catalog";
import { BED_HEIGHT, type PackResult, type Placement } from "@/lib/gift/packing";

/** One scene unit is 10 cm. */
const U = 0.1;
const WALL = 0.03;
const LID = 0.03;
const LID_GAP = 0.012;
const BED_Y = BED_HEIGHT * U;

// Scroll stage at which each part appears (0 = straw, 1 = pot-pourri, 2 = products, 3 = bow, 4 = cart).
const POTPOURRI_IN: [number, number] = [0.3, 0.9];
const PRODUCTS_IN: [number, number] = [1.4, 1.95];
const LID_IN: [number, number] = [2.2, 2.8];
const BOW_IN: [number, number] = [2.75, 3.0];

type Key = { pos: [number, number, number]; rot: number };
const KEYS: Key[] = [
  { pos: [3.3, 3.5, 4.7], rot: 0.5 },
  { pos: [0, 5.6, 3.9], rot: -0.25 },
  { pos: [0, 7.4, 1.7], rot: 0 },
  { pos: [2.7, 4.4, 4.8], rot: 0.42 },
  { pos: [-2.9, 3.4, 5.2], rot: -0.5 },
];
const FALLBACK_KEY: Key = { pos: [3.3, 3.5, 4.7], rot: 0.5 };
const keyAt = (i: number): Key => KEYS[Math.max(0, Math.min(KEYS.length - 1, i))] ?? FALLBACK_KEY;

const smooth = (range: [number, number], v: number) => THREE.MathUtils.smoothstep(v, range[0], range[1]);

export type ScrollRef = { stage: number };

type SceneProps = {
  scroll: ScrollRef;
  potpourri: PotpourriId;
  bow: BowId;
  pack: PackResult;
  onReady: () => void;
};

function bumpyPlane(amp: number, seed: number) {
  const g = new THREE.PlaneGeometry(1, 1, 44, 44);
  const p = g.attributes["position"] as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const n =
      Math.sin(x * 23 + seed) * Math.cos(y * 19 + seed * 1.3) * 0.5 +
      Math.sin((x + y) * 41 + seed) * 0.3 +
      Math.sin(x * 67 - y * 53) * 0.2;
    p.setZ(i, n * amp);
  }
  g.computeVertexNormals();
  return g;
}

/** A ribbon loop: starts and ends at the knot, reaches out along +x and stands up along +y. */
function loopGeometry(length: number, height: number, width: number) {
  const seg = 40;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const x = (length * (1 - Math.cos(t * Math.PI * 2))) / 2;
    const reach = x / length;
    const y = height * Math.sin(t * Math.PI * 2) * (0.35 + 0.65 * reach) + reach * height * 0.95 + 0.02;
    const w = (width * (0.4 + 0.6 * Math.sin(t * Math.PI))) / 2;
    pos.push(x, y, -w, x, y, w);
    if (i < seg) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A ribbon tail lying on the lid, with a swallow-tail end. */
function tailGeometry(length: number, width: number) {
  const seg = 24;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const x = t * length;
    const y = 0.015 + 0.05 * Math.sin(t * Math.PI * 1.6) * (1 - t * 0.6);
    const w = (width * (0.5 + 0.5 * Math.min(1, t * 4))) / 2;
    const cut = i === seg ? length * 0.12 : 0;
    pos.push(x, y, -w, x - cut, y, 0, x, y, w);
    if (i < seg) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function labelTexture(pattern: THREE.Texture, name: string, detail: string, w: number, d: number) {
  const cw = 512;
  const ch = Math.round(Math.max(256, Math.min(1400, (512 * d) / w)));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = pattern.image as CanvasImageSource & { width: number; height: number };
    const s = Math.max(cw / img.width, ch / img.height);
    ctx.drawImage(img, (cw - img.width * s) / 2, (ch - img.height * s) / 2, img.width * s, img.height * s);
    const words = name.split(" ");
    const lines = words.length > 1 && name.length > 11 ? words : [name];
    const nameSize = 58;
    const panelH = 150 + lines.length * (nameSize + 6);
    const panelW = cw * 0.84;
    const px = (cw - panelW) / 2;
    const py = (ch - panelH) / 2;
    ctx.fillStyle = "rgba(252, 248, 238, 0.95)";
    ctx.fillRect(px, py, panelW, panelH);
    ctx.strokeStyle = "rgba(60, 84, 60, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 10, py + 10, panelW - 20, panelH - 20);
    ctx.fillStyle = "#2f4632";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 25px 'Jost', 'Helvetica Neue', sans-serif";
    ctx.fillText("L ’ E R B A R I O", cw / 2, py + 46);
    ctx.font = `600 ${nameSize}px 'Cormorant Garamond', Georgia, serif`;
    lines.forEach((line, i) => ctx.fillText(line, cw / 2, py + 108 + i * (nameSize + 6)));
    ctx.font = "400 26px 'Jost', 'Helvetica Neue', sans-serif";
    ctx.fillText(detail, cw / 2, py + panelH - 40);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function ProductBox({ placement, pattern, scroll }: { placement: Placement; pattern: THREE.Texture; scroll: ScrollRef }) {
  const ref = useRef<THREE.Group>(null);
  const first = useRef(true);
  const product = PRODUCT_BY_ID[placement.productId];
  const name = product?.name ?? "";
  const detail = product?.detail ?? "";

  const materials = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ map: pattern, roughness: 0.62 });
    const top = new THREE.MeshStandardMaterial({
      map: labelTexture(pattern, name, detail, placement.w, placement.d),
      roughness: 0.55,
    });
    return [side, side, top, side, side, side];
  }, [pattern, name, detail, placement.w, placement.d]);

  useEffect(
    () => () => {
      materials[2]?.map?.dispose();
      materials[0]?.dispose();
      materials[2]?.dispose();
    },
    [materials],
  );

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const shown = smooth(PRODUCTS_IN, scroll.stage);
    const restY = BED_Y - 0.035 + (placement.h * U) / 2;
    const targetY = restY + (1 - shown) * 3.2;
    if (first.current) {
      first.current = false;
      g.position.set(placement.x * U, restY + 3.2, placement.z * U);
    }
    g.position.x = THREE.MathUtils.damp(g.position.x, placement.x * U, 7, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, placement.z * U, 7, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 6, dt);
    g.rotation.z = (g.position.y - restY) * 0.12;
    g.visible = g.position.y < restY + 3.1;
  });

  return (
    <group ref={ref}>
      <mesh castShadow receiveShadow material={materials}>
        <boxGeometry args={[placement.w * U, placement.h * U, placement.d * U]} />
      </mesh>
    </group>
  );
}

function Pack({ scroll, potpourri, bow, pack, onReady }: SceneProps) {
  const { camera, size } = useThree();
  const reduceMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const [strawTex, wallTex, paperTex] = useTexture([paglia.url, parete.url, carta.url]);
  const ppTextures = useTexture(POTPOURRI.map((p) => p.image));
  const lineTextures = useTexture(LINES.map((l) => l.image));

  const paper = useMemo(() => {
    const make = () => {
      const t = paperTex.clone();
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return { top: make(), sideX: make(), sideZ: make() };
  }, [paperTex]);

  useMemo(() => {
    for (const t of [strawTex, wallTex, ...ppTextures, ...lineTextures]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    }
    wallTex.wrapS = THREE.MirroredRepeatWrapping;
  }, [strawTex, wallTex, ppTextures, lineTextures]);

  const strawGeo = useMemo(() => bumpyPlane(0.018, 1.7), []);
  const ppGeo = useMemo(() => bumpyPlane(0.045, 4.2), []);
  const bowGeo = useMemo(
    () => ({ big: loopGeometry(0.82, 0.24, 0.3), small: loopGeometry(0.5, 0.2, 0.22), tail: tailGeometry(0.88, 0.26) }),
    [],
  );

  const bowColors = useMemo(() => {
    const base = new THREE.Color(BOWS.find((b) => b.id === bow)?.color ?? "#e59ab0");
    return { base, light: base.clone().offsetHSL(0, -0.05, 0.1), dark: base.clone().offsetHSL(0.01, 0.04, -0.1) };
  }, [bow]);

  const ppIndex = Math.max(0, POTPOURRI.findIndex((p) => p.id === potpourri));
  const ppTex = ppTextures[ppIndex] ?? ppTextures[0];
  const pulse = useRef(0);
  const lastPp = useRef(potpourri);
  useEffect(() => {
    if (lastPp.current !== potpourri) {
      lastPp.current = potpourri;
      pulse.current = 1;
    }
  }, [potpourri]);

  const dims = useRef({ w: pack.size.w * U, d: pack.size.d * U, h: pack.height * U });
  const frames = useRef(0);

  const root = useRef<THREE.Group>(null);
  const bottom = useRef<THREE.Mesh>(null);
  const wallN = useRef<THREE.Mesh>(null);
  const wallS = useRef<THREE.Mesh>(null);
  const wallE = useRef<THREE.Mesh>(null);
  const wallW = useRef<THREE.Mesh>(null);
  const straw = useRef<THREE.Mesh>(null);
  const pp = useRef<THREE.Mesh>(null);
  const lid = useRef<THREE.Group>(null);
  const lidTop = useRef<THREE.Mesh>(null);
  const lidN = useRef<THREE.Mesh>(null);
  const lidS = useRef<THREE.Mesh>(null);
  const lidE = useRef<THREE.Mesh>(null);
  const lidW = useRef<THREE.Mesh>(null);
  const bandX = useRef<THREE.Mesh>(null);
  const bandZ = useRef<THREE.Mesh>(null);
  const bowGroup = useRef<THREE.Group>(null);
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const stage = scroll.stage;
    const a = dims.current;
    a.w = THREE.MathUtils.damp(a.w, pack.size.w * U, 5, dt);
    a.d = THREE.MathUtils.damp(a.d, pack.size.d * U, 5, dt);
    a.h = THREE.MathUtils.damp(a.h, pack.height * U, 5, dt);
    const { w, d, h } = a;

    bottom.current?.scale.set(w + WALL * 2, WALL, d + WALL * 2);
    bottom.current?.position.set(0, WALL / 2, 0);
    const wallH = h + WALL;
    wallN.current?.scale.set(w + WALL * 2, wallH, WALL);
    wallN.current?.position.set(0, wallH / 2, -(d + WALL) / 2);
    wallS.current?.scale.set(w + WALL * 2, wallH, WALL);
    wallS.current?.position.set(0, wallH / 2, (d + WALL) / 2);
    wallE.current?.scale.set(WALL, wallH, d);
    wallE.current?.position.set((w + WALL) / 2, wallH / 2, 0);
    wallW.current?.scale.set(WALL, wallH, d);
    wallW.current?.position.set(-(w + WALL) / 2, wallH / 2, 0);
    wallTex.repeat.set(Math.max(1, Math.round(w / 2.4)), 1);

    straw.current?.scale.set(w, d, 1);
    const rise = smooth(POTPOURRI_IN, stage);
    pulse.current = THREE.MathUtils.damp(pulse.current, 0, 5, dt);
    if (pp.current) {
      pp.current.scale.set(w, d, 1 + pulse.current * 0.8);
      pp.current.position.y = THREE.MathUtils.lerp(0.09, BED_Y, rise) + pulse.current * 0.05;
      pp.current.visible = rise > 0.001;
    }

    const close = smooth(LID_IN, stage);
    const lw = w + WALL * 2 + LID_GAP * 2;
    const ld = d + WALL * 2 + LID_GAP * 2;
    const skirt = h;
    if (lid.current) {
      lid.current.visible = close > 0.001;
      lid.current.position.set((1 - close) * 0.8, wallH + 0.004 + (1 - close) * 4.2, (1 - close) * -0.6);
      lid.current.rotation.set((1 - close) * 0.35, 0, (1 - close) * -0.3);
    }
    lidTop.current?.scale.set(lw + LID * 2, LID, ld + LID * 2);
    lidTop.current?.position.set(0, LID / 2, 0);
    const sy = LID - (skirt + LID) / 2;
    lidN.current?.scale.set(lw + LID * 2, skirt + LID, LID);
    lidN.current?.position.set(0, sy, -(ld + LID) / 2);
    lidS.current?.scale.set(lw + LID * 2, skirt + LID, LID);
    lidS.current?.position.set(0, sy, (ld + LID) / 2);
    lidE.current?.scale.set(LID, skirt + LID, ld);
    lidE.current?.position.set((lw + LID) / 2, sy, 0);
    lidW.current?.scale.set(LID, skirt + LID, ld);
    lidW.current?.position.set(-(lw + LID) / 2, sy, 0);
    paper.top.repeat.set(lw / 2.4, ld / 3.2);
    paper.sideX.repeat.set(lw / 2.4, skirt / 3.2);
    paper.sideZ.repeat.set(ld / 2.4, skirt / 3.2);

    const tie = smooth(BOW_IN, stage);
    const bs = THREE.MathUtils.clamp(w / 2.0, 1, 1.55);
    if (bandX.current) {
      bandX.current.visible = tie > 0.001;
      bandX.current.scale.set((lw + LID * 2 + 0.02) * tie, skirt + LID + 0.02, 0.3 * bs);
      bandX.current.position.set(0, sy, 0);
    }
    if (bandZ.current) {
      bandZ.current.visible = tie > 0.001;
      bandZ.current.scale.set(0.3 * bs, skirt + LID + 0.024, (ld + LID * 2 + 0.02) * tie);
      bandZ.current.position.set(0, sy, 0);
    }
    if (bowGroup.current) {
      const pop = tie * (1 + 0.18 * Math.sin(tie * Math.PI));
      bowGroup.current.visible = tie > 0.001;
      bowGroup.current.scale.setScalar(Math.max(0.0001, pop * bs));
      bowGroup.current.position.set(0, LID + 0.02, 0);
    }

    const i = Math.floor(stage);
    const f = THREE.MathUtils.smoothstep(stage - i, 0, 1);
    const k0 = keyAt(i);
    const k1 = keyAt(i + 1);
    const aspect = size.width / Math.max(1, size.height);
    const zoom = THREE.MathUtils.lerp(1, 1.5, (w - 2.0) / 1.7) * Math.max(1, 1.12 / aspect);
    camera.position.set(
      THREE.MathUtils.lerp(k0.pos[0], k1.pos[0], f) * zoom,
      THREE.MathUtils.lerp(k0.pos[1], k1.pos[1], f) * zoom,
      THREE.MathUtils.lerp(k0.pos[2], k1.pos[2], f) * zoom,
    );
    look.set(0, h * 0.45, 0);
    camera.lookAt(look);
    if (root.current) {
      const sway = reduceMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.1;
      root.current.rotation.y = THREE.MathUtils.lerp(k0.rot, k1.rot, f) + sway;
    }

    frames.current += 1;
    if (frames.current === 3) onReady();
  });

  const loopAngles = [20, 78, 142, 200, 258, 322];

  return (
    <group ref={root}>
      <mesh ref={bottom} receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#2f4a2c" roughness={0.8} />
      </mesh>
      {[wallN, wallS, wallE, wallW].map((r, i) => (
        <mesh key={i} ref={r} castShadow receiveShadow>
          <boxGeometry />
          <meshStandardMaterial map={wallTex} roughness={0.7} />
        </mesh>
      ))}

      <mesh ref={straw} geometry={strawGeo} rotation-x={-Math.PI / 2} position-y={0.16} receiveShadow>
        <meshStandardMaterial map={strawTex} bumpMap={strawTex} bumpScale={3} roughness={0.95} />
      </mesh>
      <mesh ref={pp} geometry={ppGeo} rotation-x={-Math.PI / 2} receiveShadow>
        {ppTex ? <meshStandardMaterial map={ppTex} bumpMap={ppTex} bumpScale={5} roughness={0.85} /> : null}
      </mesh>

      {pack.placements.map((p) => {
        const product = PRODUCT_BY_ID[p.productId];
        const tex = lineTextures[LINES.findIndex((l) => l.id === product?.line)] ?? lineTextures[0];
        return tex ? <ProductBox key={p.uid} placement={p} pattern={tex} scroll={scroll} /> : null;
      })}

      <group ref={lid} visible={false}>
        <mesh ref={lidTop} castShadow>
          <boxGeometry />
          <meshStandardMaterial map={paper.top} roughness={0.6} />
        </mesh>
        {[lidN, lidS].map((r, i) => (
          <mesh key={`x${i}`} ref={r} castShadow>
            <boxGeometry />
            <meshStandardMaterial map={paper.sideX} roughness={0.6} />
          </mesh>
        ))}
        {[lidE, lidW].map((r, i) => (
          <mesh key={`z${i}`} ref={r} castShadow>
            <boxGeometry />
            <meshStandardMaterial map={paper.sideZ} roughness={0.6} />
          </mesh>
        ))}
        <mesh ref={bandX} visible={false}>
          <boxGeometry />
          <meshPhysicalMaterial color={bowColors.base} roughness={0.38} sheen={1} sheenRoughness={0.35} sheenColor={bowColors.light} />
        </mesh>
        <mesh ref={bandZ} visible={false}>
          <boxGeometry />
          <meshPhysicalMaterial color={bowColors.dark} roughness={0.38} sheen={1} sheenRoughness={0.35} sheenColor={bowColors.light} />
        </mesh>
        <group ref={bowGroup} visible={false}>
          {loopAngles.map((deg, i) => (
            <mesh key={deg} geometry={bowGeo.big} rotation={[i % 2 === 0 ? 0.35 : -0.3, THREE.MathUtils.degToRad(deg), 0]} castShadow>
              <meshPhysicalMaterial
                color={i % 3 === 0 ? bowColors.base : i % 3 === 1 ? bowColors.dark : bowColors.light}
                side={THREE.DoubleSide}
                roughness={0.36}
                sheen={1}
                sheenRoughness={0.3}
                sheenColor={bowColors.light}
              />
            </mesh>
          ))}
          {[50, 170, 290].map((deg) => (
            <mesh key={deg} geometry={bowGeo.small} position-y={0.06} rotation={[0.2, THREE.MathUtils.degToRad(deg), 0.35]} castShadow>
              <meshPhysicalMaterial color={bowColors.light} side={THREE.DoubleSide} roughness={0.34} sheen={1} sheenColor="#ffffff" />
            </mesh>
          ))}
          {[110, 232].map((deg, i) => (
            <mesh key={deg} geometry={bowGeo.tail} rotation-y={THREE.MathUtils.degToRad(deg)}>
              <meshPhysicalMaterial color={i === 0 ? bowColors.dark : bowColors.base} side={THREE.DoubleSide} roughness={0.38} sheen={1} sheenColor={bowColors.light} />
            </mesh>
          ))}
          <mesh position-y={0.1} scale={[0.15, 0.11, 0.15]} castShadow>
            <sphereGeometry args={[1, 24, 16]} />
            <meshPhysicalMaterial color={bowColors.dark} roughness={0.4} sheen={1} sheenColor={bowColors.light} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function GiftScene(props: SceneProps) {
  return (
    <Canvas shadows dpr={[1, 1.75]} gl={{ alpha: true, antialias: true }} camera={{ fov: 34, near: 0.5, far: 60, position: [3.3, 3.5, 4.7] }}>
      <directionalLight
        position={[3.5, 7, 4]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.03}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
        shadow-camera-far={24}
      />
      <Environment resolution={256} environmentIntensity={0.75}>
        <Lightformer form="rect" intensity={2.4} color="#fff6e6" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffe9cc" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#e6f0e2" position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#ffffff" position={[0, 2, 7]} rotation-y={Math.PI} scale={[8, 3, 1]} />
      </Environment>
      <Suspense fallback={null}>
        <Pack {...props} />
      </Suspense>
      <ContactShadows position={[0, -0.005, 0]} scale={14} blur={2.6} far={3} opacity={0.38} color="#3b3324" />
    </Canvas>
  );
}
