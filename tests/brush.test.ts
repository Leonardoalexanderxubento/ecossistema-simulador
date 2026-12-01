import { describe, expect, it } from 'vitest';
import { Tile } from '../src/sim/terrain';
import { World, defaultSettings } from '../src/sim/world';

const options = { cols: 80, rows: 50, seed: 12, rabbits: 60, foxes: 4, deer: 10, wolves: 0 };

function shoreIsReal(world: World): boolean {
  const { terrain } = world;
  for (let i = 0; i < terrain.tiles.length; i++) {
    const t = terrain.nearestShore[i];
    if (t < 0) continue;
    if (terrain.shore[t] !== 1 || !terrain.walkable(t % terrain.cols, Math.floor(t / terrain.cols))) return false;
  }
  return true;
}

describe('pincel', () => {
  it('nenhum animal fica dentro da água ou do muro depois de pintar', () => {
    const world = new World(options);
    world.paintLine(5, 25, 75, 25, 4, Tile.Water);
    world.paintLine(40, 2, 40, 48, 2, Tile.Wall);
    for (const a of world.animals) if (a.alive) expect(world.terrain.walkable(a.cellX, a.cellY)).toBe(true);
    for (let i = 0; i < 300; i++) world.step();
    for (const a of world.animals) if (a.alive) expect(world.terrain.walkable(a.cellX, a.cellY)).toBe(true);
  });

  it('as margens são recalculadas: um lago novo vira lugar para beber', () => {
    const world = new World(options);
    world.paint(20, 20, 3, Tile.Water);
    expect(shoreIsReal(world)).toBe(true);
    const near = world.terrain.nearestShore[world.terrain.index(20, 26)];
    const nx = near % world.terrain.cols;
    const ny = Math.floor(near / world.terrain.cols);
    expect(Math.hypot(nx - 20, ny - 20)).toBeLessThan(6);
  });

  it('muro não conta como margem e bloqueia a passagem', () => {
    const world = new World(options);
    world.paint(30, 30, 2, Tile.Wall);
    expect(world.terrain.walkable(30, 30)).toBe(false);
    expect(world.terrain.shore[world.terrain.index(30, 30)]).toBe(0);
    expect(shoreIsReal(world)).toBe(true);
  });

  it('um muro de ponta a ponta mantém as populações separadas', () => {
    const world = new World({ ...options, foxes: 0, rabbits: 80, deer: 0 }, { ...defaultSettings(), migration: false });
    world.paintLine(40, -2, 40, 52, 1, Tile.Wall);
    const side = new Map(world.animals.map((a) => [a.id, a.x < 40]));
    for (let i = 0; i < 1500; i++) world.step();
    for (const a of world.animals) {
      if (!a.alive || !side.has(a.id)) continue;
      expect(a.x < 40).toBe(side.get(a.id));
    }
  });

  it('capim pintado sobre a areia cresce', () => {
    const world = new World({ ...options, rabbits: 0, foxes: 0, deer: 0 });
    const { terrain } = world;
    const sand = terrain.tiles.findIndex((t) => t === Tile.Sand);
    const x = sand % terrain.cols;
    const y = Math.floor(sand / terrain.cols);
    world.paint(x + 0.5, y + 0.5, 0.5, Tile.Grass);
    expect(terrain.tiles[sand]).toBe(Tile.Grass);
    for (let i = 0; i < 1000; i++) world.step();
    expect(world.plants.biomass[sand]).toBeGreaterThan(0.2);
  });

  it('apagar todos os lagos desliga a sede em vez de matar todo mundo', () => {
    const world = new World({ ...options, foxes: 0 });
    for (let y = 0; y < 50; y++) world.paintLine(0, y + 0.5, 80, y + 0.5, 1, Tile.Grass);
    expect(world.terrain.hasShore()).toBe(false);
    for (let i = 0; i < 2500; i++) world.step();
    expect(world.deaths.rabbit.thirst).toBe(0);
  });
});
