# Killing the Sudoku Puzzle

The goal of this applet is to save your spare time, making the Sudoku puzzle uninteresting for you :)

## Introduction

- A standard Sudoku is a `grid` of, say, 9x9 `cells`, filled with a `1` to `9` `digit`.
- The cells are `group`ed in sets of (i) rows, (ii) columns, and (iii) 3x3 blocks.
  - There are 9 groups of the 3 types with 9 cell´s.
  - Two cells belonging to a given group are `linked`.
  - A cell without a choosen value is `empty`, and its value is, say, `0`.
- The game is to fill each cell with a digit,
  - while digits in a group must all be different.

Reference: Wikipedia: [1](https://en.wikipedia.org/wiki/Sudoku), and [2](https://fr-wikipedia-org.translate.goog/wiki/Sudoku?_x_tr_sl=fr&_x_tr_tl=en&_x_tr_hl=en&_x_tr_pto=wapp), and … [please donate](https://foundation.wikimedia.org/wiki/Donate) to WikiMedia.

## Manipulating the grid

- On init, the grid is empty
- For each cell, `1..9` are possible `values`.
- When a cell´s is set, thus no more empty:
  - The only cell possible value is its own value.
  - For all linked cells, this possible value is to be unset.
- If, for a given cell, there is no more possible value.
  - The cell´s grid is `blocked`, i.e. not feasible.

## Grid reduction.

The first step is to reduce the grid applying the 3 following rules until obtaining a fixed point, yielding a reduced grid.

- [0x1] Unique value constraint.
  - If only one possible value, for a given cell, it is the cell value.
     
- [0x2] Group's unique value constraint.
  - If a unique cell's possible value is not present in the other group's cell's possible values, it is the cell value.

- [0x4] Group's subset possible values constraint.
  - For each subset S of empty cells of a group:
    - Given the related cell´s possible values union V.
    - If the cardinal of V and S are equal,
      - Then these values V are not possible for group cell´s not in S.
Notes:
- If a reduced grid has no more empty cell, it is a solution.
- Only group's strict subset (not the groupe itself) of cardinal at least 2 is to be considered.
- Hopefully, `9 x 3 x 2^9` is only about `10^4`, in practice, much less.
- These constraints lead to a classification of the grid solving complexity, solved either …
   - a/ using only rule [0x1] until done, or …
   - b/ using only rules [0x1] and [0x2] until done, or …
   - c/ using only rules [0x1], [0x2] and [0x4] until done (thus without hypothesis propagation).

## Hypothesis propagatation (to be implemented).

- The grid state is defined by the sequence of cell's possible values.
- We may evaluate how "far" a state is to a solution
  - taking the non-empty-cell-count as a leading factor,
  - and the possible-values-count as a secondary factor.
- Generating an hypothesis corresponds to a cell's possible value suppresion, when more than one possible value.
- Such suppression may generate, after reduction:
  - A blocking, i.e. with no more possible values for one cell, thus rejecting the hypothesis.
  - A solution, i.e. with no more empty cell, it is done.
  - Another reduction, i.e. with some empty cells remaining, requiring another hypothesis.

@TBD: using the next-state generation to solve with backtracking
 
## References:
- [A fast Sudoku solver](https://github.com/t-dillon/tdoku) with [documentation](https://t-dillon.github.io/tdoku) and
- the [sudoku data-set](https://www.kaggle.com/datasets/rohanrao/sudoku) used here.

