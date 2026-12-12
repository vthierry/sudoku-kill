show:
	xdg-open docs/index.html

build: docs/sudokus.js

docs/sudokus.js : etc/sudokus.csv makefile
	(echo 'sudokus = [' ; cat $^ | tail -n +2 | head -999 | sed 's/\([0-9]*\),\([0-9]*\)/["\1","\2"],/' ; echo '];') > $@



