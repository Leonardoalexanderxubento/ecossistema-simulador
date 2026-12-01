import { Tile } from '../sim/terrain';

export type Tool = 'inspect' | 'water' | 'grass' | 'wall';

/** Terreno que cada ferramenta de pincel desenha. */
export const TOOL_TILE: Record<Exclude<Tool, 'inspect'>, Tile> = {
  water: Tile.Water,
  grass: Tile.Grass,
  wall: Tile.Wall,
};

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: 'inspect', label: 'Inspecionar', hint: 'Clique num animal para ver os genes dele' },
  { id: 'water', label: 'Água', hint: 'Desenhe lagos e rios' },
  { id: 'grass', label: 'Capim', hint: 'Plante capim (também apaga água e muros)' },
  { id: 'wall', label: 'Muro', hint: 'Separe populações com uma barreira' },
];

export interface ToolState {
  tool: Tool;
  brushSize: number;
}

/** Barra de ferramentas embaixo do mapa: inspecionar ou pintar o terreno. */
export class Toolbar {
  constructor(
    private readonly root: HTMLElement,
    private readonly state: ToolState,
    private readonly onChange: () => void,
  ) {
    root.innerHTML = `
      <div class="seg-group" role="group" aria-label="Ferramenta">
        ${TOOLS.map((t) => `<button class="seg" data-tool="${t.id}" title="${t.hint}">${t.label}</button>`).join('')}
      </div>
      <label class="brush">Pincel
        <input id="brush-size" type="range" min="1" max="8" step="1" value="${state.brushSize}" aria-label="Tamanho do pincel" />
      </label>
      <span class="tool-hint" id="tool-hint"></span>`;
    root.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.tool = btn.dataset.tool as Tool;
        this.sync();
      }),
    );
    const size = root.querySelector<HTMLInputElement>('#brush-size')!;
    size.addEventListener('input', () => (state.brushSize = Number(size.value)));
    this.sync();
  }

  sync(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.tool === this.state.tool));
    });
    this.root.querySelector('#tool-hint')!.textContent = TOOLS.find((t) => t.id === this.state.tool)!.hint;
    this.root.classList.toggle('painting', this.state.tool !== 'inspect');
    this.onChange();
  }
}
