// Returns true if in nodjs environment
const isNode = () => typeof process !== 'undefined' && !!process.versions && !!process.versions.node;
// Shows an object in JSON in a new tab.
const show_in_new_tab = (what) => { w = window.open(); w.document.write("<pre>"+JSON.stringify(what, null, 2)+"</pre>"); w.document.close(); };

// Shows the grid in HTML.

show = function() {
  const showCell = function(k) {
    let c = grid.cells[k];
    return c.n != 0 ?
      "<td onClick='clickOnCell("+c.k+")' class='cell'> " + (c.n > 0 ? c.n : "x") + "</td>" :
    "<td onClick='clickOnCell("+c.k+")'><table class='draft'><tr>" +
      range9.map(k => "<td class='tiny'>" + (c.possible[k] ? ""+(k+1) : " ") + "</td>" + ((k+1) % 3 == 0 ? "</tr><tr>" : "")).join("") +
      "</tr></table></td>";	  
  };
  document.getElementById("grid").innerHTML =
    "<table><tr>" + range81.map(k => showCell(k) + ((k+1) % 9 == 0 ? ((k+1) % 27 == 0 && k < 80 ? "</tr><tr>"+range(11).map(k => "<td class='bar'></td>").join("")+"</tr><tr>" : "</tr><tr>") : (k+1) % 3 == 0 ? "<td class='bar'></td>" : "")).join("") + "</tr></table>";
  document.getElementById("console").innerHTML = `{ #sudoku: ${testbench.index}, #empty: ${grid.getEmptyCellCount()}, #possible ${grid.getPossibleValueCount()-(81-grid.getEmptyCellCount())}, #blocked: ${grid.getBlockedCellCount()}, #rule: ${grid.last_rule} }`;
};

// Manually updates a cell.

clickOnCell = function(k) {
  const setValue = function(k, n) {
    let ok = grid.cells[k].setValue(n);
    show();
    if (!ok)
      alert(`Argll, Incorrect ${n} for the (${k%9+1}, ${Math.floor(k/9)+1}) cell`);
  };  
  if (grid.cells[k].n == 0) {
    let r = prompt(`Number for cell (${k%9+1}, ${Math.floor(k/9)+1}), 1..9 ?`);
    if (r != null) {
      let n = parseInt(r);
      if (0 < n && n <= 9) {
	setValue(k, n);
      } else
	alert(`Upss, the number ${n} is not an integer in {1, 9}`);
    }
  } else {
    if (confirm(`Clear cell (${k%9+1}, ${Math.floor(k/9)+1}) ?`)) {
      setValue(k, 0);
    }
  }
};

grid.init();
show();
