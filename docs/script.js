// Shows an object in JSON in a new tab.
const show_in_new_tab = (what) => { w = window.open(); w.document.write("<pre>"+JSON.stringify(what, null, 2)+"</pre>"); w.document.close(); };

// Implements the web interface 

const testbench = {
  // Sets a sudoku value on the grid, given its index, or selecting among not solverd sudokus.
  setValues: function(index = NaN) {
    this.index = isNaN(index) ? this.not_solved[Math.floor(Math.random() * this.not_solved.length)] : index % sudokus.length;
    grid.setValues(sudokus[this.index][0]);
    this.solution = sudokus[this.index][1];
  },
  not_solved: [117, 145, 158, 185, 306, 362, 391, 464, 469, 495, 497, 498, 591, 603, 611, 656, 663, 667, 727, 836, 971],
  // Shows the grid in HTML
  show: function() {
    document.getElementById("grid").innerHTML =
      "<table><tr>" + range81.map(k => this.showCell(k) + ((k+1) % 9 == 0 ? ((k+1) % 27 == 0 && k < 80 ? "</tr><tr>"+range(11).map(k => "<td class='bar'></td>").join("")+"</tr><tr>" : "</tr><tr>") : (k+1) % 3 == 0 ? "<td class='bar'></td>" : "")).join("") + "</tr></table>";
    document.getElementById("console").innerHTML = `{ #sudoku: ${this.index}, #empty: ${grid.getEmptyCellCount()}, #possible ${grid.getPossibleValueCount()-81}, #blocked: ${grid.getBlockedCellCount()}, #rule: ${grid.last_rule} }`;
  },
  showCell: function(k) {
    let c = grid.cells[k];
    return c.n != 0 ?
      "<td onClick='clickOnCell("+c.k+")' class='cell'> " + (c.n > 0 ? c.n : "x") + "</td>" :
    "<td onClick='clickOnCell("+c.k+")'><table class='draft'><tr>" +
      range9.map(k => "<td class='tiny'>" + (c.possible[k] ? ""+(k+1) : " ") + "</td>" + ((k+1) % 3 == 0 ? "</tr><tr>" : "")).join("") +
      "</tr></table></td>";	  
  },
  bench: function() {
    let not_solved = [];
    for (let i = 0; i < sudokus.length; i++) {
      this.setValues(i);
      grid.solve();
      this.show();
      if (grid.getEmptyCellCount() > 0) {
	not_solved.push(i);
      } else if (this.soluce != grid.getValues()) {
	console.error(`IllegalState: convergence towards a spurious solution ${this.soluce} <> ${grid.getValues()}`);
      }
    }
    if (not_solved.length) {
      show_in_new_tab({ not_solved: not_solved});
    }
  }
};

// Manually updates a cell.

clickOnCell = function(k) {
  console.log(`Notice: The ${k}-th cell ${grid.cells[k].toJSON()} has been clicked`);
  if (grid.cells[k].n == 0) {
    let r = prompt(`Number for cell (${k%9+1}, ${Math.floor(k/9)+1}), 1..9 ?`);
    if (r != null) {
      let n = parseInt(r);
      if (0 < n && n <= 9) {
	if (!grid.cells[k].setValue(n))
	  alert(`Argll, Incorrect ${n} for the (${k%9+1}, ${Math.floor(k/9)+1}) cell`);
      } else
	alert(`Upss, the number ${n} is not an integer in {1, 9}`);
    }
  } else {
    if (confirm(`Clear cell (${k%9+1}, ${Math.floor(k/9)+1}) ?`))
      grid.cells[k].setValue(0);
  }
};

grid.init();
testbench.show();
