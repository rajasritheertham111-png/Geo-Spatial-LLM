@echo off
echo Starting GeoSpatial-LMM Servers...

echo Starting Frontend (Vite)
cd frontend
start cmd /k "npm install && npm run dev"

cd ..\backend
echo Starting Backend (FastAPI)
start cmd /k "..\venv\Scripts\activate && pip install -r requirements.txt && python main.py"

echo Both servers are starting in new windows!
pause
