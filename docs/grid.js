// Defines utilitary functions

// The {0..R{ ranges.
const range = R => [...Array(R).keys()], range9 = range(9), range81 = range(81);
// Returns the O(2^c), strict (not the whole set), subsets of {0..c{, with a cardinal at least c_min, this in cardinal order.
const subset = (c, c_min = 0) => range(Math.pow(2, c)-1).map(m => range(c).filter(i => (Math.pow(2, i) & m) != 0)).filter(a => a.length >= c_min).sort((a, b) => a.length - b.length);
// Returns, from one or two numeric's array, an array with the `a` values minus the `b` values sorted without repetition.
const sort_u = (a, b = []) => [...new Set(a).difference(new Set(b))].toSorted((a, b) => a - b);

// Defines the grid´s cell.

let Cell = {
  // Constant values:
  // - `k` in {0, 81{ is the cell index.
  // - `(i, j)` in {0, 9{ x {0, 9{ is the cell horizonatl and vertical position on th egrid.
  // - `linkCells[20]` are the indexes of the other linked cells on the same row, collumn, or block.
  //
  // Variables:
  // - `n` in {-1, 0, 1..9} is the cell state: 0 if empty, -1 if blocked, {1, 9} is set to a value.values
  // - `possible[9]` are boolean indicated if a given value is possible.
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
    // Initial value, in 1..9, 0 if empty, -1 if blocked.
    this.n = 0;
    // Initial possible values.
    this.possible = range9.map(() => true);
    return this;
  },
  // Gets possible values
  getPossibleValues: function() { return this.possible.flatMap((b, n) => b ? [n+1] : []); },
  // Gets possible value's count.
  getPossibleCount: function() { return this.possible.filter(n => n).length; },
  // Returns the cell as a JSON string.
  toJSON: function() { return JSON.stringify({ ij: `(${this.i+1}, ${this.j+1})`, n: this.n, possible: this.getPossibleValues()}); },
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
	    // Updates all linked empty cells possible values.
	    this.linkedCells.map(k => grid.cells[k].setPossible(n0, false));
	    return true;
	  } else {
	    conflicts.map(k =>
	      console.error(`IllegalArgument: Conflicting value ${n0} for ${this.toJSON()} with respect to ${grid.cells[k].toJSON()} already defined.`));
	    return false;
	  }
	} else {
	  console.error(`IllegalArgument: Impossible value ${n0} for ${this.toJSON()}.`);
	  return false;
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
      } else {
	console.error(`IllegalState: setValue(${n0}) on the cell ${this.toJSON()} must not occur.`);
	return null;
      }
    // The value is blocked.
    } else {
      this.n = -1;
      this.possible = range9.map(() => false);
      return true;
    }
  },
  // Updates possible values.
  setPossible: function(n, b) {
    this.possible[n-1] = b;
    // Detects if a cell is blocked.
    if (this.possible.filter(n => n).length == 0) {
      this.n = -1;
    }
  }
};

// Defines the sudoku grid states.

let states = {
  // Method Arguments:
  // `state[81][]` The possible value's indexes of each cell.
  //
  // Variable values"
  // `states[]` A set of possible reduced states, sorted in cost decreasing order.
  states: [],
  // 
  // Gets how far is a state from a solution.
  // - We may evaluate how "far" a state is to a solution
  //   - taking the non-empty-cell-count as a leading factor,
  //   - and the possible-values-count as a secondary factor.
  // - Given that the possible-values-count is between:
  //   - 2 empty-cell-count (if only two alternatives for each empty cell), and
  //   - 9 empty-cell-count (rough strict upper-bound of all possibilities in empty cells).
  // - And bounding the variation due to possible-values-count in [0, 1[ we easily obtain:
  //   - cost = empty-cell-count + 1/7 (possible-values-count / non-empty-cell-count - 2)
  // - Returns a cost approximating how far could the state be from a solution.
  getCost: function(state) {
    let c_empty = 0, c_possible = 0;
    state.map(p => { if (p.length > 1) { c_empty++; c_possible += p.length; }});
    return c_empty == 0 ? 0 : c_empty + 0.142857 * (c_possible / c_empty - 2);
  },
  // Gets the current grid's state.
  getState: function() { return grid.cells.map(c => c.getPossibleValues()); },
  // Sets the grid from a state, and reduce it.
  setGrid: function(state = this.states.pop()) {
    state.map((s, k) => {
      grid.cells[k].possible = range9.map(() => false);
      s.map(n => grid.cells[k].possible[n-1] = true);
      grid.cells[k].n = s.length == 1 ? s[0] : 0;
    });
  },
  // Adds the next state's hypotheses, suppressing one possible value.
  addNextStates: function(state = this.getState()) {
    state.flatMap((p, k) => p.length > 1 ? p.map((n, l) => [k, l]) : []). // Extracts indexes of all possibilities.
      map(kl => state.map((p, k) => p.filter((n, l) => !(k == kl[0] && l == kl[1])))). // Duplicates the state, for all possibilities to omit.
      map(state => this.states.push(state)); // Adds to the current states.
    this.states.sort((s1, s2) => this.getCost(s2) - this.getCost(s1)); // Sorts the new state's array.
  },
  // Solves by backtracking
  solve: function() {
    for(let t = 0; t < 10; t ++) {
      //- console.log(this.states.length, this.states.map(state => this.getCost(state)));
      switch(grid.reduce()) {
      case -2: // Solved 
	return true; 
      case -1: // Blocked grid
	if (this.states.length == 0) // No more hypothesis, failed.
	  return false;
	this.setGrid();
	break;
      case 0: // Requires further hypotheses.
	this.addNextStates();
	this.setGrid();
	break;
      }
    }
    return false; // Too many iterations, failed
  }
};

