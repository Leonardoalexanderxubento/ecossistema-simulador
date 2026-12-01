/**
 * Confere, sem interface, se cada cenário mostra o que promete.
 *
 *   npm run scenarios
 */
import { WORLD_SIZE } from '../src/config';
import { YEAR } from '../src/sim/climate';
import { SCENARIOS, WOLF_RELEASE_TICK, createWorld } from '../src/sim/scenarios';
import type { World } from '../src/sim/world';

const seeds = [42, 7, 123, 5, 99];
const shrubs = (w: World) => w.plants.shrubs.reduce((n, v) => n + v, 0);
const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

console.log('Reintrodução de lobos: média do ano antes da soltura vs. anos 4 e 5');
for (const seed of seeds) {
  const w = createWorld(SCENARIOS.lobos, { ...WORLD_SIZE, seed });
  const before = { deer: [] as number[], shrubs: [] as number[] };
  const after = { deer: [] as number[], shrubs: [] as number[], wolves: [] as number[] };
  for (let t = 0; t < YEAR * 5; t++) {
    w.step();
    if (t % 300 !== 0) continue;
    if (t >= WOLF_RELEASE_TICK - YEAR && t < WOLF_RELEASE_TICK) {
      before.deer.push(w.count('deer'));
      before.shrubs.push(shrubs(w));
    } else if (t >= WOLF_RELEASE_TICK + YEAR) {
      after.deer.push(w.count('deer'));
      after.shrubs.push(shrubs(w));
      after.wolves.push(w.count('wolf'));
    }
  }
  console.log(
    `  semente ${seed}: cervos ${avg(before.deer).toFixed(0)} → ${avg(after.deer).toFixed(0)}, ` +
      `arbustos ${avg(before.shrubs).toFixed(0)} → ${avg(after.shrubs).toFixed(0)}, lobos depois ${avg(after.wolves).toFixed(1)}`,
  );
}

console.log('Ilha sem predadores vs. completo: genes médios dos coelhos no ano 6');
for (const seed of seeds) {
  const line = (['ilha', 'padrao'] as const).map((id) => {
    const w = createWorld(SCENARIOS[id], { ...WORLD_SIZE, seed });
    for (let t = 0; t < YEAR * 6; t++) w.step();
    const s = w.stats('rabbit');
    return `${id} vel ${s.traits.speed.toFixed(3)} vis ${s.traits.vision.toFixed(1)} (${s.count}, predadores ${w.count('fox') + w.count('wolf')})`;
  });
  console.log(`  semente ${seed}: ${line.join(' | ')}`);
}

console.log('Dois mundos: coelhos de cada lado no ano 6');
for (const seed of seeds) {
  const w = createWorld(SCENARIOS.muralha, { ...WORLD_SIZE, seed });
  for (let t = 0; t < YEAR * 6; t++) w.step();
  const mid = w.terrain.cols / 2;
  const side = (left: boolean) => {
    const r = w.animals.filter((a) => a.alive && a.species === 'rabbit' && a.x < mid === left);
    if (r.length === 0) return 'nenhum coelho';
    return `${r.length} vel ${avg(r.map((a) => a.traits.speed)).toFixed(3)} vis ${avg(r.map((a) => a.traits.vision)).toFixed(1)} tam ${avg(r.map((a) => a.traits.size)).toFixed(2)}`;
  };
  const predLeft = w.animals.filter((a) => a.alive && (a.species === 'fox' || a.species === 'wolf') && a.x < mid).length;
  console.log(`  semente ${seed}: esquerda ${side(true)} | direita ${side(false)} | predadores à esquerda: ${predLeft}`);
}
