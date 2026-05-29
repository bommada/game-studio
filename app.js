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

let mode = 'easy';
let running = false;
let paused = false;
let score = 0;
let best = Number(localStorage.getItem('sky-sprint-best') || 0);
let obstacleTimer = 0;
let stars = [];
let obstacles = [];
let player = { x: 90, y: 300, vy: 0, width: 36, height: 42, jumping: false, color: '#a78bfa' };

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
  player.y = 300;
  player.vy = 0;
  player.jumping = false;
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
    player.vy = -10.5;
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
  const height = 40 + Math.random() * 65;
  obstacles.push({ x: canvas.width + 20, y: 330 - height, width: 28, height, color: '#fb7185' });
}

function spawnStar() {
  stars.push({ x: canvas.width + 20, y: 210 + Math.random() * 100, size: 14, color: '#fde047' });
}

function update() {
  if (!running || paused) return;

  const config = DIFFICULTIES[mode];

  player.vy += 0.55;
  player.y += player.vy;
  if (player.y >= 300) {
    player.y = 300;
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

  obstacles.forEach((obs) => {
    obs.x -= config.speed;
    const hit = obs.x + obs.width > player.x && obs.x < player.x + player.width && player.y + player.height > 330 - obs.height;
    if (hit) {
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
  ctx.fillRect(0, 330, canvas.width, 90);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 330, canvas.width, 10);
}

function drawPlayer() {
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(player.x + 6, player.y + 8, 8, 8);
  ctx.fillRect(player.x + 22, player.y + 8, 8, 8);
}

function drawObstacles() {
  obstacles.forEach((obs) => {
    ctx.fillStyle = obs.color;
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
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
  ctx.fillText('Press Space or click to jump', 18, 28);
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
});

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', () => { resetGame(); startBtn.textContent = 'Start Game'; });
modeButtons.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));

setMode('easy');
resetGame();
loop();
