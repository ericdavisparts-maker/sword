import React, { useState, useEffect, useRef } from "react";

// =========================
// DATA
// =========================

const MOVES = [
  { name: "Swing", type: "arc", speed: 2 },
  { name: "Thrust", type: "direct", speed: 3 },
  { name: "Slash", type: "arc", speed: 2 },
  { name: "Chop", type: "heavy", speed: 1 },
  { name: "Lunge", type: "extended", speed: 2 },
  { name: "Parry", type: "defense", speed: 3 },
  { name: "Feint", type: "deception", speed: 3 },
  { name: "Draw Cut", type: "counter", speed: 3 },
  { name: "Guard", type: "defense", speed: 1 }
];

const ALL_SWORDS = ["dagger", "longsword", "greatsword"];

// =========================
// SAFE AUDIO HANDLER
// =========================

function createSafeAudio(src) {
  try {
    if (typeof Audio === "undefined") return null;
    const audio = new Audio();

    // Check if browser supports audio type
    const canPlay = audio.canPlayType("audio/wav") || audio.canPlayType("audio/mpeg");
    if (!canPlay) return null;

    audio.src = src;
    return audio;
  } catch (e) {
    return null;
  }
}

function playSafe(audio) {
  try {
    if (!audio) return;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {}); // prevent crash
    }
  } catch (e) {
    // fail silently
  }
}

// =========================
// AI TYPES
// =========================

const AI_TYPES = {
  aggressive: ["Chop", "Swing", "Slash"],
  defensive: ["Parry", "Guard"],
  trickster: ["Feint", "Draw Cut"]
};

function generateAIMoves(type) {
  const pool = AI_TYPES[type];
  return Array(9).fill(0).map(() =>
    pool[Math.floor(Math.random() * pool.length)]
  );
}

// =========================
// LOGIC
// =========================

function resolveMove(aName, bName) {
  const a = MOVES.find(m => m.name === aName);
  const b = MOVES.find(m => m.name === bName);

  let score = 0;

  if (a.name === "Parry" && b.type === "direct") score += 3;
  if (a.name === "Feint" && b.type === "defense") score += 3;
  if (a.name === "Draw Cut" && b.type !== "defense") score += 2;

  if (b.name === "Parry" && a.type === "direct") score -= 3;
  if (b.name === "Feint" && a.type === "defense") score -= 3;
  if (b.name === "Draw Cut" && a.type !== "defense") score -= 2;

  if (a.speed > b.speed) score += 1;
  if (b.speed > a.speed) score -= 1;

  return score;
}

// =========================
// MAIN COMPONENT
// =========================

export default function SwordDuel() {
  const [screen, setScreen] = useState("menu");
  const [aiType, setAIType] = useState("aggressive");

  const [devMode, setDevMode] = useState(false);
  const [unlockedSwords, setUnlockedSwords] = useState(["dagger"]);

  const [playerMoves, setPlayerMoves] = useState(Array(9).fill("Swing"));
  const [enemyMoves, setEnemyMoves] = useState(generateAIMoves(aiType));

  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [playerHP, setPlayerHP] = useState(20);
  const [enemyHP, setEnemyHP] = useState(20);

  // Safe audio refs
  const hitSound = useRef(null);
  const clashSound = useRef(null);

  // Initialize audio AFTER user interaction
  function initAudio() {
    if (!hitSound.current) hitSound.current = createSafeAudio("/sounds/hit.wav");
    if (!clashSound.current) clashSound.current = createSafeAudio("/sounds/clash.wav");
  }

  // =========================
  // DEV UNLOCK
  // =========================

  function unlockAll() {
    setUnlockedSwords(ALL_SWORDS);
  }

  useEffect(() => {
    if (devMode) unlockAll();
  }, [devMode]);

  // =========================
  // GAME LOOP
  // =========================

  useEffect(() => {
    if (!playing) return;

    if (round >= 9 || playerHP <= 0 || enemyHP <= 0) {
      setPlaying(false);

      if (enemyHP <= 0 && !devMode) {
        setUnlockedSwords(prev => {
          if (prev.length < ALL_SWORDS.length) {
            return [...prev, ALL_SWORDS[prev.length]];
          }
          return prev;
        });
      }

      return;
    }

    const timer = setTimeout(() => {
      const result = resolveMove(playerMoves[round], enemyMoves[round]);

      if (result > 0) {
        setEnemyHP(hp => Math.max(0, hp - 3));
        playSafe(hitSound.current);
      } else if (result < 0) {
        setPlayerHP(hp => Math.max(0, hp - 3));
        playSafe(hitSound.current);
      } else {
        playSafe(clashSound.current);
      }

      setRound(r => r + 1);
    }, 800);

    return () => clearTimeout(timer);
  }, [playing, round]);

  function startGame() {
    initAudio(); // ensure audio only after user action
    setEnemyMoves(generateAIMoves(aiType));
    setPlayerHP(20);
    setEnemyHP(20);
    setRound(0);
    setScreen("game");
  }

  // =========================
  // MENU
  // =========================

  if (screen === "menu") {
    return (
      <div className="p-6 text-center">
        <h1 className="text-3xl font-bold mb-6">⚔️ SWORD</h1>

        <div className="mb-4">
          <label>Opponent: </label>
          <select value={aiType} onChange={e => setAIType(e.target.value)}>
            <option value="aggressive">Aggressive</option>
            <option value="defensive">Defensive</option>
            <option value="trickster">Trickster</option>
          </select>
        </div>

        <div className="mb-4">
          <label>Unlocked Swords: </label>
          <p>{unlockedSwords.join(", ")}</p>
        </div>

        <button onClick={startGame} className="bg-black text-white px-6 py-2 mb-4">
          Start Duel
        </button>

        <div className="mt-4">
          <label>
            <input
              type="checkbox"
              checked={devMode}
              onChange={() => setDevMode(!devMode)}
            /> Dev Mode (Unlock All)
          </label>
        </div>
      </div>
    );
  }

  // =========================
  // GAME
  // =========================

  return (
    <div className="p-4 font-mono">
      <h2 className="mb-2">Opponent: {aiType}</h2>

      <div className="grid grid-cols-3 gap-2 my-4">
        {playerMoves.map((m, i) => (
          <select key={i} value={m} onChange={(e) => {
            const copy = [...playerMoves];
            copy[i] = e.target.value;
            setPlayerMoves(copy);
          }}>
            {MOVES.map(move => (
              <option key={move.name}>{move.name}</option>
            ))}
          </select>
        ))}
      </div>

      <button onClick={() => setPlaying(true)} className="bg-black text-white px-4 py-2 mb-4">
        Fight
      </button>

      <div className="border h-40 flex items-center justify-between px-10">
        <img src="/assets/player_idle.png" className="h-20" />
        <img src="/assets/enemy_idle.png" className="h-20" />
      </div>

      <div className="mt-4">
        <p>Player HP: {playerHP}</p>
        <p>Enemy HP: {enemyHP}</p>
      </div>

      {(!playing && round > 0) && (
        <button onClick={() => setScreen("menu")} className="mt-4 underline">
          Back to Menu
        </button>
      )}
    </div>
  );
}

// =========================
// BASIC TESTS (DEV ONLY)
// =========================

function testResolveMove() {
  console.assert(resolveMove("Parry", "Thrust") > 0, "Parry should beat Thrust");
  console.assert(resolveMove("Feint", "Guard") > 0, "Feint should beat Guard");
  console.assert(resolveMove("Swing", "Swing") === 0, "Same moves should tie");
}

testResolveMove();
