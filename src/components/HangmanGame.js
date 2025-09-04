import React, { useEffect, useMemo, useState } from "react";

// Letters A–Z for the on-screen keyboard
const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i)
);

// Difficulty presets
const DIFFICULTY_LEVELS = {
  Easy: { maxTries: 8, minLen: 3, maxLen: 6 },
  Normal: { maxTries: 6, minLen: 5, maxLen: 9 },
  Hard: { maxTries: 6, minLen: 7, maxLen: 100 },
};

// Word bank with word (w), hint (h), and category (c)
const WORDS = [
  // Animals
  { w: "cat", h: "Small feline pet", c: "Animals" },
  { w: "tiger", h: "Striped big cat", c: "Animals" },
  { w: "elephant", h: "Largest land animal", c: "Animals" },
  { w: "kangaroo", h: "Australian hopper", c: "Animals" },
  { w: "giraffe", h: "Tallest animal", c: "Animals" },

  // Tech
  { w: "react", h: "Popular UI library", c: "Tech" },
  { w: "javascript", h: "Language of the web", c: "Tech" },
  { w: "compiler", h: "Turns code into machine code", c: "Tech" },
  { w: "algorithm", h: "Step-by-step procedure", c: "Tech" },
  { w: "database", h: "Where data lives", c: "Tech" },

  // Geography
  { w: "india", h: "Country with the Ganges", c: "Geography" },
  { w: "everest", h: "World's highest peak", c: "Geography" },
  { w: "sahara", h: "Vast African desert", c: "Geography" },
  { w: "amazon", h: "Massive South American river", c: "Geography" },
  { w: "tokyo", h: "Densely populated capital", c: "Geography" },

  // Misc
  { w: "hangman", h: "This very game", c: "Misc" },
  { w: "festival", h: "Public celebration", c: "Misc" },
  { w: "quantum", h: "Where physics gets weird", c: "Misc" },
  { w: "puzzle", h: "Brain teaser", c: "Misc" },
  { w: "symphony", h: "Large-scale musical work", c: "Misc" },
];

// Pick a random word based on difficulty
function pickWord({ minLen, maxLen }) {
  const pool = WORDS.filter(
    ({ w }) => w.length >= minLen && w.length <= maxLen
  );
  return pool[Math.floor(Math.random() * pool.length)];
}

