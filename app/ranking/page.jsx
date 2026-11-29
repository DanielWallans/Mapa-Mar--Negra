"use client";
import { useEffect, useState } from "react";
import HangingScroll from "@/components/ranking/HangingScroll";

const API = "https://api-mare-negra.onrender.com";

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
        <main>
            <a className="rank-back" href="/">Voltar ao mapa</a>
            <HangingScroll capitaes={capitaes} status={status} />
            <div className="grain" aria-hidden="true" />
        </main>
    );
}
