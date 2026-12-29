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
const enemyHealthRows = {
  scout: {
    text: document.getElementById("scout-health-value"),
    fill: document.getElementById("scout-health-fill"),
    bar: document.getElementById("scout-health-bar")
  },
  tank: {
    text: document.getElementById("tank-health-value"),
    fill: document.getElementById("tank-health-fill"),
    bar: document.getElementById("tank-health-bar")
  },
  blaster: {
    text: document.getElementById("blaster-health-value"),
    fill: document.getElementById("blaster-health-fill"),
    bar: document.getElementById("blaster-health-bar")
  }
};
const dashStatus = document.getElementById("dash-status");
const dashFill = document.getElementById("dash-fill");
const dashBar = document.getElementById("dash-bar");
const shieldStatus = document.getElementById("shield-status");
const shieldFill = document.getElementById("shield-fill");
const shieldBar = document.getElementById("shield-bar");
const shockwaveStatus = document.getElementById("shockwave-status");
const shockwaveFill = document.getElementById("shockwave-fill");
const shockwaveBar = document.getElementById("shockwave-bar");

if (!context) {
  throw new Error("Robot Brawl needs a browser with Canvas 2D support.");
}

const playerSprite = new Image();
playerSprite.src = "assets/player-robot.svg";
playerSprite.addEventListener("error", function () {
  status.textContent = "Unable to load the player robot sprite.";
});

function loadEnemySprite(type) {
  const sprite = new Image();
  sprite.src = "assets/" + type + "-bot.svg";
  sprite.addEventListener("error", function () {
    status.textContent = "Unable to load the " + type + " bot sprite.";
  });
  return sprite;
}

const keys = new Set();
const projectiles = [];
const enemyProjectiles = [];
const shockwaves = [];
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
  dashCooldown: 0,
  shieldTimer: 0,
  shieldCooldown: 0,
  shockwaveCooldown: 0
};
const enemies = [
  {
    type: "scout",
    name: "Scout",
    x: 620,
    y: 170,
    radius: 22,
    health: 65,
    maxHealth: 65,
    speed: 120,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 22 + 8,
    attackDamage: 7,
    attackInterval: 0.85,
    attackCooldown: 0.5,
    sprite: loadEnemySprite("scout")
  },
  {
    type: "tank",
    name: "Tank",
    x: 700,
    y: 300,
    radius: 34,
    health: 180,
    maxHealth: 180,
    speed: 35,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 34 + 10,
    attackDamage: 20,
    attackInterval: 1.7,
    attackCooldown: 1.1,
    sprite: loadEnemySprite("tank")
  },
  {
    type: "blaster",
    name: "Blaster",
    x: 620,
    y: 430,
    radius: 27,
    health: 110,
    maxHealth: 110,
    speed: 75,
    behavior: "ranged",
    attackRange: 560,
    preferredMinRange: 230,
    preferredMaxRange: 350,
    attackDamage: 10,
    attackInterval: 1.8,
    attackCooldown: 1.3,
    strafeDirection: 1,
    strafeTimer: 1.7,
    sprite: loadEnemySprite("blaster")
  }
];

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
const SHIELD_DURATION = 3;
const SHIELD_COOLDOWN = 6;
const SHOCKWAVE_DAMAGE = 40;
const SHOCKWAVE_RANGE = 190;
const SHOCKWAVE_DURATION = 0.65;
const SHOCKWAVE_COOLDOWN = 5;
const ENEMY_PROJECTILE_SPEED = 300;
const ENEMY_PROJECTILE_LIFETIME = 3;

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

function toggleShield() {
  if (player.shieldTimer > 0) {
    player.shieldTimer = 0;
    player.shieldCooldown = SHIELD_COOLDOWN;
    status.textContent = "Shield deactivated — recharging.";
    return;
  }
  if (player.shieldCooldown > 0) {
    status.textContent = "Shield recharging.";
    return;
  }

  player.shieldTimer = SHIELD_DURATION;
  status.textContent = "Energy shield online.";
}

