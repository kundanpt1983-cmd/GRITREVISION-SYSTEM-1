import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Play } from 'lucide-react';
import { CH_MAP } from '../data/questionBank';
import type { ChapterId } from '../types/grit';

type MolId = 'h2o' | 'ch4' | 'co2' | 'bf3' | 'benzene' | 'octahedral';

interface MoleculeMeta {
  id: MolId;
  name: string;
  formula: string;
  chapterId: ChapterId;
  geometry: string;
  angle: string;
  hybrid: string;
  fact: string;
}

const MOLECULES: MoleculeMeta[] = [
  {
    id: 'h2o',
    name: 'Water',
    formula: 'H₂O',
    chapterId: 'solutions',
    geometry: 'Bent (V-shaped)',
    angle: '104.5°',
    hybrid: 'sp³ (2 lone pairs)',
    fact: 'Strong H-bonding creates anomalous ice density and high boiling point (100 °C).',
  },
  {
    id: 'ch4',
    name: 'Methane',
    formula: 'CH₄',
    chapterId: 'mole',
    geometry: 'Tetrahedral',
    angle: '109.5°',
    hybrid: 'sp³',
    fact: 'Zero dipole moment due to perfect symmetry; 16 g = 1 mol = Nₐ molecules.',
  },
  {
    id: 'co2',
    name: 'Carbon Dioxide',
    formula: 'CO₂',
    chapterId: 'thermo',
    geometry: 'Linear',
    angle: '180°',
    hybrid: 'sp',
    fact: 'Sublimes at 1 atm; solid-liquid fusion boundary slopes right (dP/dT > 0).',
  },
  {
    id: 'bf3',
    name: 'Boron Trifluoride',
    formula: 'BF₃',
    chapterId: 'eqm',
    geometry: 'Trigonal Planar',
    angle: '120°',
    hybrid: 'sp²',
    fact: 'Electron-deficient Lewis acid (empty 2p orbital accepts lone pair from NH₃).',
  },
  {
    id: 'benzene',
    name: 'Benzene',
    formula: 'C₆H₆',
    chapterId: 'kinetics',
    geometry: 'Planar Hexagonal',
    angle: '120°',
    hybrid: 'sp² (delocalized π)',
    fact: 'All 6 C–C bonds are equal (1.39 Å) due to resonance stabilization.',
  },
  {
    id: 'octahedral',
    name: 'Hexacyano / Aquo Complex',
    formula: 'ML₆',
    chapterId: 'electro',
    geometry: 'Octahedral',
    angle: '90° / 180°',
    hybrid: 'd²sp³ / sp³d²',
    fact: 'Classic coordination geometry in redox couples like [Fe(CN)₆]³⁻/⁴⁻.',
  },
];

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function addBond(
  grp: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
  mat: THREE.Material,
  double = false
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

  if (!double) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    m.position.copy(mid);
    m.quaternion.copy(q);
    grp.add(m);
  } else {
    const holder = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, len, 12), mat);
    m1.position.x = r * 1.15;
    const m2 = m1.clone();
    m2.position.x = -r * 1.15;
    holder.add(m1, m2);
    holder.position.copy(mid);
    holder.quaternion.copy(q);
    grp.add(holder);
  }
}

interface MoleculeLibrary3DProps {
  darkMode: boolean;
  onStartChapter: (chId: ChapterId) => void;
  onPlayTick?: () => void;
}

