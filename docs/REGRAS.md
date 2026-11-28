# Regras completas do Domínio Real

Criado por **João Victor Ramos Floriano**.

Este documento junta as regras do diagrama original, o texto do criador e os esclarecimentos feitos durante a criação da versão digital.

## 1. Tabuleiro e objetivo

- Tabuleiro 8×8, com casas brancas e cinzas que são só visuais.
- **Buraco:** as 4 casas centrais (d4, e4, d5, e5).
- Cada jogador começa com 16 peças nas duas primeiras fileiras do seu lado.
- **Objetivo:** levar o próprio **Rei** até a **última fileira do adversário** (a fileira inicial dele).
- As **Claras** começam.

### Posição inicial

| Fileira | a | b | c | d | e | f | g | h |
|---|---|---|---|---|---|---|---|---|
| 8 (Escuras) | Cavalo | Mago | Arqueiro | Rainha | Rei | Arqueiro | Mago | Cavalo |
| 7 (Escuras) | Barreira | Empurrador | Invasor | Invasor | Invasor | Invasor | Empurrador | Barreira |
| 2 (Claras) | Barreira | Empurrador | Invasor | Invasor | Invasor | Invasor | Empurrador | Barreira |
| 1 (Claras) | Cavalo | Mago | Arqueiro | Rainha | Rei | Arqueiro | Mago | Cavalo |

## 2. O turno

1. O jogador escolhe **uma peça**.
2. Essa peça pode **andar** e depois **agir**. As duas coisas são opcionais, mas a ordem é sempre essa: primeiro anda, depois age.
3. Agir sem andar também vale.
4. Movimento e ação são sempre da **mesma peça**.

## 3. Movimento

- Nenhuma peça **pula** outras.
- Nenhuma peça **entra** no buraco nem o **atravessa** por conta própria.
- **Em linha reta** (8 direções, como a rainha do xadrez): Cavalo (até 3 casas) e Rainha (sem limite).
- **Passos livres** (cada passo é 1 casa em qualquer direção e dá para virar no caminho): Barreira e Arqueiro (até 2 casas).
- **Uma casa** em qualquer direção: Invasor, Empurrador, Mago e Rei.

## 4. Empurrão

- Só é possível empurrar **peças inimigas**.
- A peça empurrada vai na **direção oposta a quem empurra**, inclusive na diagonal.
- Se a casa para onde ela iria estiver **ocupada**, o empurrão é **bloqueado** e não pode ser feito. A exceção é a regra anti-defensiva (seção 6).
- A peça empurrada para o **buraco** ou para **fora do tabuleiro** é **eliminada**.

| Peça | Alcance do empurrão |
|---|---|
| Invasor, Cavalo, Rainha | 1 casa, em peça vizinha |
| Rei | 2 casas, ou até esbarrar em outra peça |
| Empurrador | Até esbarrar em outra peça ou cair para fora do tabuleiro |
| Arqueiro | 1 casa, em peça a **exatamente 2 casas** em linha reta. Atira por cima da casa do meio. |

## 5. Peças especiais

### Mago
- Anda 1 casa.
- **Ação:** controla uma peça **inimiga vizinha** e a move **até 3 casas em passos livres**, podendo virar no caminho, sem pular peças.
- Pode jogar a peça controlada **no buraco** ou **para fora do tabuleiro**, eliminando-a.
- **Recarga:** só pode usar a ação uma vez a cada 2 turnos. Não pode usar em dois turnos seguidos.
- Não pode controlar a Barreira.
- *Opção:* "Mago pode controlar peças aliadas".

### Arqueiro
- **Recarga:** uma vez a cada 2 turnos, como o Mago.

### Barreira
- Não empurra.
- **Não pode ser empurrada, expulsa nem controlada** pelo Mago.

### Rei
- **Não morre.** Se for empurrado para o buraco, para fora do tabuleiro ou expulso pela regra anti-defensiva, ele **volta para a casa livre mais próxima da sua casa inicial**.
- Quando há empate de distância, ele volta para a casa mais próxima da própria fileira de trás.

## 6. Regra especial anti-defensiva

Se uma peça empurrada **esbarraria** numa peça que está parada na **fileira inicial do próprio dono** (1ª fileira para as Claras, 8ª para as Escuras):

- a peça da fileira inicial é **expulsa** do tabuleiro;
- a peça empurrada **ocupa o lugar** dela.

A regra existe para evitar que um jogador se defenda só deixando peças paradas na fileira de trás. A Barreira não é afetada.

### Empurrão à distância (opção)

Essa opção vale para empurrões longos, do **Empurrador** e do **Rei**, em que a peça empurrada **anda pelo menos uma casa** antes de esbarrar na peça da fileira inicial.

- **Jogo padrão (opção desligada):** a peça da fileira inicial continua viva, e a empurrada para na última casa livre antes dela.
- **Opção ligada:** a regra anti-defensiva vale também nesse caso.

Quando a colisão é imediata, sem a peça empurrada ter andado, a regra anti-defensiva vale sempre.

## 7. Fim de jogo

- Vence quem levar o Rei à última fileira adversária, seja andando com ele ou por qualquer efeito do jogo.
- Na versão digital, um jogador não pode passar a vez. O botão "Encerrar turno" só aparece depois de mover, para pular a ação.
