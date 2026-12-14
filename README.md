<div align="center">

<img src="app/icon.svg" alt="Logo Maré Negra" width="180"/>

# Maré Negra

### *Carta náutica de um capitão aprendendo Java — ilha por ilha*

**30 dias · 4 ilhas · 4 chefes · 1 navio**

![Next.js](https://img.shields.io/badge/Next.js-15-000?style=for-the-badge&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)
![Three.js](https://img.shields.io/badge/Three.js-r187-111?style=for-the-badge&logo=threedotjs)
![GSAP](https://img.shields.io/badge/GSAP-animações-88CE02?style=for-the-badge&logo=greensock&logoColor=000)
![Java](https://img.shields.io/badge/Java-o_tesouro-E76F00?style=for-the-badge&logo=openjdk&logoColor=fff)

*"Algumas aventuras terminam em ouro. Outras terminam no fundo do mar."*

</div>

---

## O que é este navio?

**Maré Negra** é o diário de bordo de uma jornada de **30 dias aprendendo Java do zero**, transformado num **mapa do tesouro interativo**.

Cada dia de estudo é um **selo de cera** numa ilha. Cada ilha é um módulo. Cada bug derrotado vira um **monstro** registrado no pergaminho. No fim de cada ilha espera um **chefe**.

| Ilha | Dias | Conteúdo | Chefe |
|---|---|---|---|
| **I · Porto das Variáveis** | 1–7 | variáveis, tipos, Scanner, if/else, switch, loops | Kraken da Divisão Inteira |
| **II · Fazenda dos Laços** | 8–14 | métodos, arrays, laços | Espantalho do Índice Zero |
| **III · Reino dos Objetos** | 15–21 | classes, objetos, POO | Rei sem Construtor |
| **IV · Castelo do Vulcão** | 22–30 | o desafio final | Dragão NullPointer |

---

## O mapa em 3D

Oceano vivo com ondas que **rolam até as ilhas e quebram na praia**, tubarões circulando, vulcão fumegante, castelo, farol, moinho, kraken — e o navio do capitão parado no dia atual.

![Mapa 3D](docs/img/mapa-3d.png)

<table>
<tr>
<td><img src="docs/img/ilha-3d.png" alt="Reino dos Objetos de perto"/></td>
<td><img src="docs/img/vulcao-3d.png" alt="Castelo do Vulcão"/></td>
</tr>
<tr>
<td align="center"><i>Reino dos Objetos — câmera voando até a ilha</i></td>
<td align="center"><i>Castelo do Vulcão — o chefe final</i></td>
</tr>
</table>

### O galeão do capitão

Casco montado tábua por tábua (secções em loft, textura pintada em canvas), castelo de popa com janelas acesas, três mastros, velas que incham quando o vento pega, bujarrona, canhões, lanternas e a bandeira negra tremulando. Toda vez que você escolhe uma ilha ou um dia já navegado, o navio **zarpa pela rota** até lá, vira de bordo com calma e balança nas ondas. Nada de teletransporte: pirata que se preze navega.

![Galeão pirata](docs/img/navio.png)

### Os chefes que já caíram

Todos modelados no **Blender**, por script: os arquivos em `blender/` geram os `.glb` de `public/models/` com malha, texturas procedurais assadas em imagem (cor + relevo), esqueleto e animações. Para refazer um modelo:

```bash
blender -b -P blender/dragao.py -- public/models/dragao.glb
```

<table>
<tr>
<td colspan="2"><img src="docs/img/dragao.png" alt="Dragão NullPointer"/></td>
</tr>
<tr>
<td colspan="2" align="center"><b>Dragão NullPointer</b><br/><i>Escamas com relevo, asas de couro com veias, chifres e esqueleto com as animações Voo, Pouso e Fogo. Sobrevoa as ilhas, pousa na borda do vulcão e sopra fogo dentro da cratera.</i></td>
</tr>
<tr>
<td><img src="docs/img/castelo.png" alt="Castelo do Reino dos Objetos"/></td>
<td><img src="docs/img/rei.png" alt="Rei sem Construtor"/></td>
</tr>
<tr>
<td align="center"><b>Castelo do Reino dos Objetos</b><br/><i>Muralhas com ameias, torres, menagem, portão com grade, pedra e telhas texturizadas.</i></td>
<td align="center"><b>Rei sem Construtor</b><br/><i>Uma armadura real vazia: nunca foi instanciado. Só a coroa flutua sobre um vazio violeta.</i></td>
</tr>
</table>

<table>
<tr>
<td><img src="docs/img/kraken.png" alt="Kraken da Divisão Inteira"/></td>
<td><img src="docs/img/espantalho.png" alt="Espantalho do Índice Zero"/></td>
</tr>
<tr>
<td align="center"><b>Kraken da Divisão Inteira</b><br/><i>Mora no mar ao sul do Porto das Variáveis. Afundou quando <code>7 / 2</code> deixou de dar <code>3</code>.</i></td>
<td align="center"><b>Espantalho do Índice Zero</b><br/><i>Guarda a Fazenda dos Laços: velas costuradas, foice de âncora, coração de alga e três corvos. Caiu no <code>get(0)</code>.</i></td>
</tr>
</table>

## O mapa em 2D — a carta original

Antes de virar 3D, a Maré Negra nasceu como uma carta náutica desenhada à mão em HTML/SVG. Ela continua a bordo em [`docs/mapa-2d.html`](docs/mapa-2d.html).

![Mapa 2D](docs/img/mapa-2d.png)

---

## Como funciona

```
  ┌────────────┐     clique no selo     ┌──────────────────┐
  │  Mapa 3D   │ ─────────────────────▶ │  Pergaminho do   │
  │ (ilhas +   │                        │  dia (história,  │
  │  rota)     │ ◀───────────────────── │  código, monstro)│
  └─────┬──────┘     Esc / ← →          └──────────────────┘
        │
        │ botão "Diário de Bordo"
        ▼
  ┌────────────┐
  │  Diário    │   pergaminho gigante com a narrativa completa,
  │  de Bordo  │   taverna 3D e o dado d20 clicável
  └────────────┘
```

1. **Intro** — rosa dos ventos se desenhando, galeão no horizonte e a barra de carregamento real dos modelos 3D; quando a frota está pronta, clique em **Zarpar** (ou Enter).
2. **Navegue** — arraste para girar, role para aproximar, ou use os botões de ilha embaixo.
3. **Clique num selo** — abre o pergaminho rasgado e queimado daquele dia (Motion).
4. **← / →** passam de dia, **Esc** fecha. Cada dia tem link próprio: `/#dia-6`.

![Pergaminho do dia 6](docs/img/pergaminho.png)

---

## A mesa de dados — d20, d6 e d8

No **Dia 6 · "As voltas que o código dá"** o capitão aprendeu `while`, `for` e `Random` rolando dados. No mapa, o pergaminho desse dia traz uma **mesa de dados 3D**: os dados giram, quicam, achatam ao bater na mesa e param com a face sorteada virada para você.

<table>
<tr>
<td><img src="docs/img/dados.png" alt="Mesa de dados"/></td>
<td><img src="docs/img/dados-rolando.png" alt="Dados rolando"/></td>
</tr>
</table>

### O código do caderno (Java)

```java
Random dado = new Random();

int resultadoD20 = dado.nextInt(20) + 1;
if (resultadoD20 == 20) {
    System.out.println("CRÍTICO!");
} else if (resultadoD20 == 1) {
    System.out.println("Falha crítica...");
}

for (int vez = 1; vez <= 3; vez++) {
    int resultadoD6 = dado.nextInt(6) + 1;
    System.out.println("Rolagem " + vez + " do d6: " + resultadoD6);
}
```

### O mesmo dado no navio (React + Three.js)

```jsx
// components/ui/DiceRoller.jsx
roll(delay = 0) {
  // dado.nextInt(lados) + 1  →  sorteia uma face com chance igual
  const face = faces[Math.floor(Math.random() * faces.length)];
  s.value = face.value;
  // a rotação final vira a face sorteada para a câmera, com o número em pé
  s.to = new THREE.Quaternion()
    .setFromAxisAngle(new THREE.Vector3(0, 0, 1), (Math.random() - .5) * .5)
    .multiply(face.restQ);
  s.spin = 14 + Math.random() * 10;   // força do arremesso
  s.rolling = true;
}
```

Faces opostas somam `lados + 1`, como nos dados de verdade (no d6, somam 7). Tirou **20** no d20? **CRÍTICO!** Tirou **1**? *Falha crítica...*

---

## O Diário de Bordo

A narrativa completa dos primeiros dias, contada pelo Narrador que acompanhou cada passo, num **pergaminho gigante** com taverna 3D e d20 clicável. Acessível pelo botão no canto do mapa, com transição de ida e volta.

![Diário de Bordo](docs/img/diario.png)

---

## O porão do navio (stack)

| Peça | Para quê |
|---|---|
| **Next.js 15 + React 19** | estrutura do app |
| **Three.js + React Three Fiber + Drei** | cena 3D, ilhas, tubarões, dados |
| **Shaders GLSL próprios** | oceano com ondas até a costa, rota tracejada animada |
| **@react-three/postprocessing** | bloom, vinheta, aberração cromática, ACES |
| **GSAP** | intro cinematográfica |
| **Motion** | pergaminhos, HUD e transições |
| **Texturas procedurais (canvas)** | terreno, água, madeira, selos de cera |

## Zarpar (rodar localmente)

```bash
npm install
npm run dev
# abra http://localhost:3000
```

Atalhos: `/?skip` pula a intro · `/#dia-6` abre direto o dia dos dados · `/diario/index.html` abre o diário.

```
mapamarenegra/
├─ app/                 layout, página e ícone (a rosa-dos-ventos)
├─ components/
│  ├─ scene/            Ocean, Islands, Sharks, Ship, Route, Markers, Decor...
│  └─ ui/               Intro, Hud, Scroll (pergaminho), DiceRoller, Icons
├─ lib/                 dados do diário, mundo 3D, texturas procedurais
├─ public/diario/       Diário de Bordo Java
└─ docs/                mapa 2D original e imagens deste README
```

---

<div align="center">

**— Navegado por [Daniel Wallans](https://github.com/DanielWallans) —**

*Ele achou que estava só estudando Java. Não estava. Estava sendo observado.*

</div>
