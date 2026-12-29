"use strict";

const WIDTH = 960;
const HEIGHT = 600;
const SPEED = 220;
const PLAYER_RADIUS = 26;
const WALLS = { left: 58, right: 902, top: 67, bottom: 533 };
const challengeMode =
  new URLSearchParams(window.location.search).get("mode") === "challenge";

document.body.dataset.mode = challengeMode ? "challenge" : "training";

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
  },
  titan: {
    text: document.getElementById("titan-health-value"),
    fill: document.getElementById("titan-health-fill"),
    bar: document.getElementById("titan-health-bar")
  },
  striker: {
    text: document.getElementById("striker-health-value"),
    fill: document.getElementById("striker-health-fill"),
    bar: document.getElementById("striker-health-bar")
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
const laserStatus = document.getElementById("laser-status");
const laserFill = document.getElementById("laser-fill");
const laserBar = document.getElementById("laser-bar");
const timerValue = document.getElementById("timer-value");
const trainingObjective = document.getElementById("training-objective");
const scoreValue = document.getElementById("score-value");
const remainingEnemiesValue = document.getElementById("remaining-enemies");
const endgameOverlay = document.getElementById("endgame-overlay");
const endgameLevel = document.getElementById("endgame-level");
const endgameTitle = document.getElementById("endgame-title");
const endgameMessage = document.getElementById("endgame-message");
const endgameScore = document.getElementById("endgame-score");
const restartButton = document.getElementById("restart-button");
const arenaSubtitle = document.getElementById("arena-subtitle");
const arenaTitle = document.getElementById("arena-title");
const trainingTitle = document.getElementById("training-title");
const trainingDescription = document.getElementById("training-description");
const briefingEyebrow = document.querySelector(".training-briefing .eyebrow");
const trainingModeLink = document.getElementById("training-mode-link");
const challengeModeLink = document.getElementById("challenge-mode-link");
const enemyDeploymentStates = {
  scout: document.getElementById("scout-deployment-state"),
  tank: document.getElementById("tank-deployment-state"),
  blaster: document.getElementById("blaster-deployment-state"),
  titan: document.getElementById("titan-deployment-state"),
  striker: document.getElementById("striker-deployment-state")
};
const trainingTasks = {
  move: document.querySelector('[data-training-task="move"]'),
  laser: document.querySelector('[data-training-task="laser"]'),
  dash: document.querySelector('[data-training-task="dash"]'),
  shield: document.querySelector('[data-training-task="shield"]'),
  shockwave: document.querySelector('[data-training-task="shockwave"]')
};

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
const combatEffects = [];
const scoredEnemies = new Set();
let audioContext = null;
let shockwaveScreenShake = 0;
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
    spawned: true,
    spawnAt: 0,
    speed: 65,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 22 + 8,
    attackDamage: 4,
    attackInterval: 1.75,
    attackCooldown: 2.5,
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
    spawned: false,
    spawnAt: 20,
    speed: 20,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 34 + 10,
    attackDamage: 8,
    attackInterval: 2.8,
    attackCooldown: 4.5,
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
    spawned: false,
    spawnAt: 40,
    speed: 40,
    behavior: "ranged",
    attackRange: 560,
    preferredMinRange: 230,
    preferredMaxRange: 350,
    attackDamage: 5,
    attackInterval: 2.6,
    attackCooldown: 3.5,
    strafeDirection: 1,
    strafeTimer: 1.7,
    sprite: loadEnemySprite("blaster")
  }
];

if (challengeMode) {
  const challengeStats = {
    scout: {
      speed: 105,
      attackDamage: 7,
      attackInterval: 1.15,
      attackCooldown: 1.2,
      spawnAt: 0
    },
    tank: {
      speed: 38,
      attackDamage: 16,
      attackInterval: 1.5,
      attackCooldown: 2.1,
      spawnAt: 10
    },
    blaster: {
      speed: 68,
      attackDamage: 9,
      attackInterval: 1.35,
      attackCooldown: 2.1,
      spawnAt: 20
    }
  };
  for (const enemy of enemies) {
    const stats = challengeStats[enemy.type];
    enemy.speed = stats.speed;
    enemy.attackDamage = stats.attackDamage;
    enemy.attackInterval = stats.attackInterval;
    enemy.attackCooldown = stats.attackCooldown;
    enemy.spawnAt = stats.spawnAt;
    enemy.spawned = enemy.type === "scout";
  }
  enemies.push({
    type: "titan",
    name: "Titan",
    x: 790,
    y: 380,
    radius: 38,
    health: 230,
    maxHealth: 230,
    spawned: false,
    spawnAt: 30,
    speed: 46,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 38 + 8,
    attackDamage: 16,
    attackInterval: 1.5,
    attackCooldown: 2.5,
    sprite: loadEnemySprite("titan")
  });
  enemies.push({
    type: "striker",
    name: "Striker",
    x: 760,
    y: 145,
    radius: 24,
    health: 95,
    maxHealth: 95,
    spawned: false,
    spawnAt: 40,
    speed: 125,
    behavior: "melee",
    meleeRange: PLAYER_RADIUS + 24 + 8,
    attackDamage: 12,
    attackInterval: 1.05,
    attackCooldown: 1.5,
    sprite: loadEnemySprite("striker")
  });
  arenaSubtitle.textContent = "Hazard sector · elevated threat";
  arenaTitle.textContent = "LEVEL 2 · CHALLENGE";
  trainingTitle.textContent = "CHALLENGE TACTICS";
  briefingEyebrow.textContent = "Combat briefing";
  trainingDescription.textContent =
    "Five enemy robots deploy every 10 seconds. Moving walls and live floor grids leave little time to adapt.";
}

