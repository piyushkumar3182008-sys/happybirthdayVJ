/* ==========================================================
   Birthday Surprise Replica (Age 17)
   Edit CONFIG below to customize name, age, or messages.
   ========================================================== */
const CONFIG = {
  recipientName: "Cutiepie",
  age: 17,
  customMusicFile: "music.mp3",
  musicStartSeconds: 0, // Starts from 00:00 till the end and loops
  thingsILove: [
    "The way your eyes light up whenever you talk about something you love.",
    "Your beautiful smile that can brighten anyone's day.",
    "How effortlessly you make ordinary moments feel unforgettable.",
    "Your sweet laugh that instantly makes everything better.",
    "Your kindness that always brings joy and happiness.",
    "The warmth and comfort I feel every time you're around.",
    "How thoughtful you are in the smallest, sweetest ways.",
    "Your dreamy energy and the magic you carry into every room.",
    "The way you listen and care with your whole heart.",
    "Every little inside joke and silly moment we share.",
    "How strong, bright, and inspiring you are at seventeen.",
    "Simply everything about you — being yourself is your superpower."
  ],
  balloons: [
    { color: "purple", word: "Beautiful", delay: "0s", dur: "3.1s" },
    { color: "coral", word: "Wonderful", delay: "-0.8s", dur: "3.5s" },
    { color: "blue", word: "Precious", delay: "-1.5s", dur: "2.9s" },
    { color: "yellow", word: "Magical", delay: "-0.4s", dur: "3.3s" }
  ],
  memories: [
    {
      caption: "a chocolate never shared 🍫",
      bg: ["#fef3c7", "#fce7f3"],
      scene: "chocolate"
    },
    {
      caption: "Sweetest laughs together 💖",
      bg: ["#fce7f3", "#fbcfe8"],
      scene: "picnic"
    },
    {
      caption: "Flowers for your 17th 🌸",
      bg: ["#ede9fe", "#ddd6fe"],
      scene: "flowers"
    },
    {
      caption: "Forever my favorite person 🌙",
      bg: ["#fef3c7", "#fde68a"],
      scene: "sunset"
    }
  ]
};

/* ---------- Subtle Web Audio Synthesizer ---------- */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.16, type = "sine", gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  chime() {
    this.tone(587.33, 0.22, "sine", 0.06, 0);
    this.tone(880, 0.28, "sine", 0.05, 0.08);
  }

  pop() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  blow() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 0.18;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  celebrate() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.45, "triangle", 0.07, idx * 0.08);
    });
  }
}

const sfx = new SoundFX();

/* ---------- Dreamy Background Music Player ---------- */
/* Uses CONFIG.customMusicFile if set; otherwise plays an F# Major
   92 BPM acoustic-pad & electric-piano loop inspired by "Safar". */
class MusicPlayer {
  constructor() {
    this.started = false;
    this.playing = false;
    this.timerId = null;
    this.masterGain = null;
    this.audioEl = null;
    this.initialSeekApplied = false;
    this.barIndex = 0;
    // F#maj7 -> D#m7 -> Bmaj7 -> C#add9
    this.progression = [
      { bass: 92.5, notes: [369.99, 466.16, 554.37, 698.46, 554.37, 466.16, 698.46, 554.37] },
      { bass: 77.78, notes: [311.13, 369.99, 466.16, 554.37, 466.16, 369.99, 554.37, 466.16] },
      { bass: 123.47, notes: [246.94, 311.13, 369.99, 466.16, 369.99, 311.13, 466.16, 369.99] },
      { bass: 138.59, notes: [277.18, 349.23, 415.3, 622.25, 415.3, 349.23, 554.37, 415.3] }
    ];
    if (CONFIG.customMusicFile) {
      this.initAudioElement();
    }
  }

  initAudioElement() {
    if (this.audioEl || !CONFIG.customMusicFile) return;
    const audio = new Audio(CONFIG.customMusicFile);
    audio.preload = "auto";
    audio.loop = true;
    audio.volume = 0.72;

    const applyInitialSeek = () => {
      if (this.initialSeekApplied) return;
      const startAt = Number(CONFIG.musicStartSeconds) || 0;
      if (startAt > 0 && (!Number.isFinite(audio.duration) || startAt < audio.duration)) {
        audio.currentTime = startAt;
      }
      this.initialSeekApplied = true;
    };

    audio.addEventListener("loadedmetadata", applyInitialSeek, { once: true });
    this.audioEl = audio;
  }

