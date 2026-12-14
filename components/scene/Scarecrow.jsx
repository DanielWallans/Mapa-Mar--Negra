"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { espantalhoPos } from "@/lib/world";
import { DIAS_CONCLUIDOS } from "@/lib/data";

/* O Espantalho do Índice Zero, chefe da Fazenda dos Laços. Modelado no
   Blender (blender/espantalho.py): velas costuradas, saco de juta, chapéu
   de palha, foice de âncora e coração de alga; animação "Vento".
   Os três corvos (Bico, Pena e Garra) voam em volta enquanto ele resiste. */

function Crow({ i, r, h, speed }) {
  const ref = useRef(), wl = useRef(), wr = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + i * 2.1;
    ref.current.position.set(Math.cos(t) * r, h + Math.sin(t * 2) * .6, Math.sin(t) * r);
    ref.current.rotation.y = -t;
    const f = Math.sin(clock.elapsedTime * 12 + i) * .7;
    wl.current.rotation.x = f; wr.current.rotation.x = -f;
  });
  const black = <meshStandardMaterial color="#0f0d10" roughness={.5} />;
  return (
    <group ref={ref}>
      <mesh scale={[.22, .2, .45]}><sphereGeometry args={[1, 10, 8]} />{black}</mesh>
      <mesh position={[0, .08, .42]}><sphereGeometry args={[.13, 8, 6]} />{black}</mesh>
      <mesh position={[0, .07, .58]} rotation-x={Math.PI / 2}><coneGeometry args={[.05, .16, 5]} /><meshStandardMaterial color="#c9993f" /></mesh>
      <mesh position={[.05, .12, .5]}><sphereGeometry args={[.025, 6, 4]} /><meshBasicMaterial color={[3, .4, .3]} toneMapped={false} /></mesh>
      <group ref={wl} position={[.15, .05, 0]}><mesh position-x={.35} scale={[.4, .02, .18]}><boxGeometry />{black}</mesh></group>
      <group ref={wr} position={[-.15, .05, 0]}><mesh position-x={-.35} scale={[.4, .02, .18]}><boxGeometry />{black}</mesh></group>
    </group>
  );
}

export default function Scarecrow() {
  const done = DIAS_CONCLUIDOS >= 14;
  const [x, y, z] = espantalhoPos();
  const ref = useRef(), heart = useRef();
  const { scene, animations } = useGLTF("/models/espantalho.glb", "/draco/");
  const { actions } = useAnimations(animations, ref);
  useEffect(() => { const a = actions.Vento; a?.reset().play(); if (a) a.timeScale = done ? .6 : 1; }, [actions, done]);
  useMemo(() => scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }), [scene]);
  useFrame(({ clock }) => {
    const beat = Math.pow(Math.max(0, Math.sin(clock.elapsedTime * 3.2)), 8);
    heart.current.intensity = (done ? 1.5 : 6) + beat * 10;
  });
  return (
    <group ref={ref} position={[x, y - .3, z]} scale={done ? .75 : .95} rotation={[0, .6, done ? .12 : 0]}>
      <primitive object={scene} />
      <pointLight ref={heart} position={[.25, 4.1, 1.4]} color="#4dff9a" distance={8} />
      {!done && [0, 1, 2].map((i) => <Crow key={i} i={i} r={2.6 + i * .5} h={6.2 + i * .5} speed={.7 + i * .12} />)}
    </group>
  );
}
useGLTF.preload("/models/espantalho.glb", "/draco/");