// Hook for handling keyboard presses
function useKeyboard(callback, deps = []) {
  useEffect(() => {
    function handleKey(e) {
      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) callback(key);
      if (key === "ENTER") callback("ENTER");
      if (key === "BACKSPACE") callback("BACKSPACE");
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function HangmanGame() {
  const [difficulty, setDifficulty] = useState("Normal");
  const [secret, setSecret] = useState(() => pickWord(DIFFICULTY_LEVELS[difficulty]));
  const [guessed, setGuessed] = useState(new Set());
  const [wrong, setWrong] = useState(0);
  const [usedHint, setUsedHint] = useState(false);

  const preset = DIFFICULTY_LEVELS[difficulty];
  const lettersInSecret = useMemo(
    () => new Set(secret.w.toUpperCase().split("")),
    [secret]
  );

  // Game status: playing | won | lost
  const status = useMemo(() => {
    const allFound = [...lettersInSecret].every((ch) => guessed.has(ch));
    if (allFound) return "won";
    if (wrong >= preset.maxTries) return "lost";
    return "playing";
  }, [guessed, lettersInSecret, wrong, preset.maxTries]);

  // Reset game
  function reset(newDifficulty = difficulty) {
    setDifficulty(newDifficulty);
    setSecret(pickWord(DIFFICULTY_LEVELS[newDifficulty]));
    setGuessed(new Set());
    setWrong(0);
    setUsedHint(false);
  }

  // Handle guesses
  function guessLetter(letter) {
    if (status !== "playing" || guessed.has(letter)) return;

    setGuessed((prev) => new Set(prev).add(letter));
    if (!secret.w.toUpperCase().includes(letter)) {
      setWrong((w) => w + 1);
    }
  }

  // Reveal hint (costs a try)
  function revealHint() {
    if (status !== "playing" || usedHint) return;

    const remaining = [...lettersInSecret].filter((ch) => !guessed.has(ch));
    if (remaining.length === 0) return;

    const reveal = remaining[Math.floor(Math.random() * remaining.length)];
    setGuessed((prev) => new Set(prev).add(reveal));
    setWrong((w) => Math.min(w + 1, preset.maxTries));
    setUsedHint(true);
  }

  // Keyboard support
  useKeyboard(
    (key) => {
      if (/^[A-Z]$/.test(key)) guessLetter(key);
      if (key === "ENTER" && status !== "playing") reset(difficulty);
    },
    [status, difficulty, guessed, secret]
  );

  // Word display with underscores
  const displayWord = secret.w
    .toUpperCase()
    .split("")
    .map((ch) => (guessed.has(ch) ? ch : "_"))
    .join(" ");

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <header style={styles.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span role="img" aria-label="rope">🪢</span>
            <h1 style={{ margin: 0, fontSize: 22 }}>Hangman</h1>
          </div>

          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <label style={styles.label}>Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => reset(e.target.value)}
              style={styles.select}
            >
              {Object.keys(DIFFICULTY_LEVELS).map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
            <button onClick={() => reset(difficulty)} style={styles.ghostBtn}>
              New Game
            </button>
          </div>
        </header>

        {/* Main Content */}
        <div style={styles.contentGrid}>
          <Gallows wrong={wrong} maxTries={preset.maxTries} />

          <div style={{ display: "grid", gap: 12 }}>
            <div style={styles.wordDisplay}>{displayWord}</div>

            {/* Info Badges */}
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <Badge>Category: {secret.c}</Badge>
              <Badge>Tries left: {preset.maxTries - wrong}</Badge>
              {usedHint && <Badge>Hint used</Badge>}
            </div>

            <p style={{ textAlign: "center", opacity: 0.8, margin: 0 }}>
              Hint: {secret.h}
            </p>

            {/* Keyboard */}
            <Keyboard onPress={guessLetter} disabled={status !== "playing"} guessed={guessed} />

            {/* Footer */}
            <GameFooter status={status} secret={secret.w} onReset={() => reset(difficulty)} />

            {/* Hint button */}
            <div style={{ textAlign: "center" }}>
              <button
                onClick={revealHint}
                disabled={usedHint || status !== "playing"}
                style={styles.primaryBtn}
              >
                Reveal a letter (1 try)
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{globalCSS}</style>
    </div>
  );
}

/* ---- Reusable Components ---- */

function Badge({ children }) {
  return (
    <span style={styles.badge}>{children}</span>
  );
}

function Keyboard({ onPress, disabled, guessed }) {
  return (
    <div style={styles.kbGrid}>
      {LETTERS.map((ch) => {
        const isPressed = guessed.has(ch);
        return (
          <button
            key={ch}
            onClick={() => onPress(ch)}
            disabled={disabled || isPressed}
            style={{
              ...styles.kbKey,
              ...(isPressed ? styles.kbKeyPressed : {}),
            }}
          >
            {ch}
          </button>
        );
      })}
    </div>
  );
}

function GameFooter({ status, secret, onReset }) {
  if (status === "playing") return null;

  const msg =
    status === "won"
      ? `You won! The word was "${secret.toUpperCase()}".`
      : `You lost! The word was "${secret.toUpperCase()}".`;

  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ fontWeight: 600 }}>{msg}</p>
      <button onClick={onReset} style={styles.primaryBtn}>
        Play again (Enter)
      </button>
    </div>
  );
}

