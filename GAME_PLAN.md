# Robot Brawl — Phase 1: Game Concept and Planning

## Game concept

**Robot Brawl** is a fast, futuristic robot battle game set in a compact combat arena. The player pilots a combat robot and fights enemy robots using movement, attacks, and special abilities. Battles should be readable at a glance and quick to restart.

## Main objective

Defeat the enemy robot or robots in the arena. The player wins when every enemy is disabled; the player loses when their robot's health reaches zero. Attacks and abilities should have distinct uses so players can choose how to respond to each threat.

## Arena

- One fixed, single-screen arena; no scrolling is required.
- Keep the player, enemies, arena boundaries, and combat feedback visible together.
- Use a clear futuristic-industrial look, with enough contrast to distinguish robots and hazards from the floor.
- Keep the play space compact so encounters stay active, while leaving room to dodge and reposition.

## Difficulty levels

| Level | Intended experience | Enemy behavior and pressure |
| --- | --- | --- |
| **Easy** | Learn movement, attacks, and abilities. | Enemies move and attack more slowly, give the player more time to react, and apply lower pressure. |
| **Hard** | A demanding fight for players who know the controls. | Enemies react and attack faster, pursue more actively, and leave fewer safe openings. |

Both levels use the same arena and core objective; difficulty changes the challenge, not the rules.

## Phase 1 scope

This phase establishes the game's premise and high-level design. Controls, specific abilities, robot art, implementation details, and progression can be defined in later phases.

## Phase 2: Game environment design

- **Arena shape:** A rectangular, fixed-screen arena with a clear, open combat lane through its center.
- **Boundaries and walls:** A continuous raised perimeter wall keeps combatants in bounds. Brighter corner armor and illuminated inner trim make the playable edge easy to read. The wall is not a maze; it leaves the center open for movement and dodging.
- **Floor:** Dark metal panels with a subtle luminous grid and restrained cyan detailing provide a futuristic surface without competing with combat effects.
- **Spawn locations:** The player starts on the left side, and enemies start opposite on the right, inset from the wall. Their distinct cyan and amber markers make the starting sides immediately recognizable.
- **Environment asset:** [assets/arena.svg](./assets/arena.svg) is a scalable, self-contained arena layout mockup.

## Phase 3: Player robot

- **Sprite:** [assets/player-robot.svg](./assets/player-robot.svg) is the cyan PR-01 combat robot, drawn as a scalable vector sprite.
- **Directional movement:** WASD and arrow keys move the robot in four cardinal directions. It turns toward its travel direction, with a bob and pulsing exhaust while moving.
- **Health:** The robot starts at 100 / 100 hull integrity, shown in the telemetry HUD. Damage is not applied until combat is added in a later phase.
- **Movement speed:** 220 arena units per second.
- **Collision:** The robot uses a 26-unit collision radius. Its center is clamped inside the arena's inner wall bounds, so its body cannot pass through the perimeter.
- **Playable prototype:** Open [index.html](./index.html) in a modern browser to run the movement prototype.

## Phase 4: Basic player movement

- **Controls:** W, A, S, and D move up, left, down, and right. Arrow keys remain available as alternate inputs.
- **Four-direction movement:** Only one cardinal direction is active at a time. If multiple movement keys are held, the most recently pressed active direction takes priority.
- **Smooth motion:** Position updates use elapsed frame time, keeping movement consistent across refresh rates; the robot animation follows its direction.
- **Collision detection:** The player's 26-unit radius is kept within all four inner arena edges, preventing movement through the walls.

## Phase 5: Laser blast ability

- **Fire control:** Hold Space to fire cyan laser bolts in the robot's current facing direction. The default facing direction points toward the enemy spawn.
- **Projectiles:** Bolts travel through the arena at 620 units per second, expire after two seconds, and are removed if they reach the perimeter.
- **Enemy target:** A stationary enemy robot at the right-side spawn is used as the target for this ability phase; enemy movement and AI are left for a later phase.
- **Collision and damage:** Each bolt checks its distance to the enemy's collision radius. A hit removes the bolt and deals 25 damage from the enemy's 100 health.
- **Feedback:** The enemy health telemetry updates on every hit; at zero health the target is marked disabled. Space has a 0.35-second firing cooldown.

## Phase 6: Quick directional dash

- **Control:** Tap Shift to dash in the currently held movement direction; if no direction key is held, dash in the robot's current facing direction.
- **Burst:** Dash speed is 760 units per second for 0.18 seconds, creating a brief burst to evade attacks.
- **Cooldown:** Each dash starts a 1.2-second cooldown. The HUD shows recharge progress and when Shift is ready again.
- **Collision:** The same arena-boundary clamp applies during a dash, preventing the robot from escaping through the walls.

## Phase 7: Protective energy shield

