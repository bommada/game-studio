const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const modeLabel = document.getElementById('modeLabel');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const modeButtons = [...document.querySelectorAll('.mode-btn')];

const DIFFICULTIES = {
  easy: { speed: 4, obstacleGap: 120, starChance: 0.18 },
  medium: { speed: 6, obstacleGap: 95, starChance: 0.25 },
  hard: { speed: 8, obstacleGap: 75, starChance: 0.32 },
};

const GROUND_Y = 330;

let mode = 'easy';
let running = false;
let paused = false;
let score = 0;
let best = Number(localStorage.getItem('sky-sprint-best') || 0);
let frame = 0;
let obstacleTimer = 0;
let stars = [];
let obstacles = [];
let birds = [];
let player = {
  x: 90,
  y: 276,
  vy: 0,
  width: 54,
  height: 54,
  jumping: false,
  crouching: false,
  groundY: 276,
  color: '#6ee7b7',
};

function setMode(nextMode) {
  mode = nextMode;
  modeLabel.textContent = nextMode[0].toUpperCase() + nextMode.slice(1);
  modeButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === nextMode));
}

function resetGame() {
  running = false;
  paused = false;
  score = 0;
  obstacleTimer = 0;
  stars = [];
  obstacles = [];
  birds = [];
  player.y = player.groundY;
  player.vy = 0;
  player.jumping = false;
  player.crouching = false;
  scoreEl.textContent = '0';
  bestEl.textContent = String(best);
}

function updateBest() {
  if (score > best) {
    best = score;
    localStorage.setItem('sky-sprint-best', String(best));
    bestEl.textContent = String(best);
  }
}

function jump() {
  if (!running) startGame();
  if (!running || paused) return;
  if (!player.jumping) {
    player.vy = -12.2;
    player.jumping = true;
  }
}

function startGame() {
  if (running) return;
  resetGame();
  running = true;
  startBtn.textContent = 'Running...';
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
}

function spawnObstacle() {
  const type = Math.random() > 0.45 ? 'cactus' : 'thorn';
  const height = type === 'cactus' ? 62 + Math.random() * 28 : 44 + Math.random() * 18;
  obstacles.push({
    x: canvas.width + 20,
    y: GROUND_Y - height,
    width: type === 'cactus' ? 26 : 18,
    height,
    kind: type,
    color: type === 'cactus' ? '#4ade80' : '#86efac',
  });
}

function spawnBird() {
  const lowBird = Math.random() > 0.45;
  birds.push({
    x: canvas.width + 30,
    y: lowBird ? 170 + Math.random() * 40 : 70 + Math.random() * 45,
    size: 12 + Math.random() * 6,
    phase: Math.random() * Math.PI * 2,
    kind: lowBird ? 'dodge' : 'stay',
  });
}

function spawnStar() {
  stars.push({ x: canvas.width + 20, y: 210 + Math.random() * 100, size: 14, color: '#fde047' });
}

function update() {
  if (!running || paused) return;

  const config = DIFFICULTIES[mode];
  frame += 1;

  player.vy += 0.52;
  player.y += player.vy;
  if (player.y >= player.groundY) {
    player.y = player.groundY;
    player.vy = 0;
    player.jumping = false;
  }

  obstacleTimer += 1;
  if (obstacleTimer > config.obstacleGap) {
    spawnObstacle();
    obstacleTimer = 0;
  }

  if (Math.random() < config.starChance) {
    spawnStar();
  }

  if (Math.random() < (mode === 'hard' ? 0.035 : mode === 'medium' ? 0.025 : 0.015)) {
    spawnBird();
  }

  obstacles.forEach((obs) => {
    obs.x -= config.speed;
    const hit =
      obs.x < player.x + player.width &&
      obs.x + obs.width > player.x &&
      player.y + player.height > obs.y &&
      player.y < obs.y + obs.height;
    if (hit) {
      updateBest();
      running = false;
      startBtn.textContent = 'Start Game';
    }
  });

  birds.forEach((bird) => {
    bird.x -= config.speed + 1.2;
    bird.y += Math.sin(frame / 10 + bird.phase) * 0.25;

    const lowBirdHit = bird.kind === 'dodge' && bird.x < player.x + player.width && bird.x + bird.size > player.x && bird.y + bird.size > player.y && bird.y < player.y + player.height && !player.jumping;
    const highBirdHit = bird.kind === 'stay' && bird.x < player.x + player.width && bird.x + bird.size > player.x && bird.y + bird.size > player.y && bird.y < player.y + player.height && player.vy < 0;

    if (lowBirdHit || highBirdHit) {
      updateBest();
      running = false;
      startBtn.textContent = 'Start Game';
    }
  });

  stars.forEach((star) => {
    star.x -= config.speed;
    if (star.x + star.size > player.x && star.x < player.x + player.width && star.y < player.y + player.height && star.y + star.size > player.y) {
      score += 1;
      scoreEl.textContent = String(score);
      star.x = -100;
    }
  });

  obstacles = obstacles.filter((obs) => obs.x + obs.width > -20);
  birds = birds.filter((bird) => bird.x + bird.size > -20);
  stars = stars.filter((star) => star.x + star.size > -20);

  if (running) {
    score += 0.02;
    scoreEl.textContent = String(Math.floor(score));
  }
}

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, '#172033');
  g.addColorStop(0.6, '#1d4ed8');
  g.addColorStop(1, '#93c5fd');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(120 + i * 170, 70 + (i % 2) * 30, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround() {
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, GROUND_Y, canvas.width, 90);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, GROUND_Y, canvas.width, 10);
}

