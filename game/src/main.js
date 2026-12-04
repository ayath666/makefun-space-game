// Vela Survey: the game loop and wiring. Opens on the title screen, launches
// on Enter, steps the world at a fixed 60 Hz, and draws every frame.
// ?shot=start|play|end&seed=N stages a screenshot scene instead of playing.
// Press P any time to save the current frame as a JPEG screenshot.
import { STEP } from './config.js';
import { createInput, endFrame, readControls, wasPressed } from './input.js';
import { createRenderer } from './render.js';
import { SOUNDS, toggleMute, unlockAudio } from './audio.js';
import { createWorld, startExpedition, stepWorld, EVENT_ANOMALY, EVENT_CELL, EVENT_COMPLETE, EVENT_DOCKED, EVENT_STRANDED, EVENT_SURVEYED } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shotName = params.get('shot');
const snap = params.get('snap') === '1';

const renderer = createRenderer(canvas);
const input = createInput(canvas);

let world = createWorld(seed);
let screen = 'title';
let lastStatus = '';

if (shotName) {
  const staged = stageShot(shotName, seed);
  world = staged.world;
  screen = staged.screen;
  document.title = `Vela Survey — ${shotName}`;
}

function setStatus(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

/** Save the current canvas frame as a JPEG download. */
function saveScreenshot() {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const name = shotName ? `${shotName === 'start' ? '1-start' : shotName === 'play' ? '2-play' : '3-end'}.jpg` : 'vela-survey.jpg';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, 'image/jpeg', 0.88);
}

function playEvents(events) {
  if (events & EVENT_SURVEYED) SOUNDS.survey();
  if (events & EVENT_ANOMALY) SOUNDS.anomaly();
  if (events & EVENT_CELL) SOUNDS.cell();
  if (events & EVENT_DOCKED) SOUNDS.dock();
  if (events & EVENT_COMPLETE) SOUNDS.complete();
  if (events & EVENT_STRANDED) SOUNDS.stranded();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (frame.last ?? now)) / 1000 || STEP);
  frame.last = now;

  if (!shotName) {
    unlockAudio();
    if (screen === 'title' && wasPressed(input, 'Enter')) {
      world = startExpedition(world);
      screen = 'play';
      SOUNDS.click();
      setStatus('Expedition launched. Survey six worlds.');
    } else if ((screen === 'complete' || screen === 'stranded') && wasPressed(input, 'KeyR')) {
      world = createWorld(seed);
      screen = 'title';
      SOUNDS.click();
    }
    if (wasPressed(input, 'KeyM')) toggleMute();
    if (wasPressed(input, 'KeyP')) saveScreenshot();

    if (screen === 'play') {
      const controls = readControls(input);
      if (input.mouse.clicked) {
        // Convert the click to world coordinates with the current camera.
        const camX = Math.max(0, Math.min(world.ship.x - canvas.width / 2, 3600 - canvas.width));
        const camY = Math.max(0, Math.min(world.ship.y - canvas.height / 2, 2400 - canvas.height));
        world.beacon = { x: input.mouse.clickX + camX, y: input.mouse.clickY + camY };
        SOUNDS.click();
      }
      const events = stepWorld(world, dt, controls);
      playEvents(events);
      if (world.state === 'complete') screen = 'complete';
      else if (world.state === 'stranded') screen = 'stranded';
      setStatus(`Fuel ${Math.round(world.ship.fuel)} percent. ${world.surveyedCount} of 6 worlds surveyed. ${world.credits} credits.`);
    }
    world.time += screen === 'play' ? 0 : dt * 0.2;
  }

  renderer.draw(world, screen, dt);
  endFrame(input);
}

requestAnimationFrame(frame);
if (snap && shotName) setTimeout(saveScreenshot, 800);
