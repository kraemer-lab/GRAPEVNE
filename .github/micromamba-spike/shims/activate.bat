@echo off
set "CONDA_PREFIX=%~1"
set "PATH=%~1;%~1\Library\bin;%~1\Scripts;%~1\bin;%PATH%"
