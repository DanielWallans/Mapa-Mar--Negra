"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";
import { BlendFunction, KernelSize } from "postprocessing";
import * as THREE from "three";

/* Tamanho do pergaminho (mesma proporção da textura 1024 x 1400) */
const W = 6;
const H = W * (1400 / 1024);
const SEG_X = 48;
const SEG_Y = 64;
const reduzido = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- textura: o ranking desenhado num canvas 2D ---------- */
function familia(varName, reserva) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v ? `${v}, ${reserva}` : reserva;
}

function desenharPergaminho(ctx, capitaes, status) {
  const cw = 1024, ch = 1400;
  const display = familia("--f-display", "Georgia, serif");
  const body = familia("--f-body", "Georgia, serif");
  const caps = familia("--f-caps", "Georgia, serif");

  // papel
  const g = ctx.createRadialGradient(cw / 2, ch * .45, 100, cw / 2, ch / 2, ch * .75);
  g.addColorStop(0, "#f1e2bd");
  g.addColorStop(.6, "#e3cb98");
  g.addColorStop(1, "#b8955a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cw, ch);

  // manchas e fibras (semente fixa: o papel não muda a cada redesenho)
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * cw, y = rnd() * ch, r = 20 + rnd() * 110;
    const m = ctx.createRadialGradient(x, y, 0, x, y, r);
    m.addColorStop(0, `rgba(120,80,30,${.05 + rnd() * .07})`);
    m.addColorStop(1, "rgba(120,80,30,0)");
    ctx.fillStyle = m;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = "rgba(90,60,25,.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 260; i++) {
    const x = rnd() * cw, y = rnd() * ch;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - .5) * 60, y + (rnd() - .5) * 8);
    ctx.stroke();
  }

  // bordas queimadas
  const borda = (x0, y0, x1, y1, w) => {
    const b = ctx.createLinearGradient(x0, y0, x1, y1);
    b.addColorStop(0, "rgba(60,30,8,.75)");
    b.addColorStop(1, "rgba(60,30,8,0)");
    ctx.fillStyle = b;
    return w;
  };
  borda(0, 0, 70, 0); ctx.fillRect(0, 0, 70, ch);
  borda(cw, 0, cw - 70, 0); ctx.fillRect(cw - 70, 0, 70, ch);
  borda(0, ch, 0, ch - 60); ctx.fillRect(0, ch - 60, cw, 60);
  borda(0, 0, 0, 50); ctx.fillRect(0, 0, cw, 50);

  // moldura em tinta
  ctx.strokeStyle = "rgba(43,29,18,.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(78, 84, cw - 156, ch - 168);
  ctx.lineWidth = 1;
  ctx.strokeRect(90, 96, cw - 180, ch - 192);

  // título
  ctx.fillStyle = "#2b1d12";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `118px ${display}`;
  ctx.fillText("Ranking dos Capitães", cw / 2, 250);
  ctx.font = `italic 34px ${body}`;
  ctx.fillStyle = "#5a4632";
  ctx.fillText("Os mais ricos dos sete mares", cw / 2, 305);

  // ornamento
  ctx.strokeStyle = "#8a6332";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(220, 345); ctx.lineTo(470, 345); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(554, 345); ctx.lineTo(804, 345); ctx.stroke();
  ctx.fillStyle = "#8e1f22";
  ctx.beginPath(); ctx.moveTo(512, 330); ctx.lineTo(527, 345); ctx.lineTo(512, 360); ctx.lineTo(497, 345); ctx.closePath(); ctx.fill();

  // cabeçalho da tabela
  const colX = { pos: 150, nome: 250, ouro: 720, trof: 880 };
  ctx.font = `30px ${caps}`;
  ctx.fillStyle = "#5a4632";
  ctx.textAlign = "left";
  ctx.fillText("Capitão", colX.nome, 425);
  ctx.textAlign = "right";
  ctx.fillText("Ouro", colX.ouro, 425);
  ctx.fillText("Troféus", colX.trof, 425);
  ctx.strokeStyle = "rgba(43,29,18,.6)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(130, 445); ctx.lineTo(894, 445); ctx.stroke();

  // estados sem dados
  if (status !== "ok" || capitaes.length === 0) {
    const msg = status === "erro" ? "Os corvos-correio não voltaram."
      : status === "carregando" ? "Os corvos estão buscando o ranking..."
      : "Nenhum capitão salvou o diário ainda.";
    ctx.textAlign = "center";
    ctx.font = `italic 40px ${body}`;
    ctx.fillStyle = "#5a4632";
    ctx.fillText(msg, cw / 2, 620);
    if (status === "carregando") {
      ctx.font = `26px ${body}`;
      ctx.fillText("(o servidor pode levar uns 50 segundos para acordar)", cw / 2, 675);
    }
    return;
  }

  // linhas
  const sinete = ["#b8860b", "#8c8c8c", "#8a5a2b"];
  const rowH = 86;
  capitaes.slice(0, 10).forEach((c, i) => {
    const y = 510 + i * rowH;
    const trof = c.bau ? c.bau.split(";").filter(Boolean).length : 0;

    if (i < 3) {
      // selo de cera para o pódio
      ctx.fillStyle = i === 0 ? "#8e1f22" : "#6d2a1f";
      ctx.beginPath(); ctx.arc(colX.pos + 18, y - 12, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sinete[i];
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(colX.pos + 18, y - 12, 23, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#f1e2bd";
      ctx.font = `30px ${display}`;
      ctx.textAlign = "center";
      ctx.fillText(String(i + 1), colX.pos + 18, y - 1);
    } else {
      ctx.fillStyle = "#5a4632";
      ctx.font = `34px ${body}`;
      ctx.textAlign = "center";
      ctx.fillText(`${i + 1}º`, colX.pos + 18, y);
    }

    ctx.fillStyle = "#2b1d12";
    ctx.textAlign = "left";
    ctx.font = `${i === 0 ? 50 : 42}px ${i === 0 ? display : body}`;
    let nome = String(c.nome ?? "");
    while (ctx.measureText(nome).width > 380 && nome.length > 1) nome = nome.slice(0, -1);
    ctx.fillText(nome !== String(c.nome ?? "") ? nome + "…" : nome, colX.nome, y);

    ctx.textAlign = "right";
    ctx.font = `40px ${body}`;
    ctx.fillStyle = "#7a4e0e";
    ctx.fillText(String(c.ouro ?? 0), colX.ouro, y);
    ctx.fillStyle = "#2b1d12";
    ctx.fillText(String(trof), colX.trof, y);

    ctx.strokeStyle = "rgba(90,60,25,.25)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(130, y + 30); ctx.lineTo(894, y + 30); ctx.stroke();
  });
}

/* ---------- o pano que balança ---------- */
function Pergaminho({ capitaes, status }) {
  const mesh = useRef();
  const rodBaixo = useRef();
  const pointer = useRef({ ativo: false, u: .5, v: .5, forca: 0 });
  const unroll = useRef(reduzido() ? 1 : 0);
  const lento = useMemo(reduzido, []);

  const { canvas, textura } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1400;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, textura: t };
  }, []);

  // redesenha quando os dados chegam (e de novo quando as fontes terminam de carregar)
  useEffect(() => {
    let vivo = true;
    const pintar = () => {
      if (!vivo) return;
      desenharPergaminho(canvas.getContext("2d"), capitaes, status);
      textura.needsUpdate = true;
    };
    pintar();
    const fam = familia("--f-display", "serif");
    Promise.all([document.fonts.load(`80px ${fam}`), document.fonts.load(`40px ${familia("--f-body", "serif")}`), document.fonts.ready])
      .then(pintar)
      .catch(() => {});
    return () => { vivo = false; };
  }, [capitaes, status, canvas, textura]);

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, SEG_X, SEG_Y);
    g.userData.base = g.attributes.position.array.slice();
    g.userData.baseUv = g.attributes.uv.array.slice();
    return g;
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    unroll.current = Math.min(1, unroll.current + dt * .45);
    const k = 1 - Math.pow(1 - unroll.current, 3); // ease-out
    const p = pointer.current;
    p.forca += ((p.ativo ? 1 : 0) - p.forca) * Math.min(1, dt * 3);

    const pos = geo.attributes.position.array;
    const uv = geo.attributes.uv.array;
    const base = geo.userData.base;
    const baseUv = geo.userData.baseUv;
    const amp = lento ? .25 : 1;
    const rajada = .6 + .4 * Math.sin(t * .37) * Math.sin(t * .23 + 1.3);

    for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
      const u = baseUv[j];          // 0 esquerda .. 1 direita
      const s = 1 - baseUv[j + 1];  // 0 no topo .. 1 embaixo
      const preso = Math.pow(s, 1.25);

      let z = .32 * Math.sin(u * 3.1 + t * 1.5 + s * 2.4)
            + .14 * Math.sin(u * 7.3 - t * 2.2 + s * 5.1)
            + .22 * Math.sin(t * .8 + s * 1.7) * rajada;
      let x = .07 * Math.sin(t * 1.05 + s * 2.8);

      if (p.forca > .01) {
        const du = (u - p.u) * (W / H), dv = s - (1 - p.v);
        const d = Math.sqrt(du * du + dv * dv);
        z += p.forca * .35 * Math.exp(-d * d * 18) * Math.sin(t * 7 - d * 22);
      }

      // desenrolar: o papel desce do bastão de cima, revelando a textura (sem esticar)
      pos[i] = base[i] + x * preso * amp;
      pos[i + 1] = H / 2 - s * H * k;
      pos[i + 2] = z * preso * amp;
      uv[j + 1] = 1 - s * k;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.uv.needsUpdate = true;
    geo.computeVertexNormals();

    // o bastão de baixo acompanha a ponta do pano
    if (rodBaixo.current) {
      const zc = (.32 * Math.sin(1.55 + t * 1.5 + 2.4) + .14 * Math.sin(3.65 - t * 2.2 + 5.1) + .22 * Math.sin(t * .8 + 1.7) * rajada) * amp;
      rodBaixo.current.position.set(.07 * Math.sin(t * 1.05 + 2.8) * amp, H / 2 - H * k - .08, zc);
      rodBaixo.current.rotation.y = .06 * Math.sin(t * 1.3) * amp;
    }
  });

  const onMove = (e) => {
    if (!e.uv) return;
    pointer.current.ativo = true;
    pointer.current.u = e.uv.x;
    pointer.current.v = e.uv.y;
  };

  return (
    <group>
      <mesh ref={mesh} geometry={geo} castShadow receiveShadow onPointerMove={onMove} onPointerOut={() => (pointer.current.ativo = false)}>
        <meshStandardMaterial map={textura} side={THREE.DoubleSide} roughness={.92} metalness={0} />
      </mesh>
      <Bastao y={H / 2 + .08} />
      <group ref={rodBaixo}><Bastao y={0} /></group>
      <Cordas />
    </group>
  );
}

