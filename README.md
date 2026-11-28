# Lexora — local-first legal consultation workspace

Lexora is a local-first prototype for capturing consultation audio, transcribing it on-device, extracting structured case information with a local language model, and letting a lawyer review and edit every result.

## Privacy architecture

- React/Vite and FastAPI bind to `127.0.0.1` (this computer), not the LAN.
- Audio, transcripts, consultation records, and model caches are stored under `backend/data/` by default.
- Speech recognition uses `faster-whisper` on CPU.
- Structured extraction uses Ollama's local HTTP API and a local Qwen model. The backend rejects non-local Ollama endpoints.
- No OpenAI SDK, API key, cloud transcription endpoint, or cloud LLM endpoint is used. The UI uses system font fallbacks and does not fetch Google Fonts.
- The first setup downloads Ollama's model. The first transcription downloads Whisper model weights into the local cache. These are software/model downloads only; consultation content is not sent to the model publisher.

**Important:** Local-only does not automatically mean secure against someone with access to the computer. This prototype does not yet provide login, per-user permissions, encrypted-at-rest storage, secure backups, audit logs, or managed retention. Use synthetic/test recordings until those controls and your firm's compliance requirements are reviewed. Protect the Windows account and device, enable full-disk encryption (such as BitLocker where available), and keep backups encrypted.

## Recommended configuration for 16 GB RAM + Intel integrated graphics

- Local language model: `qwen2.5:3b` via Ollama.
- Speech model: multilingual Whisper `small`, CPU, `int8`.
- GPU acceleration is not required. Transcription and analysis will be slower than a modern dedicated GPU but should fit this machine's memory more comfortably than larger models.
- If performance is too slow, change `WHISPER_MODEL=base` in `backend/.env`. If the language model feels slow, try `qwen2.5:1.5b` with `OLLAMA_MODEL=qwen2.5:1.5b` and pull that model with Ollama.

## Windows setup

Requirements: Windows 10/11, Python 3.12, Node.js 20+, and Ollama for Windows.

1. Install Ollama from [ollama.com/download/windows](https://ollama.com/download/windows).
2. Open PowerShell in the extracted `lexora-mvp` folder and run:

   ```powershell
   Set-ExecutionPolicy -Scope Process Bypass
   .\install-local-ai.ps1
   ```

   This pulls `qwen2.5:3b`, creates the backend virtual environment, and installs FastAPI + faster-whisper. Whisper's model weights download the first time you process audio.
3. Start the backend by double-clicking `backend\run.bat`.
4. In a second PowerShell window:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
5. Open `http://127.0.0.1:5173`. The status should show **Local AI ready** once Ollama and backend dependencies are available.

You can also run `start-lexora.ps1` after setup to start the local services and open the dashboard. If Ollama Desktop is already running, leave it running; the script attempts to start its local service and may simply reuse the existing one.

## Local configuration

Copy `backend/.env.example` to `backend/.env` (the setup script does this) and adjust:

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:3b
WHISPER_MODEL=small
WHISPER_COMPUTE_TYPE=int8
LEXORA_DATA_DIR=./data
```

`OLLAMA_BASE_URL` must remain localhost. The backend refuses a remote host to reduce accidental disclosure. To confirm setup, open `http://127.0.0.1:8000/api/health`.

## What happens when audio is processed

1. Audio is saved to `backend/data/audio/`.
2. faster-whisper transcribes it locally on CPU. The multilingual `small` model supports multiple languages; quality varies with language, accent, recording quality, and code-switching.
3. The transcript is sent only to the local Ollama service at `127.0.0.1:11434` for structured extraction.
4. The result is saved to the local JSON database and shown as a draft for lawyer review.

The first Whisper model download requires internet access. After the model is cached, transcription can run offline. Ollama model downloads also require internet once; local inference does not.

## Data location and deletion

Default data folder: `backend/data/` (audio, `lexora.json`, and local model cache). Back up this folder only to an encrypted, access-controlled destination. Deleting a consultation in the UI removes its JSON record and corresponding audio file; model caches remain. Do not delete the data folder while Lexora is running.

## Legal and security boundaries

- AI output is an unverified administrative draft, not legal advice or a legal decision.
- The model may hallucinate, omit facts, misattribute speakers, or misread dates. Check every item against the recording and source documents.
- No legal strategy, liability, merits, or outcome determination is automated.
- This is an MVP, not a production-ready legal practice system. Authentication, encryption-at-rest, access controls, audit logging, retention policies, encrypted backup/restore, and security testing are future work.

## Troubleshooting

- **Local AI setup:** ensure Ollama is running and run `ollama pull qwen2.5:3b`.
- **Cannot reach API:** start `backend\run.bat` and check `http://127.0.0.1:8000/api/health`.
- **Whisper download is slow:** the first download can take several minutes. Keep the backend terminal open. Later runs use the local cache.
- **Not enough memory / slow processing:** use `WHISPER_MODEL=base`; close memory-heavy applications. For Ollama, try `qwen2.5:1.5b`.
- **Python install errors:** use Python 3.12 and `python -m pip`, not a bare `pip` command.
