// Vela Survey: tuning constants and the fiction's fixed data.
// One job: every number and name the world and renderer share, in one place.
export const STEP = 1 / 60;
export const WORLD = { width: 3600, height: 2400 };
export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  radius: 14,
  accel: 150,
  turnRate: 3.4,
  drag: 0.22,
  maxSpeed: 320,
  fuelMax: 100,
  burnPerSecond: 3.2,
  scanCost: 2,
  scanRange: 150,
  scanSeconds: 1.6,
};

export const STATION = { x: 420, y: 1200, radius: 46, refuelPerSecond: 30 };

export const PLANETS = [
  { name: 'Aurelia', kind: 'Desert world', resource: 'Helium-3', value: 120, color: '#e8a34c', band: '#b97a2e', radius: 52, ring: false, blurb: 'Dune seas hide helium-3 vents under the sand.' },
  { name: 'Thalassa', kind: 'Ocean world', resource: 'Cryo ice', value: 100, color: '#4fb3e8', band: '#2b7fb8', radius: 58, ring: false, blurb: 'A world ocean, frozen at the poles, rich in cryo ice.' },
  { name: 'Kargath', kind: 'Volcanic world', resource: 'Exotic minerals', value: 160, color: '#e85d3d', band: '#8f2f1c', radius: 44, ring: false, blurb: 'Lava flows expose veins of exotic minerals.' },
  { name: 'Nix', kind: 'Ice moon', resource: 'Ancient relic', value: 220, color: '#cfe6f5', band: '#8fb4cc', radius: 34, ring: false, blurb: 'Something old sleeps under the ice. It hums.' },
  { name: 'Vireo', kind: 'Jungle world', resource: 'Bio samples', value: 140, color: '#6fce62', band: '#3f8f3a', radius: 56, ring: true, blurb: 'Canopy continents teem with unknown biology.' },
  { name: 'Umbra', kind: 'Dark planet', resource: 'Dark matter', value: 260, color: '#9a7fe8', band: '#5b3fa8', radius: 40, ring: true, blurb: 'It drinks the light. The readings make no sense.' },
];

export const ANOMALY_COUNT = 3;
export const ASTEROID_COUNT = 42;
export const FUEL_CELL_COUNT = 8;

export const SCORE = { surveyBonus: 50, anomalyBonus: 80, cellBonus: 15 };

// Discovery log lines the surveyor writes as the expedition unfolds.
export const LOG_LINES = {
  start: 'Expedition log opened. Six worlds await survey.',
  station: 'Docked at Meridian Station. Tanks refilled.',
  cell: 'Fuel cell recovered from the belt. +25 fuel.',
  anomaly: 'Anomaly resolved. Strange signal archived.',
  stranded: 'Fuel exhausted. The Kestrel drifts, calling home.',
  complete: 'All six worlds surveyed. The Vela chart is complete.',
};
