"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const API = "https://api-mare-negra.onrender.com";

// o 3D só roda no navegador (o servidor não tem WebGL)
const ParchmentScene = dynamic(() => import("@/components/ranking/ParchmentScene"), { ssr: false });

const esconder = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };

export default function Ranking() {
    const [capitaes, setCapitaes] = useState([]);
    const [erro, setErro] = useState(false);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        fetch(API + "/ranking")
            .then((resposta) => {
                if (!resposta.ok) throw new Error("status " + resposta.status);
                return resposta.json();
            })
            .then((lista) => setCapitaes(lista))
            .catch(() => setErro(true))
            .finally(() => setCarregando(false));
    }, []);

    const status = carregando ? "carregando" : erro ? "erro" : "ok";

    return (
        <main style={{ position: "fixed", inset: 0, background: "var(--abyss)" }}>
            <ParchmentScene capitaes={capitaes} status={status} />
            <div className="grain" aria-hidden="true" />

            <a
                href="/"
                style={{
                    position: "fixed", top: 16, left: 16, zIndex: 5,
                    padding: "10px 16px", fontFamily: "var(--caps)", fontSize: 15, letterSpacing: ".08em",
                    color: "var(--parch)", textDecoration: "none",
                    background: "rgba(5,8,13,.6)", border: "1px solid rgba(232,184,90,.4)", backdropFilter: "blur(6px)",
                }}
            >
                ← Voltar ao mapa
            </a>

            <p style={{ position: "fixed", bottom: 14, left: 0, right: 0, zIndex: 5, margin: 0, textAlign: "center",
                fontFamily: "var(--body)", fontStyle: "italic", fontSize: 14, color: "var(--muted)", pointerEvents: "none" }}>
                Passe o mouse no pergaminho para sentir o vento
            </p>

            {/* a mesma tabela em texto, para leitores de tela */}
            <div style={esconder} aria-live="polite">
                <h1>Ranking dos Capitães</h1>
                {carregando && <p>Os corvos estão buscando o ranking...</p>}
                {erro && <p>Os corvos-correio não voltaram.</p>}
                <table>
                    <thead>
                        <tr><th>Posição</th><th>Capitão</th><th>Ouro</th><th>Troféus</th></tr>
                    </thead>
                    <tbody>
                        {capitaes.map((c, i) => (
                            <tr key={c.id}>
                                <td>{i + 1}º</td>
                                <td>{c.nome}</td>
                                <td>{c.ouro}</td>
                                <td>{c.bau ? c.bau.split(";").filter(Boolean).length : 0}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </main>
    );
}