function drawPlayer() {
  const x = player.x;
  const y = player.y + (player.crouching ? 18 : 0);
  const h = player.crouching ? 36 : 54;

  ctx.save();
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(x + 6, y + 8, 26, h - 18);
  ctx.fillRect(x + 18, y + 2, 20, 14);
  ctx.fillRect(x + 26, y + 16, 18, 10);

  ctx.fillStyle = '#166534';
  ctx.fillRect(x + 10, y + 20, 18, h - 34);
  ctx.fillRect(x + 24, y + 18, 10, 8);

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(x + 8, y + 10, 6, 6);
  ctx.fillRect(x + 14, y + 10, 6, 6);
  ctx.fillRect(x + 24, y + 8, 6, 6);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x + 4, y + 26, 6, 12);
  ctx.fillRect(x + 14, y + 26, 6, 12);
  ctx.fillRect(x + 24, y + 26, 6, 12);

  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.moveTo(x + 36, y + 18);
  ctx.lineTo(x + 54, y + 12);
  ctx.lineTo(x + 54, y + 26);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawObstacles() {
  obstacles.forEach((obs) => {
    ctx.save();
    if (obs.kind === 'cactus') {
      ctx.fillStyle = '#4b7f3a';
      ctx.fillRect(obs.x, obs.y + 10, obs.width, obs.height - 10);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(obs.x + 6, obs.y + 16, 6, obs.height - 18);
      ctx.fillRect(obs.x + 14, obs.y + 8, 6, obs.height - 12);
      ctx.fillRect(obs.x + 2, obs.y + 30, 22, 6);
    } else {
      ctx.fillStyle = '#86efac';
      ctx.fillRect(obs.x, obs.y + 2, 4, obs.height - 4);
      ctx.fillRect(obs.x + 4, obs.y + 8, 10, 6);
      ctx.fillRect(obs.x + 10, obs.y + 2, 4, obs.height - 4);
      ctx.fillRect(obs.x + 14, obs.y + 14, 6, 6);
      ctx.strokeStyle = '#dcfce7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obs.x + 2, obs.y + 10);
      ctx.lineTo(obs.x + 16, obs.y + 2);
      ctx.moveTo(obs.x + 2, obs.y + 24);
      ctx.lineTo(obs.x + 18, obs.y + 14);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawBirds() {
  birds.forEach((bird) => {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(0, 0, bird.size, bird.size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(-4, -2, 3, 0, Math.PI * 2);
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(18, -6);
    ctx.lineTo(18, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

function drawStars() {
  stars.forEach((star) => {
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawText() {
  ctx.fillStyle = '#eff6ff';
  ctx.font = '16px Arial';
  ctx.fillText('Press Space or click to jump • Press Down to crouch', 18, 28);
  if (!running) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '20px Arial';
    ctx.fillText('Press Start Game to play', 300, 190);
  }
}

function render() {
  drawSky();
  drawGround();
  drawStars();
  drawBirds();
  drawObstacles();
  drawPlayer();
  drawText();
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

canvas.addEventListener('click', jump);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    jump();
  }
  if (event.code === 'ArrowDown' || event.code === 'KeyS') {
    player.crouching = true;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowDown' || event.code === 'KeyS') {
    player.crouching = false;
  }
});

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', () => { resetGame(); startBtn.textContent = 'Start Game'; });
modeButtons.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));

setMode('easy');
resetGame();
loop();
