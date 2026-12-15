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
  console.log(`clickOnCell(${grid.cells[k].toJSON()})`);
  document.getElementById("cell-dialog").innerHTML =
    (grid.cells[k].n != 0 ?
     `<button class='item' onclick='grid.cells[${k}].setValue(0); show(); document.getElementById("cell-dialog").close();'>Clear</button><br/>` :
     grid.cells[k].possible.map((b, n) => b ? `<button class='item' onclick='grid.cells[${k}].setValue(${n+1}); show(); document.getElementById("cell-dialog").close();'>Set to ${n+1}</button><br/>` : ` `).join("")
    ) + `<button class='item' onclick='document.getElementById("cell-dialog").close();'>Cancel</button>`;
  document.getElementById("cell-dialog").show();
};

grid.init();
show();