export function MoleculeLibrary3D({
  darkMode,
  onStartChapter,
  onPlayTick,
}: MoleculeLibrary3DProps) {
  const [selected, setSelected] = useState<MolId>('h2o');
  const [webglFailed, setWebglFailed] = useState(false);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef<MolId>(selected);
  const darkRef = useRef<boolean>(darkMode);

  selectedRef.current = selected;
  darkRef.current = darkMode;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0.5, 7.6);

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
    const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
    key.position.set(5, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rim.position.set(-5, -2, -4);
    scene.add(rim);

    const matRed = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, metalness: 0.25, roughness: 0.22, clearcoat: 0.85 });
    const matWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.08, roughness: 0.26, clearcoat: 0.9 });
    const matCarbon = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.38 });
    const matCobalt = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.55, roughness: 0.2, clearcoat: 0.85 });
    const matTeal = new THREE.MeshPhysicalMaterial({ color: 0x0d9488, metalness: 0.4, roughness: 0.24, clearcoat: 0.75 });
    const matGold = new THREE.MeshPhysicalMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.22, clearcoat: 0.6 });
    const matBond = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.22 });
    const matPi = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.4, roughness: 0.2, depthWrite: false });

    const stage = new THREE.Group();
    scene.add(stage);

    const groups: Record<MolId, THREE.Group> = {
      h2o: new THREE.Group(),
      ch4: new THREE.Group(),
      co2: new THREE.Group(),
      bf3: new THREE.Group(),
      benzene: new THREE.Group(),
      octahedral: new THREE.Group(),
    };

    // H2O (104.5° bent)
    {
      const g = groups.h2o;
      const o = new THREE.Vector3(0, 0.25, 0);
      const ang = (104.5 * Math.PI) / 360;
      const h1 = new THREE.Vector3(Math.sin(ang) * 1.55, 0.25 - Math.cos(ang) * 1.55, 0);
      const h2 = new THREE.Vector3(-Math.sin(ang) * 1.55, 0.25 - Math.cos(ang) * 1.55, 0);
      const oMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 28), matRed);
      oMesh.position.copy(o);
      g.add(oMesh);
      [h1, h2].forEach((hp) => {
        const hm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 22), matWhite);
        hm.position.copy(hp);
        g.add(hm);
        addBond(g, o, hp, 0.085, matBond);
      });
      // Two subtle lone-pair lobes
      const lpMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, roughness: 0.2 });
      [-1, 1].forEach((s) => {
        const lp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), lpMat);
        lp.position.set(0, 1.08, s * 0.6);
        lp.scale.set(0.75, 1.15, 0.75);
        g.add(lp);
      });
    }

    // CH4 (tetrahedral)
    {
      const g = groups.ch4;
      const z = new THREE.Vector3(0, 0, 0);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 24), matCarbon));
      [
        new THREE.Vector3(1, 1, 1),
        new THREE.Vector3(1, -1, -1),
        new THREE.Vector3(-1, 1, -1),
        new THREE.Vector3(-1, -1, 1),
      ].forEach((v) => {
        const p = v.normalize().multiplyScalar(1.65);
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), matWhite);
        h.position.copy(p);
        g.add(h);
        addBond(g, z, p, 0.075, matBond);
      });
    }

    // CO2 (linear double bonds)
    {
      const g = groups.co2;
      const c = new THREE.Vector3(0, 0, 0);
      const o1 = new THREE.Vector3(-1.75, 0, 0);
      const o2 = new THREE.Vector3(1.75, 0, 0);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), matCarbon));
      [o1, o2].forEach((op) => {
        const om = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), matRed);
        om.position.copy(op);
        g.add(om);
        addBond(g, c, op, 0.08, matBond, true);
      });
    }

    // BF3 (trigonal planar)
    {
      const g = groups.bf3;
      const b = new THREE.Vector3(0, 0, 0);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), matGold));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const fp = new THREE.Vector3(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0);
        const fm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), matTeal);
        fm.position.copy(fp);
        g.add(fm);
        addBond(g, b, fp, 0.075, matBond);
      }
    }

    // Benzene (C6H6)
    {
      const g = groups.benzene;
      const cPts: THREE.Vector3[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cp = new THREE.Vector3(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18);
        cPts.push(cp);
        const cm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), matCarbon);
        cm.position.copy(cp);
        g.add(cm);
        const hp = new THREE.Vector3(Math.cos(a) * 1.92, 0, Math.sin(a) * 1.92);
        const hm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), matWhite);
        hm.position.copy(hp);
        g.add(hm);
        addBond(g, cp, hp, 0.048, matBond);
      }
      for (let i = 0; i < 6; i++) addBond(g, cPts[i], cPts[(i + 1) % 6], 0.06, matCobalt);
      const t1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.09, 14, 56), matPi);
      t1.rotation.x = Math.PI / 2;
      t1.position.y = 0.36;
      const t2 = t1.clone();
      t2.position.y = -0.36;
      g.add(t1, t2);
      g.rotation.x = 0.45;
    }

    // Octahedral ML6
    {
      const g = groups.octahedral;
      const z = new THREE.Vector3(0, 0, 0);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 24), matGold));
      [
        new THREE.Vector3(1.75, 0, 0),
        new THREE.Vector3(-1.75, 0, 0),
        new THREE.Vector3(0, 1.75, 0),
        new THREE.Vector3(0, -1.75, 0),
        new THREE.Vector3(0, 0, 1.75),
        new THREE.Vector3(0, 0, -1.75),
      ].forEach((lp) => {
        const lm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), matCobalt);
        lm.position.copy(lp);
        g.add(lm);
        addBond(g, z, lp, 0.068, matBond);
      });
    }

    (Object.keys(groups) as MolId[]).forEach((k) => {
      groups[k].visible = k === selectedRef.current;
      stage.add(groups[k]);
    });

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(220, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.4;
    let rotX = 0.22;

    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.009;
      rotX = THREE.MathUtils.clamp(rotX + (e.clientY - lastY) * 0.007, -1.1, 1.1);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = () => {
      dragging = false;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);

    let frameId = 0;
    let disposed = false;
    let lastT = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 85);
      }
    }

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      matCarbon.color.setHex(darkRef.current ? 0x475569 : 0x1e293b);
      (Object.keys(groups) as MolId[]).forEach((k) => {
        groups[k].visible = k === selectedRef.current;
      });
      if (!reducedMotion && !dragging) rotY += dt * 0.28;
      stage.rotation.y = THREE.MathUtils.damp(stage.rotation.y, rotY, 5, dt);
      stage.rotation.x = THREE.MathUtils.damp(stage.rotation.x, rotX, 5, dt);
      renderer.render(scene, camera);

      if (reducedMotion) return;
      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = window.requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick(performance.now());

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const meta = MOLECULES.find((m) => m.id === selected) ?? MOLECULES[0];
  const ch = CH_MAP[meta.chapterId];

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Selector rail */}
      <div className="lg:col-span-4 space-y-2">
        {MOLECULES.map((m) => {
          const active = m.id === selected;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelected(m.id);
                onPlayTick?.();
              }}
              className={`w-full px-4 py-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                active
                  ? 'border-[var(--sigt)] bg-[var(--selected)]'
                  : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--ink)] flex items-center gap-2">
                  <span>{m.name}</span>
                  <span className="font-mono text-xs text-[var(--sigt)]">{m.formula}</span>
                </div>
                <div className="text-[11px] text-[var(--muted)] truncate">
                  {m.geometry} · {CH_MAP[m.chapterId]?.short}
                </div>
              </div>
              <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">{m.angle}</span>
            </button>
          );
        })}
      </div>

      {/* 3D Viewport + Inspector */}
      <div className="lg:col-span-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div
          ref={mountRef}
          className="w-full h-[320px] sm:h-[380px] cursor-grab active:cursor-grabbing bg-[var(--paper)]"
          aria-label={`Interactive 3D viewer for ${meta.name}`}
        >
          {webglFailed && (
            <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted)]">
              3D preview unavailable in this browser.
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-[var(--line)] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                {meta.name} ({meta.formula})
              </h3>
              <p className="text-xs font-mono text-[var(--muted)] mt-0.5">
                {meta.geometry} · Bond angle {meta.angle} · {meta.hybrid}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onStartChapter(meta.chapterId)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Practice {ch?.short}
            </button>
          </div>
          <p className="text-sm text-[var(--ink-2)] leading-relaxed">{meta.fact}</p>
        </div>
      </div>
    </div>
  );
}