  bindAutoplayFallback() {
    if (this.unlockBound) return;
    this.unlockBound = true;
    const unlock = (e) => {
      if (e && e.target && e.target.closest && e.target.closest("#soundToggle")) {
        return;
      }
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      this.unlockBound = false;
      if (!sfx.muted && !this.playing) {
        this.start();
      }
    };
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
  }

  start() {
    if (sfx.muted) return;
    if (this.started && this.playing) return;
    this.started = true;
    this.playing = true;

    if (CONFIG.customMusicFile) {
      this.initAudioElement();
      const audio = this.audioEl;
      if (!this.initialSeekApplied && audio.readyState >= 1) {
        const startAt = Number(CONFIG.musicStartSeconds) || 0;
        if (startAt > 0 && (!Number.isFinite(audio.duration) || startAt < audio.duration)) {
          audio.currentTime = startAt;
        }
        this.initialSeekApplied = true;
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            this.playing = true;
            this.syncUI();
          })
          .catch(() => {
            this.playing = false;
            this.started = false;
            this.syncUI();
            this.bindAutoplayFallback();
          });
      }
      this.syncUI();
      return;
    }

    const ctx = sfx.ensureCtx();
    if (!ctx) return;

    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      this.masterGain.connect(ctx.destination);
    }
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(0.45, ctx.currentTime, 0.4);

    if (!this.timerId) {
      this.scheduleBar();
      this.timerId = setInterval(() => {
        if (this.playing && !sfx.muted) this.scheduleBar();
      }, 2608); // 8 eighth notes at 92 BPM
    }
    this.syncUI();
  }

  scheduleBar() {
    const ctx = sfx.ensureCtx();
    if (!ctx || !this.masterGain) return;

    const chord = this.progression[this.barIndex % this.progression.length];
    this.barIndex += 1;
    const baseTime = ctx.currentTime + 0.04;
    const stepSec = 0.326; // ~92 BPM eighth notes

    // Warm low pad root
    this.playPadNote(ctx, chord.bass, baseTime, 2.55, 0.09);
    this.playPadNote(ctx, chord.bass * 2, baseTime, 2.55, 0.05);

    // Gentle plucked electric-piano arpeggio
    chord.notes.forEach((freq, idx) => {
      this.playPluckNote(ctx, freq, baseTime + idx * stepSec, 0.85, 0.055);
    });
  }

  playPadNote(ctx, freq, startTime, dur, vol) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  playPluckNote(ctx, freq, startTime, dur, vol) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  pause() {
    this.playing = false;
    if (this.audioEl) this.audioEl.pause();
    if (this.masterGain && sfx.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0001, sfx.ctx.currentTime, 0.12);
    }
    this.syncUI();
  }

  syncUI() {
    const btn = document.getElementById("soundToggle");
    if (!btn) return;
    btn.classList.toggle("is-playing", this.playing && !sfx.muted);
    btn.classList.toggle("is-muted", sfx.muted);
    btn.title = sfx.muted ? "Music & Sound Muted" : this.playing ? "Music Playing (Click to Mute)" : "Music & Sound On/Off";
    btn.setAttribute("aria-label", btn.title);
  }
}

const music = new MusicPlayer();

/* ---------- Confetti & Sparkle Particle Engine ---------- */
const fxCanvas = document.getElementById("fxCanvas");
const fxCtx = fxCanvas.getContext("2d");
let particles = [];
let animFrameId = null;

function resizeFxCanvas() {
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeFxCanvas);
resizeFxCanvas();

function spawnConfetti(count = 95, originX = window.innerWidth / 2, originY = window.innerHeight * 0.48) {
  const colors = ["#FDE047", "#FF6B9E", "#60A5FA", "#C084FC", "#34D399", "#FFFFFF"];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 7.5;
    particles.push({
      x: originX + (Math.random() - 0.5) * 40,
      y: originY + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.2,
      size: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      gravity: 0.14 + Math.random() * 0.08,
      alpha: 1,
      shape: Math.random() > 0.35 ? "rect" : "circle"
    });
  }
  if (!animFrameId) tickParticles();
}