const activeModeLink = challengeMode ? challengeModeLink : trainingModeLink;
activeModeLink.setAttribute("aria-current", "page");

const hazards = challengeMode
  ? [
      {
        x: 430,
        y: 205,
        radius: 56,
        phaseOffset: 0,
        period: 8,
        activeDuration: 3.2,
        damage: 8,
        cooldown: 0
      },
      {
        x: 535,
        y: 405,
        radius: 52,
        phaseOffset: 4,
        period: 8,
        activeDuration: 3.2,
        damage: 8,
        cooldown: 0
      }
    ]
  : [];
const movingObstacles = challengeMode
  ? [
      {
        x: 425,
        y: 252.5,
        width: 160,
        height: 22,
        fromX: 340,
        fromY: 165,
        toX: 510,
        toY: 340,
        period: 12,
        phaseOffset: 0,
        label: "SLIDING WALL"
      },
      {
        x: 390,
        y: 385,
        width: 120,
        height: 24,
        fromX: 310,
        fromY: 385,
        toX: 470,
        toY: 385,
        period: 8,
        phaseOffset: 1.5,
        label: "SHIFTING BARRIER"
      }
    ]
  : [];
const electricZones = challengeMode
  ? [
      {
        x: 285,
        y: 110,
        width: 130,
        height: 90,
        period: 7,
        activeDuration: 2.8,
        phaseOffset: 0,
        damage: 10,
        playerCooldown: 0,
        enemyCooldowns: {}
      },
      {
        x: 655,
        y: 405,
        width: 155,
        height: 80,
        period: 7,
        activeDuration: 2.8,
        phaseOffset: 3.5,
        damage: 10,
        playerCooldown: 0,
        enemyCooldowns: {}
      }
    ]
  : [];

let lastFrame = 0;
let elapsed = 0;
let lastLaserShot = -Infinity;
let timeRemaining = challengeMode ? 90 : 120;
let currentScore = 0;
let gameState = "running";

const SCORE_PER_ENEMY = 100;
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
const ENEMY_PROJECTILE_SPEED = 240;
const ENEMY_PROJECTILE_LIFETIME = 3;
const SHOCKWAVE_SCREEN_SHAKE_DURATION = 0.18;
const SHOCKWAVE_SCREEN_SHAKE_STRENGTH = 4;

const COMBAT_SOUNDS = {
  laser: {
    start: 920, end: 260, duration: 0.12, volume: 0.045, type: "sawtooth"
  },
  dash: {
    start: 180, end: 620, duration: 0.16, volume: 0.04, type: "triangle"
  },
  impact: {
    start: 260, end: 90, duration: 0.1, volume: 0.045, type: "triangle"
  },
  explosion: {
    start: 150, end: 38, duration: 0.32, volume: 0.08, type: "sawtooth"
  },
  shield: {
    start: 420, end: 880, duration: 0.2, volume: 0.05, type: "sine"
  },
  shieldBlock: {
    start: 760, end: 280, duration: 0.13, volume: 0.045, type: "sine"
  },
  shockwave: {
    start: 110, end: 40, duration: 0.32, volume: 0.09, type: "sine"
  },
  enemyShot: {
    start: 340, end: 170, duration: 0.14, volume: 0.03, type: "square"
  }
};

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

function unlockAudio() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  if (!audioContext) audioContext = new AudioContextConstructor();
  if (audioContext.state === "suspended") audioContext.resume();
}

function playCombatSound(name) {
  if (!audioContext) return;
  const sound = COMBAT_SOUNDS[name];
  if (!sound) return;

  const startTime = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  oscillator.type = sound.type;
  oscillator.frequency.setValueAtTime(sound.start, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    sound.end,
    startTime + sound.duration
  );
  volume.gain.setValueAtTime(0.0001, startTime);
  volume.gain.exponentialRampToValueAtTime(sound.volume, startTime + 0.01);
  volume.gain.exponentialRampToValueAtTime(
    0.0001,
    startTime + sound.duration
  );
  oscillator.connect(volume);
  volume.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + sound.duration + 0.01);
}

function addCombatEffect(type, x, y, angle) {
  const duration = type === "explosion"
    ? 0.55
    : type === "shield"
      ? 0.4
      : type === "muzzle"
        ? 0.12
        : 0.18;
  combatEffects.push({
    type: type,
    x: x,
    y: y,
    angle: angle || 0,
    elapsed: 0,
    duration: duration
  });
}

function updateCombatEffects(delta) {
  for (let index = combatEffects.length - 1; index >= 0; index -= 1) {
    combatEffects[index].elapsed += delta;
    if (combatEffects[index].elapsed >= combatEffects[index].duration) {
      combatEffects.splice(index, 1);
    }
  }
}

function completeTrainingTask(taskName) {
  const task = trainingTasks[taskName];
  if (task.classList.contains("complete")) return;
  task.classList.add("complete");
  task.querySelector(".training-task-state").textContent = "DONE";
}

