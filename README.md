# 🌿 Simulador de Ecossistema

**Português** · [English](README.en.md)

**Plantas, coelhos, cervos, raposas e lobos evoluindo por seleção natural, em tempo real, no navegador.**

Cada animal nasce macho ou fêmea, com genes de **velocidade**, **visão** e **tamanho** herdados do pai e da mãe, com pequenas mutações. Ninguém programou qual é o "melhor" animal: quem come, bebe, foge, encontra parceiro e se reproduz melhor deixa mais filhotes, e a população muda sozinha ao longo das gerações e das estações do ano.

▶️ **[Abrir o simulador](https://leonardoalexanderxubento.github.io/ecossistema-simulador/)**

![Simulador em execução: mapa com lagos, capim e arbustos, coelhos, cervos, raposas e lobos, e gráficos de população com os invernos destacados](docs/screenshot.jpg)

## Desenhe o mundo

Com o pincel embaixo do mapa dá para desenhar rios e lagos, plantar capim ou levantar muros, com a simulação rodando. Um muro de ponta a ponta separa as populações, e cada lado passa a evoluir por conta própria.

![Um rio e um muro sendo desenhados no mapa enquanto os animais se movem](docs/pincel.gif)

## Cenários

| Cenário | O que acontece |
| --- | --- |
| **Ecossistema completo** | Todas as espécies juntas. |
| **Reintrodução de lobos** | Inspirado em [Yellowstone](https://en.wikipedia.org/wiki/History_of_wolves_in_Yellowstone), onde os lobos voltaram em 1995. Sem lobos, os cervos se multiplicam e devoram os arbustos; no início do ano 3, oito lobos são soltos. Em muitos mundos os cervos caem e os arbustos voltam (efeito cascata); em outros, os lobos preferem os coelhos e quase nada muda para os cervos. |
| **Ilha sem predadores** | Só coelhos e cervos. A visão encolhe ao longo das gerações; a velocidade não, porque correr também serve para chegar antes ao capim. |
| **Dois mundos** | Um muro divide o mapa e as raposas vivem só do lado direito. À esquerda os coelhos costumam ficar pequenos, rápidos e de visão curta; à direita, maiores e de visão longa. A diferença costuma ficar clara a partir do ano 4, mas oscila: há momentos em que os lados se parecem. O lado direito às vezes fica com poucos coelhos, e migrantes chegam por ali para ele não esvaziar. O painel compara os dois lados. |

As descrições não são suposições: o script `npm run scenarios` roda cada cenário em várias sementes e mede se o efeito aparece.

## O que observar

- **Ciclos predador–presa.** Coelhos se multiplicam → raposas têm comida e se multiplicam → coelhos despencam → raposas passam fome → a vegetação volta → tudo recomeça. São as oscilações descritas pelas equações de [Lotka–Volterra](https://pt.wikipedia.org/wiki/Equa%C3%A7%C3%B5es_de_Lotka%E2%80%93Volterra), surgindo só a partir de regras individuais.
- **Corrida armamentista evolutiva.** Com raposas por perto, coelhos mais rápidos sobrevivem; com coelhos mais rápidos, só as raposas mais rápidas comem. No gráfico _Evolução do gene_, as duas curvas sobem juntas.
- **Genes que deixam de compensar.** Sem predadores, enxergar longe só gasta energia, e a visão média dos coelhos encolhe com as gerações (veja o cenário _Ilha sem predadores_).
- **O ritmo das estações.** Os coelhos se multiplicam na primavera e no verão e despencam no outono e no inverno, quando o capim quase para de crescer e o frio custa energia. No gráfico de populações, os invernos aparecem em azul.
- **Cada um no seu nicho.** Coelhos e cervos disputam o capim, mas só os cervos alcançam as folhas dos arbustos. Sem esse recurso exclusivo, uma espécie sempre acabava eliminando a outra (o [princípio da exclusão competitiva](https://pt.wikipedia.org/wiki/Princ%C3%ADpio_da_exclus%C3%A3o_competitiva)).
- **Emboscada na beira d'água.** Todos precisam beber, e as margens dos lagos viram pontos de encontro, e de caça.
- **Alcateias.** Lobos andam juntos, e cada lobo por perto aumenta a chance do bote. Um cervo adulto é demais para um lobo sozinho, mas alimenta o bando inteiro por um bom tempo.
- **Troca de presa.** Lobos vão atrás da presa que encontram primeiro, então caçam mais a espécie abundante e aliviam a que está ficando rara. Isso amortece os ciclos.
- **Esconderijos.** Coelhos e filhotes dentro de moitas densas somem da vista dos predadores. Quando os cervos comem os arbustos, abrem o mato e deixam os coelhos mais expostos.
- **Seleção sexual.** As fêmeas preferem machos grandes e bem alimentados. Em mundos sem muitos predadores, isso pode empurrar o tamanho médio para cima mesmo quando ser grande custa caro.

Dica: use a velocidade **10×** ou **25×**, escolha _Velocidade_ no gráfico de genes e deixe rodar alguns minutos.

## Como funciona

| Elemento | Regras |
| --- | --- |
| **Terreno** | Gerado com ruído de valor fractal: lagos, praias e campos. A umidade define a fertilidade do solo. |
| **Capim** | Cada célula tem uma biomassa (0–1) que cresce de forma logística e coloniza vizinhas. As raízes rebrotam depois de comidas. |
| **Arbustos** | Crescem devagar só em solo muito fértil (as manchas verde-escuras) e perdem as folhas no inverno. Só os cervos alcançam. |
| **Coelhos** | Procuram a célula com mais comida dentro da visão, roem o capim até a raiz e fogem quando avistam um predador. |
| **Cervos** | Grandes, lentos para se reproduzir e de vida longa. Comem folhas de arbusto e capim alto. Fogem de lobos; dos filhotes recém-nascidos, as raposas também dão conta. Com a área superlotada, as fêmeas deixam de procriar. |
| **Raposas** | Caçadoras solitárias de coelhos e cervos recém-nascidos. Espreitam devagar e disparam quando a presa foge; o bote pode falhar. Saciadas, descansam e digerem. Sem presa à vista, fuçam atrás de roedores, insetos e frutos, o que as segura nas épocas magras. |
| **Lobos** | Caçam em bando cervos de qualquer idade e, quando cruzam com eles, coelhos. A carne é dividida entre os lobos que participaram, e quanto maior a refeição, mais longa a digestão. Fora da caça, procuram ficar perto do bando. |
| **Território** | Raposas e lobos são territoriais: com vizinhos demais da mesma espécie por perto, a fêmea não cria filhotes. Isso evita explosões de predadores. |
| **Energia** | Tudo custa energia: existir (∝ tamanho^0,75, mais no frio e menos descansando), enxergar (∝ visão) e se mover (∝ velocidade² × tamanho). Energia zerada é morte por fome. |
| **Água** | A reserva de água cai com o tempo, mais rápido no calor. Com sede, o animal vai até a margem mais próxima (pré-calculada com uma busca em largura) e bebe até se saciar. Água zerada é morte por sede. |
| **Estações** | Um ano dura 2 min 40 s em 1×. O crescimento das plantas, o frio e o calor seguem curvas suaves ao longo do ano. |
| **Reprodução** | Sexuada. A fêmea adulta e bem alimentada procura machos por perto e escolhe o maior e mais bem alimentado; o casal caminha um até o outro e nasce a ninhada. Cada filhote recebe cada gene da mãe ou do pai, com mutações. A mãe paga quase toda a energia, mas sempre guarda 30% da reserva para sobreviver ao parto. |
| **Migração** | Se uma espécie quase desaparece, ou sobra só um sexo, alguns migrantes chegam parecidos com a última população conhecida. Dá para desligar. |

### Compromissos evolutivos

Nenhum gene é bom de graça, e é isso que torna a evolução interessante:

- **Velocidade**: ajuda a achar comida, fugir e caçar, mas o gasto cresce com o quadrado da velocidade.
- **Visão**: avisa do perigo mais cedo e encontra comida mais longe, mas custa energia o tempo todo.
- **Tamanho**: guarda mais energia, acerta mais botes e é mais difícil de pegar, mas gasta mais para viver e para ter filhotes.

## Controles

- **Pausar/Continuar** (ou barra de espaço) e velocidades de **1× a 25×**
- **Novo mundo** ou **semente**: o mesmo número gera exatamente o mesmo mundo, e a semente e o cenário ficam na URL para compartilhar
- **Cenário**: escolha um dos cenários prontos no topo do painel
- **Pincel**: _Inspecionar_, _Água_, _Capim_ ou _Muro_, com o tamanho do pincel ajustável; funciona com mouse e toque
- **Clique num animal** para inspecionar sexo, genes, energia, água, idade, geração, filhotes e o que ele está fazendo; o círculo tracejado mostra o alcance da visão, e uma linha rosa liga os casais
- **Parâmetros**: crescimento das plantas, chance e intensidade de mutação, estações do ano, sede, migração, e botões para soltar mais animais de cada espécie

## Rodando localmente

Requer [Node.js](https://nodejs.org/) 20 ou superior.

```bash
git clone https://github.com/Leonardoalexanderxubento/ecossistema-simulador.git
cd ecossistema-simulador
npm install
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |
| `npm test` | Testes automatizados (Vitest) |
| `npm run sim -- 20000 42` | Roda 20.000 ticks sem interface com a semente 42 e imprime populações e genes médios |
| `npm run balance` | Roda várias sementes em sequência e resume, para cada espécie, a mediana e a faixa da população e quantas vezes ela quase sumiu; é o que uso para ajustar o equilíbrio |
| `npm run scenarios` | Confere, em várias sementes, se cada cenário mostra o que a descrição promete |

## Estrutura

```
src/
├── sim/            # Simulação pura, sem DOM (roda no navegador e no Node)
│   ├── random.ts   #   gerador pseudoaleatório com semente
│   ├── noise.ts    #   ruído de valor para o relevo
│   ├── terrain.ts  #   água, areia, grama, muros, fertilidade e margens
│   ├── plants.ts   #   capim e arbustos
│   ├── climate.ts  #   estações do ano
│   ├── animal.ts   #   estado de cada animal
│   ├── genes.ts    #   herança, cruzamento, mutação e limites dos genes
│   ├── species.ts  #   parâmetros de cada espécie
│   ├── behavior.ts #   comportamento: pastar, beber, cortejar, fugir, caçar
│   ├── spatial.ts  #   índice espacial para buscar vizinhos rápido
│   ├── scenarios.ts#   cenários prontos e acontecimentos agendados
│   └── world.ts    #   laço da simulação, pincel, acasalamento, mortes, migração
├── render/         # Desenho no canvas
├── ui/             # Painel, barra do pincel, gráficos e histórico
├── config.ts       # Tamanho do mapa e populações iniciais
└── main.ts         # Liga tudo: laço com passo fixo, cliques, URL
tests/              # Testes de genética, clima, predadores, pincel, cenários e do mundo
scripts/            # Simulação sem interface, resumo do equilíbrio e checagem dos cenários
```

A simulação não depende do navegador, então pode ser testada e rodada no terminal. A aleatoriedade vem de um gerador com semente, o que torna cada execução reproduzível.

## Tecnologias

TypeScript (modo estrito) · Vite · Canvas 2D · Vitest · GitHub Actions + GitHub Pages. Nenhuma dependência em tempo de execução.

## Ideias para o futuro

- Exportar o histórico em CSV
- Árvore genealógica do animal selecionado
- Rodar a simulação num Web Worker

## Licença

[MIT](LICENSE)