function tickParticles() {
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  particles = particles.filter((p) => p.alpha > 0.02 && p.y < fxCanvas.height + 40);

  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.99;
    p.rot += p.vRot;
    p.alpha -= 0.0085;

    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, p.alpha);
    fxCtx.translate(p.x, p.y);
    fxCtx.rotate((p.rot * Math.PI) / 180);
    fxCtx.fillStyle = p.color;
    if (p.shape === "rect") {
      fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
    } else {
      fxCtx.beginPath();
      fxCtx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.restore();
  }

  if (particles.length > 0) {
    animFrameId = requestAnimationFrame(tickParticles);
  } else {
    animFrameId = null;
  }
}

/* ---------- Ambient Sky Twinkle Dots ---------- */
function initTwinkleSky() {
  const layer = document.getElementById("twinkleLayer");
  for (let i = 0; i < 42; i++) {
    const dot = document.createElement("span");
    dot.className = "twinkle-dot";
    const size = 1.5 + Math.random() * 2.5;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 100}%`;
    dot.style.setProperty("--dur", `${2.8 + Math.random() * 3.8}s`);
    dot.style.setProperty("--delay", `${-Math.random() * 4}s`);
    layer.appendChild(dot);
  }
}

/* ---------- Screen Navigation ---------- */
const screens = Array.from(document.querySelectorAll(".screen"));

function goToScreen(name) {
  screens.forEach((el) => {
    el.classList.toggle("active", el.dataset.screen === name);
  });
}

/* ---------- Sound & Music Toggle ---------- */
const soundToggle = document.getElementById("soundToggle");

soundToggle.addEventListener("click", () => {
  sfx.muted = !sfx.muted;
  if (sfx.muted) {
    music.pause();
  } else {
    music.start();
  }
});

/* ---------- Populate Dynamic Name ---------- */
document.querySelectorAll(".js-name").forEach((el) => {
  el.textContent = CONFIG.recipientName;
});

/* ---------- Screen 1: Welcome ---------- */
document.getElementById("btnBegin").addEventListener("click", () => {
  music.start();
  sfx.chime();
  goToScreen("number");
});

/* ---------- Screen 2: Special Number (17 Slot Reel) ---------- */
const reelTens = document.getElementById("reelTens");
const reelOnes = document.getElementById("reelOnes");
const btnRevealAge = document.getElementById("btnRevealAge");
const ageHint = document.getElementById("ageHint");
const btnAgeNext = document.getElementById("btnAgeNext");
let ageRevealed = false;

function resetAgeScreen() {
  ageRevealed = false;
  reelTens.style.transition = "none";
  reelOnes.style.transition = "none";
  reelTens.style.transform = "translateY(0)";
  reelOnes.style.transform = "translateY(0)";
  reelTens.innerHTML = `<span class="digit-item question">?</span>`;
  reelOnes.innerHTML = `<span class="digit-item question">?</span>`;
  document.querySelectorAll(".digit-tile").forEach((t) => t.classList.remove("revealed"));
  btnRevealAge.classList.remove("hidden");
  ageHint.classList.add("hidden");
  btnAgeNext.classList.add("hidden");
}

function spinReel(reelEl, targetDigit, cycles, durationMs) {
  const items = ["?"];
  for (let c = 0; c < cycles; c++) {
    for (let d = 0; d <= 9; d++) {
      items.push(String(d));
    }
  }
  items.push(String(targetDigit));

  reelEl.innerHTML = items.map((val) => `<span class="digit-item">${val}</span>`).join("");
  reelEl.style.transition = "none";
  reelEl.style.transform = "translateY(0px)";

  const itemHeight = 88;
  const finalOffset = -(items.length - 1) * itemHeight;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reelEl.style.transition = `transform ${durationMs}ms cubic-bezier(0.12, 0.88, 0.22, 1)`;
      reelEl.style.transform = `translateY(${finalOffset}px)`;
    });
  });
}

btnRevealAge.addEventListener("click", () => {
  if (ageRevealed) return;
  ageRevealed = true;
  sfx.chime();

  btnRevealAge.classList.add("hidden");
  ageHint.classList.remove("hidden");

  const ageStr = String(CONFIG.age).padStart(2, "0");
  const tens = Number(ageStr[0]); // 1
  const ones = Number(ageStr[1]); // 7

  spinReel(reelTens, tens, 1, 1450);
  spinReel(reelOnes, ones, 2, 1950);

  setTimeout(() => {
    document.querySelectorAll(".digit-tile").forEach((t) => t.classList.add("revealed"));
    ageHint.textContent = `${CONFIG.age} magical years ✨`;
    sfx.celebrate();
    const pairRect = document.getElementById("digitPair").getBoundingClientRect();
    spawnConfetti(45, pairRect.left + pairRect.width / 2, pairRect.top + pairRect.height / 2);
    btnAgeNext.classList.remove("hidden");
  }, 2020);
});

btnAgeNext.addEventListener("click", () => {
  sfx.chime();
  goToScreen("things");
});

/* ---------- Screen 3: 12 Things I Love About You ---------- */
let currentCardIndex = 0;
const flipCard = document.getElementById("flipCard");
const cardNumberFront = document.getElementById("cardNumberFront");
const cardNumberBack = document.getElementById("cardNumberBack");
const cardQuote = document.getElementById("cardQuote");
const deckCounter = document.getElementById("deckCounter");
const btnNextCard = document.getElementById("btnNextCard");

function renderLoveCard() {
  const total = CONFIG.thingsILove.length;
  const num = currentCardIndex + 1;
  flipCard.classList.remove("is-flipped");
  cardNumberFront.textContent = `#${num}`;
  cardNumberBack.textContent = `#${num}`;
  cardQuote.textContent = CONFIG.thingsILove[currentCardIndex];
  deckCounter.textContent = `${num} / ${total}`;
  btnNextCard.textContent = num === total ? "Continue →" : "Next →";
}

