import { Animal, type Traits } from './animal';
import { climateAt, type Climate } from './climate';
import { maxEnergy, releasePartner, updateHerbivore, updatePredator } from './behavior';
import { GENES, crossover, defaultMutation, founderTraits, type MutationSettings } from './genes';
import { Plants, defaultPlantSettings, type PlantSettings } from './plants';
import { Random } from './random';
import { SpatialHash } from './spatial';
import { SPECIES, SPECIES_LIST, isPredator, type Species } from './species';
import { Terrain, Tile } from './terrain';

export interface WorldOptions {
  cols: number;
  rows: number;
  seed: number;
  rabbits: number;
  foxes: number;
  deer?: number;
  wolves?: number;
}

export type DeathCause = 'starved' | 'old' | 'eaten' | 'thirst';

export interface WorldSettings {
  plants: PlantSettings;
  /** Se verdadeiro, migrantes chegam quando uma espécie quase desaparece. */
  migration: boolean;
  mutation: MutationSettings;
  /** Estações do ano: crescimento das plantas, frio e calor variam. */
  seasons: boolean;
  /** Os animais precisam beber água nos lagos. */
  thirst: boolean;
}

export function defaultSettings(): WorldSettings {
  return { plants: { ...defaultPlantSettings }, migration: true, mutation: { ...defaultMutation }, seasons: true, thirst: true };
}

/** Fração da energia máxima que a mãe nunca gasta com a ninhada. */
const MOTHER_RESERVE = 0.3;

/** A cada quantos ticks a migração é verificada, e abaixo de quantos animais. */
const MIGRATION_INTERVAL = 900;
const MIGRATION_THRESHOLD: Record<Species, number> = { rabbit: 6, fox: 3, deer: 3, wolf: 2 };
const MIGRANTS: Record<Species, number> = { rabbit: 8, fox: 4, deer: 4, wolf: 4 };

/** Um valor novo para cada espécie. */
function perSpecies<T>(make: () => T): Record<Species, T> {
  return Object.fromEntries(SPECIES_LIST.map((sp) => [sp, make()])) as Record<Species, T>;
}

/** Fertilidade mínima do capim desenhado com o pincel. */
const PAINTED_FERTILITY = 0.55;