function triggerShockwave() {
  if (player.shockwaveCooldown > 0) {
    status.textContent = "Shockwave recharging.";
    return;
  }

  shockwaves.push({
    x: player.x,
    y: player.y,
    elapsed: 0
  });
  player.shockwaveCooldown = SHOCKWAVE_COOLDOWN;

  let hits = 0;
  for (const enemy of enemies) {
    const distanceToEnemy = Math.hypot(
      enemy.x - player.x,
      enemy.y - player.y
    );
    if (
      enemy.health > 0 &&
      distanceToEnemy <= SHOCKWAVE_RANGE + enemy.radius
    ) {
      enemy.health = Math.max(0, enemy.health - SHOCKWAVE_DAMAGE);
      updateEnemyHealth(enemy);
      hits += 1;
    }
  }
  const activeEnemies = enemies.filter(function (enemy) {
    return enemy.health > 0;
  }).length;
  status.textContent = hits > 0
    ? "Shockwave hit " + hits + (hits === 1 ? " enemy." : " enemies.") +
      (activeEnemies === 0 ? " All enemies disabled." : "")
    : activeEnemies > 0
      ? "Shockwave missed — enemies out of range."
      : "Shockwave deployed — no active targets.";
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
  updateShieldTimers(delta);
  player.shockwaveCooldown = Math.max(0, player.shockwaveCooldown - delta);
  updateShockwaveHud();

  updateEnemies(delta);
  resolveEnemySeparation();
  resolveEnemyCollisions();
  updateEnemyAttacks();

  if (keys.has("Space") && elapsed - lastLaserShot >= LASER_COOLDOWN) {
    fireLaser();
  }

  updateProjectiles(delta);
  updateEnemyProjectiles(delta);
  updateShockwaves(delta);
}

function updateEnemies(delta) {
  for (const enemy of enemies) {
    if (enemy.health <= 0) continue;

    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - delta);
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.max(Math.hypot(dx, dy), 1);
    let directionX = 0;
    let directionY = 0;

    if (enemy.behavior === "melee") {
      if (distance > enemy.meleeRange) {
        directionX = dx / distance;
        directionY = dy / distance;
      }
    } else {
      enemy.strafeTimer -= delta;
      if (enemy.strafeTimer <= 0) {
        enemy.strafeDirection *= -1;
        enemy.strafeTimer = 2.2;
      }

      if (distance > enemy.preferredMaxRange) {
        directionX = dx / distance;
        directionY = dy / distance;
      } else if (distance < enemy.preferredMinRange) {
        directionX = -dx / distance;
        directionY = -dy / distance;
      } else {
        directionX = (-dy / distance) * enemy.strafeDirection;
        directionY = (dx / distance) * enemy.strafeDirection;
      }
    }

    moveEnemy(enemy, directionX, directionY, delta);
  }
}

function moveEnemy(enemy, directionX, directionY, delta) {
  const magnitude = Math.hypot(directionX, directionY);
  if (magnitude === 0) return;

  enemy.x += (directionX / magnitude) * enemy.speed * delta;
  enemy.y += (directionY / magnitude) * enemy.speed * delta;
  enemy.x = clamp(
    enemy.x,
    WALLS.left + enemy.radius,
    WALLS.right - enemy.radius
  );
  enemy.y = clamp(
    enemy.y,
    WALLS.top + enemy.radius,
    WALLS.bottom - enemy.radius
  );
}

function resolveEnemyCollisions() {
  for (const enemy of enemies) {
    if (enemy.health <= 0) continue;

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const minimumDistance = PLAYER_RADIUS + enemy.radius;
    const distance = Math.hypot(dx, dy);
    if (distance >= minimumDistance) continue;

    const directionX = distance === 0 ? -player.facingX : dx / distance;
    const directionY = distance === 0 ? -player.facingY : dy / distance;
    player.x = clamp(
      enemy.x + directionX * minimumDistance,
      WALLS.left + PLAYER_RADIUS,
      WALLS.right - PLAYER_RADIUS
    );
    player.y = clamp(
      enemy.y + directionY * minimumDistance,
      WALLS.top + PLAYER_RADIUS,
      WALLS.bottom - PLAYER_RADIUS
    );
  }
}

function resolveEnemySeparation() {
  for (let firstIndex = 0; firstIndex < enemies.length; firstIndex += 1) {
    const first = enemies[firstIndex];
    if (first.health <= 0) continue;
    for (let secondIndex = firstIndex + 1; secondIndex < enemies.length; secondIndex += 1) {
      const second = enemies[secondIndex];
      if (second.health <= 0) continue;

      const dx = second.x - first.x;
      const dy = second.y - first.y;
      const distance = Math.hypot(dx, dy);
      const minimumDistance = first.radius + second.radius;
      if (distance >= minimumDistance) continue;

      const directionX = distance === 0 ? 1 : dx / distance;
      const directionY = distance === 0 ? 0 : dy / distance;
      const overlap = (minimumDistance - distance) / 2;
      first.x = clamp(
        first.x - directionX * overlap,
        WALLS.left + first.radius,
        WALLS.right - first.radius
      );
      first.y = clamp(
        first.y - directionY * overlap,
        WALLS.top + first.radius,
        WALLS.bottom - first.radius
      );
      second.x = clamp(
        second.x + directionX * overlap,
        WALLS.left + second.radius,
        WALLS.right - second.radius
      );
      second.y = clamp(
        second.y + directionY * overlap,
        WALLS.top + second.radius,
        WALLS.bottom - second.radius
      );
    }
  }
}

