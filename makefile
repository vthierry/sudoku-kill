show:
	xdg-open docs/index.html

build: docs/sudokus.js etc/sudokus.csv 

docs/sudokus.js : etc/sudoku.csv makefile
	(echo 'sudokus = [' ; cat etc/sudoku.csv | tail -n +2 | head -999 | sed 's/\([0-9]*\),\([0-9]*\)/["\1","\2"],/' ; echo '];') > $@

etc/sudokus.csv : etc/sudoku.csv makefile
	cat etc/sudoku.csv | tail -n +2 | awk -F , '{print $$1}' > $@