/** A célula de terra firme mais próxima, procurando em anéis crescentes. */
function nearestLand(terrain: Terrain, x: number, y: number): [number, number] | null {
  for (let r = 1; r < 40; r++) {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (!terrain.walkable(x + dx, y + dy)) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = [x + dx, y + dy];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

export interface WorldEvent {
  tick: number;
  message: string;
  run: (world: World) => void;
}

export interface PopulationStats {
  count: number;
  /** Média de cada gene na população viva. */
  traits: Traits;
  maxGeneration: number;
}

/** Estado completo da simulação: terreno, vegetação e animais. */
export class World {
  readonly rng: Random;
  readonly terrain: Terrain;
  readonly plants: Plants;
  readonly settings: WorldSettings;
  animals: Animal[] = [];
  /** Índice espacial de cada espécie, reconstruído a cada tick. */
  readonly index: Record<Species, SpatialHash>;
  readonly deaths = perSpecies<Record<DeathCause, number>>(() => ({ starved: 0, old: 0, eaten: 0, thirst: 0 }));
  readonly bornTotal = perSpecies(() => 0);
  migrations = 0;
  /** Média dos genes da última população com tamanho razoável (usada por migrantes). */
  private lastKnownTraits: Partial<Record<Species, Traits>> = {};
  tick = 0;
  /** Clima do tick atual. */
  climate: Climate;
  /** Mapas sem lagos desligam a sede (ninguém teria onde beber). */
  private hasWater: boolean;
  private births: Animal[] = [];
  /** Onde cada espécie pode surgir (nascer no mapa ou migrar); sem regra, em qualquer grama. */
  readonly habitat: Partial<Record<Species, (x: number, y: number) => boolean>> = {};
  /** Acontecimentos agendados (cenários), em ordem de tick. */
  private events: WorldEvent[] = [];
  /** Acontecimentos que já ocorreram, para o painel mostrar. */
  readonly log: { tick: number; message: string }[] = [];
  /** Espécies que já tiveram algum animal neste mundo. */
  private readonly native = new Set<Species>();

  constructor(readonly options: WorldOptions, settings: WorldSettings = defaultSettings()) {
    this.rng = new Random(options.seed);
    this.terrain = new Terrain(options.cols, options.rows, this.rng);
    this.plants = new Plants(this.terrain, this.rng);
    this.settings = settings;
    this.climate = climateAt(0, settings.seasons);
    this.hasWater = this.terrain.hasShore();
    this.index = perSpecies(() => new SpatialHash(options.cols, options.rows));

    for (let i = 0; i < options.rabbits; i++) this.spawnRandom('rabbit');
    for (let i = 0; i < options.foxes; i++) this.spawnRandom('fox');
    for (let i = 0; i < (options.deer ?? 0); i++) this.spawnRandom('deer');
    for (let i = 0; i < (options.wolves ?? 0); i++) this.spawnRandom('wolf');
  }

  /** Cria um animal numa célula de grama aleatória. */
  spawnRandom(species: Species, base?: Traits, where = this.habitat[species]): Animal | null {
    for (let tries = 0; tries < 400; tries++) {
      const x = this.rng.int(0, this.terrain.cols - 1);
      const y = this.rng.int(0, this.terrain.rows - 1);
      if (this.terrain.tileAt(x, y) !== Tile.Grass || (where && !where(x, y))) continue;
      const cfg = SPECIES[species];
      const traits = founderTraits(species, this.rng, base);
      const animal = new Animal(species, x + 0.5, y + 0.5, traits, 0, 1, this.rng);
      animal.energy = maxEnergy(animal) * this.rng.range(0.5, 0.8);
      animal.hydration = this.rng.range(0.6, 1);
      animal.age = this.rng.int(0, cfg.maturityAge * 2);
      this.animals.push(animal);
      this.native.add(species);
      return animal;
    }
    return null;
  }

  step(): void {
    this.climate = climateAt(this.tick, this.settings.seasons);
    this.plants.step(this.rng, this.settings.plants, this.climate.growth);
    for (const species of SPECIES_LIST) {
      this.index[species].rebuild(this.animals.filter((a) => a.species === species));
    }

    for (const a of this.animals) {
      if (!a.alive) continue;
      if (isPredator(a.species)) updatePredator(this, a);
      else updateHerbivore(this, a);
      this.age(a);
    }

    if (this.births.length > 0) {
      this.animals.push(...this.births);
      this.births = [];
    }
    if (this.tick % 30 === 0) this.animals = this.animals.filter((a) => a.alive);
    if (this.tick % 300 === 0) this.rememberTraits();
    if (this.settings.migration && this.tick > 0 && this.tick % MIGRATION_INTERVAL === 0) this.migrate();
    while (this.events.length > 0 && this.events[0].tick <= this.tick) {
      const e = this.events.shift()!;
      e.run(this);
      if (e.message) this.log.push({ tick: this.tick, message: e.message });
    }
    this.tick++;
  }

  /** Agenda um acontecimento (ex.: soltar lobos) para um tick futuro. */
  schedule(event: WorldEvent): void {
    this.events.push(event);
    this.events.sort((a, b) => a.tick - b.tick);
  }

  private rememberTraits(): void {
    for (const species of SPECIES_LIST) {
      const s = this.stats(species);
      if (s.count >= 8) this.lastKnownTraits[species] = s.traits;
    }
  }

  /**
   * Traz alguns animais de fora do mapa se uma espécie está sumindo.
   * Eles se parecem com a última população conhecida, como se tivessem
   * evoluído em paralelo numa região vizinha.
   */
  private migrate(): void {
    for (const species of SPECIES_LIST) {
      // Só voltam espécies que já viveram neste mundo.
      if (!this.native.has(species)) continue;
      // Também chegam migrantes se sobrou só um sexo: a espécie não teria futuro.
      const s = this.sexes(species);
      if (s.male + s.female >= MIGRATION_THRESHOLD[species] && s.male > 0 && s.female > 0) continue;
      for (let i = 0; i < MIGRANTS[species]; i++) {
        const a = this.spawnRandom(species, this.lastKnownTraits[species]);
        if (a) a.age = SPECIES[species].maturityAge;
      }
      this.migrations++;
    }
  }

  private age(a: Animal): void {
    a.age++;
    if (a.cooldown > 0) a.cooldown--;
    const cfg = SPECIES[a.species];
    if (this.settings.thirst && this.hasWater) {
      a.hydration -= cfg.thirstRate * this.climate.heat;
      if (a.hydration <= 0) {
        this.kill(a, 'thirst');
        return;
      }
    }
    if (a.energy <= 0) this.kill(a, 'starved');
    else if (a.age > cfg.maxAge) this.kill(a, 'old');
  }

  /**
   * Pincel: redesenha o terreno num círculo. Água e muros apagam a
   * vegetação e empurram os animais para a terra firme mais próxima;
   * capim novo ganha um solo minimamente fértil. As margens (onde se bebe)
   * são recalculadas no fim. Devolve quantas células mudaram.
   */
  paint(cx: number, cy: number, radius: number, tile: Tile): number {
    return this.paintLine(cx, cy, cx, cy, radius, tile);
  }

  /**
   * Pincelada de (x0, y0) até (x1, y1): carimba o pincel em passos curtos
   * para não deixar buracos (um muro com falha deixaria os animais passarem).
   */
  paintLine(x0: number, y0: number, x1: number, y1: number, radius: number, tile: Tile): number {
    const r = Math.max(0.5, radius);
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(0.5, r * 0.5)));
    let changed = 0;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      changed += this.stamp(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, tile);
    }
    if (changed === 0) return 0;
    this.terrain.mapShores();
    this.hasWater = this.terrain.hasShore();
    if (tile === Tile.Water || tile === Tile.Wall) {
      this.evacuate((x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 + r + 1);
    }
    return changed;
  }

  private stamp(cx: number, cy: number, r: number, tile: Tile): number {
    const { terrain, plants } = this;
    let changed = 0;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if (!terrain.inBounds(x, y) || (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r + 0.5) continue;
        const i = terrain.index(x, y);
        if (terrain.tiles[i] === tile) continue;
        terrain.tiles[i] = tile;
        if (tile === Tile.Grass) {
          terrain.fertility[i] = Math.max(terrain.fertility[i], PAINTED_FERTILITY);
          terrain.height[i] = Math.max(terrain.height[i], 0.45);
        } else if (tile === Tile.Water) {
          terrain.height[i] = Math.min(terrain.height[i], 0.33);
        }
        plants.resetCell(i);
        changed++;
      }
    }
    return changed;
  }

  /** Tira de dentro da água ou do muro os animais que estavam na área pintada. */
  private evacuate(cx: number, cy: number, r: number): void {
    const { terrain } = this;
    for (const a of this.animals) {
      if (!a.alive || (a.x - cx) ** 2 + (a.y - cy) ** 2 > r * r) continue;
      if (terrain.walkable(a.cellX, a.cellY)) continue;
      const spot = nearestLand(terrain, a.cellX, a.cellY);
      if (spot) {
        a.x = spot[0] + 0.5;
        a.y = spot[1] + 0.5;
      } else {
        this.kill(a, 'starved');
      }
    }
  }

  kill(a: Animal, cause: DeathCause): void {
    a.alive = false;
    releasePartner(a);
    this.deaths[a.species][cause]++;
  }

  /**
   * Reprodução sexuada: a mãe carrega a ninhada e paga a maior parte da
   * energia; o pai contribui com pouco. Cada filhote recebe uma mistura
   * dos genes dos dois, com mutações. Mães maiores têm filhotes maiores,
   * que custam mais energia.
   */
  mate(mother: Animal, father: Animal): void {
    const cfg = SPECIES[mother.species];
    const size = mother.traits.size;
    const cost = cfg.energyPerChild * size;
    const litter = this.rng.int(cfg.litter[0], cfg.litter[1]);
    for (let i = 0; i < litter; i++) {
      // A mãe guarda uma reserva para sobreviver depois do parto.
      if (mother.energy - cost < maxEnergy(mother) * MOTHER_RESERVE) break;
      mother.energy -= cost;
      const child = new Animal(
        mother.species,
        mother.x + this.rng.range(-0.4, 0.4),
        mother.y + this.rng.range(-0.4, 0.4),
        crossover(mother.species, mother.traits, father.traits, this.rng, this.settings.mutation),
        cost,
        Math.max(mother.generation, father.generation) + 1,
        this.rng,
      );
      child.cooldown = cfg.maturityAge;
      if (!this.terrain.walkable(child.cellX, child.cellY)) {
        child.x = mother.x;
        child.y = mother.y;
      }
      this.births.push(child);
      this.bornTotal[mother.species]++;
      mother.children++;
      father.children++;
    }
    father.energy -= cfg.energyPerChild * 0.2 * father.traits.size;
    mother.cooldown = cfg.reproduceCooldown;
    father.cooldown = Math.round(cfg.reproduceCooldown * 0.35);
    releasePartner(mother);
  }

  /** Quantos machos e fêmeas vivos a espécie tem. */
  sexes(species: Species): Record<'male' | 'female', number> {
    const n = { male: 0, female: 0 };
    for (const a of this.animals) if (a.alive && a.species === species) n[a.sex]++;
    return n;
  }

  stats(species: Species): PopulationStats {
    const sums: Traits = { speed: 0, vision: 0, size: 0 };
    let count = 0;
    let maxGeneration = 0;
    for (const a of this.animals) {
      if (!a.alive || a.species !== species) continue;
      count++;
      for (const g of GENES) sums[g] += a.traits[g];
      if (a.generation > maxGeneration) maxGeneration = a.generation;
    }
    if (count > 0) for (const g of GENES) sums[g] /= count;
    return { count, traits: sums, maxGeneration };
  }

  count(species: Species): number {
    let n = 0;
    for (const a of this.animals) if (a.alive && a.species === species) n++;
    return n;
  }
}
