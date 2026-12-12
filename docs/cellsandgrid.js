// Defines utilitary functions

// The {0..R{ ranges.
const range = (R) => [...Array(R).keys()], range9 = range(9), range27 = range(27), range81 = range(81);
// Returns the O(2^c), strict (not the whole set), subsets of {0..c{, with a cardinal at least c_min, this in cardinal order.
const subset = (c, c_min = 0) => range(Math.pow(2, c)-1).map(m => range(c).filter(i => (Math.pow(2, i) & m) != 0)).filter(a => a.length >= c_min).sort((a, b) => a.length - b.length);
// Returns an array with the `a` values minus the `b` values sorted without repetition.
const sort_u = (a, b = []) => [...new Set(a.flat()).difference(new Set(b.flat()))].toSorted((a, b) => a - b);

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
    this.possible = range9.map(n => true);
  },
  // Returns the cell as a JSON string.
  toJSON: function() {
    return JSON.stringify({ ij: `(${this.i+1}, ${this.j+1})`, n: this.n, possible: range9.filter(k => this.possible[k]).map(n => n+1)});
  },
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
	// Updates all linked cells.
	this.linkedCells.map(k => grid.cells[k].setPossible(this.n, true));
	// Sets this cell as empty.
	this.n = 0;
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
      this.possible = range9.map(k => false);
      return true;
    }
  },
  // Gets possible value's count.
  getPossibleCount: function() {
    return this.possible.filter(n => n).length;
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

// Defines the soduku grid.

let grid = {
  // Constant values:
  // `groups[27][9]` are the indexes of 27 groups of 9 nine cell´s indexes in the same row, column or block.
  //
  // Variable values:
  // `cells[81]` are the 81 cell´s state of the grid.
  // `last_rule` contains the last reduceOnce() rule, 0 after succesful reduction.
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
    this.cells = range81.map(k => { let c = Object.create(Cell); c.init(k); return c; });
    // Internal coherence check.
    {
      // All cell´s linked cell´s set according to groups must correspond to the 20 cell´s linkedCells.
      range81.map(k => {
	let linkedCells_k = this.cells[k].linkedCells;
	// Linked Cells as obtained for the group information.
	let linkedCells = sort_u(this.groups.filter(g => g.includes(k)), [k]);
	if (linkedCells.length != 20 || linkedCells_k.length != 20 || range81.filter(h => linkedCells[h] != linkedCells_k[h]).length > 0)
	  console.error(`IllegalState: Incoherence between the ${k}th cell´s groups and the cell´s links.`, linkedCells, linkedCells_k);
      });
    }
  },
  // Gets the number of empty cells.
  getEmptyCellCount: function() {
    return range81.filter(k => this.cells[k].n == 0).length
  },
  // Gets the number of blocked cells.
  getBlockedCellCount: function() {
    return range81.filter(k => this.cells[k].n == -1).length
  },
  // Gets the number of possible value's.
  getPossibleValueCount: function() {
    return this.cells.reduce((partial_sum, c) => partial_sum + c.getPossibleCount(), 0);
  },
  // Gets the grid value as 81 digit´s string `0` if empty, `1..9` is set, `x` if blocked.
  // - The order of digits is left-to-right and top-to-bottom.
  getValues: function() {
    range81.map(k => this.cells[k].n < 0 ? "x" : "" + this.cells[k].n).join("");
  },
  // Sets the grid values from a digit strings.
  setValues: function(values) {
    if ((""+values).length == 81 && new Set((""+values).split("")).isSubsetOf(new Set("0123456789".split("")))) {
      this.init();
      range81.map(k => this.cells[k].setValue(values[k], false));
    } else
      console.error(`IllegalArgument: '${values}' is not a valid grid value.`);
  },
  // Gets the grid possible values, as an array of possible value's array.
  getState: function() {
    return this.cells.map(c => c.possible.filter(n => n).map(n => n+1));
  },
  // Checks if its is a valid state.
  isState: function(state) {
    let r = state.length == 81 && state.filter(p => p.length <= 9 && p.filter(n => 0 < n && n <= 9).length == 9) == 81;
    if (!r) console.error(`IllegalArgument: Spurious state '${state}'.`);
    return r;
  },
  // Gets the next states hypothesies of a given state, suppressing one possible value.
  getNextStates: function(state) {
    let states = [];
    if (this.isState()) {
      let indexes = range81.map(k => state[k].length > 1 ? range(state[k]).map(l => [k, l]) : []).filter(a => a.length > 0).flat();
      console.log(indexes);
      // @TBD
      // - Tester s1 = getState(); setState(s1); s2 = getState(); s1 == s2;
      // - Voir si getNextStates(getState()); est ok
      return indexes.map(p => { let s = getState(); return range81.map(k => range(s[k]).filter(l => k != p[0] || l != p[1])); });
    }
    return states;
  },
  // Gets the grid possible values from an array of possible value's array.
  setState: function (state) {
    if (this.isState()) {
      range81.map(k => {
	this.cells[k].possible = range9.map(k => false);
	state[k].map(n => this.cells[k].possible[n-1] = true);
	this.cells[k].n = state[k].length == 1 ? state[k][0] : 0;
      });
    }
  },
  // Solves the sudoku.
  solve: function() {
    this.reduce();
  },
  // Reduces the sudoku, filtering the used rules.
  reduce: function(rules = 0x7) {
    this.last_rules = []
    while (this.reduceOnce(rules) > 0)
      this.last_rules.push(this.last_rule);
  },
  // Executes one step of reduction, filtering the used rules.
  reduceOnce: function(rules = 0x7) {
    if (this.getEmptyCellCount() > 0) {
      this.last_rule = this.applyRules(rules);
      if (this.getBlockedCellCount() > 0) {
	return -1;
      }
    } else {
      this.last_rule = 0;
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
	  c.setValue(c.possible.indexOf(true) + 1);
	  r = 0x1; return true;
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
	    this.cells[k].setValue(possible_values[0]+1);
	    r = 0x2; return true;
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
	  let possible_values = sort_u(subset_cells.map(k => range9.filter(n => this.cells[k].possible[n])));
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

// This is for used in nodejs without perturbating web inclusion.
if (typeof process !== 'undefined' && !!process.versions && !!process.versions.node) {
  module.exports = { cell, grid };
}
