// The expedition's world: one star system, the survey ship, and the rules.
// Builds the system from a seed, steps the physics, runs scans and refuels,
// and keeps the discovery log. No drawing here; render.js reads this state.
import { ANOMALY_COUNT, ASTEROID_COUNT, FUEL_CELL_COUNT, LOG_LINES, PLANETS, SCORE, SHIP, STATION, WORLD } from './config.js';
import { clamp, distance, floatRange, makeRng, range, wrapAngle } from './random.js';

export const EVENT_SURVEYED = 1;
export const EVENT_COMPLETE = 2;
export const EVENT_STRANDED = 4;
export const EVENT_CELL = 8;
export const EVENT_ANOMALY = 16;
export const EVENT_DOCKED = 32;

/** Build a fresh world for a seed: planets on seeded orbits, a belt, anomalies. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const planets = PLANETS.map((def, index) => {
    const angle = (index / PLANETS.length) * Math.PI * 2 + floatRange(rng, -0.25, 0.25);
    const orbit = 620 + index * 130 + floatRange(rng, -40, 40);
    const cx = WORLD.width / 2;
    const cy = WORLD.height / 2;
    return {
      ...def,
      x: cx + Math.cos(angle) * orbit,
      y: cy + Math.sin(angle) * orbit * 0.72,
      surveyed: false,
      scanProgress: 0,
      craters: Array.from({ length: 5 }, () => ({
        dx: floatRange(rng, -0.5, 0.5) * def.radius,
        dy: floatRange(rng, -0.5, 0.5) * def.radius,
        r: floatRange(rng, 3, 8),
      })),
    };
  });
  const asteroids = Array.from({ length: ASTEROID_COUNT }, () => {
    const angle = rng() * Math.PI * 2;
    const orbit = floatRange(rng, 780, 1080);
    return {
      x: WORLD.width / 2 + Math.cos(angle) * orbit,
      y: WORLD.height / 2 + Math.sin(angle) * orbit * 0.72,
      r: floatRange(rng, 6, 16),
      spin: floatRange(rng, -0.6, 0.6),
      rot: rng() * Math.PI * 2,
    };
  });
  const anomalies = Array.from({ length: ANOMALY_COUNT }, (_, i) => ({
    id: i,
    x: floatRange(rng, 300, WORLD.width - 300),
    y: floatRange(rng, 300, WORLD.height - 300),
    radius: 26,
    resolved: false,
    pulse: rng() * Math.PI * 2,
  }));
  const cells = Array.from({ length: FUEL_CELL_COUNT }, () => {
    const belt = asteroids[range(rng, 0, asteroids.length - 1)];
    return { x: belt.x + floatRange(rng, -70, 70), y: belt.y + floatRange(rng, -70, 70), taken: false };
  });
  const stars = Array.from({ length: 260 }, () => ({
    x: rng() * WORLD.width,
    y: rng() * WORLD.height,
    r: floatRange(rng, 0.6, 2.2),
    twinkle: rng() * Math.PI * 2,
    depth: floatRange(rng, 0.3, 1),
  }));
  return {
    seed,
    time: 0,
    state: 'title',
    ship: {
      x: STATION.x + 90,
      y: STATION.y,
      vx: 0,
      vy: 0,
      angle: 0,
      fuel: SHIP.fuelMax,
      thrusting: false,
    },
    planets,
    asteroids,
    anomalies,
    cells,
    stars,
    beacon: null,
    credits: 0,
    surveyedCount: 0,
    log: [LOG_LINES.start],
    scanTarget: null,
    scanFlash: 0,
    docked: false,
    endReason: '',
  };
}

/** Write a line to the discovery log, newest last, capped at six lines. */
export function addLog(world, line) {
  world.log.push(line);
  if (world.log.length > 6) world.log.shift();
}

/** The nearest unsurveyed planet, or null when the chart is complete. */
export function nearestUnsurveyed(world) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    const d = distance(world.ship.x, world.ship.y, planet.x, planet.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = planet;
    }
  }
  return best;
}

/**
 * Step the world by dt seconds. `controls` is { turn, thrust, brake, scan }
 * with turn in [-1, 1]. Returns an event bitmask for sounds and screens.
 */
