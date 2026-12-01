import './style.css';
import { WORLD_SIZE } from './config';
import { Renderer } from './render/renderer';
import type { Animal } from './sim/animal';
import type { Gene } from './sim/genes';
import { randomSeed } from './sim/random';
import { SPECIES_LIST, type Species } from './sim/species';
import { Tile } from './sim/terrain';
import { SCENARIOS, createWorld, isScenarioId, meanTraits, scenarioSettings, type ScenarioId } from './sim/scenarios';
import type { World, WorldSettings } from './sim/world';
import { History } from './ui/history';
import { Panel, type AppControls, type PanelStats } from './ui/panel';
import { TOOL_TILE, Toolbar, type ToolState } from './ui/toolbar';

const { cols: COLS, rows: ROWS } = WORLD_SIZE;
const CELL = 6;
const TICKS_PER_SECOND = 30;
/** Tempo máximo de simulação por quadro, para a tela nunca travar. */
const FRAME_BUDGET_MS = 28;

class App implements AppControls {
  scenario: ScenarioId = scenarioFromUrl();
  readonly settings: WorldSettings = scenarioSettings(SCENARIOS[this.scenario]);
  world!: World;
  renderer!: Renderer;
  history!: History;
  seed = 0;
  paused = false;
  speed = 1;
  focusGene: Gene = 'speed';
  colorAnimals = true;
  selected: Animal | null = null;
  private grassCells = 0;
  private panel?: Panel;
  readonly tools: ToolState = { tool: 'inspect', brushSize: 2 };
  /** Último ponto da pincelada em andamento (em células). */
  private stroke: { x: number; y: number } | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    panelRoot: HTMLElement,
    toolsRoot: HTMLElement,
  ) {
    this.newWorld(seedFromUrl());
    this.panel = new Panel(panelRoot, this);
    new Toolbar(toolsRoot, this.tools, () => canvas.classList.toggle('painting', this.tools.tool !== 'inspect'));
    this.refreshPanel();
    this.bindPointer();
  }

  /** Clique inspeciona; arrastar com uma ferramenta de pincel redesenha o terreno. */
  private bindPointer(): void {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      const p = this.toCell(e);
      if (this.tools.tool === 'inspect') {
        this.select(p.x, p.y);
        return;
      }
      c.setPointerCapture(e.pointerId);
      this.stroke = p;
      this.paint(p, p);
    });
    c.addEventListener('pointermove', (e) => {
      const p = this.toCell(e);
      this.renderer.brush = this.tools.tool === 'inspect' ? null : { ...p, r: this.tools.brushSize };
      if (!this.stroke) return;
      this.paint(this.stroke, p);
      this.stroke = p;
    });
    const end = () => (this.stroke = null);
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', () => (this.renderer.brush = null));
  }

  private toCell(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * COLS, y: ((e.clientY - rect.top) / rect.height) * ROWS };
  }

  private paint(from: { x: number; y: number }, to: { x: number; y: number }): void {
    const tool = this.tools.tool;
    if (tool === 'inspect') return;
    if (this.world.paintLine(from.x, from.y, to.x, to.y, this.tools.brushSize, TOOL_TILE[tool]) > 0) {
      this.renderer.refreshTerrain();
      this.countGrass();
    }
  }

  private countGrass(): void {
    this.grassCells = this.world.terrain.tiles.reduce((n, t) => n + (t === Tile.Grass ? 1 : 0), 0);
  }

  get tick(): number {
    return this.world.tick;
  }

  get climate() {
    return this.world.climate;
  }

  newWorld(seed: number = randomSeed()): void {
    this.seed = seed;
    this.world = createWorld(SCENARIOS[this.scenario], { cols: COLS, rows: ROWS, seed }, this.settings);
    this.renderer = new Renderer(this.canvas, this.world, CELL);
    this.history = new History();
    this.selected = null;
    this.countGrass();
    this.history.record(this.world, this.grassCells);
    const url = new URL(location.href);
    url.searchParams.set('seed', String(seed));
    url.searchParams.set('cenario', this.scenario);
    history.replaceState(null, '', url);
    this.refreshPanel();
  }

  /** Troca de cenário: parâmetros voltam ao padrão do cenário e o mundo recomeça com a mesma semente. */
  setScenario(id: ScenarioId): void {
    this.scenario = id;
    const fresh = scenarioSettings(SCENARIOS[id]);
    Object.assign(this.settings.plants, fresh.plants);
    Object.assign(this.settings.mutation, fresh.mutation);
    this.settings.seasons = fresh.seasons;
    this.settings.thirst = fresh.thirst;
    this.settings.migration = fresh.migration;
    this.panel?.syncSettings();
    this.newWorld(this.seed);
  }

  events() {
    return this.world.log;
  }

  sides() {
    if (this.scenario !== 'muralha') return null;
    const mid = COLS / 2;
    const side = (left: boolean) => {
      const r = this.world.animals.filter((a) => a.alive && a.species === 'rabbit' && a.x < mid === left);
      return { count: r.length, traits: r.length > 0 ? meanTraits(r) : null };
    };
    return { left: side(true), right: side(false) };
  }

  private refreshPanel(): void {
    this.panel?.updateStats();
    this.panel?.drawCharts();
  }

  addAnimals(species: Species, n: number): void {
    for (let i = 0; i < n; i++) this.world.spawnRandom(species);
  }

  stats(): PanelStats {
    const w = this.world;
    const counts = {} as Record<Species, number>;
    const generations = {} as Record<Species, number>;
    for (const species of SPECIES_LIST) {
      const s = w.stats(species);
      counts[species] = s.count;
      generations[species] = s.maxGeneration;
    }
    return {
      counts,
      generations,
      plantCover: this.grassCells > 0 ? w.plants.total() / this.grassCells : 0,
      migrations: w.migrations,
      eaten: SPECIES_LIST.reduce((n, sp) => n + w.deaths[sp].eaten, 0),
      thirst: SPECIES_LIST.reduce((n, sp) => n + w.deaths[sp].thirst, 0),
    };
  }

  /** Seleciona o animal mais próximo do clique. */
  private select(x: number, y: number): void {
    let best: Animal | null = null;
    let bestDist = 3 * 3;
    for (const a of this.world.animals) {
      if (!a.alive) continue;
      const d = (a.x - x) ** 2 + (a.y - y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    this.selected = best;
    this.panel?.updateStats();
  }

  // Passo fixo: a simulação avança no mesmo ritmo em qualquer monitor.
  private accumulator = 0;
  private last = performance.now();
  private frameCount = 0;

  frame = (now: number): void => {
    const stepMs = 1000 / (TICKS_PER_SECOND * this.speed);
    if (!this.paused) {
      this.accumulator += Math.min(now - this.last, 250);
      const start = performance.now();
      while (this.accumulator >= stepMs) {
        this.world.step();
        this.history.record(this.world, this.grassCells);
        this.accumulator -= stepMs;
        if (performance.now() - start > FRAME_BUDGET_MS) {
          this.accumulator = 0;
          break;
        }
      }
    }
    this.last = now;

    this.renderer.colorBy = this.colorAnimals ? this.focusGene : null;
    this.renderer.selected = this.selected;
    this.renderer.draw();

    this.frameCount++;
    if (this.frameCount % 6 === 0) this.panel?.updateStats();
    if (this.frameCount % 20 === 0) this.panel?.drawCharts();
    requestAnimationFrame(this.frame);
  };
}

function scenarioFromUrl(): ScenarioId {
  const id = new URLSearchParams(location.search).get('cenario');
  return isScenarioId(id) ? id : 'padrao';
}

function seedFromUrl(): number | undefined {
  const raw = new URLSearchParams(location.search).get('seed');
  if (raw === null) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.abs(Math.floor(n)) >>> 0 : undefined;
}

const app = new App(
  document.querySelector<HTMLCanvasElement>('#world')!,
  document.querySelector<HTMLElement>('#panel')!,
  document.querySelector<HTMLElement>('#tools')!,
);
requestAnimationFrame(app.frame);

// Em desenvolvimento, expõe a aplicação no console para depurar (`app.world`).
if (import.meta.env.DEV) Object.assign(window, { app });
