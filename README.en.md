# 🌿 Ecosystem Simulator

[Português](README.md) · **English**

**Plants, rabbits, deer, foxes and wolves evolving by natural selection, in real time, in the browser.**

Every animal is born male or female, with **speed**, **vision** and **size** genes inherited from both parents, with small mutations. Nobody programmed what the "best" animal is: whoever eats, drinks, escapes, finds a mate and breeds best leaves more offspring, and the population changes on its own over generations and seasons.

▶️ **[Open the simulator](https://leonardoalexanderxubento.github.io/ecossistema-simulador/)** (the interface is in Portuguese)

![Simulator running: map with lakes, grass and shrubs, rabbits, deer, foxes and wolves, and population charts with winters highlighted](docs/screenshot.jpg)

## Draw the world

The brush below the map lets you paint rivers and lakes, plant grass or raise walls while the simulation runs. A wall from edge to edge splits the populations, and each side starts evolving on its own.

![A river and a wall being drawn on the map while animals move around](docs/pincel.gif)

## Scenarios

| Scenario | What happens |
| --- | --- |
| **Full ecosystem** | All species together. |
| **Wolf reintroduction** | Inspired by [Yellowstone](https://en.wikipedia.org/wiki/History_of_wolves_in_Yellowstone), where wolves returned in 1995. Without wolves, deer multiply and strip the shrubs; at the start of year 3, eight wolves are released. In many worlds the deer drop and the shrubs recover (a trophic cascade); in others the wolves prefer rabbits and the deer barely change. |
| **Predator-free island** | Only rabbits and deer. Vision shrinks over the generations; speed does not, because running also gets you to the grass first. |
| **Two worlds** | A wall splits the map and foxes live only on the right. On the left, rabbits tend to become small, fast and short-sighted; on the right, larger and far-sighted. The difference usually becomes clear from year 4, but it fluctuates: at times the two sides look alike. The right side sometimes runs low on rabbits, and migrants arrive there so it never empties. The panel compares both sides. |

These descriptions are not guesses: `npm run scenarios` runs each scenario on several seeds and measures whether the effect shows up.

## What to watch for

- **Predator–prey cycles.** Rabbits multiply → foxes have food and multiply → rabbits crash → foxes starve → vegetation recovers → it all starts again. These are the oscillations described by the [Lotka–Volterra equations](https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations), emerging from individual rules alone.
- **Evolutionary arms race.** With foxes around, faster rabbits survive; with faster rabbits, only the fastest foxes eat. In the gene chart, both curves rise together.
- **Genes that stop paying off.** Without predators, seeing far only costs energy, and average rabbit vision shrinks over the generations (see the _Predator-free island_ scenario).
- **The rhythm of the seasons.** Rabbits boom in spring and summer and crash in autumn and winter, when grass nearly stops growing and the cold costs energy. Winters are shaded blue in the population chart.
- **Everyone in their niche.** Rabbits and deer compete for grass, but only deer reach the shrub leaves. Without that exclusive resource, one species always wiped out the other (the [competitive exclusion principle](https://en.wikipedia.org/wiki/Competitive_exclusion_principle)).
- **Ambush at the waterside.** Everyone needs to drink, so lake shores become meeting points, and hunting grounds.
- **Wolf packs.** Wolves travel together, and every wolf nearby raises the odds of a successful pounce. An adult deer is too much for a lone wolf, but feeds the whole pack for a long time.
- **Prey switching.** Wolves chase whatever prey they find first, so they hunt the abundant species more and spare the one that is becoming rare. This dampens the cycles.
- **Hiding places.** Rabbits and fawns inside dense thickets vanish from predators' sight. When deer eat the shrubs, they open up the cover and leave rabbits more exposed.
- **Sexual selection.** Females prefer large, well-fed males. In worlds with few predators, this can push average size up even when being large is costly.

Tip: use **10×** or **25×** speed, pick _Velocidade_ (speed) in the gene chart and let it run for a few minutes.

## How it works

| Element | Rules |
| --- | --- |
| **Terrain** | Generated with fractal value noise: lakes, beaches and fields. Moisture sets soil fertility. |
| **Grass** | Each cell has a biomass (0–1) that grows logistically and spreads to neighbours. Roots regrow after grazing. |
| **Shrubs** | Grow slowly, only on very fertile soil (the dark green patches), and lose their leaves in winter. Only deer can reach them. |
| **Rabbits** | Look for the cell with the most food within sight, graze grass down to the roots and flee when they spot a predator. |
| **Deer** | Large, slow breeders and long-lived. Eat shrub leaves and tall grass. Flee from wolves; foxes can only take newborn fawns. When the area is overcrowded, females stop breeding. |
| **Foxes** | Solitary hunters of rabbits and newborn fawns. They stalk slowly and sprint once the prey runs; the pounce can fail. When full, they rest and digest. With no prey in sight, they forage for rodents, insects and fruit, which carries them through lean times. |
| **Wolves** | Hunt deer of any age in packs and, when they come across them, rabbits. The meat is shared among the wolves that took part, and the bigger the meal, the longer the digestion. Outside the hunt, they stay close to the pack. |
| **Territory** | Foxes and wolves are territorial: with too many neighbours of their own species nearby, females don't raise young. This prevents predator explosions. |
| **Energy** | Everything costs energy: living (∝ size^0.75, more in the cold and less while resting), seeing (∝ vision) and moving (∝ speed² × size). Zero energy means death by starvation. |
| **Water** | The water reserve drops over time, faster in the heat. When thirsty, an animal walks to the nearest shore (precomputed with a breadth-first search) and drinks its fill. Zero water means death by thirst. |
| **Seasons** | A year lasts 2 min 40 s at 1×. Plant growth, cold and heat follow smooth curves through the year. |
| **Reproduction** | Sexual. An adult, well-fed female looks for nearby males and picks the largest, best-fed one; the pair walks towards each other and the litter is born. Each offspring gets each gene from either the mother or the father, with mutations. The mother pays almost all of the energy, but always keeps 30% of her reserve to survive the birth. |
| **Migration** | If a species nearly disappears, or only one sex is left, a few migrants arrive resembling the last known population. Can be turned off. |

### Evolutionary trade-offs

No gene is free, and that is what makes evolution interesting:

- **Speed**: helps find food, escape and hunt, but its cost grows with the square of the speed.
- **Vision**: warns of danger earlier and finds food farther away, but costs energy all the time.
- **Size**: stores more energy, lands more pounces and is harder to catch, but costs more to live and to raise young.

## Controls

- **Pause/Resume** (or the space bar) and speeds from **1× to 25×**
- **New world** or **seed**: the same number always produces the same world, and the seed and scenario live in the URL so you can share them
- **Scenario**: pick one of the ready-made scenarios at the top of the panel
- **Brush**: _Inspecionar_ (inspect), _Água_ (water), _Capim_ (grass) or _Muro_ (wall), with adjustable size; works with mouse and touch
- **Click an animal** to inspect its sex, genes, energy, water, age, generation, offspring and what it is doing; the dashed circle shows its vision range, and a pink line joins courting pairs
- **Parameters**: plant growth, mutation chance and strength, seasons, thirst, migration, and buttons to release more animals of each species

## Running locally

Requires [Node.js](https://nodejs.org/) 20 or later.

```bash
git clone https://github.com/Leonardoalexanderxubento/ecossistema-simulador.git
cd ecossistema-simulador
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type checking and production build into `dist/` |
| `npm test` | Automated tests (Vitest) |
| `npm run sim -- 20000 42` | Runs 20,000 ticks headless with seed 42 and prints populations and average genes |
| `npm run balance` | Runs several seeds and summarises, per species, the median and range of the population and how often it nearly died out; this is what I use to tune the balance |
| `npm run scenarios` | Checks, across several seeds, whether each scenario shows what its description promises |

## Structure

```
src/
├── sim/            # Pure simulation, no DOM (runs in the browser and in Node)
│   ├── random.ts   #   seeded pseudo-random generator
│   ├── noise.ts    #   value noise for the terrain
│   ├── terrain.ts  #   water, sand, grass, walls, fertility and shores
│   ├── plants.ts   #   grass and shrubs
│   ├── climate.ts  #   seasons
│   ├── animal.ts   #   per-animal state
│   ├── genes.ts    #   inheritance, crossover, mutation and gene limits
│   ├── species.ts  #   per-species parameters
│   ├── behavior.ts #   behaviour: grazing, drinking, courting, fleeing, hunting
│   ├── spatial.ts  #   spatial index for fast neighbour queries
│   ├── scenarios.ts#   ready-made scenarios and scheduled events
│   └── world.ts    #   simulation loop, brush, mating, deaths, migration
├── render/         # Canvas drawing
├── ui/             # Panel, brush toolbar, charts and history
├── config.ts       # Map size and starting populations
└── main.ts         # Wires everything up: fixed-step loop, pointer input, URL
tests/              # Tests for genetics, climate, predators, brush, scenarios and the world
scripts/            # Headless simulation, balance summary and scenario checks
```

The simulation does not depend on the browser, so it can be tested and run from the terminal. Randomness comes from a seeded generator, which makes every run reproducible.

## Tech

TypeScript (strict mode) · Vite · Canvas 2D · Vitest · GitHub Actions + GitHub Pages. No runtime dependencies.

## Ideas for the future

- Export the history as CSV
- Family tree of the selected animal
- Run the simulation in a Web Worker
- Translate the interface into English

## License

[MIT](LICENSE)
