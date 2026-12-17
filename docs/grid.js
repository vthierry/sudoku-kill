// Defines utilitary functions

// The {0..R{ ranges.
const range = R => [...Array(R).keys()], range9 = range(9), range81 = range(81);
// Returns the O(2^c), strict (not the whole set), subsets of {0..c{, with a cardinal at least c_min, this in cardinal order.
const subset = (c, c_min = 0) => range(Math.pow(2, c)-1).map(m => range(c).filter(i => (Math.pow(2, i) & m) != 0)).filter(a => a.length >= c_min).sort((a, b) => a.length - b.length);
// Returns, from one or two numeric's array, an array with the `a` values minus the `b` values sorted without repetition.
const sort_u = (a, b = []) => [...new Set(a).difference(new Set(b))].toSorted((a, b) => a - b);

// Defines the grid´s cell.

const Cell = {
  // Constant values:
  // - `k` in {0, 81{ is the cell index.
  // - `(i, j)` in {0, 9{ x {0, 9{ is the cell horizonatl and vertical position on th egrid.
  // - `linkCells[20]` are the indexes of the other linked cells on the same row, collumn, or block.
  //
  // Variables:
  // - `n` in {-1, 0, 1..9} is the cell state: 0 if empty, -1 if blocked, {1, 9} is set to a value.values
  // - `possible[9]` are boolean values indicated if a given value is possible.
  // - `possibleValues` is an array with possible value indexes in increasing order.
  //
  // Initializes the grid Cell´s grid location, links and value range, given its index k.
  init: function(k) {
    // Cell´s index and related location k = i + j * 9.
    this.k = k; this.i = k % 9, this.j = Math.floor(k / 9);
    // Linked cell´s sets.
    this.linkedCells = range81.filter(k => {
      let i = k % 9, j = Math.floor(k / 9);
      // Not the same cell, but …
      return (this.i != i || this.j != j) && 
	// … in the same row, column or block.
      (this.j == j || this.i == i || (Math.floor(this.i / 3) == Math.floor(i / 3) && Math.floor(this.j / 3) == Math.floor(j / 3)));
    });
    this.reset();
    return this;
  },
  // Resets the cell state.
  reset: function() {
    // Initial value, in 1..9, 0 if empty, -1 if blocked.
    this.n = 0;
    // Initial possible values.
    this.possible = range9.map(() => true);
    this.possibleValues = range9.map(n => n+1);
    return this;
  },
  // Returns the cell as a JSON string, for debug.
  toJSON: function() { return JSON.stringify({ ij: `(${this.i+1}, ${this.j+1})`, n: this.n, possible: this.possibleValues}); },
  // Sets the cell value, if coherent.
  // - Returns true if done, false if an non possible or conflicting value.
  setValue: function(n) {
    let n0 = parseInt(n);
    if (0 <= n0 && n0 <= 9) {
      // Sets a value on an empty cell
      if (0 < n0 && 0 == this.n) {
	// Checks if this value is possible.
	if (this.possible[n0-1]) {
	  // Checks if not in conflict with linked cell´s value.
	  let conflicts = this.linkedCells.filter(k => grid.cells[k].n == n0);
	  if (conflicts.length == 0) {
	    // Sets the new cell´s value.
	    this.n = n0;
	    this.possible = range9.map(n => n == n0 - 1);
	    this.possibleValues = [n0];
	    // Updates all linked empty cells possible values.
	    this.linkedCells.map(k => grid.cells[k].setPossible(n0, false));
	    return true;
	  } else {
	    // Conflicting value n0 for this with respect to grid.cells[k].
	    return this.setValue(-1);
	  }
	} else {
	  // Impossible value n0 for this.
	  return this.setValue(-1);
	}
      // Empties a non empty and non blocked cell.
      } else if (0 == n0 && 0 < this.n) {
	// Sets this cell as empty.
	this.n = 0;
	// Resets the grid.
	grid.setValues(grid.getValues());
	return true;
      // Replaces a cell value:
      } else if (0 < n0 && 0 < this.n) {
	this.setValue(0);
	return this.setValue(n0);
      } else if (0 == n0 && 0 == this.n) {
	// Empties an empty (and non blocked) cell, why not :)
	return true;
      } else if (this.n < 0) {
	console.error(`IllegalArgument: setValue(${n0}) on the blocked cell ${this.toJSON()}.`);
	return false;
      }
    // The value is blocked.
    } else {
      this.n = -1;
      this.possible = range9.map(() => false);
      this.possibleValues = [];
      return true;
    }
  },
  // Updates possible values (internal method) given that value `n0` is `b`, i.e. `true` or `false`.
  setPossible: function(n0, b) {
    // Updates this.possible
    this.possible[n0-1] = b;
    // Updates this.possibleValues
    if (b) {
      this.possibleValues.push(n);
      this.possibleValues.sort();
    } else {
      this.possibleValues = this.possibleValues.filter(n => n != n0);
    }
    // Checks coherence between this.possible and this.possibleValues
    if (!(this.possibleValues.filter((n, k) => this.possible[n-1]).length == this.possibleValues.length &&
	  this.possible.filter(n => n).length == this.possibleValues.length))
      console.error(`IllegalState: incoherence with possible: [${this.possible.map(b => b ? 1: 0)}] in ${this.toJSON()}`);
    // Detects if a cell is blocked.
    if (this.possible.filter(n => n).length == 0) {
      this.n = -1;
    }
  },
  // Sets the cell's value given a possible value's sequence.
  setFromPossibleValues: function(possibleValues) {
    this.possibleValues = Array.from(possibleValues);
    this.possible = range9.map(() => false); this.possibleValues.map(n => this.possible[n-1] = true);
    if (this.possibleValues.length == 1) this.setValue(possibleValues[0]);
  }
};