function Bastao({ y }) {
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[.13, .13, W + .5, 20]} />
        <meshStandardMaterial color="#4a2c16" roughness={.7} />
      </mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * (W / 2 + .32), 0, 0]} castShadow>
          <sphereGeometry args={[.2, 20, 16]} />
          <meshStandardMaterial color="#e8b85a" metalness={.85} roughness={.3} emissive="#5a3a08" emissiveIntensity={.4} />
        </mesh>
      ))}
    </group>
  );
}

function Cordas() {
  const geo = useMemo(() => {
    const topo = new THREE.Vector3(0, H / 2 + 1.5, 0);
    const pts = [new THREE.Vector3(-W / 2 - .1, H / 2 + .1, 0), topo, new THREE.Vector3(W / 2 + .1, H / 2 + .1, 0)];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  return (
    <group>
      <line geometry={geo}>
        <lineBasicMaterial color="#8a6332" />
      </line>
      <mesh position={[0, H / 2 + 1.5, 0]}>
        <sphereGeometry args={[.09, 12, 12]} />
        <meshStandardMaterial color="#2b1d12" metalness={.6} roughness={.4} />
      </mesh>
    </group>
  );
}

/* ---------- poeira dourada no ar ---------- */
function Poeira({ n = 260 }) {
  const ref = useRef();
  const { pos, fase } = useMemo(() => {
    const pos = new Float32Array(n * 3);
    const fase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - .5) * 22;
      pos[i * 3 + 1] = (Math.random() - .5) * 16;
      pos[i * 3 + 2] = (Math.random() - .5) * 10 - 1;
      fase[i] = Math.random() * Math.PI * 2;
    }
    return { pos, fase };
  }, [n]);

  useFrame((state, dt) => {
    const a = ref.current.geometry.attributes.position.array;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      a[i * 3 + 1] += dt * (.12 + .1 * Math.sin(fase[i]));
      a[i * 3] += Math.sin(t * .5 + fase[i]) * dt * .08;
      if (a[i * 3 + 1] > 8) a[i * 3 + 1] = -8;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={.05} color="#ffd58a" transparent opacity={.8} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/* ---------- lanterna que tremula ---------- */
function Lanterna() {
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ref.current.intensity = 38 + Math.sin(t * 9) * 3 + Math.sin(t * 23) * 2 + Math.sin(t * 2.1) * 4;
  });
  return <pointLight ref={ref} position={[-3.5, 2.5, 4.5]} color="#ffb860" distance={20} decay={1.6} castShadow />;
}

/* ---------- câmera: enquadra o pergaminho em qualquer tela e segue o mouse ---------- */
function Camera() {
  const { camera, size, pointer } = useThree();
  useFrame(() => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const aspect = size.width / size.height;
    const dH = ((H + 2.2) / 2) / tan;
    const dW = ((W + 1.6) / 2) / (tan * aspect);
    const dist = Math.max(dH, dW);
    camera.position.x += (pointer.x * .9 - camera.position.x) * .04;
    camera.position.y += (pointer.y * .5 + .3 - camera.position.y) * .04;
    camera.position.z += (dist - camera.position.z) * .08;
    camera.lookAt(0, .3, 0);
  });
  return null;
}

export default function ParchmentScene({ capitaes, status }) {
  return (
    <Canvas
      className="scene"
      shadows
      dpr={[1, 2]}
      camera={{ fov: 35, position: [0, .3, 18] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      style={{ cursor: "default" }}
    >
      <color attach="background" args={["#05080d"]} />
      <fog attach="fog" args={["#05080d", 30, 60]} />
      <ambientLight intensity={.9} color="#8a9ab8" />
      <hemisphereLight args={["#ffe9c4", "#1a2233", .8]} />
      <directionalLight position={[2, 4, 8]} intensity={2.2} color="#ffe2b0" castShadow />
      <Lanterna />
      <Pergaminho capitaes={capitaes} status={status} />
      <Poeira />
      <Camera />
      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={.8} luminanceSmoothing={.3} intensity={.9} kernelSize={KernelSize.LARGE} />
        <Vignette offset={.25} darkness={.8} />
        <Noise opacity={.05} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </Canvas>
  );
}
