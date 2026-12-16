
// Implements the test mechanisms

const testbench = {
  // Sets a sudoku value on the grid, given its index, or selecting among unsolved sudokus.
  setValues: function(index = NaN) {
    this.index = isNaN(index) ? this.unsolved[Math.floor(Math.random() * this.unsolved.length)] : index % sudokus.length;
    grid.setValues(sudokus[this.index][0]);
    this.solution = sudokus[this.index][1];
    if(! new Set(this.solution.split("")).isSubsetOf(new Set("0123456789".split("")))) {
      console.error(`IllegalArgument: Spurious solution '${this.solution}'`);
    }
  },
  // Registered unsolved solution to work on.
//  unsolved: [117,145,158,185,306,362,464,469,497,498,591,603,611,656,663,667,836,971],
  unsolved: [469,663],
  // Checks that the grid values are coherent with respect to the solution.
  checkValues: function() {
    if (grid.cells.filter((c, k) => c.n <= 0 || c.n == parseInt(this.solution[k])).length < 81) {
      console.error(`IllegalState: Incoherence in the grid values '${grid.getValues()}' <> '${this.solution}'`);
    }
  },
  // Runs the bench on the sudokus data set.
  bench: function() {
    let unsolved = [];
    for (let i = 0; i < sudokus.length; i++) {
      this.setValues(i);
      let r = grid.solve();
      if (grid.getEmptyCellCount() > 0) {
	unsolved.push(i);
      }
      if (r != "solved")
	console.log(`{sudoku #${i}: ${r}, c_empty: ${grid.getEmptyCellCount()}}`);
      else 
	this.checkValues();
    }
    if (unsolved.length > 0) {
      console.log(JSON.stringify({ unsolved: unsolved}));
      console.log(JSON.stringify(this.unsolved) == JSON.stringify(unsolved));
    }
  }
};
