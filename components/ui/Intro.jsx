"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useProgress } from "@react-three/drei";

/* Intro de entrada: mar noturno com ondas, rosa dos ventos que se desenha,
   o galeão cruzando o horizonte e o carregamento real dos modelos 3D.
   Quando a frota está pronta, o botão "Zarpar" abre o mapa. */

const FRASES = ["Içando as velas", "Acordando o kraken", "Costurando o espantalho", "Polindo a coroa do rei", "Acendendo o vulcão", "Chamando o dragão"];

function Rosa() {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2, r = i % 4 === 0 ? 92 : i % 2 === 0 ? 62 : 44;
    const b1 = a - Math.PI / 16, b2 = a + Math.PI / 16, rb = i % 4 === 0 ? 16 : 10;
    return `M100,100 L${100 + Math.cos(b1) * rb},${100 + Math.sin(b1) * rb} L${100 + Math.cos(a) * r},${100 + Math.sin(a) * r} L${100 + Math.cos(b2) * rb},${100 + Math.sin(b2) * rb} Z`;
  });
  return (
    <svg className="intro-rosa" viewBox="0 0 200 200" aria-hidden="true">
      <circle className="rosa-l" cx="100" cy="100" r="96" />
      <circle className="rosa-l" cx="100" cy="100" r="78" strokeDasharray="2 5" />
      <circle className="rosa-l" cx="100" cy="100" r="30" />
      {pts.map((d, i) => <path key={i} className={`rosa-l rosa-p ${i % 4 === 0 ? "major" : ""}`} d={d} />)}
      <text x="100" y="12" className="rosa-n">N</text>
    </svg>
  );
}

function Navio() {
  return (
    <svg className="intro-navio" viewBox="0 0 120 90" aria-hidden="true">
      <path d="M10 62 Q60 76 112 58 L104 70 Q60 84 18 72 Z" />
      <path d="M58 60 V8 M36 60 V18 M82 60 V20" className="mastro" />
      <path d="M60 12 Q76 22 60 34 Z M60 36 Q80 46 60 56 Z M38 22 Q50 30 38 38 Z M38 40 Q52 48 38 56 Z M84 24 Q96 32 84 40 Z M84 42 Q98 50 84 56 Z" />
      <path d="M58 8 L70 5 L58 2 Z" className="flamula" />
    </svg>
  );
}

export default function Intro({ onReveal, onDone }) {
  const root = useRef();
  const { progress, active } = useProgress();
  const [pronto, setPronto] = useState(false);
  const [frase, setFrase] = useState(0);
  const saindo = useRef(false);
  const shown = useRef({ v: 0 });
  const [pct, setPct] = useState(0);

  // porcentagem suave (nunca volta para trás)
  useEffect(() => {
    gsap.to(shown.current, { v: Math.max(shown.current.v, progress), duration: .6, ease: "power2.out", onUpdate: () => setPct(Math.round(shown.current.v)) });
    if (progress >= 100 && !active) setPronto(true);
  }, [progress, active]);
  useEffect(() => { const t = setTimeout(() => setPronto(true), 9000); return () => clearTimeout(t); }, []); // nada para carregar
  useEffect(() => { const t = setInterval(() => setFrase((f) => (f + 1) % FRASES.length), 1400); return () => clearInterval(t); }, []);

  const { contextSafe } = useGSAP(() => {
    const tl = gsap.timeline();
    tl.from(".intro-ceu", { opacity: 0, duration: 1.2 })
      .fromTo(".rosa-l", { strokeDashoffset: 700 }, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut", stagger: .03 }, .2)
      .from(".rosa-p", { fillOpacity: 0, duration: 1, stagger: .03 }, 1.4)
      .from(".intro-eyebrow", { opacity: 0, y: 10, duration: .8, ease: "power2.out" }, .6)
      .from(".intro-title .ch", { opacity: 0, y: 70, rotateX: -90, filter: "blur(14px)", stagger: .06, duration: 1.1, ease: "power4.out" }, .8)
      .from(".intro-sub", { opacity: 0, duration: .8 }, 1.8)
      .from(".intro-load", { opacity: 0, y: 10, duration: .6 }, 2);
    gsap.to(".intro-rosa", { rotate: 360, duration: 90, repeat: -1, ease: "none" });
    gsap.fromTo(".intro-navio", { xPercent: -30, x: "-10vw" }, { x: "110vw", duration: 26, ease: "none", repeat: -1 });
    gsap.to(".intro-navio", { y: -6, rotate: 2, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { tl.progress(1); gsap.globalTimeline.getChildren().forEach((a) => a !== tl && a.pause()); }
    if (location.search.includes("skip")) { tl.progress(1); sair(true); }
  }, { scope: root });

  const sair = contextSafe((rapido) => {
    if (saindo.current) return; saindo.current = true;
    if (rapido) { setTimeout(onReveal, 0); onDone(); return; }
    gsap.timeline()
      .to(".intro-zarpar", { scale: .9, opacity: 0, duration: .3 })
      .to(".intro-title .ch", { opacity: 0, y: -50, filter: "blur(10px)", stagger: .03, duration: .6, ease: "power2.in" }, 0)
      .to(".intro-eyebrow, .intro-sub, .intro-load", { opacity: 0, duration: .4 }, 0)
      .to(".intro-rosa", { scale: 2.6, opacity: 0, duration: 1.4, ease: "power2.in" }, 0)
      .to(".intro-navio", { x: "120vw", duration: 1.6, ease: "power2.in" }, 0)
      .add(() => setTimeout(onReveal, 0), .5)
      .to(".intro-nevoa", { yPercent: (i) => (i ? 100 : -100), duration: 1.4, ease: "power3.inOut" }, .5)
      .to(root.current, { opacity: 0, duration: .9, ease: "power2.inOut", onComplete: onDone }, 1.1);
  });

  useEffect(() => {
    if (!pronto) return;
    gsap.fromTo(".intro-zarpar", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, ease: "back.out(2)" });
    const k = (e) => (e.key === "Enter" || e.key === " ") && sair();
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [pronto, sair]);

  return (
    <div ref={root} className="intro">
      <div className="intro-ceu" aria-hidden="true">
        <div className="intro-estrelas" />
        <svg className="intro-ondas" viewBox="0 0 1440 220" preserveAspectRatio="none">
          <path className="o1" d="M0 120 Q180 80 360 120 T720 120 T1080 120 T1440 120 V220 H0 Z" />
          <path className="o2" d="M0 150 Q180 115 360 150 T720 150 T1080 150 T1440 150 V220 H0 Z" />
          <path className="o3" d="M0 180 Q180 150 360 180 T720 180 T1080 180 T1440 180 V220 H0 Z" />
        </svg>
        <Navio />
      </div>
      <div className="intro-nevoa top" aria-hidden="true" /><div className="intro-nevoa bot" aria-hidden="true" />
      <div className="intro-inner">
        <Rosa />
        <div className="intro-eyebrow">Diário de bordo de um capitão aprendendo Java</div>
        <h1 className="intro-title">{[..."Maré Negra"].map((c, i) => <span key={i} className="ch">{c === " " ? " " : c}</span>)}</h1>
        <div className="intro-sub">30 dias · 4 ilhas · 4 chefes · 1 dragão</div>
        <div className="intro-load" aria-live="polite">
          {pronto ? (
            <button type="button" className="intro-zarpar" onClick={() => sair()}>Zarpar</button>
          ) : (
            <>
              <div className="intro-bar"><span style={{ width: `${pct}%` }} /></div>
              <div className="intro-frase">{FRASES[frase]}… <b>{pct}%</b></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
