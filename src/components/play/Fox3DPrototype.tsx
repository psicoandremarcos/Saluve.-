import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { auth } from '../../lib/firebase';
import type { ArticulatedAction } from '../mascots/rigManifests';

interface Fox3DPrototypeProps {
  name: string;
  mood: ArticulatedAction;
  onTap?: () => void;
  className?: string;
}

const MODEL_URL = '/api/mascots/fox/model.glb';

export function Fox3DPrototype({ name, mood, onTap, className = '' }: Fox3DPrototypeProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const moodRef = useRef(mood);
  const tapRef = useRef(onTap);

  useEffect(() => { moodRef.current = mood; }, [mood]);
  useEffect(() => { tapRef.current = onTap; }, [onTap]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      renderFallback(host, name);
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
    renderFallback(host, name);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:manipulation;';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', `Modelo 3D de ${name}`);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x87977e, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(-3, 5, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffe3c2, 0.9);
    fill.position.set(4, 2, 2);
    scene.add(fill);

    const loader = new GLTFLoader();
    const clock = new THREE.Clock();
    let mixer: THREE.AnimationMixer | null = null;
    let clips: THREE.AnimationAction[] = [];
    let active: THREE.AnimationAction | null = null;
    let model: THREE.Object3D | null = null;
    let frame = 0;
    let disposed = false;
    let lastMood = '';

    const moodClip: Record<string, string[]> = {
      idle: ['idle'], curious: ['idle alert', 'idle'], sniff: ['sneak', 'idle alert'],
      walk: ['walk'], run: ['run'], jump: ['jump'], binky: ['jump', 'bark'],
      celebrate: ['jump', 'bark'], pet: ['bark', 'idle alert'], call: ['idle alert'],
      surprise: ['idle alert', 'jump'], shy: ['sit'], sit: ['sit'], lie: ['sit'],
      rest: ['sit', 'idle'], sleep: ['sit', 'idle'], eating: ['bark', 'idle'],
      drink: ['idle'], wet: ['shake', 'idle'], bath: ['idle'], splash: ['jump'],
      play: ['run', 'jump'], stretch: ['idle'], yawn: ['sit'], wake: ['idle alert'],
      tail_wag: ['bark', 'idle'], ear_twitch: ['idle alert', 'idle'], shake: ['bark', 'idle'],
    };

    const playMood = (action: ArticulatedAction) => {
      if (!clips.length) return;
      const terms = moodClip[String(action)] || ['idle'];
      const selected = clips.find((item) => {
        const n = item.getClip().name.toLowerCase();
        return terms.some((term) => n === term || n.includes(term));
      }) || clips[0];
      if (selected === active) return;
      selected.reset().fadeIn(0.22).play();
      active?.fadeOut(0.22);
      active = selected;
    };

    const resize = () => {
      if (!host.isConnected) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const handleTap = () => tapRef.current?.();
    renderer.domElement.addEventListener('click', handleTap);

    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      mixer?.update(Math.min(clock.getDelta(), 0.05));
      const nextMood = String(moodRef.current);
      if (nextMood !== lastMood) {
        playMood(moodRef.current);
        lastMood = nextMood;
      }
      renderer.render(scene, camera);
    };

    const loadModel = async () => {
      try {
        const user = auth.currentUser;
        if (!user) throw new Error('Entre na sua conta para carregar a Raposa 3D.');
        const token = await user.getIdToken();
        const response = await fetch(MODEL_URL, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`Modelo indisponível (${response.status}).`);
        const data = await response.arrayBuffer();
        if (disposed) return;
        loader.parse(data, '/', (gltf) => {
          if (disposed) {
            disposeObject(gltf.scene);
            return;
          }
          model = gltf.scene;
          host.replaceChildren(renderer.domElement);
          resize();
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const scale = 2.65 / (Math.max(size.x, size.y, size.z) || 1);
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
          scene.add(model);
          mixer = new THREE.AnimationMixer(model);
          clips = gltf.animations.map((clip) => mixer!.clipAction(clip));
          playMood(moodRef.current);
          animate();
        }, (error) => {
          console.error('Falha ao interpretar o GLB da Raposa:', error);
          if (!disposed) renderFallback(host, name);
        });
      } catch (error) {
        console.warn('Raposa 3D indisponível; mantendo mascote 2D:', error);
        if (!disposed) renderFallback(host, name);
      }
    };
    void loadModel();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener('click', handleTap);
      mixer?.stopAllAction();
      if (model) disposeObject(model);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [name]);

  return <div ref={hostRef} className={`w-full h-full min-h-[190px] ${className}`} data-fox-renderer="gltf" />;
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.geometry.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => material.dispose());
    }
  });
}

function renderFallback(host: HTMLDivElement, name: string) {
  const image = document.createElement('img');
  image.src = '/assets/mascots/raposa_exploradora.png';
  image.alt = name;
  image.className = 'h-full w-full object-contain';
  image.draggable = false;
  host.replaceChildren(image);
}
