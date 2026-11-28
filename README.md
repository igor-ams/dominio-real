<p align="center">
  <img src="docs/img/logo.svg" width="120" alt="Logo do Domínio Real">
</p>

<h1 align="center">Domínio Real</h1>

<p align="center">
  <b>Uma variante de xadrez em que as peças empurram em vez de capturar.</b><br>
  Leve seu Rei até a última fileira do adversário antes que ele leve o dele até a sua.
</p>

<p align="center">
  Criado por <b>João Victor Ramos Floriano</b>
</p>

<p align="center">
  <a href="https://igor-ams.github.io/dominio-real/"><b>▶ Jogar online</b></a>
</p>

<p align="center">
  <img src="docs/img/screenshot.png" width="760" alt="Tela do jogo">
</p>

---

## Sumário

- [Sobre o jogo](#sobre-o-jogo)
- [Como jogar agora](#como-jogar-agora)
- [Regras em 1 minuto](#regras-em-1-minuto)
- [As peças](#as-peças)
- [Funcionalidades](#funcionalidades)
- [O computador (IA)](#o-computador-ia)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Rodando localmente](#rodando-localmente)
- [Publicando no GitHub Pages](#publicando-no-github-pages)
- [Testes](#testes)
- [Créditos](#créditos)
- [Licença](#licença)

## Sobre o jogo

**Domínio Real** é jogado num tabuleiro 8×8, com dois exércitos de 16 peças. Ninguém “come” ninguém: as peças **empurram** as adversárias para fora do tabuleiro ou para o **buraco**, as 4 casas azuis do centro. Quem cai, sai do jogo.

O Rei não pode ser eliminado. Se ele cair, volta para perto da casa inicial e perde todo o caminho que tinha feito. Vence quem levar o próprio Rei até a última fileira do adversário.

## Como jogar agora

O jogo é um site estático, feito só com HTML, CSS e JavaScript, sem instalação nem dependências. Há três jeitos de jogar:

| Jeito | Como |
|---|---|
| **Arquivo único** | Abra [`dist/dominio-real.html`](dist/dominio-real.html) no navegador. É o jogo inteiro num arquivo só, fácil de mandar por mensagem. |
| **Pasta do projeto** | Abra [`index.html`](index.html) no navegador. |
| **Online** | Acesse **https://igor-ams.github.io/dominio-real/** |

Os modos de jogo são **2 jogadores no mesmo aparelho** e **contra o computador**, com três dificuldades.

## Regras em 1 minuto

1. **Turno:** escolha uma peça sua. Ela pode **andar** e depois **agir** (empurrar). As duas coisas são opcionais, mas sempre nessa ordem. As Claras começam.
2. **Movimento:** nenhuma peça pula outras nem entra ou atravessa o buraco.
3. **Empurrão:** só vale contra peças inimigas. A peça empurrada vai na direção oposta a quem empurra, inclusive na diagonal. Se a casa de trás estiver ocupada, o empurrão é bloqueado.
4. **Eliminação:** a peça que cai no buraco ou sai do tabuleiro está fora do jogo.
5. **Regra anti-defensiva:** se a peça empurrada bater numa peça que está parada na **fileira inicial do próprio dono**, essa peça é expulsa e a empurrada ocupa o lugar dela.
6. **Rei:** não morre. Se cair ou for expulso, volta para a casa livre mais próxima da sua casa inicial.
7. **Vitória:** o Rei chega à última fileira do adversário.

As regras completas, com todos os casos especiais, estão em [`docs/REGRAS.md`](docs/REGRAS.md).

## As peças

| Peça | Movimento | Ação |
|---|---|---|
| **Rei** | 1 casa | Empurra a peça vizinha 2 casas (ou até esbarrar). Não morre. |
| **Rainha** | Quantas casas quiser, em linha reta | Empurra 1 casa. |
| **Cavalo** | Até 3 casas, em linha reta | Empurra 1 casa. |
| **Mago** | 1 casa | Controla uma peça inimiga vizinha e a move até 3 casas, podendo virar no caminho. Pode jogá-la no buraco ou para fora. Uma vez a cada 2 turnos. |
| **Arqueiro** | Até 2 casas, podendo virar | Empurra 1 casa uma peça a exatamente 2 casas, em linha reta, atirando por cima de quem estiver no meio. Uma vez a cada 2 turnos. |
| **Empurrador** | 1 casa | Empurra a peça vizinha até ela esbarrar em outra ou cair para fora. |
| **Invasor** | 1 casa | Empurra 1 casa. |
| **Barreira** | Até 2 casas, podendo virar | Não empurra, e não pode ser empurrada, expulsa nem controlada. |

**Posição inicial** (cada jogador, da fileira de trás para a da frente):

```
Cavalo  Mago        Arqueiro  Rainha   Rei      Arqueiro  Mago        Cavalo
Barreira Empurrador Invasor   Invasor  Invasor  Invasor   Empurrador  Barreira
```

## Funcionalidades

- Movimentos e ações destacados no tabuleiro: ponto verde para mover e anel vermelho para agir.
- Prévia do empurrão ao passar o mouse, mostrando onde a peça vai parar e marcando com ✕ quando ela morre.
- Animações de deslizamento, queda no buraco e volta do Rei.
- Desfazer, com o atalho `Ctrl+Z` também.
- Histórico de jogadas e painel com as peças eliminadas.
- Indicador de recarga do Mago e do Arqueiro.
- Opções de regra:
  - **Mago controla aliadas:** o Mago também pode mover peças do próprio time.
  - **Empurrão à distância:** a regra anti-defensiva vale também quando o Empurrador ou o Rei empurra uma peça que anda antes de bater.
- Layout responsivo para celular, tema claro e escuro e as preferências lembradas pelo navegador.

## O computador (IA)

O computador usa **busca Alpha-Beta (negamax) com aprofundamento iterativo**. Ela roda num Web Worker, para a tela não travar enquanto ele pensa.

| Dificuldade | Como pensa |
|---|---|
| Fácil | Olha 1 turno à frente, com bastante aleatoriedade |
| Médio | Até 3 turnos, em cerca de 0,8 s, com alguma aleatoriedade |
| Difícil | Até 2 s por jogada. Costuma olhar 6 turnos à frente, analisando 200 a 280 mil posições por segundo. |

A **avaliação foi feita sob medida para a condição de vitória do jogo**: a corrida dos Reis, o risco de o Rei ser derrubado e perder o avanço, e a regra anti-defensiva.

Num teste de **100 partidas** contra a primeira versão da IA, a atual teve **96 vitórias, 4 empates e nenhuma derrota**. Os detalhes estão em [`docs/IA.md`](docs/IA.md).

## Estrutura do projeto

```
dominio-real/
├── index.html            # página do jogo
├── css/
│   └── style.css         # visual do tabuleiro, das peças e do painel
├── js/
│   ├── engine.js         # motor da IA: regras rápidas + busca Alpha-Beta (roda também como Web Worker)
│   └── game.js           # interface: tabuleiro, regras, animações, opções e controle do computador
├── dist/
│   └── dominio-real.html # versão em arquivo único (tudo embutido)
├── docs/
│   ├── REGRAS.md         # regras completas e casos especiais
│   ├── IA.md             # como a IA funciona e resultados dos testes
│   └── img/
│       ├── logo.svg
│       └── screenshot.png
├── tests/
│   └── engine.test.js    # testes das regras do motor (Node.js)
└── README.md
```

> **Observação:** as regras estão implementadas em dois lugares, no `js/game.js` (interface) e no `js/engine.js` (versão compacta usada pela IA). Ao mudar uma regra, mude nos dois arquivos e rode os testes.

## Rodando localmente

Basta abrir o `index.html` no navegador. Para o computador pensar num Web Worker, sem travar a tela, sirva a pasta por HTTP:

```bash
# com Python
python3 -m http.server 8000
# ou com Node
npx serve .
```

Depois abra `http://localhost:8000`.

Aberto direto do disco (`file://`), alguns navegadores bloqueiam o Web Worker. O jogo continua funcionando, com a busca rodando na própria página.

## Publicando no GitHub Pages

1. Envie o projeto para um repositório no GitHub.
2. Vá em **Settings → Pages**.
3. Em **Source**, escolha **Deploy from a branch**, depois a branch `main` e a pasta `/ (root)`.
4. Em alguns minutos o jogo estará em `https://<seu-usuario>.github.io/<nome-do-repositorio>/`.

## Testes

Os testes conferem as regras do motor: empurrões, buraco, borda, regra anti-defensiva, Empurrão à distância, Mago, volta do Rei e vitória.

```bash
node tests/engine.test.js
```

Basta ter o Node.js 16 ou mais novo, sem nenhuma dependência.

## Créditos

- **Criação do jogo e das regras:** João Victor Ramos Floriano
- **Versão digital:** desenvolvida a partir do diagrama original e das regras do criador.
- Fontes: [Cinzel](https://fonts.google.com/specimen/Cinzel) e [Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3), pelo Google Fonts.

## Licença

A definir pelo autor. Se a ideia é deixar outras pessoas usarem e modificarem o código, uma opção comum é a [licença MIT](https://choosealicense.com/licenses/mit/): é só adicionar um arquivo `LICENSE` na raiz.