function toggleFlip() {
  flipCard.classList.toggle("is-flipped");
  sfx.tone(flipCard.classList.contains("is-flipped") ? 740 : 520, 0.12, "sine", 0.05);
}

flipCard.addEventListener("click", toggleFlip);
flipCard.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    toggleFlip();
  }
});

btnNextCard.addEventListener("click", () => {
  sfx.chime();
  if (currentCardIndex < CONFIG.thingsILove.length - 1) {
    currentCardIndex += 1;
    renderLoveCard();
  } else {
    goToScreen("balloons");
  }
});

/* ---------- Screen 4: Pop the Balloons ---------- */
const balloonArena = document.getElementById("balloonArena");
const btnBalloonsNext = document.getElementById("btnBalloonsNext");
let poppedCount = 0;

function renderBalloons() {
  poppedCount = 0;
  btnBalloonsNext.classList.add("hidden");
  balloonArena.innerHTML = "";

  CONFIG.balloons.forEach((b) => {
    const slot = document.createElement("div");
    slot.className = "balloon-slot";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pop-balloon-btn";
    btn.style.setProperty("--bob-delay", b.delay);
    btn.style.setProperty("--bob-dur", b.dur);
    btn.setAttribute("aria-label", `Pop ${b.color} balloon`);
    btn.innerHTML = `
      <div class="balloon-body balloon-${b.color}"></div>
      <svg class="balloon-string" viewBox="0 0 24 48" fill="none">
        <path d="M12 0 Q6 14 14 26 T10 48" stroke="rgba(255,255,255,0.75)" stroke-width="1.6" stroke-linecap="round" />
      </svg>
    `;

    const wordEl = document.createElement("div");
    wordEl.className = "balloon-word hidden";
    wordEl.innerHTML = `
      <span class="word-heart">💖</span>
      <span class="word-label">${b.word}</span>
    `;

    btn.addEventListener("click", () => {
      if (btn.classList.contains("popping")) return;
      sfx.pop();
      const rect = btn.getBoundingClientRect();
      spawnConfetti(22, rect.left + rect.width / 2, rect.top + rect.height / 3);
      btn.classList.add("popping");

      setTimeout(() => {
        btn.classList.add("hidden");
        wordEl.classList.remove("hidden");
        requestAnimationFrame(() => wordEl.classList.add("visible"));
      }, 180);

      poppedCount += 1;
      if (poppedCount === CONFIG.balloons.length) {
        setTimeout(() => {
          btnBalloonsNext.classList.remove("hidden");
        }, 420);
      }
    });

    slot.appendChild(btn);
    slot.appendChild(wordEl);
    balloonArena.appendChild(slot);
  });
}