function updateTrainingObjective() {
  const disabledCount = enemies.filter(function (enemy) {
    return enemy.spawned && enemy.health <= 0;
  }).length;
  const objectiveComplete = enemies.every(function (enemy) {
    return enemy.spawned && enemy.health <= 0;
  });
  trainingObjective.textContent = objectiveComplete
    ? (challengeMode ? "LEVEL 2 COMPLETE · " : "LEVEL COMPLETE · ") +
      disabledCount + " / " + enemies.length +
      (challengeMode ? " ENEMIES" : " ROBOTS")
    : "MISSION: " + (challengeMode ? "DEFEAT ALL " : "DISABLE ALL ") +
      enemies.length + (challengeMode ? " ENEMIES · " : " ROBOTS · ") +
      disabledCount + " / " + enemies.length;
  trainingObjective.classList.toggle("complete", objectiveComplete);
  if (objectiveComplete && gameState === "running") {
    finishLevel(
      "complete",
      challengeMode
        ? "Level 2 complete — all five enemies defeated."
        : "Level complete — all " + enemies.length + " robots defeated."
    );
  }
}

function updateMissionCounters() {
  scoreValue.textContent = String(currentScore).padStart(6, "0");
  remainingEnemiesValue.textContent = String(
    enemies.filter(function (enemy) {
      return enemy.health > 0;
    }).length
  );
}

function finishLevel(result, message) {
  if (gameState !== "running") return;
  gameState = result;
  keys.clear();
  player.moving = false;
  player.dashTimer = 0;
  projectiles.length = 0;
  enemyProjectiles.length = 0;
  status.textContent = message;
  endgameLevel.textContent = challengeMode ? "LEVEL 2" : "LEVEL 1";
  endgameTitle.textContent = result === "complete" ? "VICTORY" : "GAME OVER";
  endgameTitle.classList.toggle("victory", result === "complete");
  endgameMessage.textContent = message;
  endgameScore.textContent = String(currentScore).padStart(6, "0");
  endgameOverlay.hidden = false;
  restartButton.focus();
}

function formatTime(seconds) {
  const wholeSeconds = Math.ceil(seconds);
  return Math.floor(wholeSeconds / 60) + ":" +
    String(wholeSeconds % 60).padStart(2, "0");
}

function updateTimerHud() {
  timerValue.textContent = formatTime(timeRemaining);
  timerValue.parentElement.classList.toggle("urgent", timeRemaining <= 30);
}

function updateLaserHud() {
  const cooldownRemaining = Math.max(
    0,
    LASER_COOLDOWN - (elapsed - lastLaserShot)
  );
  const progress = 1 - cooldownRemaining / LASER_COOLDOWN;
  laserFill.style.width = clamp(progress * 100, 0, 100) + "%";
  laserBar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  laserStatus.textContent = cooldownRemaining === 0
    ? "SPACE READY"
    : "RECHARGING " + cooldownRemaining.toFixed(1) + "S";
}

function updateDeploymentHud() {
  for (const enemy of enemies) {
    const deploymentState = enemyDeploymentStates[enemy.type];
    deploymentState.textContent = !enemy.spawned
      ? "INBOUND " + formatTime(enemy.spawnAt - elapsed)
      : enemy.health > 0
        ? "ACTIVE"
        : "DISABLED";
  }
}

function deployScheduledEnemies() {
  for (const enemy of enemies) {
    if (enemy.spawned || elapsed < enemy.spawnAt) continue;
    enemy.spawned = true;
    updateEnemyHealth(enemy);
    status.textContent = enemy.name + " robot deployed.";
  }
  updateDeploymentHud();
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
  if (gameState !== "running") return;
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
  completeTrainingTask("dash");
  playCombatSound("dash");
  status.textContent = "Dash engaged.";
}

function toggleShield() {
  if (gameState !== "running") return;
  if (player.shieldTimer > 0) {
    player.shieldTimer = 0;
    player.shieldCooldown = SHIELD_COOLDOWN;
    addCombatEffect("shield", player.x, player.y);
    playCombatSound("shield");
    status.textContent = "Shield deactivated — recharging.";
    return;
  }
  if (player.shieldCooldown > 0) {
    status.textContent = "Shield recharging.";
    return;
  }

  player.shieldTimer = SHIELD_DURATION;
  addCombatEffect("shield", player.x, player.y);
  playCombatSound("shield");
  completeTrainingTask("shield");
  status.textContent = "Energy shield online.";
}

function triggerShockwave() {
  if (gameState !== "running") return;
  if (player.shockwaveCooldown > 0) {
    status.textContent = "Shockwave recharging.";
    return;
  }

  shockwaves.push({
    x: player.x,
    y: player.y,
    elapsed: 0
  });
  shockwaveScreenShake = SHOCKWAVE_SCREEN_SHAKE_DURATION;
  player.shockwaveCooldown = SHOCKWAVE_COOLDOWN;
  playCombatSound("shockwave");
  completeTrainingTask("shockwave");

  let hits = 0;
  for (const enemy of enemies) {
    const distanceToEnemy = Math.hypot(
      enemy.x - player.x,
      enemy.y - player.y
    );
    if (
      enemy.spawned &&
      enemy.health > 0 &&
      distanceToEnemy <= SHOCKWAVE_RANGE + enemy.radius
    ) {
      enemy.health = Math.max(0, enemy.health - SHOCKWAVE_DAMAGE);
      updateEnemyHealth(enemy);
      hits += 1;
    }
  }
  const activeEnemies = enemies.filter(function (enemy) {
    return enemy.spawned && enemy.health > 0;
  }).length;
  status.textContent = gameState === "complete"
    ? "Level complete — all " + enemies.length + " enemies defeated."
    : hits > 0
      ? "Shockwave hit " + hits + (hits === 1 ? " enemy." : " enemies.")
      : activeEnemies > 0
        ? "Shockwave missed — enemies out of range."
        : "Shockwave deployed — no active targets.";
}

