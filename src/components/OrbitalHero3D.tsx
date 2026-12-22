import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type ModelMode = 'bohr' | 'tetrahedral' | 'benzene';

interface OrbitalHero3DProps {
  darkMode: boolean;
  onPlayTick?: () => void;
}

const MODE_LABELS: Array<{ id: ModelMode; label: string; spec: string }> = [
  { id: 'bohr', label: 'Bohr Shells', spec: 'n = 1, 2, 3 quantized orbits' },
  { id: 'tetrahedral', label: 'Tetrahedral', spec: 'sp³ · 109.5° bond angle' },
  { id: 'benzene', label: 'Benzene Ring', spec: 'C₆H₆ · delocalized π-ring' },
];

// Detect software WebGL (SwiftShader, llvmpipe, WARP) for rendering-cost pacing only
function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildBond(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  bondMat: THREE.Material,
  collarMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), bondMat);
  grp.add(cyl);

  const collarGeo = new THREE.TorusGeometry(radius * 1.45, radius * 0.34, 10, 18);
  collarGeo.rotateX(Math.PI / 2);
  const collarA = new THREE.Mesh(collarGeo, collarMat);
  collarA.position.y = len * 0.24;
  const collarB = new THREE.Mesh(collarGeo, collarMat);
  collarB.position.y = -len * 0.24;
  grp.add(collarA, collarB);

  grp.position.copy(mid);
  grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return grp;
}