btnBalloonsNext.addEventListener("click", () => {
  sfx.chime();
  goToScreen("memories");
});

/* ---------- Screen 5: Cute Memories Polaroid Stack ---------- */
let memoryIndex = 0;
const polaroidCard = document.getElementById("polaroidCard");
const polaroidArt = document.getElementById("polaroidArt");
const polaroidCaption = document.getElementById("polaroidCaption");
const polaroidCount = document.getElementById("polaroidCount");

function getMemorySvg(mem) {
  const [c1, c2] = mem.bg;
  let details = "";

  if (mem.scene === "chocolate") {
    details = `
      <!-- Soft glow & sparkles -->
      <circle cx="110" cy="102" r="56" fill="#FFFFFF" opacity="0.45"/>
      <text x="52" y="50" font-size="16">✨</text>
      <text x="160" y="54" font-size="16">🍫</text>
      <!-- Cute Chocolate Bar (tilted) -->
      <g transform="translate(110 104) rotate(-10)">
        <!-- Foil / Wrapper Bottom -->
        <rect x="-36" y="-12" width="72" height="66" rx="8" fill="#EC4899" stroke="#BE185D" stroke-width="2"/>
        <path d="M-36 -12 L-24 -20 L-12 -12 L0 -20 L12 -12 L24 -20 L36 -12 Z" fill="#FDE047" opacity="0.9"/>
        <!-- Chocolate Squares Peeking Out -->
        <rect x="-31" y="-50" width="62" height="42" rx="6" fill="#5C3317" stroke="#3E200C" stroke-width="2"/>
        <line x1="-10" y1="-50" x2="-10" y2="-10" stroke="#3E200C" stroke-width="2"/>
        <line x1="10" y1="-50" x2="10" y2="-10" stroke="#3E200C" stroke-width="2"/>
        <line x1="-31" y1="-30" x2="31" y2="-30" stroke="#3E200C" stroke-width="2"/>
        <!-- Wrapper Label & Tiny Heart -->
        <rect x="-24" y="6" width="48" height="28" rx="5" fill="#FFFBF2"/>
        <path d="M0 15 C-3 11 -9 12 -9 17 C-9 22 0 27 0 27 C0 27 9 22 9 17 C9 12 3 11 0 15 Z" fill="#F43F5E"/>
      </g>
    `;
  } else if (mem.scene === "picnic") {
    details = `
      <circle cx="176" cy="36" r="18" fill="#FDE047" opacity="0.85"/>
      <path d="M0 142 Q110 124 220 144 L220 200 L0 200 Z" fill="#A7F3D0"/>
      <rect x="44" y="148" width="132" height="36" rx="8" fill="#F472B6" opacity="0.8"/>
      <circle cx="88" cy="118" r="18" fill="#FFFFFF"/>
      <circle cx="132" cy="120" r="17" fill="#FAD7B8"/>
      <text x="110" y="88" text-anchor="middle" font-size="22">💖</text>
    `;
  } else if (mem.scene === "flowers") {
    details = `
      <circle cx="70" cy="95" r="24" fill="#F472B6"/>
      <circle cx="110" cy="76" r="26" fill="#FB7185"/>
      <circle cx="150" cy="95" r="24" fill="#C084FC"/>
      <circle cx="90" cy="116" r="22" fill="#FDE047"/>
      <circle cx="132" cy="116" r="22" fill="#F9A8D4"/>
      <path d="M68 126 L152 126 L136 186 L84 186 Z" fill="#F5B041"/>
      <text x="110" y="42" text-anchor="middle" font-size="22">✨</text>
    `;
  } else {
    details = `
      <circle cx="110" cy="118" r="42" fill="#FB923C" opacity="0.8"/>
      <path d="M0 140 Q110 128 220 142 L220 200 L0 200 Z" fill="#7C2D12" opacity="0.45"/>
      <circle cx="92" cy="126" r="16" fill="#FFFFFF"/>
      <circle cx="128" cy="126" r="16" fill="#FAD7B8"/>
      <text x="110" y="64" text-anchor="middle" font-size="24">🌙</text>
    `;
  }

  return `
    <svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="memBg_${mem.scene}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c1}" />
          <stop offset="100%" stop-color="${c2}" />
        </linearGradient>
      </defs>
      <rect width="220" height="200" fill="url(#memBg_${mem.scene})" />
      ${details}
    </svg>
  `;
}

