"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function LoginCube() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(hover: none), (pointer: coarse)");
    const interactive = !reduceMotion.matches && !coarsePointer.matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.1, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    (wrap as HTMLDivElement).appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    const geometry = new THREE.BoxGeometry(1.7, 1.7, 1.7, 2, 2, 2);

    const materials = [
      new THREE.MeshPhysicalMaterial({ color: 0x2f9b6f, metalness: 0.15, roughness: 0.25, transparent: true, opacity: 0.92, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      new THREE.MeshPhysicalMaterial({ color: 0x3fb985, metalness: 0.12, roughness: 0.28, transparent: true, opacity: 0.92, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      new THREE.MeshPhysicalMaterial({ color: 0x7fdcb5, metalness: 0.08, roughness: 0.22, transparent: true, opacity: 0.9, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
      new THREE.MeshPhysicalMaterial({ color: 0x1f6a4f, metalness: 0.18, roughness: 0.3, transparent: true, opacity: 0.95, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
      new THREE.MeshPhysicalMaterial({ color: 0x49c28c, metalness: 0.12, roughness: 0.26, transparent: true, opacity: 0.92, clearcoat: 0.55, clearcoatRoughness: 0.25 }),
      new THREE.MeshPhysicalMaterial({ color: 0x2a845f, metalness: 0.16, roughness: 0.28, transparent: true, opacity: 0.94, clearcoat: 0.55, clearcoatRoughness: 0.25 }),
    ];

    const cube = new THREE.Mesh(geometry, materials);
    group.add(cube);

    const edges = new THREE.EdgesGeometry(geometry);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xcff7e4, transparent: true, opacity: 0.75 })
    );
    group.add(line);

    const innerGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0x7ff0bf, wireframe: true, transparent: true, opacity: 0.12 });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    const glowGeo = new THREE.PlaneGeometry(4.8, 4.8);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x66d9a8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.z = -1.2;
    scene.add(glow);

    const ambient = new THREE.AmbientLight(0xeafff6, 0.95);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(3, 4, 5);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x8fe8c2, 0.75);
    fill.position.set(-4, -1.5, 3);
    scene.add(fill);

    const rim = new THREE.PointLight(0x7ff0bf, 1.4, 20);
    rim.position.set(-2.5, 2.2, 2.5);
    scene.add(rim);

    const target = { x: 0.45, y: 0.6 };
    const current = { x: 0.45, y: 0.6 };
    let idlePhase = 0;
    let lastMove = performance.now();
    let raf = 0;
    let disposed = false;

    function setSize() {
      const el = wrapRef.current;
      if (!el) return;
      const w = el.clientWidth || 300;
      const h = el.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(wrap as HTMLDivElement);

    function onMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const rect = (wrap as HTMLDivElement).getBoundingClientRect();
      // use window-relative normalized position for natural feel
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      const maxX = 0.75;
      const maxY = 0.95;
      target.y = nx * maxY;
      target.x = ny * maxX;
      lastMove = performance.now();
    }

    if (interactive) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }

    function animate() {
      if (disposed) return;
      raf = window.requestAnimationFrame(animate);
      const now = performance.now();
      const idle = now - lastMove > 1400;

      if (idle || !interactive) {
        idlePhase += 0.005;
        target.x = 0.42 + Math.sin(idlePhase * 0.9) * 0.18;
        target.y += 0.0035;
      }

      // smooth interpolation
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;

      group.rotation.x = current.x;
      group.rotation.y = current.y;

      // subtle floating
      group.position.y = Math.sin(now * 0.0011) * 0.08;
      inner.rotation.x -= 0.003;
      inner.rotation.y += 0.004;

      glow.material.opacity = 0.16 + (Math.sin(now * 0.0015) + 1) * 0.025;

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      geometry.dispose();
      edges.dispose();
      innerGeo.dispose();
      glowGeo.dispose();
      materials.forEach((m) => m.dispose());
      innerMat.dispose();
      (line.material as THREE.Material).dispose();
      glowMat.dispose();
      renderer.dispose();
      const el = wrapRef.current; if (el && renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={wrapRef} className="login-cube" aria-hidden="true" />;
}
