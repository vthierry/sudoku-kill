show:
	xdg-open docs/index.html

build: docs/dataArray.js

docs/dataArray.js : etc/sudoku.csv makefile
	(echo 'dataArray = [' ; cat etc/sudoku.csv | tail -n +2 | head -999 | sed 's/\([0-9]*\),\([0-9]*\)/["\1","\2"],/' ; echo '];') > $@

