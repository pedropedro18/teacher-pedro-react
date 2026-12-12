import { useState } from "react";

// Para adicionar palavras, basta acrescentar pares ["português", "English"].
// As opções erradas são geradas automaticamente com outras palavras do mesmo tema.
const PALAVRAS = {
  "Comida": [
    ["maçã", "Apple"], ["pão", "Bread"], ["leite", "Milk"], ["queijo", "Cheese"],
    ["arroz", "Rice"], ["ovo", "Egg"], ["peixe", "Fish"], ["frango", "Chicken"],
    ["água", "Water"], ["sumo", "Juice"], ["banana", "Banana"], ["carne", "Meat"],
  ],
  "Família": [
    ["avó", "Grandmother"], ["avô", "Grandfather"], ["irmão", "Brother"], ["irmã", "Sister"],
    ["mãe", "Mother"], ["pai", "Father"], ["tio", "Uncle"], ["tia", "Aunt"],
    ["filho", "Son"], ["filha", "Daughter"], ["primo", "Cousin"], ["marido", "Husband"],
  ],
  "Viagens": [
    ["aeroporto", "Airport"], ["bilhete", "Ticket"], ["mala", "Suitcase"], ["passaporte", "Passport"],
    ["hotel", "Hotel"], ["comboio", "Train"], ["autocarro", "Bus"], ["avião", "Plane"],
    ["mapa", "Map"], ["praia", "Beach"], ["estação", "Station"], ["reserva", "Reservation"],
  ],
  "Casa": [
    ["cozinha", "Kitchen"], ["quarto", "Bedroom"], ["casa de banho", "Bathroom"], ["sala", "Living room"],
    ["janela", "Window"], ["porta", "Door"], ["cadeira", "Chair"], ["mesa", "Table"],
    ["cama", "Bed"], ["jardim", "Garden"], ["telhado", "Roof"], ["escadas", "Stairs"],
  ],
  "Animais": [
    ["cão", "Dog"], ["gato", "Cat"], ["cavalo", "Horse"], ["vaca", "Cow"],
    ["pássaro", "Bird"], ["peixe", "Fish"], ["coelho", "Rabbit"], ["leão", "Lion"],
    ["macaco", "Monkey"], ["elefante", "Elephant"], ["porco", "Pig"], ["galinha", "Hen"],
  ],
  "Cores": [
    ["vermelho", "Red"], ["azul", "Blue"], ["verde", "Green"], ["amarelo", "Yellow"],
    ["preto", "Black"], ["branco", "White"], ["laranja", "Orange"], ["rosa", "Pink"],
    ["roxo", "Purple"], ["castanho", "Brown"], ["cinzento", "Grey"],
  ],
  "Corpo": [
    ["cabeça", "Head"], ["mão", "Hand"], ["pé", "Foot"], ["olho", "Eye"],
    ["boca", "Mouth"], ["nariz", "Nose"], ["orelha", "Ear"], ["braço", "Arm"],
    ["perna", "Leg"], ["dente", "Tooth"], ["cabelo", "Hair"], ["costas", "Back"],
  ],
  "Roupa": [
    ["camisa", "Shirt"], ["calças", "Trousers"], ["sapatos", "Shoes"], ["vestido", "Dress"],
    ["casaco", "Coat"], ["chapéu", "Hat"], ["meias", "Socks"], ["saia", "Skirt"],
    ["cinto", "Belt"], ["mochila", "Backpack"], ["óculos", "Glasses"], ["luvas", "Gloves"],
  ],
};

const N_OPCOES = 4;     // opções por pergunta
const N_PERGUNTAS = 10; // perguntas por ronda

/* ---------- Estilos (centrado e letras maiores) ---------- */
const caixa = {
  minHeight: "80vh",
  paddingTop: 90,
  paddingBottom: 30,
  paddingLeft: 20,
  paddingRight: 20,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  color: "#fff",
  boxSizing: "border-box",
};

const botao = {
  display: "block",
  width: "100%",
  maxWidth: 360,
  margin: "8px auto",
  padding: "14px 24px",
  fontSize: 22,
  fontWeight: 600,
  borderRadius: 12,
  border: "2px solid #fff",
  background: "#fff",
  color: "#0a1f44",
  cursor: "pointer",
};

function baralhar(arr) {
  const a = [...arr];
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
}

function gerarPerguntas(tema) {
  const pares = PALAVRAS[tema];
  return baralhar(pares)
    .slice(0, N_PERGUNTAS)
    .map(([pt, en]) => {
      const erradas = baralhar(pares.filter(([, e]) => e !== en))
        .slice(0, N_OPCOES - 1)
        .map(([, e]) => e);
      return {
        q: `Como se diz '${pt}'?`,
        opcoes: baralhar([en, ...erradas]),
        certa: en,
      };
    });
}

export default function ExerciciosTemas() {
  const [tema, setTema] = useState(null);
  const [perguntas, setPerguntas] = useState([]);
  const [i, setI] = useState(0);
  const [pontos, setPontos] = useState(0);
  const [resp, setResp] = useState(null);

  const escolher = (t) => {
    setTema(t);
    setPerguntas(gerarPerguntas(t));
    setI(0);
    setPontos(0);
    setResp(null);
  };

  if (!tema) {
    return (
      <div style={caixa}>
        <h2 style={{ fontSize: 34, marginBottom: 16 }}>Exercícios por tema</h2>
        {Object.keys(PALAVRAS).map((t) => (
          <button key={t} onClick={() => escolher(t)} style={botao}>
            {t} ({PALAVRAS[t].length} palavras)
          </button>
        ))}
      </div>
    );
  }

  if (i >= perguntas.length) {
    return (
      <div style={caixa}>
        <h2 style={{ fontSize: 36, marginBottom: 16 }}>
          {tema}: {pontos}/{perguntas.length}
        </h2>
        <button onClick={() => escolher(tema)} style={botao}>Repetir tema</button>
        <button onClick={() => setTema(null)} style={botao}>Escolher outro tema</button>
      </div>
    );
  }

  const p = perguntas[i];
  const responder = (o) => {
    if (resp) return;
    setResp(o);
    if (o === p.certa) setPontos(pontos + 1);
  };

  return (
    <div style={caixa}>
      <h3 style={{ fontSize: 24, marginBottom: 8 }}>
        {tema} ({i + 1}/{perguntas.length})
      </h3>
      <p style={{ fontSize: 34, fontWeight: 700, margin: "10px 0 20px" }}>{p.q}</p>
      {p.opcoes.map((o) => (
        <button
          key={o}
          onClick={() => responder(o)}
          style={{
            ...botao,
            background: resp ? (o === p.certa ? "#8f8" : o === resp ? "#f88" : "#fff") : "#fff",
          }}
        >
          {o}
        </button>
      ))}
      {resp && (
        <button
          onClick={() => { setI(i + 1); setResp(null); }}
          style={{ ...botao, background: "#0a6cff", color: "#fff", borderColor: "#0a6cff", marginTop: 16 }}
        >
          Seguinte
        </button>
      )}
    </div>
  );
}