export function OrbitalHero3D({ darkMode, onPlayTick }: OrbitalHero3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<ModelMode>('bohr');
  const [webglFailed, setWebglFailed] = useState(false);
  const modeRef = useRef<ModelMode>(mode);
  const darkRef = useRef<boolean>(darkMode);

  modeRef.current = mode;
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
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Mandatory studio reflection environment via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
    camera.position.set(0, 0.55, 8.9);

    // Balanced warm/cool 3-point studio rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    // Materials library (varied roughness & metalness across adjacent parts)
    const matCobalt = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const matTeal = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      metalness: 0.45,
      roughness: 0.26,
      clearcoat: 0.7,
    });
    const matMetal = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.86,
      roughness: 0.2,
    });
    const matCarbon = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.42,
    });
    const matNeutron = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.18,
      roughness: 0.55,
    });
    const matHydrogen = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      metalness: 0.08,
      roughness: 0.28,
      clearcoat: 0.9,
    });
    const matElectron = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.2,
    });
    const matPiRing = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.42,
      roughness: 0.2,
      metalness: 0.5,
      depthWrite: false,
    });

    const stage = new THREE.Group();
    stage.position.y = 0.28;
    scene.add(stage);

    // 1. BOHR QUANTIZED SHELLS GROUP
    const bohrGroup = new THREE.Group();
    bohrGroup.scale.setScalar(0.88);
    const nucOffsets = [
      [0, 0, 0, true],
      [0.24, 0.14, 0.1, false],
      [-0.22, -0.1, 0.16, true],
      [0.08, -0.22, -0.16, false],
      [-0.14, 0.2, -0.18, true],
      [0.18, -0.04, -0.22, true],
      [-0.2, 0.02, -0.06, false],
    ] as const;
    const nucGeo = new THREE.SphereGeometry(0.24, 20, 20);
    nucOffsets.forEach(([x, y, z, isProton]) => {
      const sp = new THREE.Mesh(nucGeo, isProton ? matCobalt : matNeutron);
      sp.position.set(x, y, z);
      bohrGroup.add(sp);
    });

    const orbitConfigs = [
      { r: 1.25, rx: 0.42, ry: 0.15, rz: 0.28, speed: 1.35, count: 2, mat: matMetal },
      { r: 1.82, rx: -0.68, ry: 0.52, rz: -0.2, speed: 0.9, count: 3, mat: matCobalt },
      { r: 2.28, rx: 1.15, ry: -0.35, rz: 0.65, speed: 0.62, count: 3, mat: matTeal },
    ];
    const electronGeo = new THREE.SphereGeometry(0.11, 16, 16);
    const orbitPivots: Array<{ pivot: THREE.Group; speed: number }> = [];

    orbitConfigs.forEach((cfg) => {
      const holder = new THREE.Group();
      holder.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.024, 14, 72), cfg.mat);
      holder.add(ring);

      const pivot = new THREE.Group();
      for (let i = 0; i < cfg.count; i++) {
        const ang = (i / cfg.count) * Math.PI * 2;
        const e = new THREE.Mesh(electronGeo, matElectron);
        e.position.set(Math.cos(ang) * cfg.r, Math.sin(ang) * cfg.r, 0);
        pivot.add(e);
      }
      holder.add(pivot);
      bohrGroup.add(holder);
      orbitPivots.push({ pivot, speed: cfg.speed });
    });
    stage.add(bohrGroup);

    // 2. TETRAHEDRAL (sp3 CH4) GROUP
    const tetraGroup = new THREE.Group();
    tetraGroup.scale.setScalar(0.92);
    const centralC = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), matCarbon);
    tetraGroup.add(centralC);
    const tetDirs = [
      new THREE.Vector3(1, 1, 1),
      new THREE.Vector3(1, -1, -1),
      new THREE.Vector3(-1, 1, -1),
      new THREE.Vector3(-1, -1, 1),
    ].map((v) => v.normalize().multiplyScalar(1.88));
    const hGeo = new THREE.SphereGeometry(0.28, 24, 24);
    const zero = new THREE.Vector3(0, 0, 0);
    tetDirs.forEach((dir) => {
      const atom = new THREE.Mesh(hGeo, matHydrogen);
      atom.position.copy(dir);
      tetraGroup.add(atom);
      tetraGroup.add(buildBond(zero, dir, 0.072, matMetal, matCobalt));
    });
    const refCage = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(2.35)),
      new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.25 })
    );
    tetraGroup.add(refCage);
    tetraGroup.visible = false;
    stage.add(tetraGroup);

    // 3. BENZENE (C6H6) AROMATIC GROUP
    const benzGroup = new THREE.Group();
    benzGroup.scale.setScalar(0.84);
    const rC = 1.38;
    const rH = 2.28;
    const cGeo = new THREE.SphereGeometry(0.29, 22, 22);
    const bhGeo = new THREE.SphereGeometry(0.18, 18, 18);
    const cPts: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Vector3(Math.cos(a) * rC, 0, Math.sin(a) * rC);
      cPts.push(p);
      const cMesh = new THREE.Mesh(cGeo, matCarbon);
      cMesh.position.copy(p);
      benzGroup.add(cMesh);

      const hPt = new THREE.Vector3(Math.cos(a) * rH, 0, Math.sin(a) * rH);
      const hMesh = new THREE.Mesh(bhGeo, matHydrogen);
      hMesh.position.copy(hPt);
      benzGroup.add(hMesh);
      benzGroup.add(buildBond(p, hPt, 0.048, matMetal, matTeal));
    }
    for (let i = 0; i < 6; i++) {
      benzGroup.add(buildBond(cPts[i], cPts[(i + 1) % 6], 0.068, matCobalt, matMetal));
    }
    const piTop = new THREE.Mesh(new THREE.TorusGeometry(rC, 0.11, 16, 64), matPiRing);
    piTop.rotation.x = Math.PI / 2;
    piTop.position.y = 0.42;
    const piBot = piTop.clone();
    piBot.position.y = -0.42;
    benzGroup.add(piTop, piBot);
    benzGroup.rotation.x = 0.46;
    benzGroup.visible = false;
    stage.add(benzGroup);

    // Subtle floating background quantum dust via InstancedMesh
    const dustCount = 42;
    const dustGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
    const dust = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dustCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dustCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 2.9 + (i % 5) * 0.35;
      dummy.position.set(
        Math.sin(phi) * Math.cos(theta) * rad,
        Math.cos(phi) * rad * 0.72,
        Math.sin(phi) * Math.sin(theta) * rad
      );
      const sc = 0.65 + (i % 4) * 0.25;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    }
    dust.computeBoundingSphere();
    scene.add(dust);

    // Soft contact ground ring shadow
    const gridHelper = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.78, 64),
      new THREE.MeshBasicMaterial({
        color: 0x64748b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.16,
      })
    );
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.y = -2.05;
    scene.add(gridHelper);

    // Sizing (CSS width/height stay 100% so ResizeObserver shrinks cleanly on mobile resize)
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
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

    // Pointer hover + gentle drag interaction
    let targetRotX = 0.12;
    let targetRotY = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragOffsetY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (isDragging) {
        dragOffsetY += (e.clientX - lastX) * 0.008;
        targetRotX = THREE.MathUtils.clamp(targetRotX + (e.clientY - lastY) * 0.006, -0.75, 0.85);
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        targetRotY = nx * 0.55;
        targetRotX = 0.12 + ny * 0.35;
      }
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      // Sync dark/light accent contrast live
      const isDark = darkRef.current;
      matCarbon.color.setHex(isDark ? 0x334155 : 0x1e293b);
      matNeutron.color.setHex(isDark ? 0x94a3b8 : 0xe2e8f0);
      dustMat.color.setHex(isDark ? 0x38bdf8 : 0x0369a1);
      dustMat.opacity = isDark ? 0.55 : 0.35;

      // Switch active 3D model smoothly
      const m = modeRef.current;
      bohrGroup.visible = m === 'bohr';
      tetraGroup.visible = m === 'tetrahedral';
      benzGroup.visible = m === 'benzene';

      if (!reducedMotion) {
        dragOffsetY += dt * 0.24;
        orbitPivots.forEach(({ pivot, speed }) => {
          pivot.rotation.z += dt * speed;
        });
        dust.rotation.y += dt * 0.04;
      }

      stage.rotation.y = THREE.MathUtils.damp(stage.rotation.y, dragOffsetY + targetRotY, 4.5, dt);
      stage.rotation.x = THREE.MathUtils.damp(stage.rotation.x, targetRotX, 4.5, dt);

      renderer.render(scene, camera);

      if (reducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick(performance.now());

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((mm) => mm.dispose());
          else mesh.material?.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const currentMeta = MODE_LABELS.find((m) => m.id === mode) ?? MODE_LABELS[0];

  return (
    <div className="relative rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      {/* Subtle top-left minimal spec label (zero clutter over center viewport) */}
      <div className="absolute top-3.5 left-4 z-10 pointer-events-none">
        <div className="text-[11px] font-mono text-[var(--muted)]">
          {currentMeta.spec}
        </div>
      </div>

      {/* Dedicated WebGL canvas container (no backdrop-filter over canvas) */}
      <div
        ref={mountRef}
        className="w-full h-[340px] sm:h-[390px] lg:h-[430px] cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D molecular and atomic orbital visualization"
      >
        {webglFailed && (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
            <svg viewBox="0 0 220 220" className="w-40 h-40 text-[var(--sigt)]">
              <ellipse cx="110" cy="110" rx="88" ry="30" fill="none" stroke="currentColor" strokeWidth="1.8" transform="rotate(-28 110 110)" />
              <ellipse cx="110" cy="110" rx="88" ry="30" fill="none" stroke="currentColor" strokeWidth="1.8" transform="rotate(32 110 110)" />
              <ellipse cx="110" cy="110" rx="88" ry="30" fill="none" stroke="currentColor" strokeWidth="1.8" transform="rotate(90 110 110)" />
              <circle cx="110" cy="110" r="14" fill="currentColor" />
            </svg>
            <p className="text-xs text-[var(--muted)]">Interactive 3D orbital preview</p>
          </div>
        )}
      </div>

      {/* Single compact bottom-center control dock (zero side-panel occlusion) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 max-w-[94%]">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-sm"
          role="group"
          aria-label="3D orbital model switcher"
        >
          {MODE_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                onPlayTick?.();
              }}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                mode === item.id
                  ? 'bg-[var(--sigt)] text-white'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