// Defines the soduku grid.

let grid = {
  // Constant values:
  // `groups[27][9]` are the indexes of 27 groups of 9 nine cell´s indexes in the same row, column or block.
  //
  // Variable values:
  // `cells[81]` are the 81 cell´s state of the grid.
  // `last_rule` contains the last reduce() / reduceOnce() rule = { -2: if solved, -1: if blocked, 0: if reduced, 0x1,0x2,0x4: if ongoing}
  // `last_rules[]` contains the rule's sequence for the last reduce().
  // 
  // Initializes the cell´s grid.
  init: function() {
    // Creates the cell´s group …
    this.groups =
      range9.map(l => range81.filter(k => k % 9 == l)). // … rows …
      concat(range9.map(l => range81.filter(k => Math.floor(k / 9) == l))). // … columns …
      concat(range9.map(l => range81.filter(k => { // … and blocks.
	let i0 = 3 * (l % 3), i = k % 9, j0 = 3 * Math.floor(l / 3), j = Math.floor(k / 9);
	return Math.floor(i0 / 3) == Math.floor(i / 3) && Math.floor(j0 / 3) == Math.floor(j / 3);
      })));
    // Creates the grid´s cells.
    this.cells = range81.map(k => { return Object.create(Cell).init(k); });
    /* Internal coherence check.
    {
      // All cell´s linked cell´s set according to groups must correspond to the 20 cell´s linkedCells.
      range81.map(k => {
	let linkedCells_k = this.cells[k].linkedCells;
	// Linked Cells as obtained for the group information.
	let linkedCells = sort_u(this.groups.filter(g => g.includes(k)).flat(), [k]);
	if (linkedCells.length != 20 || linkedCells_k.length != 20 || range81.filter(h => linkedCells[h] != linkedCells_k[h]).length > 0)
	  console.error(`IllegalState: Incoherence between the ${k}th cell´s groups and the cell´s links.`, linkedCells, linkedCells_k);
      });
    }*/
  },
  // Gets the number of empty cells.
  getEmptyCellCount: function() { return this.cells.filter(c => c.n == 0).length; },
  // Gets the number of blocked cells.
  getBlockedCellCount: function() { return this.cells.filter(c => c.n == -1).length; },
  // Gets the number of possible value's.
  getPossibleValueCount: function() { return this.cells.reduce((partial_sum, c) => partial_sum + c.getPossibleCount(), 0); },
  // Gets the grid value as 81 digit´s string `0` if empty, `1..9` is set, `x` if blocked.
  // - The order of digits is left-to-right and top-to-bottom.
  getValues: function() { return this.cells.map(c => c.n < 0 ? "x" : "" + c.n).join(""); },
  // Sets the grid values from a digit strings.
  setValues: function(values) {
    if ((""+values).length == 81 && new Set((""+values).split("")).isSubsetOf(new Set("0123456789x".split("")))) {
      this.init();
      this.cells.map((c, k) => c.setValue(values[k]));
    } else
      console.error(`IllegalArgument: '${values}' is not a valid grid value.`);
  },
  // Solves the sudoku.
  solve: function() {
    states.solve();
  },
  // Reduces the sudoku, filtering the used rules.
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

