import { describe, expect, it } from 'vitest';
import { SCENARIOS, WOLF_RELEASE_TICK, createWorld } from '../src/sim/scenarios';
import { Tile } from '../src/sim/terrain';

const base = { cols: 120, rows: 76, seed: 8 };

describe('cenários', () => {
  it('reintrodução: nenhum lobo antes da soltura, lobos logo depois, com aviso no registro', () => {
    const world = createWorld(SCENARIOS.lobos, base);
    for (let t = 0; t < WOLF_RELEASE_TICK; t++) world.step();
    expect(world.count('wolf')).toBe(0);
    world.step();
    expect(world.count('wolf')).toBeGreaterThan(0);
    expect(world.log.map((e) => e.message).join()).toMatch(/lobos foram soltos/);
  });

  it('ilha sem predadores continua sem predadores (migração não os traz)', () => {
    const world = createWorld(SCENARIOS.ilha, base);
    for (let t = 0; t < 4000; t++) world.step();
    expect(world.count('fox') + world.count('wolf')).toBe(0);
    expect(world.count('rabbit')).toBeGreaterThan(0);
  });

  it('dois mundos: muro de ponta a ponta, água dos dois lados e raposas só à direita', () => {
    const world = createWorld(SCENARIOS.muralha, base);
    const { terrain } = world;
    const mid = Math.floor(terrain.cols / 2);
    for (let y = 0; y < terrain.rows; y++) {
      const row = [mid - 1, mid, mid + 1].map((x) => terrain.tileAt(x, y));
      expect(row).toContain(Tile.Wall);
    }
    let left = false;
    let right = false;
    for (let i = 0; i < terrain.shore.length; i++) {
      if (!terrain.shore[i]) continue;
      if (i % terrain.cols < mid) left = true;
      else right = true;
    }
    expect(left && right).toBe(true);
    for (let t = 0; t < 3000; t++) world.step();
    for (const a of world.animals) if (a.alive && a.species === 'fox') expect(a.x).toBeGreaterThan(mid);
  });

  it('a mesma semente e o mesmo cenário reproduzem a mesma história', () => {
    const run = () => {
      const w = createWorld(SCENARIOS.muralha, base);
      for (let t = 0; t < 1500; t++) w.step();
      return [w.count('rabbit'), w.count('fox'), w.count('deer'), w.plants.total()];
    };
    expect(run()).toEqual(run());
  });
});