function updateEnemyAttacks() {
  for (const enemy of enemies) {
    if (enemy.health <= 0 || enemy.attackCooldown > 0) continue;

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (enemy.behavior === "melee" && distance <= enemy.meleeRange) {
      applyPlayerDamage(enemy.attackDamage);
      enemy.attackCooldown = enemy.attackInterval;
      continue;
    }
    if (
      enemy.behavior === "ranged" &&
      distance <= enemy.attackRange
    ) {
      fireEnemyProjectile(enemy);
      enemy.attackCooldown = enemy.attackInterval;
    }
  }
}

function fireEnemyProjectile(enemy) {
  const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const directionX = Math.cos(angle);
  const directionY = Math.sin(angle);
  const startDistance = enemy.radius + 6;
  enemyProjectiles.push({
    x: enemy.x + directionX * startDistance,
    y: enemy.y + directionY * startDistance,
    velocityX: directionX * ENEMY_PROJECTILE_SPEED,
    velocityY: directionY * ENEMY_PROJECTILE_SPEED,
    damage: enemy.attackDamage,
    radius: 7,
    lifetime: ENEMY_PROJECTILE_LIFETIME
  });
}

function applyPlayerDamage(amount) {
  if (player.health <= 0) return;
  if (player.shieldTimer > 0) {
    status.textContent = "Energy shield blocked incoming damage.";
    return;
  }

  player.health = Math.max(0, player.health - amount);
  updatePlayerHealth();
  status.textContent = player.health === 0
    ? "Player unit disabled."
    : "Player hit — " + player.health + " hull remaining.";
}

function updatePlayerHealth() {
  healthText.textContent = player.health + " / 100";
  healthFill.style.width = player.health + "%";
  healthBar.setAttribute("aria-valuenow", String(player.health));
}

function updateShieldTimers(delta) {
  if (player.shieldTimer > 0) {
    player.shieldTimer = Math.max(0, player.shieldTimer - delta);
    if (player.shieldTimer === 0) {
      player.shieldCooldown = SHIELD_COOLDOWN;
      status.textContent = "Energy shield expired — recharging.";
    }
  } else if (player.shieldCooldown > 0) {
    player.shieldCooldown = Math.max(0, player.shieldCooldown - delta);
  }
  updateShieldHud();
}

function updateShieldHud() {
  let progress;
  if (player.shieldTimer > 0) {
    progress = player.shieldTimer / SHIELD_DURATION;
    shieldStatus.textContent = "ACTIVE " + player.shieldTimer.toFixed(1) + "S";
  } else if (player.shieldCooldown > 0) {
    progress = 1 - player.shieldCooldown / SHIELD_COOLDOWN;
    shieldStatus.textContent = "RECHARGING " + player.shieldCooldown.toFixed(1) + "S";
  } else {
    progress = 1;
    shieldStatus.textContent = "Q READY";
  }
  shieldFill.style.width = clamp(progress * 100, 0, 100) + "%";
  shieldBar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
}

function updateShockwaveHud() {
  const progress = 1 - player.shockwaveCooldown / SHOCKWAVE_COOLDOWN;
  shockwaveFill.style.width = clamp(progress * 100, 0, 100) + "%";
  shockwaveBar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  shockwaveStatus.textContent = player.shockwaveCooldown === 0
    ? "E READY"
    : "RECHARGING " + player.shockwaveCooldown.toFixed(1) + "S";
}

function updateShockwaves(delta) {
  for (let index = shockwaves.length - 1; index >= 0; index -= 1) {
    shockwaves[index].elapsed += delta;
    if (shockwaves[index].elapsed >= SHOCKWAVE_DURATION) {
      shockwaves.splice(index, 1);
    }
  }
}

