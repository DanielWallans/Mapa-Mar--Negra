"use client";
import { useEffect, useState } from "react";

const API = "https://api-mare-negra.onrender.com";

export default function Ranking() {
    const [capitaes, setCapitaes] = useState([]);
    const [erro, setErro] = useState(false);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        fetch(API + "/ranking")
            .then((resposta) => resposta.json())
            .then((lista) => setCapitaes(lista))
            .catch(() => setErro(true))
            .finally(() => setCarregando(false));
    }, []);

    return (
        <main style={{ height: "100vh", overflowY: "auto", padding: "48px 16px", background: "var(--abyss)" }}>
            <div style={{ maxWidth: 720, margin: "0 auto", background: "var(--parch)", color: "var(--ink)", padding: "32px 24px", border: "2px solid var(--parch-edge)" }}>
                <h1 style={{ fontFamily: "var(--display)", fontSize: 56, fontWeight: 400, margin: "0 0 4px", textAlign: "center" }}>
                    Ranking dos Capitães
                </h1>
                <p style={{ textAlign: "center", fontStyle: "italic", color: "var(--ink-soft)", marginTop: 0 }}>
                    Os mais ricos dos sete mares
                </p>

                {carregando && <p>Os corvos estão buscando o ranking...</p>}
                {erro && <p>Os corvos-correio não voltaram.</p>}

                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--body)", fontSize: 18 }}>
                    <thead>
                    <tr style={{ fontFamily: "var(--caps)", borderBottom: "2px solid var(--parch-edge)" }}>
                        <th style={{ textAlign: "left", padding: 8 }}>#</th>
                        <th style={{ textAlign: "left", padding: 8 }}>Capitão</th>
                        <th style={{ textAlign: "right", padding: 8 }}>Ouro</th>
                        <th style={{ textAlign: "right", padding: 8 }}>Troféus</th>
                    </tr>
                    </thead>
                    <tbody>
                    {capitaes.map((c, i) => (
                        <tr key={c.id} style={{ borderBottom: "1px solid var(--parch-2)" }}>
                            <td style={{ padding: 8 }}>{i + 1}º</td>
                            <td style={{ padding: 8 }}>{c.nome}</td>
                            <td style={{ padding: 8, textAlign: "right" }}>{c.ouro}</td>
                            <td style={{ padding: 8, textAlign: "right" }}>{c.bau ? c.bau.split(";").length : 0}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>

                <p style={{ textAlign: "center", marginTop: 24 }}>
                    <a href="/" style={{ color: "var(--wax)" }}>Voltar ao mapa</a>
                </p>
            </div>
        </main>
    );
}