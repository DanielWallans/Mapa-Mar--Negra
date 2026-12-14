"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Cloud, Clouds, Sparkles, useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { W, Z, heightAt, VOLCANO } from "@/lib/world";
import { DIAS_CONCLUIDOS } from "@/lib/data";
import { getTextures } from "@/lib/textures";

const at = (x, z, lift = 0) => [x, heightAt(x, z) + lift, z];

function useStone(color) {
  return useMemo(() => {
    const T = getTextures(), n = T.terrainNormal.clone(); n.repeat.set(2, 2); n.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color, normalMap: n, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .85 });
  }, [color]);
}

function Lighthouse() {
  const pivot = useRef();
  const white = useStone("#e8dcc0");
  useFrame(({ clock }) => { pivot.current.rotation.y = clock.elapsedTime * .8; });
  return (
    <group position={at(W(70), Z(610), -.2)}>
      <mesh position-y={2} material={white} castShadow><cylinderGeometry args={[.5, .85, 4, 16]} /></mesh>
      <mesh position-y={2.6}><cylinderGeometry args={[.62, .68, .5, 16]} /><meshStandardMaterial color="#8e1f22" /></mesh>
      <mesh position-y={4.3}><sphereGeometry args={[.45, 16, 12]} /><meshBasicMaterial color={[4, 3.4, 2]} toneMapped={false} /></mesh>
      <group ref={pivot} position-y={4.3}>
        <mesh rotation-z={Math.PI / 2} position-x={11}>
          <coneGeometry args={[2.6, 22, 32, 1, true]} />
          <meshBasicMaterial color="#fff1c0" transparent opacity={.08} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <pointLight position-y={4.3} color="#ffd88a" intensity={30} distance={22} />
    </group>
  );
}

function Windmill() {
  const blades = useRef();
  useFrame(({ clock }) => { blades.current.rotation.z = clock.elapsedTime * 1.2; });
  const wood = useStone("#d9c9a4");
  return (
    <group position={at(W(356), Z(214))}>
      <mesh position-y={1.3} material={wood} castShadow><cylinderGeometry args={[.6, .9, 2.6, 10]} /></mesh>
      <mesh position-y={3.1}><coneGeometry args={[.85, 1.1, 10]} /><meshStandardMaterial color="#7a3b27" roughness={.8} /></mesh>
      <group ref={blades} position={[0, 2.5, .8]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation-z={i * Math.PI / 2}>
            <boxGeometry args={[.5, 2.7, .04]} />
            <meshStandardMaterial color="#efe3c6" />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 1.4, 1]} color="#ffb867" intensity={6} distance={6} />
    </group>
  );
}

// Castelo do Reino dos Objetos, modelado no Blender (blender/castelo.py):
// muralhas com ameias, torres, menagem, portão com grade, telhas e pedra assadas.
function Castle() {
  const flag = useRef(), win = useRef();
  const { scene } = useGLTF("/models/castelo.glb", "/draco/");
  useMemo(() => scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }), [scene]);
  const flagGeo = useMemo(() => new THREE.PlaneGeometry(1.4, .8, 12, 4).translate(.7, 0, 0), []);
  const base = useMemo(() => flagGeo.attributes.position.array.slice(), [flagGeo]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, a = flagGeo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const x = base[i]; a[i + 2] = Math.sin(x * 4 - t * 6) * x * .15; }
    flagGeo.attributes.position.needsUpdate = true; flagGeo.computeVertexNormals();
    win.current.intensity = 14 + Math.sin(t * 7) * 3 + Math.sin(t * 13) * 2;
  });
  return (
    <group position={at(W(626), Z(400), -.3)} scale={.72}>
      <primitive object={scene} />
      <mesh ref={flag} geometry={flagGeo} position={[1, 11.35, -1.6]}><meshStandardMaterial color="#6b2a8a" side={THREE.DoubleSide} roughness={.8} /></mesh>
      <pointLight ref={win} position={[0, 3, 1.5]} color="#ffb867" distance={14} />
      <ReiSemConstrutor />
    </group>
  );
}
useGLTF.preload("/models/castelo.glb", "/draco/");