function update(delta) {
  shockwaveScreenShake = Math.max(0, shockwaveScreenShake - delta);
  updateCombatEffects(delta);
  if (gameState !== "running") {
    updateShockwaves(delta);
    return;
  }
  timeRemaining = Math.max(0, timeRemaining - delta);
  updateTimerHud();
  updateLaserHud();
  if (timeRemaining === 0) {
    finishLevel(
      "failed",
      challengeMode
        ? "Level 2 failed — time expired."
        : "Time expired — training level failed."
    );
    return;
  }
  deployScheduledEnemies();
  updateMovingObstacles();

  const activeKey = getActiveMovementKey();
  const direction = getMovementVector(activeKey);
  if (activeKey !== undefined) completeTrainingTask("move");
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
  if (movingObstacles.length > 0) {
    for (let pass = 0; pass < 2; pass += 1) {
      resolveMovingObstacleCollisions();
      resolveRobotCollisions();
    }
  } else {
    resolveRobotCollisions();
  }
  updateElectricZones(delta);
  if (gameState !== "running") return;
  updateEnvironmentalHazards(delta);
  if (gameState !== "running") return;
  updateEnemyAttacks();
  if (gameState !== "running") return;

  if (keys.has("Space")) {
    fireLaser();
  }

  updateProjectiles(delta);
  if (gameState !== "running") return;
  updateEnemyProjectiles(delta);
  updateShockwaves(delta);
}

