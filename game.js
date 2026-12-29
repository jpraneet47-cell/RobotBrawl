"use strict";

const WIDTH = 960;
const HEIGHT = 600;
const SPEED = 220;
const PLAYER_RADIUS = 26;
const WALLS = { left: 58, right: 902, top: 67, bottom: 533 };

const arenaFrame = document.getElementById("arena");
const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const status = document.getElementById("game-status");
const healthText = document.getElementById("health-value");
const healthFill = document.getElementById("health-fill");
const healthBar = document.querySelector('[role="progressbar"]');

if (!context) {
  throw new Error("Robot Brawl needs a browser with Canvas 2D support.");
}

const playerSprite = new Image();
playerSprite.src = "assets/player-robot.svg";
playerSprite.addEventListener("error", function () {
  status.textContent = "Unable to load the player robot sprite.";
});

const keys = new Set();
const player = {
  x: 260,
  y: 300,
  angle: 0,
  moving: false,
  health: 100
};

let lastFrame = 0;
let elapsed = 0;

function resizeCanvas() {
  const bounds = arenaFrame.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(
    canvas.width / WIDTH,
    0,
    0,
    canvas.height / HEIGHT,
    0,
    0
  );
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function update(delta) {
  let horizontal = 0;
  let vertical = 0;
  const activeKey = Array.from(keys).pop();

  switch (activeKey) {
    case "ArrowLeft":
    case "a":
      horizontal = -1;
      break;
    case "ArrowRight":
    case "d":
      horizontal = 1;
      break;
    case "ArrowUp":
    case "w":
      vertical = -1;
      break;
    case "ArrowDown":
    case "s":
      vertical = 1;
      break;
  }

  player.moving = activeKey !== undefined;
  if (!player.moving) return;

  player.angle = Math.atan2(vertical, horizontal);
  player.x = clamp(
    player.x + horizontal * SPEED * delta,
    WALLS.left + PLAYER_RADIUS,
    WALLS.right - PLAYER_RADIUS
  );
  player.y = clamp(
    player.y + vertical * SPEED * delta,
    WALLS.top + PLAYER_RADIUS,
    WALLS.bottom - PLAYER_RADIUS
  );
}

function draw() {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  if (!playerSprite.complete || playerSprite.naturalWidth === 0) return;

  const bob = player.moving ? Math.sin(elapsed * 22) * 2 : Math.sin(elapsed * 3) * 0.6;
  context.save();
  context.translate(player.x, player.y + bob);
  context.rotate(player.angle);

  if (player.moving) {
    const pulse = 0.55 + (Math.sin(elapsed * 30) + 1) * 0.2;
    const exhaust = context.createLinearGradient(-42, 0, -17, 0);
    exhaust.addColorStop(0, "rgba(55, 213, 245, 0)");
    exhaust.addColorStop(1, "rgba(86, 235, 255, 0.8)");
    context.globalAlpha = pulse;
    context.strokeStyle = exhaust;
    context.lineWidth = 5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-20, -7);
    context.lineTo(-38, -7);
    context.moveTo(-20, 7);
    context.lineTo(-38, 7);
    context.stroke();
  }

  context.globalAlpha = 1;
  context.shadowColor = "rgba(53, 216, 244, 0.36)";
  context.shadowBlur = 12;
  context.drawImage(playerSprite, -32, -32, 64, 64);
  context.restore();
}

function frame(timestamp) {
  if (lastFrame === 0) lastFrame = timestamp;
  const delta = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  elapsed += delta;
  update(delta);
  draw();
  window.requestAnimationFrame(frame);
}

const movementKeys = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "a",
  "d",
  "s",
  "w"
]);

window.addEventListener("keydown", function (event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (!movementKeys.has(key)) return;
  event.preventDefault();
  if (keys.size === 0) status.textContent = "Movement systems active.";
  keys.add(key);
});

window.addEventListener("keyup", function (event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
  if (keys.size === 0) status.textContent = "Arena ready — move your robot to calibrate.";
});

window.addEventListener("blur", function () {
  keys.clear();
  status.textContent = "Arena ready — move your robot to calibrate.";
});

window.addEventListener("resize", resizeCanvas);
new ResizeObserver(resizeCanvas).observe(arenaFrame);

healthText.textContent = player.health + " / 100";
healthFill.style.width = player.health + "%";
healthBar.setAttribute("aria-valuenow", String(player.health));
resizeCanvas();
window.requestAnimationFrame(frame);