export function stepWorld(world, dt, controls) {
  if (world.state !== 'play') return 0;
  const ship = world.ship;
  let events = 0;
  world.time += dt;

  // Steering: turn, then thrust along the nose, with drag and a speed cap.
  ship.angle += controls.turn * SHIP.turnRate * dt;
  ship.thrusting = false;
  if (controls.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.burnPerSecond * dt);
    ship.thrusting = true;
  }
  if (controls.brake) {
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
  }
  const drag = Math.pow(1 - SHIP.drag, dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  // A gentle pull toward nearby planets, so orbits feel like places.
  for (const planet of world.planets) {
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    if (d < 320 && d > planet.radius + 10) {
      const pull = 26 * (1 - d / 320) * dt;
      ship.vx += ((planet.x - ship.x) / d) * pull;
      ship.vy += ((planet.y - ship.y) / d) * pull;
    }
  }

  ship.x = clamp(ship.x + ship.vx * dt, 20, WORLD.width - 20);
  ship.y = clamp(ship.y + ship.vy * dt, 20, WORLD.height - 20);
  if (ship.x === 20 || ship.x === WORLD.width - 20) ship.vx *= -0.4;
  if (ship.y === 20 || ship.y === WORLD.height - 20) ship.vy *= -0.4;

  // Docking at Meridian Station refuels the Kestrel.
  const stationDistance = distance(ship.x, ship.y, STATION.x, STATION.y);
  const wasDocked = world.docked;
  world.docked = stationDistance < STATION.radius + 30;
  if (world.docked && ship.fuel < SHIP.fuelMax) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelPerSecond * dt);
    if (!wasDocked) {
      addLog(world, LOG_LINES.station);
      events |= EVENT_DOCKED;
    }
  }

  // Scanning: hold the scan key near a planet to chart it.
  let target = null;
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    if (distance(ship.x, ship.y, planet.x, planet.y) < planet.radius + SHIP.scanRange) {
      target = planet;
      break;
    }
  }
  world.scanTarget = target;
  if (target && controls.scan) {
    target.scanProgress += dt / SHIP.scanSeconds;
    if (target.scanProgress >= 1) {
      target.surveyed = true;
      target.scanProgress = 0;
      world.surveyedCount += 1;
      world.credits += target.value + SCORE.surveyBonus;
      world.scanFlash = 1;
      addLog(world, `Surveyed ${target.name} (${target.kind}): ${target.resource} +${target.value} cr. ${target.blurb}`);
      events |= EVENT_SURVEYED;
      if (world.surveyedCount === world.planets.length) {
        world.state = 'complete';
        world.endReason = LOG_LINES.complete;
        addLog(world, LOG_LINES.complete);
        events |= EVENT_COMPLETE;
      }
    }
  } else if (target) {
    target.scanProgress = Math.max(0, target.scanProgress - dt * 0.5);
  }
  world.scanFlash = Math.max(0, world.scanFlash - dt * 2);

  // Anomalies resolve on contact and pay a data bonus.
  for (const anomaly of world.anomalies) {
    if (anomaly.resolved) continue;
    anomaly.pulse += dt * 2;
    if (distance(ship.x, ship.y, anomaly.x, anomaly.y) < anomaly.radius + SHIP.radius) {
      anomaly.resolved = true;
      world.credits += SCORE.anomalyBonus;
      addLog(world, `${LOG_LINES.anomaly} +${SCORE.anomalyBonus} cr.`);
      events |= EVENT_ANOMALY;
    }
  }

  // Fuel cells drift in the belt; flying through one refuels the ship.
  for (const cell of world.cells) {
    if (cell.taken) continue;
    if (distance(ship.x, ship.y, cell.x, cell.y) < 34) {
      cell.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 25);
      world.credits += SCORE.cellBonus;
      addLog(world, `${LOG_LINES.cell} +${SCORE.cellBonus} cr.`);
      events |= EVENT_CELL;
    }
  }

  // Out of fuel and adrift far from the station: the expedition ends.
  if (ship.fuel <= 0 && speed < 6 && !world.docked) {
    world.state = 'stranded';
    world.endReason = LOG_LINES.stranded;
    addLog(world, LOG_LINES.stranded);
    events |= EVENT_STRANDED;
  }
  return events;
}

/** Start the expedition: reset the ship and open the log. */
export function startExpedition(world) {
  const fresh = createWorld(world.seed);
  fresh.state = 'play';
  return fresh;
}

/** How far the ship is from its beacon, for the nav readout. */
export function beaconDistance(world) {
  if (!world.beacon) return null;
  return Math.round(distance(world.ship.x, world.ship.y, world.beacon.x, world.beacon.y));
}
