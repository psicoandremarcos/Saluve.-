import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ArticulatedAction } from '../mascots/rigManifests';

interface Fox3DPrototypeProps {
  name: string;
  mood: ArticulatedAction;
  accessory?: string;
  onTap?: () => void;
  className?: string;
}

const MODEL_URL = '/assets/models/fox-explorer.glb';

/**
 * Visualizador do modelo 3D artístico final da Raposa.
 *
 * Não cria um personagem com primitivas. Carrega um GLB modelado e texturizado.
 * Enquanto o arquivo final não existir, preserva a ilustração oficial 2D como
 * fallback, sem exibir o antigo boneco geométrico.
 */
export function Fox3DPrototype({
  name,
  mood,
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
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      renderOfficialFallback(host, name);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 1.15, 5.8);
    camera.lookAt(0, 0.9, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    host.replaceChildren(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', `Modelo 3D de ${name}`);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a987e, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(-3, 5, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffe3c2, 1.1);
    fillLight.position.set(4, 2, 2);
    scene.add(fillLight);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 48),
      new THREE.MeshBasicMaterial({ color: 0x557b55, transparent: true, opacity: 0.12 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);

    const loader = new GLTFLoader();
    const clock = new THREE.Clock();
    let mixer: THREE.AnimationMixer | null = null;
    let actions: THREE.AnimationAction[] = [];
    let activeAction: THREE.AnimationAction | null = null;
    let lastMood = '';
    let model: THREE.Object3D | null = null;
    let animationFrame = 0;
    let disposed = false;

    const playMood = (nextMood: ArticulatedAction) => {
      if (!mixer || actions.length === 0) return;
      const normalized = String(nextMood).toLowerCase();
      const candidates: Record<string, string[]> = {
        idle: ['idle', 'respirar', 'breath'],
        curious: ['curious', 'look', 'olhar'],
        walk: ['walk', 'andar'],
        run: ['run', 'correr'],
        jump: ['jump', 'pular'],
        binky: ['happy', 'binky', 'celebrate', 'feliz'],
        celebrate: ['celebrate', 'happy', 'comemorar'],
        sleep: ['sleep', 'dormir'],
        rest: ['rest', 'idle', 'descansar'],
        lie: ['sleep', 'rest', 'deitar'],
      };
      const terms = candidates[normalized] || ['idle'];
      const selected = actions.find((action) => {
        const clipName = action.getClip().name.toLowerCase();
        return terms.some((term) => clipName.includes(term));
      }) || actions[0];
      if (selected === activeAction) return;
      selected.reset().fadeIn(0.2).play();
      activeAction?.fadeOut(0.2);
      activeAction = selected;
    };

    loader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((node) => {
            if (node instanceof THREE.Mesh) {
              node.geometry.dispose();
              const materials = Array.isArray(node.material) ? node.material : [node.material];
              materials.forEach((material) => material.dispose());
            }
          });
          return;
        }

        model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.65 / maxDimension;
        model.scale.setScalar(scale);
        model.position.set(
          -center.x * scale,
          -bounds.min.y * scale,
          -center.z * scale,
        );
        model.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            if (node.material) {
              const mats = Array.isArray(node.material) ? node.material : [node.material];
              mats.forEach((mat) => {
                if ('envMapIntensity' in mat) {
                  (mat as THREE.MeshStandardMaterial).envMapIntensity = 0.8;
                }
              });
            }
          }
        });
        scene.add(model);
        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          actions = gltf.animations.map((clip) => mixer!.clipAction(clip));
        }
      },
      undefined,
      () => {
        if (!disposed) renderOfficialFallback(host, name);
      },
    );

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

    const handleClick = () => tapRef.current?.();
    renderer.domElement.addEventListener('click', handleClick);

    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      mixer?.update(delta);
      const currentMood = String(moodRef.current);
      if (currentMood !== lastMood) {
        playMood(moodRef.current);
        lastMood = currentMood;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      renderer.domElement.removeEventListener('click', handleClick);
      mixer?.stopAllAction();
      if (model) {
        scene.remove(model);
        model.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.geometry.dispose();
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => material.dispose());
          }
        });
      }
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [name]);

  useEffect(() => {
    // A troca de humor é aplicada ao mixer no próximo ciclo do modelo.
    // O estado é guardado em ref para não reiniciar o carregamento do GLB.
    moodRef.current = mood;
  }, [mood]);

  return (
    <div
      ref={hostRef}
      className={`w-full h-full min-h-[190px] ${className}`}
      data-fox-renderer="gltf"
    />
  );
}

function renderOfficialFallback(host: HTMLDivElement, name: string) {
  const image = document.createElement('img');
  image.src = '/assets/mascots/raposa_exploradora.png';
  image.alt = name;
  image.className = 'h-full w-full object-contain';
  image.draggable = false;
  host.replaceChildren(image);
}