function updateEnemies(delta) {
  for (const enemy of enemies) {
    if (!enemy.spawned || enemy.health <= 0) continue;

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

function isHazardActive(hazard) {
  return (elapsed + hazard.phaseOffset) % hazard.period < hazard.activeDuration;
}

function updateEnvironmentalHazards(delta) {
  for (const hazard of hazards) {
    hazard.cooldown = Math.max(0, hazard.cooldown - delta);
    if (
      isHazardActive(hazard) &&
      hazard.cooldown === 0 &&
      Math.hypot(player.x - hazard.x, player.y - hazard.y) <=
        hazard.radius + PLAYER_RADIUS
    ) {
      applyPlayerDamage(hazard.damage);
      hazard.cooldown = 1.2;
      if (gameState !== "running") return;
    }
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

function resolveRobotCollisions() {
  const activeEnemies = enemies.filter(function (enemy) {
    return enemy.spawned && enemy.health > 0;
  });

  for (let pass = 0; pass < 48; pass += 1) {
    let hadCollision = false;
    for (const enemy of activeEnemies) {
      hadCollision = separateRobots(
        player,
        PLAYER_RADIUS,
        enemy,
        enemy.radius
      ) || hadCollision;
    }

    for (let firstIndex = 0; firstIndex < activeEnemies.length; firstIndex += 1) {
      for (
        let secondIndex = firstIndex + 1;
        secondIndex < activeEnemies.length;
        secondIndex += 1
      ) {
        const first = activeEnemies[firstIndex];
        const second = activeEnemies[secondIndex];
        hadCollision = separateRobots(
          first,
          first.radius,
          second,
          second.radius
        ) || hadCollision;
      }
    }
    if (!hadCollision) break;
  }
}

function separateRobots(first, firstRadius, second, secondRadius) {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distance = Math.hypot(dx, dy);
  const overlap = firstRadius + secondRadius + 0.01 - distance;
  if (overlap <= 0) return false;

  const directionX = distance === 0 ? 1 : dx / distance;
  const directionY = distance === 0 ? 0 : dy / distance;
  const firstDisplacement = moveRobot(
    first,
    firstRadius,
    -directionX,
    -directionY,
    overlap / 2
  );
  const secondDisplacement = moveRobot(
    second,
    secondRadius,
    directionX,
    directionY,
    overlap / 2
  );
  let remainingOverlap = overlap - firstDisplacement - secondDisplacement;
  if (remainingOverlap > 0) {
    remainingOverlap -= moveRobot(
      first,
      firstRadius,
      -directionX,
      -directionY,
      remainingOverlap
    );
    if (remainingOverlap > 0) {
      moveRobot(
        second,
        secondRadius,
        directionX,
        directionY,
        remainingOverlap
      );
    }
  }
  return true;
}

function moveRobot(robot, radius, directionX, directionY, distance) {
  const startX = robot.x;
  const startY = robot.y;
  robot.x = clamp(
    robot.x + directionX * distance,
    WALLS.left + radius,
    WALLS.right - radius
  );
  robot.y = clamp(
    robot.y + directionY * distance,
    WALLS.top + radius,
    WALLS.bottom - radius
  );
  return (robot.x - startX) * directionX +
    (robot.y - startY) * directionY;
}

function updateMovingObstacles() {
  for (const obstacle of movingObstacles) {
    const progress = (
      Math.sin((elapsed / obstacle.period) * Math.PI * 2 + obstacle.phaseOffset) + 1
    ) / 2;
    obstacle.x = obstacle.fromX + (obstacle.toX - obstacle.fromX) * progress;
    obstacle.y = obstacle.fromY + (obstacle.toY - obstacle.fromY) * progress;
  }
}

function resolveMovingObstacleCollisions() {
  const activeEnemies = enemies.filter(function (enemy) {
    return enemy.spawned && enemy.health > 0;
  });
  const robots = [{ body: player, radius: PLAYER_RADIUS }];
  for (const enemy of activeEnemies) {
    robots.push({ body: enemy, radius: enemy.radius });
  }

  for (let pass = 0; pass < 6; pass += 1) {
    let hadCollision = false;
    for (const obstacle of movingObstacles) {
      for (const robot of robots) {
        hadCollision = resolveRobotObstacleCollision(
          robot.body,
          robot.radius,
          obstacle
        ) || hadCollision;
      }
    }
    if (!hadCollision) break;
  }
}

function resolveRobotObstacleCollision(robot, radius, obstacle) {
  const nearestX = clamp(robot.x, obstacle.x, obstacle.x + obstacle.width);
  const nearestY = clamp(robot.y, obstacle.y, obstacle.y + obstacle.height);
  const dx = robot.x - nearestX;
  const dy = robot.y - nearestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= radius) return false;

  if (distance > 0) {
    moveRobot(robot, radius, dx / distance, dy / distance, radius - distance + 0.01);
    return true;
  }

  const escapeDirections = [
    { distance: robot.x - obstacle.x, x: -1, y: 0 },
    { distance: obstacle.x + obstacle.width - robot.x, x: 1, y: 0 },
    { distance: robot.y - obstacle.y, x: 0, y: -1 },
    { distance: obstacle.y + obstacle.height - robot.y, x: 0, y: 1 }
  ];
  let escape = escapeDirections[0];
  for (const direction of escapeDirections) {
    if (direction.distance < escape.distance) escape = direction;
  }
  moveRobot(
    robot,
    radius,
    escape.x,
    escape.y,
    escape.distance + radius + 0.01
  );
  return true;
}

function overlapsRectangle(robot, radius, rectangle) {
  const nearestX = clamp(robot.x, rectangle.x, rectangle.x + rectangle.width);
  const nearestY = clamp(robot.y, rectangle.y, rectangle.y + rectangle.height);
  return Math.hypot(robot.x - nearestX, robot.y - nearestY) < radius;
}

function updateElectricZones(delta) {
  for (const zone of electricZones) {
    const active = isHazardActive(zone);
    zone.playerCooldown = Math.max(0, zone.playerCooldown - delta);
    if (
      active &&
      zone.playerCooldown === 0 &&
      overlapsRectangle(player, PLAYER_RADIUS, zone)
    ) {
      applyPlayerDamage(zone.damage);
      zone.playerCooldown = 1.2;
      if (gameState !== "running") return;
    }

    for (const enemy of enemies) {
      const enemyCooldown = Math.max(
        0,
        (zone.enemyCooldowns[enemy.type] || 0) - delta
      );
      zone.enemyCooldowns[enemy.type] = enemyCooldown;
      if (
        !active ||
        !enemy.spawned ||
        enemy.health <= 0 ||
        enemyCooldown > 0 ||
        !overlapsRectangle(enemy, enemy.radius, zone)
      ) continue;

      enemy.health = Math.max(0, enemy.health - zone.damage);
      zone.enemyCooldowns[enemy.type] = 1.2;
      updateEnemyHealth(enemy);
      if (gameState !== "running") return;
      status.textContent = enemy.name + " shocked by the floor grid.";
    }
  }
}

function updateEnemyAttacks() {
  for (const enemy of enemies) {
    if (!enemy.spawned || enemy.health <= 0 || enemy.attackCooldown > 0) continue;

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
  playCombatSound("enemyShot");
}

function applyPlayerDamage(amount) {
  if (player.health <= 0 || gameState !== "running") return;
  if (player.shieldTimer > 0) {
    addCombatEffect("shield", player.x, player.y);
    playCombatSound("shieldBlock");
    status.textContent = "Energy shield blocked incoming damage.";
    return;
  }

  player.health = Math.max(0, player.health - amount);
  addCombatEffect("impact", player.x, player.y);
  playCombatSound("impact");
  updatePlayerHealth();
  if (player.health === 0) {
    finishLevel(
      "failed",
      challengeMode
        ? "Level 2 failed — player unit disabled."
        : "Player unit disabled — training level failed."
    );
  } else {
    status.textContent = "Player hit — " + player.health + " hull remaining.";
  }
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
  if (
    gameState !== "running" ||
    elapsed - lastLaserShot < LASER_COOLDOWN
  ) return;
  if (!enemies.some(function (enemy) {
    return enemy.spawned && enemy.health > 0;
  })) return;

  const directionX = Math.cos(player.angle);
  const directionY = Math.sin(player.angle);
  const startDistance = PLAYER_RADIUS + 8;
  addCombatEffect(
    "muzzle",
    player.x + directionX * (PLAYER_RADIUS + 1),
    player.y + directionY * (PLAYER_RADIUS + 1),
    player.angle
  );
  playCombatSound("laser");
  projectiles.push({
    x: player.x + directionX * startDistance,
    y: player.y + directionY * startDistance,
    angle: player.angle,
    velocityX: directionX * LASER_SPEED,
    velocityY: directionY * LASER_SPEED,
    lifetime: LASER_LIFETIME
  });
  lastLaserShot = elapsed;
  completeTrainingTask("laser");
  status.textContent = "Laser blast fired.";
}

function updateProjectiles(delta) {
  for (let index = projectiles.length - 1; index >= 0; index -= 1) {
    const projectile = projectiles[index];
    const movement = advanceProjectile(projectile, delta);
    projectile.lifetime -= delta;

    let hitEnemy = null;
    let hitObstacle = false;
    let firstHitTime = Infinity;
    for (const enemy of enemies) {
      if (!enemy.spawned || enemy.health <= 0) continue;
      const hitTime = segmentCircleHit(
        movement.startX,
        movement.startY,
        movement.endX,
        movement.endY,
        enemy.x,
        enemy.y,
        enemy.radius + 5
      );
      if (hitTime !== null && hitTime < firstHitTime) {
        hitEnemy = enemy;
        firstHitTime = hitTime;
      }
    }
    for (const obstacle of movingObstacles) {
      const hitTime = segmentRectangleHit(
        movement.startX,
        movement.startY,
        movement.endX,
        movement.endY,
        obstacle,
        5
      );
      if (hitTime !== null && hitTime < firstHitTime) {
        hitEnemy = null;
        hitObstacle = true;
        firstHitTime = hitTime;
      }
    }

    if (hitEnemy) {
      addCombatEffect(
        "impact",
        movement.startX + (movement.endX - movement.startX) * firstHitTime,
        movement.startY + (movement.endY - movement.startY) * firstHitTime
      );
      playCombatSound("impact");
      hitEnemy.health = Math.max(0, hitEnemy.health - LASER_DAMAGE);
      updateEnemyHealth(hitEnemy);
      projectiles.splice(index, 1);
      status.textContent = hitEnemy.health === 0
        ? gameState === "complete"
          ? "Level complete — all " + enemies.length + " enemies defeated."
          : hitEnemy.name + " disabled."
        : hitEnemy.name + " hit — " + hitEnemy.health + " hull remaining.";
      continue;
    }
    if (hitObstacle) {
      addCombatEffect(
        "impact",
        movement.startX + (movement.endX - movement.startX) * firstHitTime,
        movement.startY + (movement.endY - movement.startY) * firstHitTime
      );
      playCombatSound("impact");
      projectiles.splice(index, 1);
      continue;
    }

    projectile.x = movement.endX;
    projectile.y = movement.endY;
    if (projectile.lifetime <= 0 || movement.hitBoundary) {
      projectiles.splice(index, 1);
    }
  }
}

function updateEnemyProjectiles(delta) {
  for (let index = enemyProjectiles.length - 1; index >= 0; index -= 1) {
    const projectile = enemyProjectiles[index];
    const movement = advanceProjectile(projectile, delta);
    projectile.lifetime -= delta;

    const playerHitTime = segmentCircleHit(
      movement.startX,
      movement.startY,
      movement.endX,
      movement.endY,
      player.x,
      player.y,
      PLAYER_RADIUS + projectile.radius
    );
    const obstacleHit = movingObstacles.some(function (obstacle) {
      const hitTime = segmentRectangleHit(
        movement.startX,
        movement.startY,
        movement.endX,
        movement.endY,
        obstacle,
        projectile.radius
      );
      return hitTime !== null &&
        (playerHitTime === null || hitTime < playerHitTime);
    });

    if (playerHitTime !== null && !obstacleHit) {
      applyPlayerDamage(projectile.damage);
      enemyProjectiles.splice(index, 1);
      continue;
    }
    if (obstacleHit) {
      enemyProjectiles.splice(index, 1);
      continue;
    }

    projectile.x = movement.endX;
    projectile.y = movement.endY;
    if (projectile.lifetime <= 0 || movement.hitBoundary) {
      enemyProjectiles.splice(index, 1);
    }
  }
}

function advanceProjectile(projectile, delta) {
  const movementX = projectile.velocityX * delta;
  const movementY = projectile.velocityY * delta;
  let movementFraction = 1;

  if (movementX < 0 && projectile.x + movementX < WALLS.left) {
    movementFraction = Math.min(
      movementFraction,
      (WALLS.left - projectile.x) / movementX
    );
  } else if (movementX > 0 && projectile.x + movementX > WALLS.right) {
    movementFraction = Math.min(
      movementFraction,
      (WALLS.right - projectile.x) / movementX
    );
  }
  if (movementY < 0 && projectile.y + movementY < WALLS.top) {
    movementFraction = Math.min(
      movementFraction,
      (WALLS.top - projectile.y) / movementY
    );
  } else if (movementY > 0 && projectile.y + movementY > WALLS.bottom) {
    movementFraction = Math.min(
      movementFraction,
      (WALLS.bottom - projectile.y) / movementY
    );
  }

  return {
    startX: projectile.x,
    startY: projectile.y,
    endX: projectile.x + movementX * movementFraction,
    endY: projectile.y + movementY * movementFraction,
    hitBoundary: movementFraction < 1
  };
}

function segmentCircleHit(startX, startY, endX, endY, circleX, circleY, radius) {
  const segmentX = endX - startX;
  const segmentY = endY - startY;
  const offsetX = startX - circleX;
  const offsetY = startY - circleY;
  const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
  const startDistanceSquared = offsetX * offsetX + offsetY * offsetY;
  const radiusSquared = radius * radius;

  if (startDistanceSquared <= radiusSquared) return 0;
  if (segmentLengthSquared === 0) return null;

  const projection = offsetX * segmentX + offsetY * segmentY;
  const discriminant = projection * projection -
    segmentLengthSquared * (startDistanceSquared - radiusSquared);
  if (discriminant < 0) return null;

  const hitTime = (-projection - Math.sqrt(discriminant)) / segmentLengthSquared;
  return hitTime >= 0 && hitTime <= 1 ? hitTime : null;
}

function segmentRectangleHit(startX, startY, endX, endY, rectangle, padding) {
  const left = rectangle.x - padding;
  const right = rectangle.x + rectangle.width + padding;
  const top = rectangle.y - padding;
  const bottom = rectangle.y + rectangle.height + padding;
  const segmentX = endX - startX;
  const segmentY = endY - startY;
  let firstTime = 0;
  let lastTime = 1;

  if (segmentX === 0) {
    if (startX < left || startX > right) return null;
  } else {
    let entry = (left - startX) / segmentX;
    let exit = (right - startX) / segmentX;
    if (entry > exit) [entry, exit] = [exit, entry];
    firstTime = Math.max(firstTime, entry);
    lastTime = Math.min(lastTime, exit);
    if (firstTime > lastTime) return null;
  }

  if (segmentY === 0) {
    if (startY < top || startY > bottom) return null;
  } else {
    let entry = (top - startY) / segmentY;
    let exit = (bottom - startY) / segmentY;
    if (entry > exit) [entry, exit] = [exit, entry];
    firstTime = Math.max(firstTime, entry);
    lastTime = Math.min(lastTime, exit);
    if (firstTime > lastTime) return null;
  }

  return firstTime >= 0 && firstTime <= 1 ? firstTime : null;
}

function updateEnemyHealth(enemy) {
  if (enemy.health <= 0 && !scoredEnemies.has(enemy)) {
    scoredEnemies.add(enemy);
    currentScore += SCORE_PER_ENEMY;
    addCombatEffect("explosion", enemy.x, enemy.y);
    playCombatSound("explosion");
  }
  updateMissionCounters();
  const row = enemyHealthRows[enemy.type];
  row.text.textContent = enemy.health + " / " + enemy.maxHealth;
  row.fill.style.width = (enemy.health / enemy.maxHealth) * 100 + "%";
  row.bar.setAttribute("aria-valuenow", String(enemy.health));
  updateDeploymentHud();
  updateTrainingObjective();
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
  const shakeStrength = shockwaveScreenShake > 0
    ? SHOCKWAVE_SCREEN_SHAKE_STRENGTH *
      (shockwaveScreenShake / SHOCKWAVE_SCREEN_SHAKE_DURATION)
    : 0;
  context.save();
  if (shakeStrength > 0) {
    context.translate(
      (Math.random() * 2 - 1) * shakeStrength,
      (Math.random() * 2 - 1) * shakeStrength
    );
  }
  drawHazards();
  drawElectricZones();
  drawMovingObstacles();
  for (const enemy of enemies) {
    if (!enemy.spawned) continue;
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
  drawCombatEffects();

  if (!playerSprite.complete || playerSprite.naturalWidth === 0) {
    drawShockwaveScreenEffect();
    context.restore();
    return;
  }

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
  drawShockwaveScreenEffect();
  context.restore();
}

function drawCombatEffects() {
  for (const effect of combatEffects) {
    const progress = effect.elapsed / effect.duration;
    const fade = 1 - progress;
    context.save();
    context.translate(effect.x, effect.y);
    context.globalAlpha = fade;

    if (effect.type === "muzzle") {
      context.rotate(effect.angle);
      context.fillStyle = "#fff3bd";
      context.shadowColor = "#65eaff";
      context.shadowBlur = 18;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(-4, -5);
      context.lineTo(15, 0);
      context.lineTo(-4, 5);
      context.closePath();
      context.fill();
    } else if (effect.type === "shield") {
      const radius = 30 + progress * 24;
      context.fillStyle = "rgba(74, 222, 255, " + (fade * 0.1) + ")";
      context.strokeStyle = "#9af5ff";
      context.lineWidth = 4 * fade + 1;
      context.shadowColor = "#4ce4fb";
      context.shadowBlur = 18;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    } else {
      const isExplosion = effect.type === "explosion";
      const radius = isExplosion ? 9 + progress * 32 : 4 + progress * 13;
      const color = isExplosion ? "#ff9d59" : "#b1faff";
      context.strokeStyle = color;
      context.lineWidth = isExplosion ? 5 * fade + 1 : 2 * fade + 1;
      context.shadowColor = color;
      context.shadowBlur = isExplosion ? 24 : 12;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
      for (let ray = 0; ray < 8; ray += 1) {
        const angle = ray * Math.PI / 4 + progress * 0.2;
        const innerRadius = radius * 0.55;
        const outerRadius = radius * (ray % 2 === 0 ? 1.3 : 1);
        context.beginPath();
        context.moveTo(
          Math.cos(angle) * innerRadius,
          Math.sin(angle) * innerRadius
        );
        context.lineTo(
          Math.cos(angle) * outerRadius,
          Math.sin(angle) * outerRadius
        );
        context.stroke();
      }
      if (isExplosion) {
        context.fillStyle = "#ffe6a3";
        context.beginPath();
        context.arc(0, 0, radius * 0.32 * fade, 0, Math.PI * 2);
        context.fill();
      }
    }

    context.restore();
  }
}

function drawShockwaveScreenEffect() {
  if (shockwaveScreenShake <= 0) return;
  const intensity = shockwaveScreenShake / SHOCKWAVE_SCREEN_SHAKE_DURATION;
  context.save();
  context.globalAlpha = intensity * 0.075;
  context.fillStyle = "#8ef5ff";
  context.fillRect(
    WALLS.left,
    WALLS.top,
    WALLS.right - WALLS.left,
    WALLS.bottom - WALLS.top
  );
  context.restore();
}

function drawElectricZones() {
  for (const zone of electricZones) {
    const active = isHazardActive(zone);
    const pulse = 0.75 + (Math.sin(elapsed * 10 + zone.phaseOffset) + 1) * 0.12;
    context.save();
    context.globalAlpha = active ? pulse : 0.62;
    context.fillStyle = active
      ? "rgba(71, 203, 255, 0.26)"
      : "rgba(71, 203, 255, 0.07)";
    context.strokeStyle = active ? "#75e9ff" : "#547e91";
    context.lineWidth = active ? 2 : 1;
    context.fillRect(zone.x, zone.y, zone.width, zone.height);
    context.strokeRect(zone.x, zone.y, zone.width, zone.height);
    context.beginPath();
    context.rect(zone.x, zone.y, zone.width, zone.height);
    context.clip();
    context.beginPath();
    for (let offset = -zone.height; offset < zone.width; offset += 18) {
      context.moveTo(zone.x + offset, zone.y + zone.height);
      context.lineTo(zone.x + offset + zone.height, zone.y);
    }
    context.stroke();
    context.fillStyle = active ? "#b9f5ff" : "#789aab";
    context.font = "700 9px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(
      active ? "ELECTRIC FLOOR LIVE" : "ELECTRIC FLOOR CHARGING",
      zone.x + zone.width / 2,
      zone.y + zone.height / 2 + 3
    );
    context.restore();
  }
}

function drawMovingObstacles() {
  for (const obstacle of movingObstacles) {
    context.save();
    context.setLineDash([6, 8]);
    context.strokeStyle = "rgba(96, 220, 239, 0.22)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(
      obstacle.fromX + obstacle.width / 2,
      obstacle.fromY + obstacle.height / 2
    );
    context.lineTo(
      obstacle.toX + obstacle.width / 2,
      obstacle.toY + obstacle.height / 2
    );
    context.stroke();
    context.setLineDash([]);
    context.shadowColor = "#52d8ee";
    context.shadowBlur = 14;
    context.fillStyle = "rgba(12, 45, 59, 0.94)";
    context.strokeStyle = "#69e4f3";
    context.lineWidth = 2;
    context.fillRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height
    );
    context.strokeRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height
    );
    context.shadowBlur = 0;
    context.fillStyle = "#a9f3fb";
    if (obstacle.width > obstacle.height) {
      for (let x = obstacle.x + 12; x < obstacle.x + obstacle.width - 6; x += 22) {
        context.fillRect(x, obstacle.y + 7, 9, 3);
      }
    } else {
      for (let y = obstacle.y + 12; y < obstacle.y + obstacle.height - 6; y += 22) {
        context.fillRect(obstacle.x + 7, y, 3, 9);
      }
    }
    context.fillStyle = "#77a7b5";
    context.font = "700 8px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(
      obstacle.label,
      obstacle.x + obstacle.width / 2,
      obstacle.y - 5
    );
    context.restore();
  }
}

