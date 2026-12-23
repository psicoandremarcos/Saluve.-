import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ArticulatedAction } from '../mascots/rigManifests';

interface Fox3DPrototypeProps {
  name: string;
  mood: ArticulatedAction;
  accessory?: string;
  onTap?: () => void;
  className?: string;
}

/**
 * Protótipo 3D procedural da Raposa Exploradora.
 * Mantém o PNG oficial como renderizador padrão do produto; este componente
 * é uma prévia isolada para validar volume, iluminação e animação em aparelhos reais.
 */
export function Fox3DPrototype({
  name,
  mood,
  accessory = 'scarf_leaf',
  onTap,
  className = '',
}: Fox3DPrototypeProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tapRef = useRef(onTap);
  const moodRef = useRef(mood);
  useEffect(() => { tapRef.current = onTap; }, [onTap]);
  useEffect(() => { moodRef.current = mood; }, [mood]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      host.dataset.webgl = 'unavailable';
      const fallback = document.createElement('img');
      fallback.src = '/assets/mascots/raposa_exploradora.png';
      fallback.alt = name;
      fallback.className = 'h-full w-full object-contain';
      host.replaceChildren(fallback);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.15, 7.6);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', `Prévia 3D de ${name}`);

    scene.add(new THREE.HemisphereLight(0xfff4df, 0x6d795d, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(-3, 5, 6);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffc987, 1.15);
    fill.position.set(4, 1, 3);
    scene.add(fill);

    const fox = new THREE.Group();
    scene.add(fox);
    const orange = new THREE.MeshStandardMaterial({ color: 0xe98527, roughness: 0.78 });
    const orangeLight = new THREE.MeshStandardMaterial({ color: 0xf5a33d, roughness: 0.78 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xffedcf, roughness: 0.9 });
    const innerEar = new THREE.MeshStandardMaterial({ color: 0xc97869, roughness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x38241d, roughness: 0.45 });
    const green = new THREE.MeshStandardMaterial({ color: 0x27824d, roughness: 0.72 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf5c34b, roughness: 0.55 });

    const sphere = (parent: THREE.Object3D, material: THREE.Material, scale: [number, number, number], pos: [number, number, number]) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), material);
      mesh.scale.set(...scale);
      mesh.position.set(...pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    sphere(fox, orange, [0.92, 1.18, 0.66], [0, -0.55, 0]);
    sphere(fox, cream, [0.52, 0.72, 0.15], [0, -0.62, 0.58]);

    const head = new THREE.Group();
    head.position.set(0, 0.72, 0.05);
    fox.add(head);
    sphere(head, orangeLight, [0.9, 0.78, 0.67], [0, 0, 0]);
    sphere(head, cream, [0.48, 0.31, 0.48], [0, -0.27, 0.48]);
    sphere(head, cream, [0.22, 0.18, 0.2], [-0.19, -0.25, 0.78]);
    sphere(head, cream, [0.22, 0.18, 0.2], [0.19, -0.25, 0.78]);
    sphere(head, dark, [0.095, 0.075, 0.08], [0, -0.12, 0.91]);
    sphere(head, dark, [0.065, 0.09, 0.055], [-0.3, 0.12, 0.59]);
    sphere(head, dark, [0.065, 0.09, 0.055], [0.3, 0.12, 0.59]);
    sphere(head, cream, [0.018, 0.025, 0.018], [-0.32, 0.16, 0.64]);
    sphere(head, cream, [0.018, 0.025, 0.018], [0.28, 0.16, 0.64]);

    const ears: THREE.Group[] = [];
    for (const x of [-0.43, 0.43]) {
      const ear = new THREE.Group();
      ear.position.set(x, 0.57, 0);
      head.add(ear);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 5), orange);
      outer.position.y = 0.32;
      outer.rotation.z = x < 0 ? -0.12 : 0.12;
      outer.castShadow = true;
      ear.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 5), innerEar);
      inner.position.set(0, 0.34, 0.17);
      ear.add(inner);
      ears.push(ear);
    }

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, -0.72, -0.12),
      new THREE.Vector3(1.12, -0.52, -0.18),
      new THREE.Vector3(1.32, -0.05, -0.12),
      new THREE.Vector3(1.05, 0.25, -0.02),
    ]);
    const tail = new THREE.Group();
    fox.add(tail);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.23, 10, false), orange);
    tailMesh.castShadow = true;
    tail.add(tailMesh);
    sphere(tail, cream, [0.28, 0.28, 0.25], [1.04, 0.24, -0.02]);

    const legs: THREE.Group[] = [];
    for (const x of [-0.48, 0.48]) {
      for (const z of [-0.28, 0.35]) {
        const leg = new THREE.Group();
        leg.position.set(x, -1.12, z);
        fox.add(leg);
        const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.43, 4, 8), orangeLight);
        limb.position.y = -0.2;
        limb.castShadow = true;
        leg.add(limb);
        sphere(leg, cream, [0.17, 0.12, 0.2], [0, -0.46, 0.06]);
        legs.push(leg);
      }
    }

    if (accessory === 'scarf_leaf' || accessory === 'explorer_scarf_red') {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.12, 8, 32), accessory === 'explorer_scarf_red' ? new THREE.MeshStandardMaterial({ color: 0xd94a52 }) : green);
      scarf.position.set(0, -0.08, 0.18);
      scarf.rotation.x = Math.PI / 2.4;
      fox.add(scarf);
    } else if (accessory === 'gold_star') {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gold);
      star.position.set(0.72, 0.7, 0.55);
      fox.add(star);
    }

    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.67;
    floor.receiveShadow = true;
    scene.add(floor);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frame = 0;
    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const gentle = reducedMotion ? 0 : 1;
      fox.position.y = -0.02 + Math.sin(t * 2.1) * 0.045 * gentle;
      fox.rotation.y = Math.sin(t * 0.55) * 0.08;
      head.rotation.z = moodRef.current === 'curious' ? Math.sin(t * 4) * 0.12 : Math.sin(t * 1.5) * 0.018 * gentle;
      tail.rotation.x = Math.sin(t * 4.2) * 0.22 * gentle;
      ears[0].rotation.z = Math.sin(t * 2.4) * 0.045 * gentle;
      ears[1].rotation.z = -Math.sin(t * 2.1) * 0.045 * gentle;
      legs.forEach((leg, index) => {
        const currentMood = moodRef.current;
        const moving = currentMood === 'walk' || currentMood === 'run' || currentMood === 'jump' || currentMood === 'binky';
        leg.rotation.x = moving ? Math.sin(t * (currentMood === 'run' ? 10 : 6) + index * Math.PI) * 0.34 : 0;
      });
      if (currentMood === 'jump' || currentMood === 'binky' || currentMood === 'celebrate') {
        fox.position.y += Math.abs(Math.sin(t * 3.2)) * 0.13 * gentle;
      }
      if (currentMood === 'sleep' || currentMood === 'rest' || currentMood === 'lie') {
        fox.rotation.z = THREE.MathUtils.lerp(fox.rotation.z, -0.13, 0.035);
      } else {
        fox.rotation.z = THREE.MathUtils.lerp(fox.rotation.z, 0, 0.05);
      }
      renderer.render(scene, camera);
    };
    animate();

    const handleClick = () => tapRef.current?.();
    renderer.domElement.addEventListener('click', handleClick);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('click', handleClick);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [accessory, name]);

  return (
    <div ref={hostRef} className={`w-full h-full min-h-[190px] ${className}`} data-webgl="ready" />
  );
}