function Gallows({ wrong, maxTries }) {
  const parts = [
    wrong >= 1 && <circle key="head" cx="200" cy="90" r="20" strokeWidth="4" stroke="currentColor" fill="none" />,
    wrong >= 2 && <line key="body" x1="200" y1="110" x2="200" y2="160" strokeWidth="4" stroke="currentColor" />,
    wrong >= 3 && <line key="larm" x1="200" y1="125" x2="175" y2="145" strokeWidth="4" stroke="currentColor" />,
    wrong >= 4 && <line key="rarm" x1="200" y1="125" x2="225" y2="145" strokeWidth="4" stroke="currentColor" />,
    wrong >= 5 && <line key="lleg" x1="200" y1="160" x2="180" y2="190" strokeWidth="4" stroke="currentColor" />,
    wrong >= 6 && <line key="rleg" x1="200" y1="160" x2="220" y2="190" strokeWidth="4" stroke="currentColor" />,
    wrong >= 7 && <line key="eye1" x1="192" y1="88" x2="196" y2="92" strokeWidth="3" stroke="currentColor" />,
    wrong >= 8 && <line key="eye2" x1="204" y1="88" x2="208" y2="92" strokeWidth="3" stroke="currentColor" />,
  ].filter(Boolean);

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <svg viewBox="0 0 260 220" width={280} height={240} style={{ color: "var(--fg)" }}>
        {/* Base & Pole */}
        <line x1="20" y1="210" x2="240" y2="210" strokeWidth="6" stroke="currentColor" />
        <line x1="60" y1="210" x2="60" y2="20" strokeWidth="6" stroke="currentColor" />
        <line x1="60" y1="20" x2="200" y2="20" strokeWidth="6" stroke="currentColor" />
        <line x1="200" y1="20" x2="200" y2="70" strokeWidth="4" stroke="currentColor" />
        {parts}
      </svg>
      <div style={{ textAlign: "center", fontSize: 12 }}>
        Mistakes: {wrong} / {maxTries}
      </div>
    </div>
  );
}

/* ---- Styling ---- */
const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "linear-gradient(135deg, #0f172a, #1e293b)",
    color: "var(--fg)",
    padding: 16,
  },
  card: {
    width: "min(100%, 980px)",
    background: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: 20,
    padding: 20,
    boxShadow: "0 10px 30px rgba(0,0,0,.3)",
    display: "grid",
    gap: 16,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: { fontSize: 12 },
  select: {
    background: "var(--muted)",
    border: "1px solid var(--border)",
    color: "var(--fg)",
    padding: "6px 10px",
    borderRadius: 8,
  },
  ghostBtn: {
    background: "transparent",
    border: "1px solid var(--border)",
    color: "var(--fg)",
    padding: "6px 12px",
    borderRadius: 10,
    cursor: "pointer",
  },
  primaryBtn: {
    background: "#22c55e",
    border: "1px solid #16a34a",
    color: "white",
    padding: "8px 14px",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
  },
  contentGrid: {
    display: "grid",
    gridTemplateColumns: "320px 1fr",
    gap: 20,
  },
  wordDisplay: {
    fontFamily: "monospace",
    fontSize: 28,
    letterSpacing: 6,
    textAlign: "center",
  },
  badge: {
    padding: "4px 8px",
    background: "var(--muted)",
    border: "1px solid var(--border)",
    borderRadius: 999,
    fontSize: 12,
  },
  kbGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(13, 1fr)",
    gap: 6,
  },
  kbKey: {
    padding: "10px 0",
    border: "1px solid var(--border)",
    borderRadius: 6,
    background: "var(--muted)",
    color: "var(--fg)",
    fontWeight: 700,
    cursor: "pointer",
  },
  kbKeyPressed: {
    opacity: 0.4,
    cursor: "not-allowed",
  },
};

const globalCSS = `
:root {
  --fg: #e5e7eb;
  --muted: #0b1220;
  --border: #2c3a4f;
  --card: #0a0f1d;
}
button:disabled { opacity: .5; cursor: not-allowed; }
@media (max-width: 880px) {
  .grid { grid-template-columns: 1fr !important; }
}
`;

