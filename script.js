const playfield = document.getElementById('playfield');
const playerEl = document.getElementById('player');
const timerEl = document.getElementById('timer');
const waterEl = document.getElementById('water');
const scoreEl = document.getElementById('score');
const overlayEl = document.getElementById('overlay');
const resultTitleEl = document.getElementById('resultTitle');
const resultMessageEl = document.getElementById('resultMessage');
const resultHintEl = document.getElementById('resultHint');
const restartButton = document.getElementById('restartButton');

const state = {
  running: true,
  ended: false,
  timer: 60,
  storedWater: 0,
  score: 0,
  playerX: 0,
  moveLeft: false,
  moveRight: false,
  droplets: [],
  spawnClock: 0,
  lastFrame: performance.now(),
  lastSecondTick: performance.now(),
};

const config = {
  playerSpeed: 330,
  dropletSpeedMin: 170,
  dropletSpeedMax: 290,
  spawnEvery: 900,
  maxDroplets: 14,
  edgeTransferCooldown: 220,
};

let fieldRect = playfield.getBoundingClientRect();
let playerRect = playerEl.getBoundingClientRect();
let playerWidth = playerRect.width;
let playerHeight = playerRect.height;
let playerBottom = 56;
let playerY = fieldRect.height - playerBottom - playerHeight;
let lastEdgeTransfer = 0;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getFieldMetrics() {
  fieldRect = playfield.getBoundingClientRect();
  playerRect = playerEl.getBoundingClientRect();
  playerWidth = playerRect.width;
  playerHeight = playerRect.height;
  playerBottom = 56;
  playerY = fieldRect.height - playerBottom - playerHeight;
}

function centerPlayer() {
  state.playerX = (fieldRect.width - playerWidth) / 2;
  renderPlayer();
}

function renderPlayer() {
  playerEl.style.left = `${state.playerX}px`;
  playerEl.style.top = `${playerY}px`;
}

function renderHud() {
  timerEl.textContent = Math.max(0, Math.ceil(state.timer));
  waterEl.textContent = state.storedWater;
  scoreEl.textContent = state.score;
}

function updateOverlay(show, win) {
  overlayEl.classList.toggle('hidden', !show);
  if (!show) {
    return;
  }

  resultTitleEl.textContent = win ? 'You Win!' : 'You Lost';
  resultMessageEl.textContent = win
    ? `Final score: ${state.score}`
    : 'Score Needed: 20';
  resultHintEl.textContent = win ? 'Great job keeping the water clean.' : 'Restart?';
}

function resetGame() {
  state.running = true;
  state.ended = false;
  state.timer = 60;
  state.storedWater = 0;
  state.score = 0;
  state.droplets.forEach((droplet) => droplet.el.remove());
  state.droplets = [];
  state.spawnClock = 0;
  state.moveLeft = false;
  state.moveRight = false;
  state.lastFrame = performance.now();
  state.lastSecondTick = performance.now();
  lastEdgeTransfer = 0;
  updateOverlay(false, false);
  getFieldMetrics();
  centerPlayer();
  renderHud();
}