// Defines the sudoku grid backtracking solver.
//
// ### Defines a grid state.
// - possibles[81][l] Each cell's possible-values array, l <= 9.
// - string: The possibles string representation.
// - cost: The approximating distance to a solution, after reduction.
// - reduction: NaN if not reduced, -2 if a solution, -1 if blocked, 0 if partially solved.
//
// ### Generating new hypothesies
// - New hypothesies:
//   - are generated suppressing the 1st possibility of each empty cell, and
//   - are taken into account if new, while their reduced grid is neither solved or blocked.
// 
// ### Approximating how far is a grid state to a solution, say its `cost`.
// - We may evaluate pseudo-distance to a solution:
//   - taking the non-empty-cell-count as a leading factor,
//   - and the possible-values-count as a secondary factor.
// - Given that the possible-values-count is between:
//   - 2 empty-cell-count (if only two alternatives for each empty cell), and
//   - 9 empty-cell-count (rough strict upper-bound of all possibilities in empty cells).
// - And bounding the variation due to possible-values-count in [0, 1[ we easily obtain:
//   - cost = empty-cell-count + 1/7 (possible-values-count / non-empty-cell-count - 2)

const solver = {
  //
  // Variable values"
  // `pending_states[]` A set of reduced states candidates, sorted in cost decreasing order.
  pending_states: [],
  // `done_states[]` A set of reduced states already checked.
  done_states: [],
  // `last_reduction` Last grid reduction result.
  last_reduction: NaN,
  // `iteration` Solver iteration index.
  iteration: NaN,
  //
  // Returns the solver parameters as a JSON string, for debug.
  toJSON: function() { return JSON.stringify({ iteration: this.iteration, done: this.done_states.length, pending: this.pending_states.length, cost: this.pending_states.length > 0 ? this.getCost(this.pending_states[this.pending_states.length - 1]) : NaN}); },
   // Gets the state corresponding to possibles.
  getState: function(possibles, reduction = this.last_reduction) {
    // Sets the state attributes
    let state = {
      possibles: possibles.map(possible => Array.from(possible)), // Clones the possibles array.
      string: this.toString(possibles), // String representation for equality check.
      cost: Number.MAX_VALUE, c_empty: 0, c_possible: 0, // Initializes cost and related values.
      reduction: reduction // Default value is NaN if not yet estimated.
    };
    // Sets the cost, approximating how far the state is from a solution.
    possibles.map(p => { if (p.length > 1) { state.c_empty++; state.c_possible += p.length; }});
    state.cost = state.c_empty == 0 ? 0 : state.c_empty + 0.142857 * (state.c_possible / state.c_empty - 2);
    return state;
  },
  // Returns a possible as a string
  toString: function(possibles) { return possibles.map(possible => "|"+possible.map(n => ""+n).join("")).join("").substring(1); },
  // Sets the grid from a possibles values, and returns the related reduction value.
  reduce: function(possibles) {
    grid.reset();
    possibles.map((s, k) => grid.cells[k].setFromPossibleValues(s));
    this.last_reduction = grid.reduce();
  },
  // Gets the grid possibles values.
  gridState: function() { return this.getState(grid.cells.map(c => c.possibleValues)); },
  // Checks if a new state.
  isNewStateofStates: function(state, states) { return !states.some(state_l => state_l.string == state.string); },
  // Adds the next state's hypotheses to be solved.
  addNextStates: function(state = null) { // Adds new states not yet done.
    if (state != null) { // Considers the new state of minimal cost.
      state.possibles.flatMap((p, k) => p.length > 1 ? [k] : []). // Extracts empty cell's indexes.
	map(k0 => state.possibles.map((p, k) => p.filter((n, l) => !(k == k0 && l == 0)))). // Duplicate, suppressing the 1st possibilities.
	some(possibles => { // Iterates on candidates while no solution.
	  this.reduce(possibles);
	  if (this.last_reduction == -2) return true; // Stops with a solution.
	  if (this.last_reduction != -1) { // Considers a non-blocked state …
	    let new_state = this.gridState();
	    if (!this.isNewStateofStates(new_state, this.done_states)) { // … not yet considered …
	      this.pending_states.push(new_state); // … adding it to the new states list.
	    }
	  }
	  return false;
	});
      return true;
    } else if (this.pending_states.length > 0) { // Considers hypothesies from a pending state.
      this.pending_states.sort((s1, s2) => { s2.cost - s2.cost }); // Sorts the new states in increasing cost order.
      let new_state = this.pending_states.pop(); // Pops the new state of minimal cost.
      this.done_state.push(new_state); // Adds to done state to avoid repetition.
      return addNextStates(new_state);
    } else
      return false; // No more hypothesis to consider.
  },
  // Solves by backtracking
  solve: function() {
    this.pending_states = []; this.done_states = []; this.iteration = 0; // Solver initialization.
    switch(this.last_reduction = grid.reduce()) { // First reduces the current grid.
    case -1: return "blocked-at-once"; // Starting with a blocked grid!
    case -2: return "solved-at-once"; // Solved without backtracking!
    case 0: {
      this.iteration++;
      this.addNextStates(this.gridState()); // Starts with the current grid possible values.
      if (this.last_reduction == -2)
	return "solved-at-step:1"; // Solved considering only one hypothesis generation.
      const iteration_bound = 50; // Better not too many iterations, though the number of new states is bounded (but by 81^81 (!)).
      for(; this.iteration < iteration_bound; this.iteration++) {
	console.log(this.toJSON());
	if (!this.addNextStates()) 
	  return "failed-to-solve";  // Failed by lack of hypothesis, likely an impossible grid!
	if (this.last_reduction == -2)
	  return `solved-at-step:#{$t}`; // Solved with backtracking!
      }
      return "no-convergence"; // Too many iterations, failed!
    }
    }
  }
};

