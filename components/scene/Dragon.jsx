"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { VOLCANO, heightAt, W, Z } from "@/lib/world";
import { glowTexture } from "@/lib/textures";

/* O Dragão NullPointer, modelado no Blender (blender/dragao.py ->
   public/models/dragao.glb, com esqueleto e as animações Voo, Pouso e Fogo).
   Aqui ele ganha a rota: sobrevoa as ilhas, pousa na borda do vulcão e
   sopra fogo dentro da cratera. */

const OFF = typeof location !== "undefined" ? +(new URLSearchParams(location.search).get("dragao") || 0) : 0;
const FLY = 30, DESC = 4.5, PERCH = 8, ASC = 3.5, CYCLE = FLY + DESC + PERCH + ASC;
const ESCALA = .9, PES = .68; // altura das garras abaixo da origem do modelo
function Fire({ emit }) {
  const N = 420;
  const { geo, mat, st } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("age", new THREE.BufferAttribute(new Float32Array(N).fill(9), 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTex: { value: glowTexture() } },
      vertexShader: `attribute float age; varying float vA;
        void main(){ vA = age; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = (age > 1. ? 0. : (240. + age * 900.)) / -mv.z; }`,
      fragmentShader: `uniform sampler2D uTex; varying float vA;
        void main(){ float a = texture2D(uTex, gl_PointCoord).a;
          vec3 c = mix(vec3(4.,3.2,1.6), vec3(3.,.9,.15), smoothstep(.0,.35,vA)); c = mix(c, vec3(.25,.08,.05), smoothstep(.55,1.,vA));
          gl_FragColor = vec4(c, a * (1. - smoothstep(.6,1.,vA)) * .55); }`,
    });
    return { geo, mat, st: { vel: new Float32Array(N * 3), next: 0, acc: 0 } };
  }, []);
  useFrame((_, dt) => {
    dt = Math.min(dt, .05);
    const pos = geo.attributes.position.array, age = geo.attributes.age.array, e = emit.current;
    if (e.on) {
      st.acc += dt * 260;
      while (st.acc >= 1) {
        st.acc--; const i = st.next; st.next = (st.next + 1) % N;
        pos[i * 3] = e.o.x; pos[i * 3 + 1] = e.o.y; pos[i * 3 + 2] = e.o.z; age[i] = 0;
        const sp = 5 + Math.random() * 2.5, j = .3;
        st.vel[i * 3] = (e.d.x + (Math.random() - .5) * j) * sp; st.vel[i * 3 + 1] = (e.d.y + (Math.random() - .5) * j) * sp; st.vel[i * 3 + 2] = (e.d.z + (Math.random() - .5) * j) * sp;
      }
    }
    for (let i = 0; i < N; i++) {
      if (age[i] > 1) continue;
      age[i] += dt / .9;
      st.vel[i * 3] *= 1 - dt * 1.6; st.vel[i * 3 + 2] *= 1 - dt * 1.6; st.vel[i * 3 + 1] = st.vel[i * 3 + 1] * (1 - dt * 1.6) + dt * 9; // fogo bate na lava e sobe
      pos[i * 3] += st.vel[i * 3] * dt; pos[i * 3 + 1] += st.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += st.vel[i * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.age.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

export default function Dragon() {
  const root = useRef(), glow = useRef(), cur = useRef("Voo");
  const emit = useRef({ on: false, o: new THREE.Vector3(), d: new THREE.Vector3() });
  const { scene, animations } = useGLTF("/models/dragao.glb", "/draco/");
  const { actions } = useAnimations(animations, root);
  const jaw = useMemo(() => {
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    return scene.getObjectByName("mandibula");
  }, [scene]);
  useEffect(() => { actions.Voo?.reset().play(); }, [actions]);
  const tocar = (nome, fade = .6) => {
    if (cur.current === nome || !actions[nome]) return;
    actions[nome].reset().fadeIn(fade).play(); actions[cur.current]?.fadeOut(fade); cur.current = nome;
  };

  const path = useMemo(() => {
    const top = heightAt(VOLCANO.x, VOLCANO.z);
    const crater = new THREE.Vector3(VOLCANO.x, top + .6, VOLCANO.z);
    const pa = 1.45, pr = 6.2;
    const px = VOLCANO.x + Math.cos(pa) * pr, pz = VOLCANO.z + Math.sin(pa) * pr;
    const perch = new THREE.Vector3(px, heightAt(px, pz) + PES * ESCALA, pz);
    const P0 = new THREE.Vector3(VOLCANO.x - 14, top + 16, VOLCANO.z + 16);
    const loop = new THREE.CatmullRomCurve3([
      P0, new THREE.Vector3(W(626), 24, Z(470)), new THREE.Vector3(W(250), 22, Z(700)), new THREE.Vector3(W(120), 26, Z(500)),
      new THREE.Vector3(W(268), 24, Z(180)), new THREE.Vector3(W(600), 28, Z(250)), new THREE.Vector3(W(1080), 26, Z(60)),
      new THREE.Vector3(W(1120), 24, Z(360)), new THREE.Vector3(VOLCANO.x + 6, top + 18, VOLCANO.z + 22),
    ], true, "centripetal");
    const descCtl = perch.clone().add(new THREE.Vector3(-6, 9, 6));
    return { crater, perch, P0, loop, descCtl };
  }, []);

  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), e: new THREE.Euler(), prevYaw: 0, bank: 0, pitch: 0 }), []);
  const bez = (p0, c, p1, t, out) => out.copy(p0).multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(p1, t * t);

  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, .05);
    const t = clock.elapsedTime, T = OFF ? OFF % CYCLE : t % CYCLE, { loop, perch, P0, descCtl, crater } = path;
    const pos = tmp.a, look = tmp.b;
    let fire = false, landed = false, speed = 1;
    if (T < FLY) {
      const u = T / FLY; loop.getPointAt(u, pos); loop.getPointAt((u + .004) % 1, look);
      pos.y += Math.sin(t * 2.4) * .3;
      tocar("Voo"); speed = .8 + .25 * Math.sin(t * .4);
    } else if (T < FLY + DESC) {
      const k = (T - FLY) / DESC, s = k * k * (3 - 2 * k);
      bez(P0, descCtl, perch, s, pos); bez(P0, descCtl, perch, Math.min(1, s + .02), look);
      if (k > .8) look.copy(pos).add(tmp.up.clone().set(crater.x - perch.x, 0, crater.z - perch.z));
      if (k > .82) tocar("Pouso", .8); else { tocar("Voo"); speed = 1.5; }
      landed = k > .82;
    } else if (T < FLY + DESC + PERCH) {
      const k = T - FLY - DESC;
      pos.copy(perch); look.copy(perch).add(tmp.up.clone().set(crater.x - perch.x, 0, crater.z - perch.z));
      landed = true;
      fire = k > 1.8 && k < PERCH - 1.6;
      tocar(k > 1 && k < PERCH - 1.2 ? "Fogo" : "Pouso", .7);
    } else {
      const k = (T - FLY - DESC - PERCH) / ASC, s = k * k;
      bez(perch, descCtl, P0, s, pos); bez(perch, descCtl, P0, Math.min(1, s + .03), look);
      tocar("Voo", .4); speed = 1.7;
    }
    if (actions[cur.current]) actions[cur.current].timeScale = speed;

    // orientação: olha para onde vai, inclina nas curvas (nivelado quando pousado)
    const r = root.current;
    r.position.copy(pos);
    if (landed) look.y = pos.y;
    tmp.m.lookAt(look, pos, tmp.up); tmp.q.setFromRotationMatrix(tmp.m);
    tmp.e.setFromQuaternion(tmp.q, "YXZ");
    let dy = tmp.e.y - tmp.prevYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); tmp.prevYaw = tmp.e.y;
    tmp.bank += (THREE.MathUtils.clamp(-dy / dt * .6, -.6, .6) * (landed ? 0 : 1) - tmp.bank) * Math.min(1, dt * 2);
    tmp.e.z = tmp.bank; tmp.e.x = THREE.MathUtils.clamp(tmp.e.x, -.5, .5); tmp.q.setFromEuler(tmp.e);
    r.quaternion.slerp(tmp.q, Math.min(1, dt * 4));

    // fogo sai da boca e mira o fundo da cratera
    const e = emit.current; e.on = fire;
    if (jaw) { jaw.getWorldPosition(e.o); e.d.copy(crater).add(tmp.up.clone().set(0, 1.2, 0)).sub(e.o).normalize(); e.o.addScaledVector(e.d, .9); }
    glow.current.intensity += ((fire ? 220 + Math.sin(t * 30) * 40 : 0) - glow.current.intensity) * Math.min(1, dt * 6);
    glow.current.position.copy(crater).y += 1.5;
  });

  return (
    <>
      <group ref={root} scale={ESCALA}><primitive object={scene} /></group>
      <Fire emit={emit} />
      <pointLight ref={glow} color="#ff7a2a" intensity={0} distance={40} decay={1.4} />
    </>
  );
}

useGLTF.preload("/models/dragao.glb", "/draco/");