function createSound(type) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  const context = createSound.context || new AudioContextClass();
  createSound.context = context;

  if (context.state === 'suspended') {
    context.resume().catch(() => {});
  }

  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.connect(gain);
  gain.connect(context.destination);

  if (type === 'clean') {
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.exponentialRampToValueAtTime(920, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    oscillator.start(now);
    oscillator.stop(now + 0.17);
    return;
  }

  if (type === 'polluted') {
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(180, now);
    oscillator.frequency.exponentialRampToValueAtTime(70, now + 0.16);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    oscillator.start(now);
    oscillator.stop(now + 0.19);
    return;
  }

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(220, now);
  oscillator.frequency.exponentialRampToValueAtTime(120, now + 0.14);
  gain.gain.setValueAtTime(0.07, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  oscillator.start(now);
  oscillator.stop(now + 0.19);
}

function spawnDroplet() {
  if (state.droplets.length >= config.maxDroplets) {
    return;
  }

  const el = document.createElement('div');
  const isClean = Math.random() > 0.35;
  const type = isClean ? 'clean' : 'polluted';
  const x = Math.random() * (fieldRect.width - 28);
  const speed = config.dropletSpeedMin + Math.random() * (config.dropletSpeedMax - config.dropletSpeedMin);

  el.className = `droplet ${type}`;
  el.style.left = `${x}px`;
  el.style.top = `-36px`;
  playfield.appendChild(el);

  state.droplets.push({
    el,
    type,
    x,
    y: -36,
    speed,
    width: 24,
    height: 34,
  });
}

function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function getPlayerBounds() {
  return {
    left: state.playerX,
    right: state.playerX + playerWidth,
    top: playerY,
    bottom: playerY + playerHeight,
  };
}

function collectDroplet(droplet) {
  if (droplet.type === 'clean') {
    state.storedWater += 1;
    createSound('clean');
  } else {
    state.storedWater = Math.max(0, state.storedWater - 2);
    createSound('polluted');
  }

  droplet.el.remove();
  state.droplets = state.droplets.filter((item) => item !== droplet);
  renderHud();
}

function transferWater() {
  if (state.storedWater <= 0) {
    return;
  }

  state.score += state.storedWater;
  state.storedWater = 0;
  createSound('transfer');
  renderHud();
}

function maybeTransferAtEdge(now) {
  if (now - lastEdgeTransfer < config.edgeTransferCooldown) {
    return;
  }

  const maxX = fieldRect.width - playerWidth;
  if (state.playerX <= 0 || state.playerX >= maxX) {
    transferWater();
    lastEdgeTransfer = now;
  }
}

function endGame() {
  state.running = false;
  state.ended = true;
  const win = state.score >= 20;
  updateOverlay(true, win);
}

function updateTimer(deltaSeconds, now) {
  const moving = state.moveLeft || state.moveRight;
  if (moving || state.ended) {
    state.lastSecondTick = now;
    return;
  }

  state.timer -= deltaSeconds;
  if (state.timer <= 0) {
    state.timer = 0;
    renderHud();
    endGame();
    return;
  }

  renderHud();
}

function updatePlayer(deltaSeconds, now) {
  if (!state.running || state.ended) {
    return;
  }

  let direction = 0;
  if (state.moveLeft) {
    direction -= 1;
  }
  if (state.moveRight) {
    direction += 1;
  }

  if (direction !== 0) {
    state.playerX += direction * config.playerSpeed * deltaSeconds;
    const maxX = fieldRect.width - playerWidth;
    state.playerX = clamp(state.playerX, 0, maxX);
    maybeTransferAtEdge(now);
    renderPlayer();
  }
}

function updateDroplets(deltaSeconds) {
  const playerBounds = getPlayerBounds();

  for (let index = state.droplets.length - 1; index >= 0; index -= 1) {
    const droplet = state.droplets[index];
    droplet.y += droplet.speed * deltaSeconds;
    droplet.el.style.top = `${droplet.y}px`;
    droplet.el.style.left = `${droplet.x}px`;

    const dropletBounds = {
      left: droplet.x,
      right: droplet.x + droplet.width,
      top: droplet.y,
      bottom: droplet.y + droplet.height,
    };

    if (rectsOverlap(playerBounds, dropletBounds)) {
      collectDroplet(droplet);
      continue;
    }

    if (droplet.y > fieldRect.height + 40) {
      droplet.el.remove();
      state.droplets.splice(index, 1);
    }
  }
}

function tick(now) {
  const deltaMs = now - state.lastFrame;
  state.lastFrame = now;
  const deltaSeconds = Math.min(deltaMs, 40) / 1000;

  if (state.running && !state.ended) {
    updateTimer(deltaSeconds, now);
    updatePlayer(deltaSeconds, now);

    state.spawnClock += deltaMs;
    if (state.spawnClock >= config.spawnEvery) {
      spawnDroplet();
      state.spawnClock = 0;
    }

    updateDroplets(deltaSeconds);
  }

  requestAnimationFrame(tick);
}

function handleKeyDown(event) {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    state.moveLeft = true;
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    state.moveRight = true;
  }
}

function handleKeyUp(event) {
  if (event.key === 'ArrowLeft') {
    state.moveLeft = false;
  }

  if (event.key === 'ArrowRight') {
    state.moveRight = false;
  }
}

window.addEventListener('keydown', handleKeyDown, { passive: false });
window.addEventListener('keyup', handleKeyUp);
window.addEventListener('blur', () => {
  state.moveLeft = false;
  state.moveRight = false;
});
window.addEventListener('resize', () => {
  getFieldMetrics();
  state.playerX = clamp(state.playerX, 0, fieldRect.width - playerWidth);
  renderPlayer();
});
restartButton.addEventListener('click', resetGame);

getFieldMetrics();
resetGame();
requestAnimationFrame(tick);
