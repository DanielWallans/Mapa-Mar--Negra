"use client";
import { useEffect, useRef } from "react";
import { motion } from "motion/react";

/*
  O pergaminho do ranking, pendurado num prego.
  Física: um pêndulo (gravidade + atrito + vento). Dá para arrastar e soltar.
  Pano: um filtro SVG de deslocamento cujo ruído "anda" com o vento,
  então o papel (e a tinta) ondulam como tecido.
*/

const G_L = 14;         // "mola" que puxa o papel de volta ao centro
const ATRITO = 2.2;     // segura o balanço: o papel não vai longe
const MAX = .12;        // ângulo máximo (rad), uns 7 graus

const linha = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: .5, ease: [.22, 1, .36, 1] } } };

export default function HangingScroll({ capitaes, status }) {
  const pend = useRef(null);
  const folds = useRef(null);
  const off = useRef(null);
  const disp = useRef(null);
  const st = useRef({ th: .05, w: 0, drag: null, gust: 0 });

  useEffect(() => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // com "reduzir movimento" ligado no sistema, o vento continua, só que mais fraco
    const suave = quieto ? .6 : 1;
    let raf, last = performance.now(), t = 0;

    function aplicar(th, w, t, gust) {
      const el = pend.current;
      if (!el) return;
      // a ponta de baixo fica para trás quando ele balança rápido: é o que dá cara de pano
      const bend = Math.max(-2.5, Math.min(2.5, -w * 6));
      el.style.transform = `rotate(${(-th * 180) / Math.PI}deg) skewX(${bend}deg) rotateX(${2 + gust * 4 + Math.sin(t * 1.7) * 1.5}deg) rotateY(${w * 10}deg)`;
      if (folds.current) folds.current.style.backgroundPosition = `${t * 40 + th * 300}px 0`;
      if (off.current) {
        // o ruído "respira" com o vento: as ondas do pano mudam de forma devagar
        const fx = .006 + .0016 * Math.sin(t * .8 + th * 3);
        const fy = .018 + .005 * Math.sin(t * 1.3);
        off.current.setAttribute("baseFrequency", `${fx.toFixed(5)} ${fy.toFixed(5)}`);
      }
      if (disp.current) disp.current.setAttribute("scale", (3 + Math.abs(w) * 12 + gust * 4).toFixed(2));
    }

    const passo = (now) => {
      const dt = Math.min(.033, (now - last) / 1000);
      last = now;
      t += dt;
      const s = st.current;
      // rajadas: às vezes o vento sopra mais forte
      const alvo = Math.max(0, Math.sin(t * .41) * Math.sin(t * .17 + 2)) ;
      s.gust += (alvo - s.gust) * dt * 1.5;
      if (!s.drag) {
        // em tela estreita o vento é mais fraco, para o papel não sair da tela
        const forca = (innerWidth < 700 ? .6 : 1) * suave;
        const vento = forca * ((.3 + .5 * s.gust) * Math.sin(t * .9) + .15 * Math.sin(t * 2.3));
        const a = -G_L * Math.sin(s.th) - ATRITO * s.w + vento;
        s.w += a * dt;
        s.th += s.w * dt;
        if (Math.abs(s.th) > MAX) { s.th = Math.sign(s.th) * MAX; s.w *= -.4; }
      }
      aplicar(s.th, s.w, t, s.gust);
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, []);

  // arrastar: o ângulo segue o ponteiro em volta do prego; ao soltar, ele balança com a velocidade que tinha
  const prego = () => {
    const r = pend.current.parentElement.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top };
  };
  const angulo = (e) => {
    const p = prego();
    return Math.atan2(-(e.clientX - p.x), Math.max(20, e.clientY - p.y));
  };
  const down = (e) => {
    if (e.target.closest("a,button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = st.current;
    s.drag = { inicio: angulo(e) - s.th, ultimo: performance.now(), th0: s.th };
  };
  const move = (e) => {
    const s = st.current;
    if (!s.drag) return;
    const now = performance.now();
    const novo = Math.max(-MAX, Math.min(MAX, angulo(e) - s.drag.inicio));
    const dt = Math.max(.008, (now - s.drag.ultimo) / 1000);
    s.w = s.w * .5 + ((novo - s.th) / dt) * .5;
    s.th = novo;
    s.drag.ultimo = now;
  };
  const up = () => { st.current.drag = null; };

  const lista = capitaes.slice(0, 10);
  const vazio = status !== "ok" || lista.length === 0;
  const aviso = status === "erro" ? "Os corvos-correio não voltaram. Atualize a página para tentar de novo."
    : status === "carregando" ? "Os corvos estão buscando o ranking. O servidor pode levar uns 50 segundos para acordar."
    : "Nenhum capitão salvou o diário ainda. Abra a Forja e escolha a opção 11.";

  return (
    <div className="rank-stage">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id="torn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".03 .04" numOctaves="4" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="24" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="vento" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence ref={off} type="fractalNoise" baseFrequency=".006 .018" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <motion.div
        className="rank-drop"
        initial={{ scaleY: .04, scaleX: .55, opacity: 0, y: -40 }}
        animate={{ scaleY: 1, scaleX: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 16, delay: .25 }}
      >
        <div
          ref={pend}
          className="rank-pend"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <div className="paper rank-paper">
            <div className="paper-bg" aria-hidden="true"><div className="paper-fill" /><div className="paper-curl" /></div>
            <div ref={folds} className="rank-folds" aria-hidden="true" />
            <div className="scroll rank-body">
              <h1 className="rank-title">Ranking dos Capitães</h1>
              <p className="rank-sub">Os mais ricos dos sete mares</p>
              <motion.div className="rule" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: .8, delay: .9, ease: [.22, 1, .36, 1] }} />

              {vazio ? (
                <p className="rank-aviso" role="status">{aviso}</p>
              ) : (
                <motion.table
                  className="rank-table"
                  initial="hidden" animate="show"
                  variants={{ hidden: {}, show: { transition: { staggerChildren: .08, delayChildren: 1 } } }}
                >
                  <thead>
                    <tr><th scope="col"><span className="sr">Posição</span></th><th scope="col">Capitão</th><th scope="col">Ouro</th><th scope="col">Troféus</th></tr>
                  </thead>
                  <tbody>
                    {lista.map((c, i) => (
                      <motion.tr key={c.id} variants={linha} className={i === 0 ? "first" : undefined}>
                        <td>{i < 3 ? <span className={`seal s${i + 1}`}>{i + 1}</span> : <span className="pos">{i + 1}º</span>}</td>
                        <td className="nome">{c.nome}</td>
                        <td className="num ouro">{c.ouro}</td>
                        <td className="num">{c.bau ? c.bau.split(";").filter(Boolean).length : 0}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </motion.table>
              )}
            </div>
          </div>
        </div>
      </motion.div>
      <p className="rank-hint">Arraste o pergaminho e solte para ele balançar</p>
    </div>
  );
}