function fireLaser() {
  if (!enemies.some(function (enemy) { return enemy.health > 0; })) return;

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

    const hitEnemy = enemies.find(function (enemy) {
      return enemy.health > 0 &&
        Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y) <=
          enemy.radius + 5;
    });
    if (hitEnemy) {
      hitEnemy.health = Math.max(0, hitEnemy.health - LASER_DAMAGE);
      updateEnemyHealth(hitEnemy);
      projectiles.splice(index, 1);
      status.textContent = hitEnemy.health === 0
        ? hitEnemy.name + " disabled."
        : hitEnemy.name + " hit — " + hitEnemy.health + " hull remaining.";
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

function updateEnemyProjectiles(delta) {
  for (let index = enemyProjectiles.length - 1; index >= 0; index -= 1) {
    const projectile = enemyProjectiles[index];
    projectile.x += projectile.velocityX * delta;
    projectile.y += projectile.velocityY * delta;
    projectile.lifetime -= delta;

    if (
      Math.hypot(projectile.x - player.x, projectile.y - player.y) <=
      PLAYER_RADIUS + projectile.radius
    ) {
      applyPlayerDamage(projectile.damage);
      enemyProjectiles.splice(index, 1);
      continue;
    }

    if (
      projectile.lifetime <= 0 ||
      projectile.x < WALLS.left ||
      projectile.x > WALLS.right ||
      projectile.y < WALLS.top ||
      projectile.y > WALLS.bottom
    ) {
      enemyProjectiles.splice(index, 1);
    }
  }
}

function updateEnemyHealth(enemy) {
  const row = enemyHealthRows[enemy.type];
  row.text.textContent = enemy.health + " / " + enemy.maxHealth;
  row.fill.style.width = (enemy.health / enemy.maxHealth) * 100 + "%";
  row.bar.setAttribute("aria-valuenow", String(enemy.health));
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
  for (const enemy of enemies) {
    if (!enemy.sprite.complete || enemy.sprite.naturalWidth === 0) continue;

    const size = enemy.radius * 2.4;
    context.save();
    context.translate(enemy.x, enemy.y);
    context.rotate(Math.atan2(player.y - enemy.y, player.x - enemy.x));
    context.globalAlpha = enemy.health > 0 ? 1 : 0.35;
    context.drawImage(enemy.sprite, -size / 2, -size / 2, size, size);
    context.restore();

    if (enemy.health <= 0) {
      context.fillStyle = "#ffb27b";
      context.font = "700 12px Segoe UI, sans-serif";
      context.textAlign = "center";
      context.fillText("DISABLED", enemy.x, enemy.y + enemy.radius + 20);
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

  for (const projectile of enemyProjectiles) {
    context.save();
    context.translate(projectile.x, projectile.y);
    context.rotate(Math.atan2(projectile.velocityY, projectile.velocityX));
    context.shadowColor = "#ff886e";
    context.shadowBlur = 12;
    context.fillStyle = "#fff0d6";
    context.fillRect(-9, -3, 18, 6);
    context.fillStyle = "#ff986e";
    context.fillRect(-9, -1, 18, 2);
    context.restore();
  }

  for (const shockwave of shockwaves) {
    const progress = shockwave.elapsed / SHOCKWAVE_DURATION;
    const radius = SHOCKWAVE_RANGE * progress;
    context.save();
    context.globalAlpha = (1 - progress) * 0.85;
    context.strokeStyle = "#a6faff";
    context.lineWidth = 3 + (1 - progress) * 5;
    context.shadowColor = "#4ce4fb";
    context.shadowBlur = 20;
    context.beginPath();
    context.arc(shockwave.x, shockwave.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha *= 0.55;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(shockwave.x, shockwave.y, radius * 0.76, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  if (!playerSprite.complete || playerSprite.naturalWidth === 0) return;

  const bob = player.moving ? Math.sin(elapsed * 22) * 2 : Math.sin(elapsed * 3) * 0.6;
  context.save();
  context.translate(player.x, player.y + bob);
  context.rotate(player.angle);

  if (player.shieldTimer > 0) {
    const shieldPulse = 0.2 + (Math.sin(elapsed * 8) + 1) * 0.06;
    context.globalAlpha = 0.8;
    context.fillStyle = "rgba(77, 225, 255, " + shieldPulse + ")";
    context.strokeStyle = "#8ff3ff";
    context.lineWidth = 2;
    context.shadowColor = "#48dff5";
    context.shadowBlur = 18;
    context.beginPath();
    context.arc(0, 0, 43, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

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
gameKeys.add("q");
gameKeys.add("e");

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
  if (key === "q" && !event.repeat) toggleShield();
  if (key === "e" && !event.repeat) triggerShockwave();
});

window.addEventListener("keyup", function (event) {
  const key = getInputKey(event);
  keys.delete(key);
  if (
    keys.size === 0 &&
    enemies.some(function (enemy) { return enemy.health > 0; }) &&
    player.health > 0
  ) {
    status.textContent = player.shieldTimer > 0
      ? "Energy shield active."
      : "Arena ready — WASD to move, SPACE to fire.";
  }
});

window.addEventListener("blur", function () {
  keys.clear();
  if (
    enemies.some(function (enemy) { return enemy.health > 0; }) &&
    player.health > 0
  ) {
    status.textContent = player.shieldTimer > 0
      ? "Energy shield active."
      : "Arena ready — WASD to move, SPACE to fire.";
  }
});

window.addEventListener("resize", resizeCanvas);
new ResizeObserver(resizeCanvas).observe(arenaFrame);

updatePlayerHealth();
for (const enemy of enemies) {
  updateEnemyHealth(enemy);
}
updateShieldHud();
updateShockwaveHud();
resizeCanvas();
window.requestAnimationFrame(frame);