// Defines the soduku grid.

const grid = {
  // Constant values:
  // `groups[27][9]` are the indexes of 27 groups of 9 nine cell´s indexes in the same row, column or block.
  groups: range9.map(l => range81.filter(k => k % 9 == l)). // … rows …
    concat(range9.map(l => range81.filter(k => Math.floor(k / 9) == l))). // … columns …
    concat(range9.map(l => range81.filter(k => { // … and blocks.
      let i0 = 3 * (l % 3), i = k % 9, j0 = 3 * Math.floor(l / 3), j = Math.floor(k / 9);
      return Math.floor(i0 / 3) == Math.floor(i / 3) && Math.floor(j0 / 3) == Math.floor(j / 3);
    }))),
  //
  // Variable values:
  // `cells[81]` are the 81 cell´s state of the grid.
  cells: range81.map(k => { return Object.create(Cell).init(k); }),
  // `last_rule` contains the last reduce() / reduceOnce() rule = { -2: if solved, -1: if blocked, 0: if reduced, 0x1,0x2,0x4: if ongoing}
  last_rule: NaN,
  // `last_rules[]` contains the rule's sequence for the last reduce().
  last_rules: [],
  // 
  // Resets the cells
  reset: function() { this.cells.map(c => c.reset()); },
  // Gets the number of empty cells.
  getEmptyCellCount: function() { return this.cells.filter(c => c.n == 0).length; },
  // Gets the number of blocked cells.
  getBlockedCellCount: function() { return this.cells.filter(c => c.n == -1).length; },
  // Gets the number of possible value's.
  getPossibleValueCount: function() { return this.cells.reduce((partial_sum, c) => partial_sum + c.n == 0 ? c.possibleValues.length: 0, 0); },
  // Returns the grid parameters as a JSON string, for debug.
  toJSON: function() { return JSON.stringify({ empty: this.getEmptyCellCount, blocked: this.getBlockedCellCount(), possible: this.getPossibleValueCount(), values: this.getValues(), rules: this.last_rules}); },
  // Gets the grid value as 81 digit´s string `0` if empty, `1..9` is set, `x` if blocked.
  // - The order of digits is left-to-right and top-to-bottom.
  getValues: function() { return this.cells.map(c => c.n < 0 ? "x" : "" + c.n).join(""); },
  // Sets the grid values from a digit strings.
  setValues: function(values) {
    this.reset();
    if ((""+values).length == 81 && new Set((""+values).split("")).isSubsetOf(new Set("0123456789x".split("")))) {
      this.cells.map((c, k) => c.setValue(values[k]));
    } else
      console.error(`IllegalArgument: '${values}' is not a valid grid value.`);
  },
  // Solves the sudoku.
  solve: function() {
    return solver.solve();
  },
  // Reduces the sudoku, filtering the used rules.
  // - Returns -2 if solved, -1 if blocked, 0 if at a fixed point.
  reduce: function(rules = 0x7) {
    this.last_rules = []
    while (this.reduceOnce(rules) > 0)
      this.last_rules.push(this.last_rule);
    this.last_rules.push(this.last_rule);
    return this.last_rule;
  },
  // Executes one step of reduction, filtering the used rules.
  reduceOnce: function(rules = 0x7) {
    if (this.getEmptyCellCount() > 0) {
      this.last_rule = this.applyRules(rules);
      if (this.getBlockedCellCount() > 0) {
	this.last_rule = -1;
      }
    } else {
      this.last_rule = -2;
    }
    return this.last_rule;
  },
  // Applies, once, a rule, and return its number if any.
  applyRules: function(rules = 0x7) {
    let r = 0;
    // 0x1] Unique value constraint.
    if (rules & 0x1) {
      // For all empty cells …
      this.cells.some(c => {
	// … if only one possible value …
	if (c.n == 0 && c.possible.filter(n => n).length == 1) {
	  // … it is set.
	  if (c.setValue(c.possible.indexOf(true) + 1)) {
	    r = 0x1; return true;
	  } else
	    return false;
	} else
	  return false;
      });
    }
    // 0x2] Group's unique value constraint.
    if (r == 0 && rules & 0x2) {
      // For all groups …
      this.groups.some(g => {
	let empty_cells = g.filter(k => this.cells[k].n == 0);
	// … for all empty cells of this group …
	return empty_cells.some(k => {
	  let other_empty_cells = empty_cells.filter(o => o != k);
	  let other_possible_cells_values = new Set(other_empty_cells.map(o => range9.filter(n => this.cells[o].possible[n])).flat());
	  // … considering this cell's possible values not possible for other cells …
	  let possible_values = range9.filter(n => this.cells[k].possible[n] && !other_possible_cells_values.has(n));
	  // … if there is a unique one, it is set.
	  if (possible_values.length == 1) {
	    if (this.cells[k].setValue(possible_values[0]+1)) {
	      r = 0x2; return true;
	    } else
	      return false;
	  } else
	    return false;
	});
      });
    }				    
    // 0x4] Group's subset possible values constraint.
    if (r == 0 && rules & 0x4) {
      // For all groups …
      this.groups.some(g => {
	let empty_cells = g.filter(k => this.cells[k].n == 0);
	// … for all empty cell´s subsets possible values of cardinal at least 2 …
	return subset(empty_cells.length, 2).some(s => {
	  let subset_cells = s.map(i => empty_cells[i]);
	  // … if the group's subset's possible values …
	  let possible_values = sort_u(subset_cells.map(k => range9.filter(n => this.cells[k].possible[n])).flat());
	  // … cardinal equals the subset cardinal …
	  if (possible_values.length == s.length) {
	    // … possible values for the other cells are unset.
	    let other_cells = empty_cells.filter(k => subset_cells.indexOf(k) == -1);
	    possible_values.map(n => {
	      other_cells.map(k => {
		if (this.cells[k].possible[n]) {
		  this.cells[k].setPossible(n+1, false);
		  r = 0x4; 
		}
	      });
	    });
	    return r == 0x4;
	  } else
	    return false;
	});
      });
    }
    return r;
  }
};

if (typeof module != 'undefined') module.exports = { cell, states, grid };

