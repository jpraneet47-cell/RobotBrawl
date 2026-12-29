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
const enemyHealthText = document.getElementById("enemy-health-value");
const enemyHealthFill = document.getElementById("enemy-health-fill");
const enemyHealthBar = document.getElementById("enemy-health-bar");
const dashStatus = document.getElementById("dash-status");
const dashFill = document.getElementById("dash-fill");
const dashBar = document.getElementById("dash-bar");

if (!context) {
  throw new Error("Robot Brawl needs a browser with Canvas 2D support.");
}

const playerSprite = new Image();
playerSprite.src = "assets/player-robot.svg";
playerSprite.addEventListener("error", function () {
  status.textContent = "Unable to load the player robot sprite.";
});

const enemySprite = new Image();
enemySprite.src = "assets/enemy-robot.svg";
enemySprite.addEventListener("error", function () {
  status.textContent = "Unable to load the enemy robot sprite.";
});

const keys = new Set();
const projectiles = [];
const player = {
  x: 260,
  y: 300,
  angle: 0,
  moving: false,
  health: 100,
  facingX: 1,
  facingY: 0,
  dashX: 1,
  dashY: 0,
  dashTimer: 0,
  dashCooldown: 0
};
const enemy = {
  x: 700,
  y: 300,
  radius: 28,
  health: 100,
  maxHealth: 100
};

let lastFrame = 0;
let elapsed = 0;
let lastLaserShot = -Infinity;

const LASER_SPEED = 620;
const LASER_DAMAGE = 25;
const LASER_COOLDOWN = 0.35;
const LASER_LIFETIME = 2;
const DASH_SPEED = 760;
const DASH_DURATION = 0.18;
const DASH_COOLDOWN = 1.2;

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

function getActiveMovementKey() {
  return Array.from(keys).reverse().find(function (key) {
    return movementKeys.has(key);
  });
}

function getMovementVector(key) {
  switch (key) {
    case "ArrowLeft":
    case "a":
      return { x: -1, y: 0 };
    case "ArrowRight":
    case "d":
      return { x: 1, y: 0 };
    case "ArrowUp":
    case "w":
      return { x: 0, y: -1 };
    case "ArrowDown":
    case "s":
      return { x: 0, y: 1 };
    default:
      return { x: 0, y: 0 };
  }
}

function startDash() {
  if (player.dashCooldown > 0) {
    status.textContent = "Dash recharging.";
    return;
  }

  const movementKey = getActiveMovementKey();
  const direction = movementKey
    ? getMovementVector(movementKey)
    : { x: player.facingX, y: player.facingY };
  player.dashX = direction.x;
  player.dashY = direction.y;
  player.facingX = direction.x;
  player.facingY = direction.y;
  player.angle = Math.atan2(direction.y, direction.x);
  player.dashTimer = DASH_DURATION;
  player.dashCooldown = DASH_COOLDOWN;
  status.textContent = "Dash engaged.";
}

function update(delta) {
  const activeKey = getActiveMovementKey();
  const direction = getMovementVector(activeKey);
  const isDashing = player.dashTimer > 0;
  player.moving = isDashing || activeKey !== undefined;

  if (player.moving) {
    if (!isDashing && activeKey !== undefined) {
      player.facingX = direction.x;
      player.facingY = direction.y;
      player.angle = Math.atan2(direction.y, direction.x);
    }
    const horizontal = isDashing ? player.dashX : direction.x;
    const vertical = isDashing ? player.dashY : direction.y;
    const speed = isDashing ? DASH_SPEED : SPEED;
    player.x = clamp(
      player.x + horizontal * speed * delta,
      WALLS.left + PLAYER_RADIUS,
      WALLS.right - PLAYER_RADIUS
    );
    player.y = clamp(
      player.y + vertical * speed * delta,
      WALLS.top + PLAYER_RADIUS,
      WALLS.bottom - PLAYER_RADIUS
    );
  }

  player.dashTimer = Math.max(0, player.dashTimer - delta);
  player.dashCooldown = Math.max(0, player.dashCooldown - delta);
  updateDashHud();

  if (keys.has("Space") && elapsed - lastLaserShot >= LASER_COOLDOWN) {
    fireLaser();
  }

  updateProjectiles(delta);
}

function fireLaser() {
  if (enemy.health <= 0) return;

  const directionX = Math.cos(player.angle);
  const directionY = Math.sin(player.angle);
  const startDistance = PLAYER_RADIUS + 8;
  projectiles.push({
    x: player.x + directionX * startDistance,
    y: player.y + directionY * startDistance,
    angle: player.angle,
    velocityX: directionX * LASER_SPEED,
    velocityY: directionY * LASER_SPEED,
    lifetime: LASER_LIFETIME
  });
  lastLaserShot = elapsed;
  status.textContent = "Laser blast fired.";
}

