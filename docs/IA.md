# Como o computador joga

O código da IA está todo em [`../js/engine.js`](../js/engine.js). Ele roda como **Web Worker**, para a tela não travar, e também diretamente na página, como reserva quando o navegador bloqueia o worker.

## Por que Alpha-Beta e não MCTS

Antes de escolher o algoritmo, foi medido o **fator de ramificação**, ou seja, quantas jogadas legais existem por turno, em 200 posições de partidas reais:

| Mínimo | Mediana | 90% das posições | Máximo |
|---|---|---|---|
| 30 | 56 | até 70 | 113 |

É um número parecido com o do xadrez. Nessa faixa, **Alpha-Beta com aprofundamento iterativo** funciona bem. O MCTS depende de simular partidas aleatórias até o fim, e aqui as partidas são longas e decididas por uma corrida, então essas simulações dariam pouca informação.

## A busca

- **Negamax com poda Alpha-Beta** e **aprofundamento iterativo**: busca 1 turno à frente, depois 2, depois 3, e assim por diante, até acabar o tempo.
- **Tabela de transposição** com hash Zobrist. Ela reaproveita posições já analisadas e guarda a melhor jogada de cada uma. A recarga do Mago e do Arqueiro entra no hash.
- **Ordenação de jogadas:** primeiro as vitórias, depois as derrubadas do Rei inimigo, as eliminações e o avanço do Rei. Também usa *killer moves* e a heurística de histórico.
- **Redução de jogadas tardias (LMR):** jogadas quietas que aparecem no fim da lista são analisadas com menos profundidade.
- **Busca de quiescência:** nas folhas, continua analisando só as eliminações, para não parar no meio de uma troca. Se o adversário ameaça vencer no lance seguinte, todas as respostas são analisadas.
- Cada "turno" da busca é um turno completo do jogo: andar e agir.

| Dificuldade | Tempo | Profundidade máxima | Aleatoriedade |
|---|---|---|---|
| Fácil | 0,3 s | 1 turno | alta |
| Médio | 0,8 s | 3 turnos | média |
| Difícil | 2 s | sem limite (costuma chegar a 6) | nenhuma |

## A avaliação (específica do Domínio Real)

O jogo é uma **corrida**: vence quem leva o Rei à última fileira. Os Reis não morrem, mas um Rei derrubado volta para casa e perde todo o avanço. Por isso a avaliação não usa valores genéricos de xadrez. Ela mede:

1. **Corrida dos Reis.** Calcula a distância real, em turnos, de cada Rei até a fileira-alvo, pelo caminho mais curto (algoritmo de Dijkstra) e contando os obstáculos:
   - casa livre custa 1 turno;
   - peça aliada no caminho custa 2, porque precisa sair da frente;
   - peça inimiga custa 3, porque precisa ser empurrada;
   - Barreira inimiga custa 7, porque não pode ser empurrada;
   - buraco é intransponível.

   Quem joga ganha **meio turno de vantagem** na corrida. O valor cresce muito conforme o Rei se aproxima da meta.
2. **Vitória imediata e ameaça.** Se o Rei está ao lado de uma casa livre da fileira-alvo, a vitória é certa no lance seguinte. Quando é o adversário que está nessa situação, a busca é obrigada a responder.
3. **Exposição do Rei.** Conta as direções em que um empurrão jogaria o Rei no buraco ou para fora, incluindo o empurrão longo do Empurrador e do Rei. Uma direção conta mais quando já existe um inimigo encostado, pronto para empurrar. O peso depende de **quanto avanço o Rei perderia** ao voltar para casa.
4. **Valor funcional das peças**, pela capacidade de eliminar peças, derrubar o Rei e bloquear:

   | Rainha | Mago | Empurrador | Barreira | Arqueiro | Cavalo | Invasor |
   |---|---|---|---|---|---|---|
   | 72 | 62 | 58 | 44 | 42 | 40 | 22 |

   Mago e Arqueiro prontos para agir ganham um pequeno bônus.
5. **Regra anti-defensiva.** Há uma pequena penalidade para cada peça parada na própria fileira inicial, porque ela pode ser expulsa.

## Validação das regras

O motor da IA tem uma implementação própria e compacta das regras, para ser rápido. Ela foi comparada com a implementação da interface em **2.880 posições aleatórias**, cobrindo todas as combinações das opções de regra. Foram cerca de **420 mil jogadas** geradas e aplicadas, com **nenhuma divergência**.

Os testes em [`../tests/engine.test.js`](../tests/engine.test.js) cobrem os principais casos de regra.

## Resultado: IA atual x primeira versão (100 partidas)

Configuração do teste:
- IA atual no nível Difícil (2 s por jogada) contra a primeira versão no Difícil, que olhava 1 turno à frente.
- 50 partidas com cada cor.
- Os 4 primeiros lances de cada partida foram sorteados, para as partidas não se repetirem.
- Partida com mais de 200 lances conta como empate.

| | Vitórias | Empates | Derrotas |
|---|---|---|---|
| IA atual jogando de Claras | 48 | 2 | 0 |
| IA atual jogando de Escuras | 48 | 2 | 0 |
| **Total** | **96** | **4** | **0** |

- **Taxa de vitória: 96%.** Com 95% de confiança (intervalo de Wilson), fica entre 90% e 98%.
- A IA atual venceu 100% das partidas que tiveram um vencedor.
- As vitórias saíram, em média, em 57 lances.
- Peças perdidas por partida: 2,3 da IA atual contra 8,6 da primeira versão.
- Pontuação de 98% (empate vale ½), o que equivale a cerca de **680 pontos Elo** de diferença.
- Os 4 empates foram partidas travadas: a IA atual estava à frente em peças em 3 delas, mas não conseguiu abrir caminho para o Rei.

Na simulação, a profundidade média foi de 4,9 turnos, porque duas partidas rodavam ao mesmo tempo num computador de 2 núcleos. Rodando sozinha no navegador, ela chega a cerca de 6 turnos.

## Ideias para evoluir

- Dar mais peso a **abrir caminho** para o próprio Rei, para resolver as posições travadas.
- Um livro de aberturas.
- Ajustar os pesos da avaliação automaticamente, fazendo a IA jogar contra ela mesma.