function renderMemory() {
  const mem = CONFIG.memories[memoryIndex];
  polaroidArt.innerHTML = getMemorySvg(mem);
  polaroidCaption.textContent = mem.caption;
  polaroidCount.textContent = `${memoryIndex + 1} / ${CONFIG.memories.length} · Tap photo ✨`;
}

polaroidCard.addEventListener("click", () => {
  sfx.tone(660, 0.12, "sine", 0.05);
  polaroidCard.classList.add("swap");
  setTimeout(() => {
    memoryIndex = (memoryIndex + 1) % CONFIG.memories.length;
    renderMemory();
    polaroidCard.classList.remove("swap");
  }, 170);
});

document.getElementById("btnMemoriesNext").addEventListener("click", () => {
  sfx.chime();
  goToScreen("cake");
});

/* ---------- Screen 6: Make a Wish! Cake & Candles ---------- */
const candlesRow = document.getElementById("candlesRow");
const wishProgress = document.getElementById("wishProgress");
const btnCakeNext = document.getElementById("btnCakeNext");
const TOTAL_CANDLES = 5;
let litCandles = TOTAL_CANDLES;

function renderCandles() {
  litCandles = TOTAL_CANDLES;
  wishProgress.textContent = `${TOTAL_CANDLES} candles left to blow out`;
  btnCakeNext.classList.add("hidden");
  candlesRow.innerHTML = "";

  for (let i = 0; i < TOTAL_CANDLES; i++) {
    const candle = document.createElement("button");
    candle.type = "button";
    candle.className = "candle";
    candle.setAttribute("aria-label", `Blow out candle ${i + 1}`);
    candle.innerHTML = `
      <span class="smoke-puff"></span>
      <span class="flame"></span>
      <span class="candle-wick"></span>
      <span class="candle-stick"></span>
    `;

    candle.addEventListener("click", () => {
      if (candle.classList.contains("out")) return;
      candle.classList.add("out");
      sfx.blow();
      litCandles -= 1;

      if (litCandles > 0) {
        wishProgress.textContent = `${litCandles} ${litCandles === 1 ? "candle" : "candles"} left to blow out`;
      } else {
        wishProgress.textContent = "Your 17th birthday wish is on its way ✨";
        sfx.celebrate();
        const cakeRect = document.getElementById("cakeWrapper").getBoundingClientRect();
        spawnConfetti(120, cakeRect.left + cakeRect.width / 2, cakeRect.top + 40);
        setTimeout(() => {
          btnCakeNext.classList.remove("hidden");
        }, 700);
      }
    });

    candlesRow.appendChild(candle);
  }
}

btnCakeNext.addEventListener("click", () => {
  sfx.chime();
  goToScreen("celebrate");
});

/* ---------- Screen 7: Celebrate Transition ---------- */
document.getElementById("btnOpenLetter").addEventListener("click", () => {
  sfx.chime();
  goToScreen("letter");
});

/* ---------- Screen 8: Letter ---------- */
document.getElementById("btnOneLastThing").addEventListener("click", () => {
  sfx.chime();
  goToScreen("gift");
});

/* ---------- Screen 9: Gift Box Reveal ---------- */
const giftBoxBtn = document.getElementById("giftBoxBtn");
let giftOpened = false;

giftBoxBtn.addEventListener("click", () => {
  if (giftOpened) return;
  giftOpened = true;
  giftBoxBtn.classList.add("opened");
  sfx.celebrate();

  const rect = giftBoxBtn.getBoundingClientRect();
  spawnConfetti(90, rect.left + rect.width / 2, rect.top + rect.height / 2);

  setTimeout(() => {
    goToScreen("end");
  }, 1350);
});

/* ---------- Screen 10: Replay ---------- */
document.getElementById("btnReplay").addEventListener("click", () => {
  sfx.chime();
  currentCardIndex = 0;
  memoryIndex = 0;
  giftOpened = false;
  giftBoxBtn.classList.remove("opened");
  resetAgeScreen();
  renderLoveCard();
  renderBalloons();
  renderMemory();
  renderCandles();
  goToScreen("welcome");
});

/* ---------- Initialize ---------- */
initTwinkleSky();
renderLoveCard();
renderBalloons();
renderMemory();
renderCandles();
music.start();