- **Control:** Press Q to activate the shield; press Q again to deactivate it early. It also deactivates automatically when its duration expires.
- **Protection:** While active, the shield blocks contact damage from the enemy. Enemy contact is separated by the robot collision radii, so the units cannot overlap.
- **Duration and cooldown:** The shield lasts up to three seconds. Deactivating it starts a six-second cooldown, shown in the ability HUD.
- **Visual feedback:** A pulsing energy field surrounds the player while protection is active; the HUD distinguishes active time, cooldown, and ready state.
- **Damage source:** Enemy attacks can damage the player; the Q shield blocks those hits while active.

## Phase 8: Circular energy attack

- **Control:** Press E to release a circular energy shockwave centered on the player.
- **Area and damage:** The pulse reaches 190 arena units; enemy robots within range take 40 damage.
- **Animation:** A pair of bright expanding rings fade over 0.65 seconds.
- **Cooldown:** Each activation starts a five-second cooldown, shown in the ability HUD. The cooldown applies even when no enemy is in range.

## Phase 9: Enemy robot types

- **Scout bot:** The compact green [scout sprite](./assets/scout-bot.svg) has 65 health and a training movement speed of 65 units per second.
- **Tank bot:** The broad, armored [tank sprite](./assets/tank-bot.svg) has 180 health and a training movement speed of 20 units per second.
- **Blaster bot:** The purple [blaster sprite](./assets/blaster-bot.svg) has 110 health and a training movement speed of 40 units per second.
- **Movement and boundaries:** Each bot's speed is distinct, and enemy bodies are kept within the arena and separated from one another. Player/enemy collision is also resolved.
- **Combat integration:** Lasers and shockwaves can damage any living enemy; the HUD shows each unit's separate health.

## Phase 10: Enemy pursuit and attacks

- **Scout:** Pursues the player at 65 units per second and deals 4 melee damage every 1.75 seconds at close range.
- **Tank:** Advances at 20 units per second and deals 8 melee damage every 2.8 seconds at close range.
- **Blaster:** Keeps a preferred distance, strafes around the player, and fires aimed projectiles that deal 5 damage every 2.6 seconds.
- **Collision and damage:** Enemy bodies cannot overlap the player or each other; movement remains clamped to arena bounds. Melee strikes and blaster projectiles reduce player health, while an active shield blocks their damage.

## Phase 11: Collision detection and resolution

- **Laser/enemy collision:** Player laser bolts use swept collision checks against living enemy robots, so a fast bolt cannot skip through a target between frames. The first enemy along the bolt's path takes 25 damage.
- **Robot collisions:** Player/enemy and enemy/enemy bodies are separated using their collision radii, while combatants remain inside the arena walls.
- **Arena boundaries:** Player and enemy movement is clamped at the inner wall; projectiles stop at the boundary and are removed.
- **Single-hit handling:** A projectile is removed after its first robot impact, so one bolt cannot damage multiple enemies or damage the same enemy repeatedly. Enemy projectiles use the same swept collision handling and are consumed on impact.

## Phase 12: Low-hazard training

- **Practice briefing:** The training panel lists movement and all four abilities with their controls; each task is checked off after it is used.
- **Lower threat:** Scout, Tank, and Blaster movement and attacks are slowed and deal less damage, leaving time to learn and practice.
- **Training objective:** Disable all three enemy robots; a live counter tracks progress and announces completion.
- **Practice controls:** Move with WASD or arrows, fire with Space, dash with Shift, activate the shield with Q, and release a shockwave with E.

## Phase 13: Timed level and gradual deployment

- **Level timer:** A 120-second countdown is displayed above the arena. The player starts with 100 HP; the level fails if health reaches zero or time expires.
- **Enemy deployment:** The Scout deploys at the start, the Tank at 20 seconds, and the Blaster at 40 seconds. Inbound and active states appear in the enemy HUD.
- **Ability cooldowns:** The HUD shows recharge status for the laser, dash, shield, and shockwave.
- **Level completion:** The level completes only after all three deployed enemies are defeated.

## Phase 14: Challenge arena

- **Mode selection:** Training remains available; Challenge loads a separate, higher-pressure arena setup.
- **Stronger enemy:** Challenge adds the armored [Titan sprite](./assets/titan-bot.svg) with 230 HP and 16-damage melee attacks, alongside stronger Scout, Tank, and Blaster variants.
- **Environmental hazards:** Two pulsing arc fields alternate between charging and live states. A live field deals 8 damage every 1.2 seconds to a player inside; the shield blocks a pulse.
- **Attack pressure:** Challenge enemies move and attack faster and deal more damage than their training counterparts; they deploy at 0, 14, 28, and 42 seconds.
- **Tactics and objective:** Dash out of live fields, time the shield for hazard or enemy attacks, and use the shockwave when enemies close in. Defeat all four enemies before the 120-second timer expires.

