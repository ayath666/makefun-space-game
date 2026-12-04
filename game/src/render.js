// Everything the player sees: the starfield, the planets, the Kestrel, the
// HUD, the log and the title and end screens. Reads the world, draws it.
import { SHIP, STATION, VIEW, WORLD } from './config.js';
import { clamp } from './random.js';

const NEBULAE = [
  { x: 500, y: 500, r: 520, color: 'rgba(64, 48, 140, 0.20)' },
  { x: 2900, y: 400, r: 620, color: 'rgba(20, 90, 120, 0.20)' },
  { x: 1800, y: 2000, r: 560, color: 'rgba(140, 48, 90, 0.16)' },
  { x: 3200, y: 1900, r: 480, color: 'rgba(40, 110, 70, 0.14)' },
];

/** Camera: follows the ship, clamped so it never shows outside the map. The
 * title scene and the end screens frame the whole system instead, so the
 * text sits over space. */
export function cameraFor(world) {
  if (world.titleView || world.state === 'complete' || world.state === 'stranded') {
    return {
      x: WORLD.width / 2 - VIEW.width / 2,
      y: WORLD.height / 2 - VIEW.height / 2,
    };
  }
  const ship = world.ship;
  return {
    x: clamp(ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  let nebulaLayer = null;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    VIEW.width = canvas.width;
    VIEW.height = canvas.height;
  }
  resize();
  window.addEventListener('resize', resize);

  function buildNebulaLayer() {
    nebulaLayer = document.createElement('canvas');
    nebulaLayer.width = WORLD.width;
    nebulaLayer.height = WORLD.height;
    const layer = nebulaLayer.getContext('2d');
    for (const nebula of NEBULAE) {
      const gradient = layer.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      layer.fillStyle = gradient;
      layer.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
  }

  function drawBackground(world, camera) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!nebulaLayer) buildNebulaLayer();
    ctx.drawImage(nebulaLayer, -camera.x, -camera.y);
    for (const star of world.stars) {
      const x = (star.x - camera.x * star.depth + WORLD.width) % WORLD.width;
      const y = (star.y - camera.y * star.depth + WORLD.height) % WORLD.height;
      const twinkle = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStation(world, camera) {
    const x = STATION.x - camera.x;
    const y = STATION.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN STATION', 0, -STATION.radius - 18);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText('dock here to refuel', 0, -STATION.radius - 4);
    ctx.fillStyle = '#1c2b4a';
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius - 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-18, -4, 36, 8);
    ctx.fillRect(-4, -18, 8, 36);
    ctx.restore();
  }

  function drawPlanet(world, camera, planet) {
    const x = planet.x - camera.x;
    const y = planet.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(220, 220, 255, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const gradient = ctx.createRadialGradient(-planet.radius * 0.35, -planet.radius * 0.35, planet.radius * 0.1, 0, 0, planet.radius);
    gradient.addColorStop(0, planet.color);
    gradient.addColorStop(1, planet.band);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = planet.band;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(0, -planet.radius * 0.3, planet.radius * 0.85, 0.4, Math.PI - 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, planet.radius * 0.35, planet.radius * 0.8, Math.PI + 0.5, Math.PI * 2 - 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (const crater of planet.craters) {
      ctx.beginPath();
      ctx.arc(crater.dx, crater.dy, crater.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.surveyed) {
      ctx.strokeStyle = '#7dff9a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7dff9a';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ SURVEYED', 0, -planet.radius - 10);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(planet.name, 0, -planet.radius - 12);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#bcd0ff';
      ctx.fillText(`${planet.kind} · ${planet.resource}`, 0, planet.radius + 20);
    }
    if (planet.scanProgress > 0 && !planet.surveyed) {
      ctx.strokeStyle = '#7dd7ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius + 14, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7dd7ff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`SCANNING ${Math.round(planet.scanProgress * 100)}%`, 0, -planet.radius - 28);
    }
    ctx.restore();
  }

  function drawAsteroids(world, camera) {
    ctx.fillStyle = '#8a7f72';
    for (const rock of world.asteroids) {
      const x = rock.x - camera.x;
      const y = rock.y - camera.y;
      if (x < -30 || x > canvas.width + 30 || y < -30 || y > canvas.height + 30) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.rot + world.time * rock.spin * 0.2);
      ctx.beginPath();
      ctx.moveTo(-rock.r, -rock.r * 0.5);
      ctx.lineTo(-rock.r * 0.4, -rock.r);
      ctx.lineTo(rock.r * 0.7, -rock.r * 0.6);
      ctx.lineTo(rock.r, rock.r * 0.3);
      ctx.lineTo(rock.r * 0.3, rock.r);
      ctx.lineTo(-rock.r * 0.6, rock.r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAnomalies(world, camera) {
    for (const anomaly of world.anomalies) {
      if (anomaly.resolved) continue;
      const x = anomaly.x - camera.x;
      const y = anomaly.y - camera.y;
      const pulse = 0.6 + 0.4 * Math.sin(anomaly.pulse);
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(255, 120, 220, ${0.5 + 0.4 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, anomaly.radius * pulse + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff78dc';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb3ec';
      ctx.fillText('? ANOMALY', 0, -anomaly.radius - 10);
      ctx.restore();
    }
  }

  function drawCells(world, camera) {
    for (const cell of world.cells) {
      if (cell.taken) continue;
      const x = cell.x - camera.x;
      const y = cell.y - camera.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#39d98a';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#062b18';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('F', 0, 4);
      ctx.restore();
    }
  }

  function drawBeacon(world, camera) {
    if (!world.beacon) return;
    const x = world.beacon.x - camera.x;
    const y = world.beacon.y - camera.y;
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(125, 215, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(world.ship.x - camera.x, world.ship.y - camera.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7dd7ff';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x + 18, y);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y + 18);
    ctx.stroke();
    ctx.restore();
  }

  function drawShip(world, camera, dt) {
    const ship = world.ship;
    const x = ship.x - camera.x;
    const y = ship.y - camera.y;
    if (ship.thrusting) {
      for (let i = 0; i < 3; i += 1) {
        particles.push({
          x: x - Math.cos(ship.angle) * 16,
          y: y - Math.sin(ship.angle) * 16,
          vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 40,
          vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 40,
          life: 0.5,
        });
      }
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life * 1.6;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-26 - Math.random() * 8, 0);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d7bff';
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (world.scanFlash > 0) {
      ctx.globalAlpha = world.scanFlash * 0.6;
      ctx.strokeStyle = '#7dff9a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 30 + (1 - world.scanFlash) * 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = 'rgba(5, 10, 24, 0.72)';
    ctx.strokeStyle = 'rgba(140, 180, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(world, screen) {
    const ship = world.ship;
    panel(14, 14, 300, 92);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('KESTREL · VELA SURVEY', 26, 36);
    ctx.fillStyle = '#9fb6e8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('FUEL', 26, 60);
    ctx.fillStyle = '#22304d';
    ctx.fillRect(70, 49, 180, 12);
    const fuelColor = ship.fuel > 30 ? '#39d98a' : '#ff5d5d';
    ctx.fillStyle = fuelColor;
    ctx.fillRect(70, 49, 180 * (ship.fuel / 100), 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${Math.round(ship.fuel)}%`, 256, 60);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`◈ ${world.credits} cr`, 26, 90);
    ctx.fillStyle = '#9fb6e8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`DATA ${world.surveyedCount}/6 worlds`, 130, 90);

    panel(canvas.width - 224, 14, 210, 64);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`SURVEYED ${world.surveyedCount} / 6`, canvas.width - 26, 38);
    ctx.fillStyle = '#9fb6e8';
    ctx.font = '13px system-ui, sans-serif';
    const minutes = Math.floor(world.time / 60);
    const seconds = Math.floor(world.time % 60).toString().padStart(2, '0');
    ctx.fillText(`T+ ${minutes}:${seconds}`, canvas.width - 26, 60);

    const logHeight = 24 + world.log.length * 18;
    panel(14, canvas.height - logHeight - 14, 520, logHeight);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd7ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('EXPEDITION LOG', 26, canvas.height - logHeight + 4);
    ctx.font = '13px system-ui, sans-serif';
    world.log.forEach((line, index) => {
      ctx.fillStyle = index === world.log.length - 1 ? '#ffffff' : '#9fb6e8';
      ctx.fillText(`› ${line}`, 26, canvas.height - logHeight + 26 + index * 18);
    });

    // Minimap, bottom right.
    const mapW = 200;
    const mapH = 134;
    const mapX = canvas.width - mapW - 14;
    const mapY = canvas.height - mapH - 14;
    panel(mapX, mapY, mapW, mapH);
    const sx = mapW / WORLD.width;
    const sy = mapH / WORLD.height;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(mapX + STATION.x * sx, mapY + STATION.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of world.planets) {
      ctx.fillStyle = planet.surveyed ? '#7dff9a' : planet.color;
      ctx.beginPath();
      ctx.arc(mapX + planet.x * sx, mapY + planet.y * sy, planet.surveyed ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mapX + ship.x * sx, mapY + ship.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(mapX + ship.x * sx, mapY + ship.y * sy, 6, 0, Math.PI * 2);
    ctx.stroke();

    if (screen === 'play' && world.scanTarget) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd7ff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`Hold E to scan ${world.scanTarget.name} — ${world.scanTarget.resource}`, canvas.width / 2, canvas.height - 24);
    }
    if (screen === 'play' && world.docked) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#39d98a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('DOCKED · refuelling…', canvas.width / 2, 130);
    }
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd7ff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('A  S P A C E  E X P L O R A T I O N  G A M E', canvas.width / 2, canvas.height / 2 - 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('VELA SURVEY', canvas.width / 2, canvas.height / 2 - 82);
    ctx.fillStyle = '#ffd166';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Chart six uncharted worlds. Mind your fuel. Bring the data home.', canvas.width / 2, canvas.height / 2 - 44);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      'W / ↑ — thrust      A D / ← → — steer      S / Space — brake',
      'E — scan a planet in range      Click — set a nav beacon',
      'Dock at Meridian Station to refuel · Fuel cells drift in the belt',
    ];
    lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, canvas.height / 2 + 8 + i * 26));
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('— Press ENTER to launch the Kestrel —', canvas.width / 2, canvas.height / 2 + 118);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Six worlds · three anomalies · one ship · seed ' + world.seed, canvas.width / 2, canvas.height - 24);
  }

  function drawEnd(world, won) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#7dff9a' : '#ff8a8a';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(won ? 'MISSION COMPLETE' : 'STRANDED', canvas.width / 2, canvas.height / 2 - 90);
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(world.endReason, canvas.width / 2, canvas.height / 2 - 48);
    const minutes = Math.floor(world.time / 60);
    const seconds = Math.floor(world.time % 60).toString().padStart(2, '0');
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`◈ ${world.credits} credits   ·   ${world.surveyedCount}/6 worlds surveyed   ·   T+ ${minutes}:${seconds}   ·   fuel ${Math.round(world.ship.fuel)}%`, canvas.width / 2, canvas.height / 2 + 2);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R to fly again', canvas.width / 2, canvas.height / 2 + 52);
  }

  function draw(world, screen, dt) {
    const camera = cameraFor(world);
    drawBackground(world, camera);
    drawStation(world, camera);
    for (const planet of world.planets) drawPlanet(world, camera, planet);
    drawAsteroids(world, camera);
    drawAnomalies(world, camera);
    drawCells(world, camera);
    drawBeacon(world, camera);
    drawShip(world, camera, dt);
    if (screen === 'play') drawHud(world, screen);
    else if (screen === 'title') drawTitle(world);
    else if (screen === 'complete') { drawHud(world, screen); drawEnd(world, true); }
    else if (screen === 'stranded') { drawHud(world, screen); drawEnd(world, false); }
  }

  return { draw, resize };
}