function drawHazards() {
  for (const hazard of hazards) {
    const active = isHazardActive(hazard);
    const pulse = 0.7 + (Math.sin(elapsed * 8 + hazard.phaseOffset) + 1) * 0.15;
    context.save();
    context.globalAlpha = active ? pulse : 0.55;
    context.fillStyle = active
      ? "rgba(255, 75, 58, 0.24)"
      : "rgba(245, 160, 82, 0.07)";
    context.strokeStyle = active ? "#ff775e" : "#b58b62";
    context.lineWidth = active ? 3 : 2;
    context.beginPath();
    context.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.setLineDash(active ? [] : [7, 7]);
    context.lineWidth = 1;
    context.beginPath();
    context.arc(
      hazard.x,
      hazard.y,
      hazard.radius + PLAYER_RADIUS,
      0,
      Math.PI * 2
    );
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = active ? "#ffb298" : "#d3ad80";
    context.font = "700 10px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(
      active ? "ARC FIELD LIVE" : "ARC FIELD CHARGING",
      hazard.x,
      hazard.y + hazard.radius + 24
    );
    context.restore();
  }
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
  if (!gameKeys.has(key) || gameState !== "running") return;
  event.preventDefault();
  unlockAudio();
  if (keys.size === 0) {
    status.textContent = key === "Space" ? "Laser systems active." :
      key === "Shift" ? "Dash systems active." : "Movement systems active.";
  }
  keys.add(key);
  if (key === "Shift" && !event.repeat) startDash();
  if (key === "q" && !event.repeat) toggleShield();
  if (key === "e" && !event.repeat) triggerShockwave();
});

restartButton.addEventListener("click", function () {
  window.location.reload();
});

window.addEventListener("keyup", function (event) {
  const key = getInputKey(event);
  keys.delete(key);
  if (
    keys.size === 0 &&
    gameState === "running" &&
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
    gameState === "running" &&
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
updateLaserHud();
updateTimerHud();
updateDeploymentHud();
resizeCanvas();
window.requestAnimationFrame(frame);
