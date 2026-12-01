import { INITIAL_POPULATION } from '../config';
import type { Animal, Traits } from './animal';
import { YEAR } from './climate';
import { GENES } from './genes';
import { SPECIES, type Species } from './species';
import { Tile } from './terrain';
import { World, defaultSettings, type WorldOptions, type WorldSettings } from './world';

export type ScenarioId = 'padrao' | 'lobos' | 'ilha' | 'muralha';

export interface Scenario {
  id: ScenarioId;
  name: string;
  /** Explicação curta mostrada no painel: o que observar. */
  description: string;
  population: Pick<WorldOptions, 'rabbits' | 'foxes' | 'deer' | 'wolves'>;
  /** Ajustes em cima dos parâmetros padrão. */
  settings?: (s: WorldSettings) => void;
  /** Roda antes do primeiro tick (ex.: desenhar um muro). */
  setup?: (world: World) => void;
}

/** Quando os lobos são soltos no cenário de reintrodução: início do ano 3. */
export const WOLF_RELEASE_TICK = YEAR * 2;
const RELEASED_WOLVES = 8;

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  padrao: {
    id: 'padrao',
    name: 'Ecossistema completo',
    description: 'Todas as espécies juntas. Veja os ciclos de predador e presa e a corrida armamentista nos genes.',
    population: INITIAL_POPULATION,
  },
  lobos: {
    id: 'lobos',
    name: 'Reintrodução de lobos',
    description:
      'Inspirado em Yellowstone (EUA), onde os lobos voltaram em 1995. Sem lobos, os cervos se multiplicam e devoram os arbustos. ' +
      `No início do ano 3, ${RELEASED_WOLVES} lobos são soltos. Em muitos mundos os cervos caem e os arbustos voltam (efeito cascata); ` +
      'em outros, os lobos preferem os coelhos e quase nada muda para os cervos. Teste outras sementes.',
    population: { ...INITIAL_POPULATION, wolves: 0, deer: 40 },
    setup(world) {
      world.schedule({
        tick: WOLF_RELEASE_TICK,
        message: `${RELEASED_WOLVES} lobos foram soltos no parque`,
        run(w) {
          for (let i = 0; i < RELEASED_WOLVES; i++) {
            const wolf = w.spawnRandom('wolf');
            if (!wolf) continue;
            wolf.age = SPECIES.wolf.maturityAge;
            wolf.energy = SPECIES.wolf.maxEnergy * wolf.traits.size * 0.8;
          }
        },
      });
    },
  },
  ilha: {
    id: 'ilha',
    name: 'Ilha sem predadores',
    description:
      'Só coelhos e cervos. Sem ninguém de quem fugir, enxergar longe vira desperdício de energia e a visão encolhe ao longo das gerações. ' +
      'A velocidade não: correr também serve para chegar antes ao capim.',
    population: { ...INITIAL_POPULATION, foxes: 0, wolves: 0 },
  },
  muralha: {
    id: 'muralha',
    name: 'Dois mundos',
    description:
      'Um muro divide o mapa, e as raposas vivem só do lado direito. Separados, os coelhos de cada lado seguem caminhos diferentes: ' +
      'à esquerda ficam pequenos, rápidos e de visão curta (correr atrás de capim é o que conta); à direita ficam maiores, ' +
      'mais difíceis de abater, e enxergam mais longe para ver a raposa a tempo. A diferença costuma ficar clara a partir do ano 4.',
    population: { ...INITIAL_POPULATION, foxes: 0, wolves: 0 },
    setup(world) {
      const { cols, rows } = world.terrain;
      const mid = cols / 2;
      world.paintLine(mid, -2, mid, rows + 2, 1, Tile.Wall);
      // Cada lado precisa de água, senão um deles morre de sede.
      for (const x of [cols / 4, (cols * 3) / 4]) {
        if (!hasShoreBetween(world, x < mid ? 0 : mid + 1, x < mid ? mid - 1 : cols)) {
          world.paint(x, rows / 2, 4, Tile.Water);
        }
      }
      // Raposas só do lado direito, inclusive os que chegarem migrando.
      const right = (x: number) => x > mid + 1;
      world.habitat.fox = right;
      for (let i = 0; i < 5; i++) world.spawnRandom('fox');
      // A migração normal olha o mapa todo; aqui cada lado é um mundo à parte.
      sideMigration(world, 'rabbit', (x) => x < mid - 1);
      sideMigration(world, 'rabbit', right);
    },
  },
};

export const SCENARIO_LIST = Object.values(SCENARIOS);

export function isScenarioId(id: string | null): id is ScenarioId {
  return id !== null && id in SCENARIOS;
}

/** Parâmetros padrão com os ajustes do cenário (sempre a partir do zero). */
export function scenarioSettings(scenario: Scenario): WorldSettings {
  const settings = defaultSettings();
  scenario.settings?.(settings);
  return settings;
}

/**
 * Cria o mundo do cenário. Tudo depende só da semente, então a mesma
 * semente com o mesmo cenário reproduz exatamente a mesma história.
 */
export function createWorld(
  scenario: Scenario,
  base: Pick<WorldOptions, 'cols' | 'rows' | 'seed'>,
  settings: WorldSettings = scenarioSettings(scenario),
): World {
  const world = new World({ ...base, ...scenario.population }, settings);
  scenario.setup?.(world);
  return world;
}

/**
 * Para não deixar a espécie sumir de um lado do muro: migrantes chegam só
 * por ali, parecidos com a última população conhecida *daquele* lado.
 */
function sideMigration(world: World, species: Species, side: (x: number) => boolean): void {
  let lastTraits: Traits | undefined;
  const check = (tick: number) =>
    world.schedule({
      tick,
      message: '',
      run(w) {
        const here = w.animals.filter((a) => a.alive && a.species === species && side(a.x));
        if (here.length >= 8) lastTraits = meanTraits(here);
        if (here.length < SIDE_MIGRATION.threshold) {
          for (let i = 0; i < SIDE_MIGRATION.migrants; i++) w.spawnRandom(species, lastTraits, (x) => side(x));
        }
        check(tick + SIDE_MIGRATION.interval);
      },
    });
  check(SIDE_MIGRATION.interval);
}

/** Média dos genes de um grupo de animais. */
export function meanTraits(animals: readonly Animal[]): Traits {
  const sum: Traits = { speed: 0, vision: 0, size: 0 };
  for (const a of animals) for (const g of GENES) sum[g] += a.traits[g];
  for (const g of GENES) sum[g] /= Math.max(1, animals.length);
  return sum;
}

const SIDE_MIGRATION = { interval: 900, threshold: 6, migrants: 8 };

function hasShoreBetween(world: World, x0: number, x1: number): boolean {
  const { terrain } = world;
  for (let i = 0; i < terrain.shore.length; i++) {
    const x = i % terrain.cols;
    if (terrain.shore[i] === 1 && x >= x0 && x < x1) return true;
  }
  return false;
}