function updateProjectiles(delta) {
  for (let index = projectiles.length - 1; index >= 0; index -= 1) {
    const projectile = projectiles[index];
    projectile.x += projectile.velocityX * delta;
    projectile.y += projectile.velocityY * delta;
    projectile.lifetime -= delta;

    const distanceToEnemy = Math.hypot(
      projectile.x - enemy.x,
      projectile.y - enemy.y
    );
    if (
      enemy.health > 0 &&
      distanceToEnemy <= enemy.radius + 5
    ) {
      enemy.health = Math.max(0, enemy.health - LASER_DAMAGE);
      updateEnemyHealth();
      projectiles.splice(index, 1);
      status.textContent = enemy.health === 0
        ? "Enemy unit disabled."
        : "Enemy hit — " + enemy.health + " hull remaining.";
      continue;
    }

    if (
      projectile.lifetime <= 0 ||
      projectile.x < WALLS.left ||
      projectile.x > WALLS.right ||
      projectile.y < WALLS.top ||
      projectile.y > WALLS.bottom
    ) {
      projectiles.splice(index, 1);
    }
  }
}

function updateEnemyHealth() {
  enemyHealthText.textContent = enemy.health + " / " + enemy.maxHealth;
  enemyHealthFill.style.width =
    (enemy.health / enemy.maxHealth) * 100 + "%";
  enemyHealthBar.setAttribute("aria-valuenow", String(enemy.health));
}

function updateDashHud() {
  const progress = 1 - player.dashCooldown / DASH_COOLDOWN;
  dashFill.style.width = clamp(progress * 100, 0, 100) + "%";
  dashBar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  dashStatus.textContent = player.dashCooldown === 0
    ? "SHIFT READY"
    : "RECHARGING " + player.dashCooldown.toFixed(1) + "S";
}

function draw() {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  if (enemySprite.complete && enemySprite.naturalWidth > 0) {
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(Math.PI);
    context.globalAlpha = enemy.health > 0 ? 1 : 0.35;
    context.drawImage(enemySprite, -32, -32, 64, 64);
    context.restore();

    if (enemy.health === 0) {
      context.fillStyle = "#ffb27b";
      context.font = "700 12px Segoe UI, sans-serif";
      context.textAlign = "center";
      context.fillText("DISABLED", enemy.x, enemy.y + 48);
    }
  }

  for (const projectile of projectiles) {
    context.save();
    context.translate(projectile.x, projectile.y);
    context.rotate(projectile.angle);
    context.shadowColor = "#6ef2ff";
    context.shadowBlur = 12;
    context.fillStyle = "#e7fdff";
    context.fillRect(-10, -2.5, 20, 5);
    context.fillStyle = "#43d8f3";
    context.fillRect(-10, -1, 20, 2);
    context.restore();
  }

  if (!playerSprite.complete || playerSprite.naturalWidth === 0) return;

  const bob = player.moving ? Math.sin(elapsed * 22) * 2 : Math.sin(elapsed * 3) * 0.6;
  context.save();
  context.translate(player.x, player.y + bob);
  context.rotate(player.angle);

  if (player.dashTimer > 0) {
    context.globalAlpha = 0.75;
    context.shadowColor = "#45dff6";
    context.shadowBlur = 18;
    context.strokeStyle = "#71edff";
    context.lineWidth = 8;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-25, 0);
    context.lineTo(-56, 0);
    context.stroke();
  }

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
const gameKeys = new Set(movementKeys);
gameKeys.add("Space");
gameKeys.add("Shift");

function getInputKey(event) {
  if (event.code === "Space") return "Space";
  return event.key.length === 1 ? event.key.toLowerCase() : event.key;
}

window.addEventListener("keydown", function (event) {
  const key = getInputKey(event);
  if (!gameKeys.has(key)) return;
  event.preventDefault();
  if (keys.size === 0) {
    status.textContent = key === "Space" ? "Laser systems active." :
      key === "Shift" ? "Dash systems active." : "Movement systems active.";
  }
  keys.add(key);
  if (key === "Shift" && !event.repeat) startDash();
});

window.addEventListener("keyup", function (event) {
  const key = getInputKey(event);
  keys.delete(key);
  if (keys.size === 0 && enemy.health > 0) {
    status.textContent = "Arena ready — WASD to move, SPACE to fire.";
  }
});

window.addEventListener("blur", function () {
  keys.clear();
  if (enemy.health > 0) {
    status.textContent = "Arena ready — WASD to move, SPACE to fire.";
  }
});

window.addEventListener("resize", resizeCanvas);
new ResizeObserver(resizeCanvas).observe(arenaFrame);

healthText.textContent = player.health + " / 100";
healthFill.style.width = player.health + "%";
healthBar.setAttribute("aria-valuenow", String(player.health));
updateEnemyHealth();
resizeCanvas();
window.requestAnimationFrame(frame);
