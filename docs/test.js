
const { range81, grid } = require('./grid.js'), fs = require('fs');

// Reads a eventually huge text file line by line with:
// - `doLine(line, linenumber)` returning
//   - `true` to continue, and
//   - `false` to stop.
// - `doEnd()` is called at the end.
const readFileByLine = function(filename, doLine, doEnd) {
  let reader = fs.createReadStream(filename, { encoding: 'utf8' }), buffer = "", l = 0;
  reader.on('data', (chunk) => {
    buffer += chunk.toString();
    for (let i; (i = buffer.indexOf('\n')) != -1; buffer = buffer.substring(i+1))
      if (!doLine(buffer.substring(0, i), ++l))
	reader.destroy();
  });
  reader.on('end', () => reader.destroy());
  reader.on('close', doEnd);
}

// Implements the test mechanisms from predefined sudokus.

const test = {
  // Constant values:
  // - `dataFile` is the huge data file name.
  dataFile: "./etc/sudoku.csv",
  // - `dataFileOffset, dataFileCount` define the dataFile slice to consider.
  dataFileOffset: 0, dataFileCount: 1000,
  // - `global dataArray[999][2]` is a slice of the data file with [grid-initial-value,grid-solution-value], global variable.
  //   - a `gris-value` is a 81 char's string with the grid 1..9 value or 0 if empty, read from left to right and top to bottom.
  //
  // Variables:
  // - `index` The data index, either from dataArray or from dataFile, if any.
  index: -1,
  // - `data[2]` The current [grid-initial-value,grid-solution].
  data: [range81.map(() => "0"), range81.map(() => "0")], 
  // - `result` The last test result, if any.
  result: "none",
  // - `results` The result histogram counting result occurence'
  results: new Map(),
  // - `unsolved[]` The indexes of unsolved values.
  unsolved: [],
  // 
  // Sets a sudoku value on the grid either
  // - a string of the form "grid-initial-value,grid-solution\n", or
  // - an [grid-initial-value,grid-solution-value] array, or
  // - an integer index to choose the values if dataArray
  setValues: function(values = null) {
    if (typeof values == 'string') {
      this.setValues(values.trim().split(","));
    } else if (Array.isArray(values) && values.length == 2) {
      this.data = values;
      grid.setValues(values[0]);
    } else if (typeof values == 'number') {
      this.setValues(dataArray[this.index = (values % dataArray.length)]);
    } else if (values == null) {
      this.setValues(Math.floor(Math.random() * dataArray.length));
    } else
      console.error(`IllegalArgument: spurious values '${values}' for test.setValues`);
  },
  // Returns the test as a JSON string, for debug.
  toJSON: function() { return JSON.stringify({ index: this.index, data: this.data, result: this.result, empty: grid.getEmptyCellCount(), possible: grid.getPossibleValueCount() }); },
  // Checks that the grid values are coherent with respect to the solution.
  checkValues: function() {
    if (grid.cells.filter((c, k) => c.n <= 0 || c.n == parseInt(this.data[1][k])).length < 81)
      console.error(`IllegalState: Incoherence in the grid values '${grid.getValues()}' <> '${this.solution}'`);
  },
  // Starts a test sequence.
  // Tests the current values.
  startTest: function() {
    this.unsolved = []; this.results = new Map();
  },
  test: function() {
    this.result = grid.solve();
    this.checkValues();
    let passed = this.result.match(/^solved-.*/);
    if (!passed) {
      console.log(this.toJSON());
      this.unsolved.push(i);
    }
    this.results.set(this.result, this.results.has(this.result) ? this.results.get(this.result) + 1 : 1);
  },
  // Ends a test's sequence
  endTest() {
    console.log(this.results);
    if (this.unsolved.length == 0) {
      console.log("bench passed");
    } else {
      console.log(JSON.stringify({ unsolved: this.unsolved}));
    }
   },
  // Runs the test bench on the dataArray.
  runOnArray: function() {
    this.startTest();
    for (i = 0; i < dataArray.length; i++) {
      this.setValues(i);
      this.test();
    }
    this.endTest();
  },
  // Runs the test bench on the dataFile.
  runOnFile: function() {
    this.startTest();
    readFileByLine(this.dataFile, (line, l) => {
      if (1 + this.dataFileOffset <= l) {
	this.setValues(line); this.test();
      }
      return l + 1 < 1 + this.dataFileOffset + this.dataFileCount;
    }, this.endTest);
  }
};

if (typeof module != 'undefined') module.exports = { test };

