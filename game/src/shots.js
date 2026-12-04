// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, steered by an
// autopilot that flies to the nearest unsurveyed planet, refuels when low,
// and scans when in range — so every frame is what a real game looks like
// and the same seed always gives the same frame.
import { SHIP, STATION, STEP } from './config.js';
import { distance, wrapAngle } from './random.js';
import { createWorld, nearestUnsurveyed, startExpedition, stepWorld } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 16;
const END_LIMIT_SECONDS = 400;

/**
 * Steer the ship toward a point: turn toward it, thrust when lined up,
 * brake when close and slow. Returns the control shape stepWorld reads.
 */
export function autopilotControls(world, targetX, targetY, arriveDistance) {
  const ship = world.ship;
  const wanted = Math.atan2(targetY - ship.y, targetX - ship.x);
  const diff = wrapAngle(wanted - ship.angle);
  const speed = Math.hypot(ship.vx, ship.vy);
  const d = distance(ship.x, ship.y, targetX, targetY);
  if (d < arriveDistance && speed < 40) return { turn: 0, thrust: false, brake: true, scan: false };
  if (d < arriveDistance * 0.5) return { turn: diff > 0.1 ? 1 : diff < -0.1 ? -1 : 0, thrust: false, brake: true, scan: false };
  return {
    turn: diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0,
    thrust: Math.abs(diff) < 0.7,
    brake: false,
    scan: false,
  };
}

/** One autopilot step: refuel when low, else fly to the nearest world and scan it. */
export function autopilotStep(world) {
  const ship = world.ship;
  if (ship.fuel < 28 && distance(ship.x, ship.y, STATION.x, STATION.y) > STATION.radius + 40) {
    return autopilotControls(world, STATION.x + 90, STATION.y, 60);
  }
  const planet = nearestUnsurveyed(world);
  if (!planet) return { turn: 0, thrust: false, brake: true, scan: false };
  const d = distance(ship.x, ship.y, planet.x, planet.y);
  if (d < planet.radius + SHIP.scanRange - 20) {
    return { turn: 0, thrust: false, brake: true, scan: true };
  }
  return autopilotControls(world, planet.x, planet.y, planet.radius + SHIP.scanRange - 20);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, seed) {
  let world = createWorld(seed);
  if (name !== 'play' && name !== 'end') {
    world.state = 'title';
    world.titleView = true;
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.time += STEP;
    }
    return { world, screen: 'title' };
  }
  world = startExpedition(world);
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = stepWorld(world, STEP, autopilotStep(world));
    if (world.state === 'complete' || world.state === 'stranded') break;
    void events;
  }
  return { world, screen: world.state === 'complete' ? 'complete' : world.state === 'stranded' ? 'stranded' : 'play' };
}
