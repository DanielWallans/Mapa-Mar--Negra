"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { VOLCANO, heightAt, W, Z } from "@/lib/world";
import { glowTexture } from "@/lib/textures";

/* O Dragão NullPointer: sobrevoa as ilhas, pousa na borda do vulcão e
   sopra fogo dentro da cratera. Escamas e membranas pintadas em canvas
   (cor + relevo -> normal map), pescoço e cauda em cadeia de vértebras. */

const OFF = typeof location !== "undefined" ? +(new URLSearchParams(location.search).get("dragao") || 0) : 0;
const FLY = 30, DESC = 4.5, PERCH = 8, ASC = 3.5, CYCLE = FLY + DESC + PERCH + ASC;

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function tex(c, srgb = true, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
function normalFrom(hc, strength = 3) {
  const w = hc.width, h = hc.height, src = hc.getContext("2d").getImageData(0, 0, w, h).data;
  const out = canvas(w, h), x = out.getContext("2d"), img = x.createImageData(w, h);
  const at = (i, j) => src[(((j + h) % h) * w + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (at(i + 1, j) - at(i - 1, j)) * strength, dy = (at(i, j + 1) - at(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4;
    img.data[k] = (-dx / l * .5 + .5) * 255; img.data[k + 1] = (-dy / l * .5 + .5) * 255; img.data[k + 2] = (1 / l * .5 + .5) * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return out;
}

// escamas sobrepostas (meia-lua), com variação de cor e borda dourada gasta
function scaleMaps() {
  const S = 512, col = canvas(S, S), hgt = canvas(S, S), c = col.getContext("2d"), h = hgt.getContext("2d");
  c.fillStyle = "#1a0907"; c.fillRect(0, 0, S, S); h.fillStyle = "#000"; h.fillRect(0, 0, S, S);
  const R = 22, rows = Math.ceil(S / (R * .7)) + 2;
  for (let r = rows; r >= -1; r--) for (let q = -1; q <= S / (R * 1.6) + 1; q++) {
    const x = q * R * 1.6 + (r % 2) * R * .8, y = r * R * .7;
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const cx = x + ox, cy = y + oy;
      if (cx < -R * 2 || cx > S + R * 2 || cy < -R * 2 || cy > S + R * 2) continue;
      const v = Math.sin(q * 12.9 + r * 78.2) * .5 + .5;
      const g = c.createRadialGradient(cx, cy - R * .4, 2, cx, cy, R);
      g.addColorStop(0, `rgb(${120 + v * 40},${28 + v * 14},${20})`); g.addColorStop(.75, `rgb(${70 + v * 20},${14},${12})`); g.addColorStop(1, "rgb(170,110,40)");
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI); c.closePath(); c.fill();
      const hg = h.createRadialGradient(cx, cy - R * .3, 1, cx, cy, R);
      hg.addColorStop(0, "#fff"); hg.addColorStop(.85, "#777"); hg.addColorStop(1, "#000");
      h.fillStyle = hg; h.beginPath(); h.arc(cx, cy, R, 0, Math.PI); h.closePath(); h.fill();
    }
  }
  for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .2})`; c.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  return { map: tex(col, true, 3, 3), normal: tex(normalFrom(hgt, 4), false, 3, 3) };
}

// membrana da asa: couro fino com veias e cicatrizes
function wingMap() {
  const S = 512, c = canvas(S, S), x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, "#5a1610"); g.addColorStop(1, "#2a0a08");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "160,60,30"},${Math.random() * .08})`; x.fillRect(Math.random() * S, Math.random() * S, 3, 3); }
  x.lineCap = "round";
  for (let v = 0; v < 7; v++) { // veias que nascem no braço da asa
    let px = 20 + v * 70, py = 10; x.strokeStyle = "rgba(20,4,3,.75)"; x.lineWidth = 6;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 14; k++) { px += Math.sin(v * 3 + k) * 9; py += 36; x.lineTo(px, py);
      if (k % 3 === 1) { x.save(); x.lineWidth = 2; x.moveTo(px, py); x.lineTo(px + (Math.random() - .5) * 70, py + 40); x.restore(); x.moveTo(px, py); } }
    x.stroke();
  }
  x.strokeStyle = "rgba(220,140,90,.25)"; x.lineWidth = 2; // cicatrizes
  for (let i = 0; i < 5; i++) { x.beginPath(); const a = Math.random() * S, b = Math.random() * S; x.moveTo(a, b); x.lineTo(a + 40, b + 12); x.stroke(); }
  return tex(c);
}

