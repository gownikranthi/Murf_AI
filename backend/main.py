import os
import shutil
from pathlib import Path
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from murf import Murf
import json
import assemblyai as aai

# --- Configuration and Setup ---
project_root = Path(__file__).parent.parent
dotenv_path = project_root / '.env'
load_dotenv(dotenv_path=dotenv_path)

# AssemblyAI API key from environment variable
aai.settings.api_key = os.getenv("ASSEMBLYAI_API_KEY")

class TTSRequest(BaseModel):
    text: str

app = FastAPI()

frontend_path = project_root / 'frontend'
app.mount("/static", StaticFiles(directory=frontend_path), name="static")

@app.get("/", response_class=HTMLResponse)
async def serve_index():
    index_file_path = frontend_path / 'index.html'
    if not index_file_path.exists():
        raise HTTPException(status_code=500, detail="index.html file not found in frontend directory.")
    with open(index_file_path, "r") as f:
        return f.read()

@app.post("/api/generate-tts")
async def generate_tts(request: TTSRequest):
    murf_api_key = os.getenv("MURF_API_KEY")
    if not murf_api_key:
        raise HTTPException(status_code=500, detail="MURF_API_KEY not found in environment variables.")

    try:
        client = Murf(api_key=murf_api_key)
        res = client.text_to_speech.generate(
            text=request.text,
            voice_id="en-US-terrell",
        )
        audio_file_url = res.audio_file

        if not audio_file_url:
            raise HTTPException(status_code=500, detail="Murf API response did not contain an audio file URL.")

        return {"audioUrl": audio_file_url}

    except Exception as e:
        print(f"ERROR: An error occurred during TTS generation with Murf SDK: {e}")
        raise HTTPException(status_code=500, detail="Internal server error during TTS generation.")

# --- NEW for Day 6: Audio Transcription Endpoint ---
@app.post("/api/transcribe/file")
async def transcribe_audio_file(file: UploadFile = File(...)):
    if not aai.settings.api_key:
        raise HTTPException(status_code=500, detail="ASSEMBLYAI_API_KEY not found in environment variables.")
    
    try:
        transcriber = aai.Transcriber()
        transcript = transcriber.transcribe(file.file)
        
        if transcript.status == aai.TranscriptStatus.error:
            raise HTTPException(status_code=500, detail=transcript.error)

        return {"transcription": transcript.text}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {e}")

# --- Old file upload endpoint (removed as per Day 6 instructions) ---
# The /uploads endpoint from Day 5 is no longer needed.