// O Rei sem Construtor: armadura real vazia (nunca foi instanciado), coroa
// flutuando sobre um vazio violeta, manoplas soltas e o cetro.
function ReiSemConstrutor() {
  const ref = useRef();
  const { scene } = useGLTF("/models/rei.glb", "/draco/");
  const parts = useMemo(() => {
    scene.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    const g = (n) => scene.getObjectByName(n);
    const p = { coroa: g("coroa"), gemas: g("gemas"), maoL: g("maoL"), maoR: g("maoR"), vazio: g("vazio") };
    for (const k in p) if (p[k]) p[k].userData.y0 = p[k].position.y;
    return p;
  }, [scene]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, { coroa, gemas, maoL, maoR, vazio } = parts;
    ref.current.position.y = 2.6 + Math.sin(t * .9) * .3;
    ref.current.rotation.y = Math.sin(t * .3) * .35;
    for (const c of [coroa, gemas]) if (c) { c.rotation.y = t * .6; c.position.y = c.userData.y0 + Math.sin(t * 1.6) * .12; }
    if (maoL) maoL.position.y = maoL.userData.y0 + Math.sin(t * 1.3) * .15;
    if (maoR) maoR.position.y = maoR.userData.y0 + Math.sin(t * 1.3 + 1.5) * .15;
    if (vazio) { vazio.scale.setScalar(1 + Math.sin(t * 4) * .12); vazio.material.emissiveIntensity = 2 + Math.sin(t * 4) * .8; }
  });
  return (
    <group ref={ref} position={[-3.4, 2.6, 5.6]} scale={.95}>
      <primitive object={scene} />
      <pointLight position={[0, 4, .5]} color="#a24dff" intensity={10} distance={8} />
    </group>
  );
}
useGLTF.preload("/models/rei.glb", "/draco/");

function Volcano() {
  const top = heightAt(VOLCANO.x, VOLCANO.z);
  const light = useRef(), lava = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    light.current.intensity = 260 + Math.sin(t * 5) * 50 + Math.sin(t * 11.3) * 30;
    lava.current.color.setRGB(5 + Math.sin(t * 2) * 1, 1.4 + Math.sin(t * 3) * .3, .3);
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[VOLCANO.x, top + .6, VOLCANO.z]}>
        <circleGeometry args={[2.1, 32]} />
        <meshBasicMaterial ref={lava} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[VOLCANO.x, top + 4, VOLCANO.z]} color="#ff5a1f" distance={45} decay={1.6} />
      <Sparkles position={[VOLCANO.x, top + 8, VOLCANO.z]} count={140} scale={[6, 16, 6]} size={6} speed={1.6} color="#ffa04a" noise={2} />
      <Clouds material={THREE.MeshLambertMaterial} limit={60}>
        <Cloud seed={4} segments={18} bounds={[4, 5, 3]} volume={6} color="#3d3633" opacity={.55} speed={.25} position={[VOLCANO.x + 3, top + 12, VOLCANO.z - 2]} />
        <Cloud seed={9} segments={12} bounds={[6, 3, 4]} volume={8} color="#2c2726" opacity={.35} speed={.15} position={[VOLCANO.x + 9, top + 20, VOLCANO.z - 5]} />
      </Clouds>
    </group>
  );
}

// Kraken modelado no Blender (blender/kraken.py): manto, oito tentáculos com
// ventosas, esqueleto e as animações Nadar e Furia.
export function Kraken({ at, vivo } = {}) {
  const done = !vivo && DIAS_CONCLUIDOS >= 7;
  const group = useRef();
  const { scene, animations } = useGLTF("/models/kraken.glb", "/draco/");
  const { actions } = useAnimations(animations, group);
  useEffect(() => {
    const a = actions[done ? "Nadar" : "Furia"]; if (!a) return;
    a.reset().play(); a.timeScale = done ? .55 : 1;
  }, [actions, done]);
  useMemo(() => scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }), [scene]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current.position.y = (done ? -1.4 : -.4) + Math.sin(t * .6) * .25;
    group.current.rotation.y = Math.sin(t * .15) * .3;
  });
  return (
    <group ref={group} position={at || [W(500), 0, Z(752)]} scale={done ? .62 : .8}>
      <primitive object={scene} />
      <pointLight position={[0, 3, 2]} color="#ff3a6a" intensity={done ? 4 : 12} distance={10} />
    </group>
  );
}
useGLTF.preload("/models/kraken.glb", "/draco/");

export default function Decor() {
  return (<><Lighthouse /><Windmill /><Castle /><Volcano /><Kraken /></>);
}