function bodyGeo() {
  const prof = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, r = Math.sin(Math.PI * Math.pow(t, .85)) * .95 * (1 - t * .25) + .04; prof.push(new THREE.Vector2(r, -1.8 + t * 3.6)); }
  const g = new THREE.LatheGeometry(prof, 28).rotateX(Math.PI / 2);
  const p = g.attributes.position; // barriga mais achatada
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .75);
  g.computeVertexNormals(); return g;
}

function wingGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, .2); s.quadraticCurveTo(2, 1.1, 3.4, .5); s.lineTo(5.6, -.2);
  s.quadraticCurveTo(4.6, -1.1, 4.1, -2.1); s.quadraticCurveTo(3.4, -1.4, 2.7, -2.3);
  s.quadraticCurveTo(2, -1.5, 1.4, -2.4); s.quadraticCurveTo(.8, -1.6, 0, -1.4); s.lineTo(0, .2);
  const g = new THREE.ShapeGeometry(s, 24).rotateX(Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / 5.6, -p.getZ(i) / 2.6); p.setY(i, -Math.pow(-Math.min(0, p.getZ(i)) / 2.4, 2) * .25 * Math.min(1, p.getX(i) / 2)); }
  g.computeVertexNormals(); return g;
}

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
          gl_PointSize = (age > 1. ? 0. : (90. + age * 380.)) / -mv.z; }`,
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
        const sp = 6 + Math.random() * 3, j = .35;
        st.vel[i * 3] = (e.d.x + (Math.random() - .5) * j) * sp; st.vel[i * 3 + 1] = (e.d.y + (Math.random() - .5) * j) * sp; st.vel[i * 3 + 2] = (e.d.z + (Math.random() - .5) * j) * sp;
      }
    }
    for (let i = 0; i < N; i++) {
      if (age[i] > 1) continue;
      age[i] += dt / .9;
      st.vel[i * 3] *= 1 - dt * 1.6; st.vel[i * 3 + 2] *= 1 - dt * 1.6; st.vel[i * 3 + 1] = st.vel[i * 3 + 1] * (1 - dt * 1.6) + dt * 3.5; // fumaça sobe
      pos[i * 3] += st.vel[i * 3] * dt; pos[i * 3 + 1] += st.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += st.vel[i * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.age.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

export default function Dragon() {
  const root = useRef(), wingL = useRef(), wingR = useRef(), neck = useRef([]), tail = useRef([]), jaw = useRef(), mouth = useRef(), legs = useRef([]), glow = useRef();
  const emit = useRef({ on: false, o: new THREE.Vector3(), d: new THREE.Vector3() });

  const M = useMemo(() => {
    const sc = scaleMaps(), wm = wingMap();
    return {
      skin: new THREE.MeshStandardMaterial({ map: sc.map, normalMap: sc.normal, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .45, metalness: .25, emissive: "#1a0300" }),
      wing: new THREE.MeshStandardMaterial({ map: wm, side: THREE.DoubleSide, roughness: .7, transparent: true, opacity: .96, emissive: "#3a0805", emissiveIntensity: .6 }),
      horn: new THREE.MeshStandardMaterial({ color: "#d8c7a0", roughness: .5 }),
      eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, .4), toneMapped: false }),
      body: bodyGeo(), wingG: wingGeo(),
    };
  }, []);

  const path = useMemo(() => {
    const top = heightAt(VOLCANO.x, VOLCANO.z);
    const crater = new THREE.Vector3(VOLCANO.x, top + .6, VOLCANO.z);
    const pa = .9, pr = 4.6; // pouso na borda, de frente para a cratera
    const px = VOLCANO.x + Math.cos(pa) * pr, pz = VOLCANO.z + Math.sin(pa) * pr;
    const perch = new THREE.Vector3(px, heightAt(px, pz) + 1.15, pz);
    const P0 = new THREE.Vector3(VOLCANO.x - 14, top + 16, VOLCANO.z + 16);
    const loop = new THREE.CatmullRomCurve3([
      P0, new THREE.Vector3(W(626), 24, Z(470)), new THREE.Vector3(W(250), 22, Z(700)), new THREE.Vector3(W(120), 26, Z(500)),
      new THREE.Vector3(W(268), 24, Z(180)), new THREE.Vector3(W(600), 28, Z(250)), new THREE.Vector3(W(1080), 26, Z(60)),
      new THREE.Vector3(W(1120), 24, Z(360)), new THREE.Vector3(VOLCANO.x + 6, top + 18, VOLCANO.z + 22),
    ], true, "centripetal");
    const descCtl = perch.clone().add(new THREE.Vector3(-6, 9, 6));
    return { crater, perch, P0, loop, descCtl };
  }, []);

  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0), e: new THREE.Euler(), prevYaw: 0, bank: 0 }), []);
  const bez = (p0, c, p1, t, out) => out.copy(p0).multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(p1, t * t);

  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, .05);
    const t = clock.elapsedTime, T = OFF ? OFF % CYCLE : t % CYCLE, { loop, perch, P0, descCtl, crater } = path;
    const pos = tmp.a, look = tmp.b;
    let flap = 1, fold = 0, legDown = 0, headDown = 0, fire = false;
    if (T < FLY) {
      const u = T / FLY; loop.getPointAt(u, pos); loop.getPointAt((u + .004) % 1, look);
      pos.y += Math.sin(t * 2.4) * .35;
    } else if (T < FLY + DESC) {
      const k = (T - FLY) / DESC, s = k * k * (3 - 2 * k);
      bez(P0, descCtl, perch, s, pos); bez(P0, descCtl, perch, Math.min(1, s + .02), look);
      if (k > .85) look.copy(pos).add(new THREE.Vector3(crater.x - perch.x, 0, crater.z - perch.z));
      flap = 1.4 - k * .4; fold = Math.max(0, (k - .8) / .2); legDown = Math.min(1, k * 1.6);
    } else if (T < FLY + DESC + PERCH) {
      const k = T - FLY - DESC;
      pos.copy(perch); look.copy(perch).add(new THREE.Vector3(crater.x - perch.x, 0, crater.z - perch.z));
      fold = 1; legDown = 1; flap = 0;
      headDown = Math.min(1, k / 1.2) * Math.min(1, (PERCH - k) / 1.2);
      fire = k > 1.6 && k < PERCH - 1.6;
    } else {
      const k = (T - FLY - DESC - PERCH) / ASC, s = k * k;
      bez(perch, descCtl, P0, s, pos); bez(perch, descCtl, P0, Math.min(1, s + .03), look);
      flap = 1.6; fold = Math.max(0, 1 - k * 4); legDown = Math.max(0, 1 - k * 2);
    }
    // orientação: olha para onde vai, inclina nas curvas
    const r = root.current;
    r.position.copy(pos);
    tmp.m.lookAt(look, pos, tmp.up); tmp.q.setFromRotationMatrix(tmp.m);
    tmp.e.setFromQuaternion(tmp.q, "YXZ");
    let dy = tmp.e.y - tmp.prevYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); tmp.prevYaw = tmp.e.y;
    tmp.bank += (THREE.MathUtils.clamp(-dy / dt * .6, -.7, .7) * (1 - fold) - tmp.bank) * Math.min(1, dt * 2);
    tmp.e.z = tmp.bank; tmp.q.setFromEuler(tmp.e);
    r.quaternion.slerp(tmp.q, Math.min(1, dt * 4));

    // asas: bater, planar, dobrar
    const glide = .5 + .5 * Math.sin(t * .4);
    const beat = Math.sin(t * (3.2 + flap)) * (.45 + .4 * (1 - glide * .6)) * Math.min(1, flap);
    for (const [w, sg] of [[wingL.current, -1], [wingR.current, 1]]) {
      w.rotation.z = sg * (beat * (1 - fold) + fold * 1.25);
      w.rotation.y = sg * fold * .9;
      w.scale.x = 1 - fold * .45;
    }
    // pescoço e cauda ondulando
    neck.current.forEach((n, i) => { if (!n) return; n.rotation.y = Math.sin(t * 1.4 - i * .5) * .06 * (1 - headDown);
      n.rotation.x = -.02 + headDown * .2 + (i < 2 ? -headDown * .25 : 0) + Math.sin(t * 2 - i * .4) * .02; });
    tail.current.forEach((n, i) => { if (!n) return; n.rotation.y = Math.sin(t * 1.8 - i * .45) * .12; n.rotation.x = .03 + Math.sin(t * 1.1 - i * .3) * .03 + legDown * .04; });
    jaw.current.rotation.x = fire ? .45 + Math.sin(t * 20) * .04 : headDown * .1;
    legs.current.forEach((l) => l && (l.rotation.x = (1 - legDown) * 1.2));

    // fogo
    const e = emit.current; e.on = fire;
    mouth.current.getWorldPosition(e.o);
    // jato mira o fundo da cratera
    e.d.copy(crater).sub(e.o).normalize();
    glow.current.intensity += ((fire ? 220 + Math.sin(t * 30) * 40 : 0) - glow.current.intensity) * Math.min(1, dt * 6);
    glow.current.position.copy(crater).y += 1.5;
  });

  const seg = (arr, i) => (m) => (arr.current[i] = m);
  // cadeia de vértebras (cada uma é filha da anterior)
  const chain = (list, n, len, r0, r1, end) => {
    let node = end;
    for (let i = n - 1; i >= 0; i--) {
      const rad = r0 + (r1 - r0) * (i / (n - 1));
      node = (
        <group ref={seg(list, i)} position={[0, 0, i === 0 ? 0 : len]}>
          <mesh material={M.skin} position-z={len / 2} scale={[rad, rad * .9, len * .62]} castShadow><sphereGeometry args={[1, 14, 10]} /></mesh>
          <mesh material={M.horn} position={[0, rad * .85, len / 2]} rotation-x={-.6}><coneGeometry args={[rad * .22, rad * .7, 5]} /></mesh>
          {node}
        </group>
      );
    }
    return node;
  };

  const head = (
    <group position={[0, 0, .42]}>
      <mesh material={M.skin} scale={[.42, .34, .62]} position-z={.25} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
      <mesh material={M.skin} scale={[.3, .2, .5]} position={[0, .02, .78]}><sphereGeometry args={[1, 14, 10]} /></mesh>
      <group ref={jaw} position={[0, -.14, .2]}>
        <mesh material={M.skin} scale={[.26, .1, .62]} position-z={.5}><sphereGeometry args={[1, 12, 8]} /></mesh>
        {[-1, 1].map((s) => [.3, .55, .8].map((z) => <mesh key={`${s}${z}`} material={M.horn} position={[s * .17, .07, z]}><coneGeometry args={[.025, .09, 4]} /></mesh>))}
      </group>
      <group ref={mouth} position={[0, -.08, 1.15]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={M.eye} position={[s * .27, .13, .52]} scale={[.07, .045, .08]}><sphereGeometry args={[1, 10, 8]} /></mesh>
          <mesh material={M.horn} position={[s * .22, .3, -.05]} rotation={[-1.1, 0, s * -.35]}><coneGeometry args={[.08, .85, 8]} /></mesh>
          <mesh material={M.horn} position={[s * .36, .12, -.1]} rotation={[-1.3, 0, s * -.9]}><coneGeometry args={[.05, .45, 6]} /></mesh>
        </group>
      ))}
    </group>
  );

  return (
    <>
      <group ref={root} scale={1.7}>
        <mesh geometry={M.body} material={M.skin} castShadow />
        {/* espinhos do dorso */}
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} material={M.horn} position={[0, .78 - Math.abs(i - 3) * .05, -1.3 + i * .42]} rotation-x={-.5}><coneGeometry args={[.07, .38, 5]} /></mesh>)}
        <group position={[0, .25, 1.5]} rotation-x={-.12}>{chain(neck, 7, .42, .5, .3, head)}</group>
        <group position={[0, .05, -1.6]} rotation-y={Math.PI}>
          {chain(tail, 12, .48, .55, .1, (
            <mesh material={M.horn} position-z={.55} rotation-x={Math.PI / 2} scale={[1, .25, 1]}><coneGeometry args={[.32, .7, 4]} /></mesh>
          ))}
        </group>
        {/* asas */}
        {[[wingL, -1], [wingR, 1]].map(([ref, s]) => (
          <group key={s} ref={ref} position={[s * .55, .55, .7]}>
            <group scale={[s, 1, 1]}>
              <mesh geometry={M.wingG} material={M.wing} castShadow />
              <mesh material={M.skin} position={[1.7, .02, .45]} rotation-z={Math.PI / 2} rotation-y={-.25}><cylinderGeometry args={[.06, .13, 3.5, 8]} /></mesh>
              <mesh material={M.skin} position={[4.5, 0, .15]} rotation-z={Math.PI / 2} rotation-y={.25}><cylinderGeometry args={[.035, .06, 2.4, 6]} /></mesh>
              <mesh material={M.horn} position={[3.45, .05, .6]} rotation-z={-.4}><coneGeometry args={[.05, .3, 5]} /></mesh>
            </group>
          </group>
        ))}
        {/* patas */}
        {[[-.5, .9], [.5, .9], [-.55, -1], [.55, -1]].map(([x, z], i) => (
          <group key={i} ref={seg(legs, i)} position={[x, -.45, z]}>
            <mesh material={M.skin} position-y={-.4} castShadow><cylinderGeometry args={[.13, .1, .85, 8]} /></mesh>
            <mesh material={M.horn} position={[0, -.85, .12]} rotation-x={Math.PI / 2}><coneGeometry args={[.09, .25, 5]} /></mesh>
          </group>
        ))}
      </group>
      <Fire emit={emit} />
      <pointLight ref={glow} color="#ff7a2a" intensity={0} distance={40} decay={1.4} />
    </>
  );
}