## Phase 15: Dynamic arena layout

- **Moving walls:** Challenge adds two sliding energy barriers that travel back and forth along visible tracks.
- **Obstacle collision:** Player and enemy robots are pushed clear of moving barriers; laser and enemy projectiles are stopped when they hit one.
- **Electric floor:** Two floor grids cycle between charging and live states. A live grid damages robots standing on it once per 1.2 seconds; the player shield blocks its pulse.
- **Adaptation:** Barrier positions and floor-grid timing change throughout the fight, encouraging movement and route changes. Training remains obstacle-free.

## Phase 16: Level 2 survival challenge

- **Time limit:** Challenge / Level 2 starts with 90 seconds; the HUD tracks remaining time and highlights the final 30 seconds.
- **Five-enemy deployment:** Scout, Tank, Blaster, Titan, and the fast melee Striker deploy at 0, 10, 20, 30, and 40 seconds.
- **Combat pressure:** Rapid deployments and the Striker's speed and close-range attacks force the player to manage threats while navigating the moving walls and electric floor.
- **Win and fail conditions:** Defeat all five enemies to complete Level 2. The level fails immediately when player health or remaining time reaches zero. Training retains its 120-second timer and three-robot objective.

## Phase 17: Ability cooldowns and combinations

- **Cooldown indicators:** HUD bars show laser, dash, shield, and shockwave recharge; the shield indicator also shows its active duration.
- **Repeat protection:** Laser shots respect their cooldown even when invoked repeatedly. Dash, shield, and shockwave reject activation while recharging; abilities cannot activate after a level ends.
- **Single-hit effects:** A shockwave damages targets once when triggered; its visual duration does not apply additional damage. Projectiles are consumed on impact.
- **Ability combinations:** A visible combo tip encourages repositioning with dash, shielding through attacks, then firing and using shockwaves at close range.
- **Validation:** Exercise all four abilities in Training and Level 2, checking their HUD state, duration, cooldown blocking, and damage limits.

## Phase 18: Combat status HUD

- **Player and timer:** Keep current hull health and remaining countdown visible during play.
- **Level indicator:** Label Training as Level 1 and Challenge as Level 2.
- **Mission counters:** Display enemies left and score in the HUD; award 100 points once per defeated enemy and update both counters immediately.

## Phase 19: Combat audiovisual effects

- **Laser:** Add a muzzle flash and brief impact sparks to the existing moving laser bolt.
- **Robot destruction:** Play a short expanding explosion animation and impact sound when an enemy is disabled.
- **Shield:** Animate activation and blocked-hit rings around the player.
- **Shockwave:** Pair the expanding shockwave with a brief screen flash and subtle shake.
- **Combat audio:** Synthesize short laser, dash, impact, explosion, shield, and shockwave sounds after the first gameplay key press, respecting browser audio activation rules.

## Phase 20: End-of-run screens

- **Victory:** Show a victory overlay when every enemy is defeated.
- **Game over:** Show a failure overlay when player health reaches zero or the countdown expires.
- **Final score:** Include the completed run's score on either end screen.
- **Restart:** Provide a focused restart button that reloads the same mode with fresh health, timer, enemies, and score.

## Phase 21: Gameplay regression verification

- **Movement and collisions:** Keyboard movement, arena clamping, enemy pursuit and attacks, robot separation, projectile hits, and moving-barrier collision were exercised in the browser.
- **Abilities and health:** Laser, dash, shield, and shockwave behavior was checked in both modes, including cooldowns, blocked damage, and single-hit limits.
- **Level progression:** Training deployed at 0, 20, and 40 seconds and completed at 300 points; Level 2 deployed all five robots by 40 seconds and completed at 500 points.
- **Shifting hazards:** Electric grids alternated at 0 and 3.5 seconds; arc fields alternated at 0 and 4 seconds. Shield protection and grid damage cooldown were verified.
- **Rendering and counters:** Canvas dimensions and robot sprites loaded; health, score, remaining enemies, and end screens updated correctly. No browser runtime errors or reproducible gameplay/rendering defects were found.

## Phase 22: Integration and delivery

- **Integrated modes:** Level 1 Training and Level 2 Challenge launch with their own timers, enemy waves, objectives, and hazards.
- **Performance:** Training skips the moving-obstacle solver when its obstacle list is empty; Challenge retains moving-barrier collision handling.
- **Final validation:** Training victory reached 300 points; Level 2 victory reached 500. Health-loss and timeout screens, final scores, and same-mode restarts were verified. The browser reported about 61 frames per second during the final run, with no JavaScript errors.
- **Launch:** Open `index.html` in a modern browser. The game uses local HTML, CSS, JavaScript, and SVG assets and requires no build step or external dependencies.
