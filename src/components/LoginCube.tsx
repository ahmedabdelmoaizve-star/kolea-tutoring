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
    const autoRotate = !reduceMotion.matches && !interactive;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    (wrap as HTMLDivElement).appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    const geometry = new THREE.BoxGeometry(2.6, 2.6, 2.6, 2, 2, 2);

    const materials = [
      new THREE.MeshPhysicalMaterial({ color: 0x2f9b6f, metalness: 0.18, roughness: 0.18, transparent: true, opacity: 0.96, clearcoat: 0.9, clearcoatRoughness: 0.18, reflectivity: 0.8 }),
      new THREE.MeshPhysicalMaterial({ color: 0x46c089, metalness: 0.16, roughness: 0.2, transparent: true, opacity: 0.96, clearcoat: 0.85, clearcoatRoughness: 0.18, reflectivity: 0.8 }),
      new THREE.MeshPhysicalMaterial({ color: 0x8de8c1, metalness: 0.1, roughness: 0.16, transparent: true, opacity: 0.92, clearcoat: 0.75, clearcoatRoughness: 0.2 }),
      new THREE.MeshPhysicalMaterial({ color: 0x1f6a4f, metalness: 0.22, roughness: 0.24, transparent: true, opacity: 0.98, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      new THREE.MeshPhysicalMaterial({ color: 0x57c996, metalness: 0.14, roughness: 0.2, transparent: true, opacity: 0.96, clearcoat: 0.85, clearcoatRoughness: 0.18 }),
      new THREE.MeshPhysicalMaterial({ color: 0x2f8a66, metalness: 0.2, roughness: 0.22, transparent: true, opacity: 0.97, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    ];

    const cube = new THREE.Mesh(geometry, materials);
    group.add(cube);

    const edges = new THREE.EdgesGeometry(geometry);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xd8fff0, transparent: true, opacity: 0.95 })
    );
    group.add(line);

    const innerGeo = new THREE.BoxGeometry(1.55, 1.55, 1.55);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0x8ff5ca, wireframe: true, transparent: true, opacity: 0.16 });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    const glowGeo = new THREE.PlaneGeometry(7.5, 7.5);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x6fdfad,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.z = -1.8;
    scene.add(glow);

    const ambient = new THREE.AmbientLight(0xf2fff9, 1.0);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(4, 5, 6);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x9ef0c9, 0.9);
    fill.position.set(-5, -2, 4);
    scene.add(fill);

    const rim = new THREE.PointLight(0x8ff5ca, 2.0, 30);
    rim.position.set(-3.5, 2.8, 3.5);
    scene.add(rim);

    const back = new THREE.PointLight(0x2f8b63, 1.2, 30);
    back.position.set(2.5, -3, -4);
    scene.add(back);

    // Rotation targets based on actual mouse position.
    const target = { x: -0.35, y: 0.55 };
    const current = { x: -0.35, y: 0.55 };
    let pointerSeen = false;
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
      // Mouse position mapped to rotation (not position). Center = neutral.
      const nx = (e.clientX / window.innerWidth) * 2 - 1;  // -1..1
      const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1..1
      const maxY = 1.1;  // horizontal mouse -> Y rotation
      const maxX = 0.75; // vertical mouse -> X rotation
      target.y = nx * maxY;
      target.x = ny * maxX;
      pointerSeen = true;
      lastMove = performance.now();
    }

    if (interactive) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onMove, { passive: true });
    }

    function animate() {
      if (disposed) return;
      raf = window.requestAnimationFrame(animate);
      const now = performance.now();
      const idleMs = now - lastMove;
      const idle = idleMs > 1800;

      // When idle, keep rotation target settled where the mouse left it.
      // Add only a very subtle floating movement (position), not rotation drift.
      const floatY = Math.sin(now * 0.0009) * (idle ? 0.12 : 0.07);
      const floatX = Math.cos(now * 0.0007) * (idle ? 0.04 : 0.02);

      // Smooth interpolation (easing) toward mouse-controlled target.
      current.x += (target.x - current.x) * 0.075;
      current.y += (target.y - current.y) * 0.075;

      group.rotation.x = current.x;
      group.rotation.y = current.y;
      group.position.y = floatY;
      group.position.x = floatX;

      inner.rotation.x += 0.003;
      inner.rotation.y -= 0.004;

      // Gentle glow pulse
      glow.material.opacity = 0.18 + (Math.sin(now * 0.0012) + 1) * 0.035;

      // Subtle idle hint before first interaction on desktop
      if (interactive && !pointerSeen) {
        const t = now * 0.00035;
        group.rotation.y = Math.sin(t) * 0.35;
        group.rotation.x = -0.28 + Math.cos(t * 0.8) * 0.08;
      }

      // Mobile/tablet fallback: subtle automatic rotation
      if (autoRotate) {
        const t = now * 0.00025;
        group.rotation.y = Math.sin(t) * 0.45;
        group.rotation.x = -0.28 + Math.cos(t * 0.7) * 0.12;
      }

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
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
