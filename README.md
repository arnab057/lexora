# Lexora — Local-First Multilingual Legal Consultation Workspace

Lexora is a **local-first legal intake and consultation workspace** designed to record or upload client consultations in **Indian regional languages**, transcribe and translate them on-device, extract structured case information with a local language model, and let an advocate review, edit, and approve every detail.

> **Core USP:** Built for India's linguistic diversity—enabling lawyers and clients to work in local regional languages without sending sensitive client audio or case facts to cloud APIs.

**Demo Video:** [Watch the Lexora Walkthrough on YouTube](https://youtu.be/Gsen_d9BrHE)

---

## Table of Contents

- [Core USP: Indian Local Language Architecture (AI4Bharat)](#core-usp-indian-local-language-architecture-ai4bharat)
- [Privacy & Local-Only Design](#privacy--local-only-design)
- [Project File Structure](#project-file-structure)
- [End-to-End Processing Flow](#end-to-end-processing-flow)
- [Setup & Running Locally](#setup--running-locally)
- [Judge & Evaluator Quick Walkthrough](#judge--evaluator-quick-walkthrough)
- [Configuration & Hardware Tuning](#configuration--hardware-tuning)
- [Data Storage & Deletion](#data-storage--deletion)
- [Legal & Security Boundaries](#legal--security-boundaries)
- [Troubleshooting](#troubleshooting)

---

## Core USP: Indian Local Language Architecture (AI4Bharat)

To support **all 22 constitutionally scheduled Indian languages** (plus Indian accents and code-switching such as Hinglish, Tanglish, and Benglish) completely offline, Lexora's architecture pairs **AI4Bharat** open-source Indic models with a local **Ollama** LLM:

```text
Client Audio (any Indian regional language)
   │
   ▼  1. Speech-to-Text (ASR) — AI4Bharat IndicConformer / IndicWhisper (local)
Original Regional-Language Transcript  ──► Saved & editable in the Transcript tab
   │
   ▼  2. Neural Translation — AI4Bharat IndicTrans2 (local, 22 Indian languages ↔ English)
English Working Translation
   │
   ▼  3. Structured Extraction — Local Ollama LLM (e.g., qwen2.5:3b / gemma3) + Bare-Act RAG
Structured Case Draft (Summary, Key Facts, People, Timeline, Follow-ups, Documents, Legal Clues)
   │
   ▼  4. Lawyer Review & Approval (React Workspace)
Verified Case Record (saved locally in backend/data/lexora.json)
```

### Why AI4Bharat + Local LLM?
- **AI4Bharat `IndicConformer` / `IndicWhisper`:** Purpose-built on Indian speech corpora (Kathbath, Shrutilipi, IndicVoices) to handle regional dialects and accents across all 22 scheduled languages—covering languages that standard Whisper misses (such as Odia, Maithili, Konkani, Kashmiri, Manipuri, Dogri, Bodo, and Santali).
- **AI4Bharat `IndicTrans2`:** Translates all 22 scheduled Indian languages ↔ English locally on-device, preserving the original regional transcript while giving the extraction LLM clean English input so even lightweight 3B–4B local models produce reliable JSON.
- **Current MVP Status:** The current runnable code in `backend/app/main.py` uses `faster-whisper` (`small`, CPU `int8`) + `Ollama` (`qwen2.5:3b`) as the baseline local pipeline, with AI4Bharat (`IndicConformer` / `IndicWhisper` + `IndicTrans2`) serving as the target Indian-language engine upgrade.

---

## Privacy & Local-Only Design

- **Localhost binding only:** Both Vite (`127.0.0.1:5173`) and FastAPI (`127.0.0.1:8000`) bind to loopback (`127.0.0.1`), not the LAN.
- **Remote LLM endpoints blocked:** `backend/app/main.py` validates `OLLAMA_BASE_URL` at startup and refuses non-local hosts (`localhost`, `127.0.0.1`, `::1`).
- **No cloud AI or external font requests:** No OpenAI SDK, cloud STT, or remote LLM API keys are used. Hugging Face telemetry (`HF_HUB_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`) is disabled, and model caches stay inside `backend/data/models/`.
- **Offline inference:** Model weights are downloaded once during setup/first use; all consultation transcription, translation, and extraction run locally afterward.

---

## Project File Structure

```text
lexora/
├── README.md                  # Project documentation & setup guide
├── .gitignore                 # Ignores .env, .venv, node_modules, local DB/audio files
├── install-local-ai.ps1       # Windows setup: pulls Ollama model, creates .venv, installs deps
├── start-lexora.ps1           # Windows launcher: starts Ollama, FastAPI backend, Vite frontend
├── sample-audio/
│   └── commercial_lease_sample.wav  # Ready-to-upload sample consultation for quick testing
│
├── backend/
│   ├── .env.example           # Default local-only AI & storage environment variables
│   ├── requirements.txt       # Python dependencies (FastAPI, Uvicorn, faster-whisper, etc.)
│   ├── run.bat                # Windows script to activate .venv and start Uvicorn on :8000
│   ├── app/
│   │   ├── __init__.py
│   │   ├── bare_acts.py       # Local Indian Bare-Act RAG index for grounded legal_clues
│   │   ├── clients.py         # Client & matter registry endpoints (/api/clients, /api/matters)
│   │   └── main.py            # FastAPI server, Whisper transcription/dictation, Ollama extraction, JSON DB
│   ├── tests/
│   │   └── test_api.py        # Backend unit/API tests (cd backend && python -m unittest discover -s tests -v)
│   └── data/                  # (Created at runtime) Local storage — never commit to git
│       ├── lexora.json        # Local JSON database of consultation records
│       ├── clients.json       # Local client directory
│       ├── matters.json       # Local client matters
│       ├── audio/             # Uploaded consultation audio files (<uuid>.<ext>)
│       └── models/            # Local cache for faster-whisper / Hugging Face weights
│
└── frontend/
    ├── index.html             # HTML entry point
    ├── package.json           # React 18, Vite 6, lucide-react dependencies & scripts
    ├── package-lock.json
    ├── vite.config.js         # Vite dev server bound to 127.0.0.1:5173
    └── src/
        ├── main.jsx           # React UI (Overview, Clients, Consultations, 7-tab Workspace, Document library, Settings)
        └── style.css          # Civic Ivory & Terracotta application styling & responsive layout
```

---

## End-to-End Processing Flow

1. **Client & Matter Intake (`POST /api/clients`, `POST /api/clients/{id}/matters`):** Optionally create or attach an existing client and matter before recording or uploading.
2. **Upload or Record Audio (`POST /api/consultations/upload`):** Accepts `.mp3`, `.wav`, `.m4a`, `.mp4`, `.webm`, `.mpeg`, `.mpga`, `.ogg`, or `.flac`, saves the file under `backend/data/audio/`, and creates a consultation entry (`status: "Uploaded"`).
3. **Local AI Processing (`POST /api/consultations/{id}/process`):**
   - Runs speech-to-text locally on CPU (baseline: `faster-whisper`; target: AI4Bharat `IndicConformer` / `IndicWhisper`).
   - Sends the transcript (or `IndicTrans2` English translation) to local Ollama (`/api/chat` in JSON mode, `temperature: 0.1`, `num_ctx: 4096`) grounded with `backend/app/bare_acts.py` to organize:
     - `summary`, `facts`, `people`, `timeline`, `missing_information`, `follow_up_tasks`, `document_checklist`, and `legal_clues` (preliminary Indian statutory/procedural pointers for advocate verification).
   - Saves the draft with `status: "Ready for review"` and `reviewed: false`.
   - Legal clues can also be regenerated on demand via `POST /api/consultations/{id}/legal-clues`.
4. **Local Voice Dictation (`POST /api/transcribe`):** Every text input and textarea in the UI includes a microphone button for offline voice dictation powered by local `faster-whisper`.
5. **Lawyer Review (`GET /api/consultations/{id}/audio`, `PATCH /api/consultations/{id}`):** The advocate replays the stored consultation audio in the *Transcript* tab, edits any field across the 7 workspace tabs (*Summary*, *Key facts*, *Timeline*, *Follow-ups*, *Documents*, *Legal clues*, *Transcript*), adds private `lawyer_notes`, and clicks **Save changes** or **Approve review** (`reviewed: true`).
6. **Tools (`Document library` & `Settings`):** Search documents across all matters, copy/download standard Indian legal intake checklists, and configure local Ollama/Whisper models (`GET/PATCH /api/settings`).

---

## Setup & Running Locally

### Prerequisites

- **Python 3.12** (recommended via standard Python or **Conda** `python=3.12` for ML wheel compatibility)
- **Node.js 20+** and `npm`
- **Ollama** installed locally ([ollama.com](https://ollama.com))

### Option 1: Windows (Automated Scripts)

1. Install Ollama for Windows from [ollama.com/download/windows](https://ollama.com/download/windows).
2. Open PowerShell in the project root and run:

   ```powershell
   Set-ExecutionPolicy -Scope Process Bypass
   .\install-local-ai.ps1
   ```

   This pulls `qwen2.5:3b`, creates `backend\.venv`, installs Python dependencies, and creates `backend\.env`.
3. Start everything with `.\start-lexora.ps1`, or run manually:
   - Backend: double-click `backend\run.bat` (runs on `http://127.0.0.1:8000`)
   - Frontend:
     ```powershell
     cd frontend
     npm install
     npm run dev
     ```
4. Open `http://127.0.0.1:5173`. The topbar badge will show **Local AI ready** once `/api/health` detects both Ollama and speech dependencies.

### Option 2: macOS / Linux (Conda or `venv`)

1. Install and start Ollama, then pull the configured model:

   ```bash
   ollama pull qwen2.5:3b
   ```

2. Set up the backend using **Conda** (recommended if your system Python is newer than 3.12, e.g., 3.15):

   ```bash
   cd backend
   conda create -n lexora python=3.12 -y
   conda activate lexora
   pip install -r requirements.txt
   cp .env.example .env
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

3. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open `http://127.0.0.1:5173` (verify backend health at `http://127.0.0.1:8000/api/health`).

### Running Backend Tests

```bash
cd backend
python -m unittest discover -s tests -v
```

---

## Judge & Evaluator Quick Walkthrough

> **Demo Video:** [Watch the full walkthrough on YouTube](https://youtu.be/Gsen_d9BrHE)

Once both servers are running (`127.0.0.1:8000` and `127.0.0.1:5173`):

1. **Check Local AI Readiness:** Confirm the topbar badge reads **Local AI ready** (green).
2. **Inspect Sample Workspaces:** Open *Aarav Mehta* or *Nisha Kapoor* from **Overview** or **Consultations** to explore the 7-tab workspace, including **Legal clues** (preliminary statutory & procedural pointers for advocate verification).
3. **Test Live Audio Intake:** Click **New consultation** (or **Record audio** / **Upload audio**), optionally attach a client from **Clients**, and upload `sample-audio/commercial_lease_sample.wav` (included in the repo) or record a short consultation clip. Watch local `faster-whisper` + `Ollama` transcribe, extract facts, and ground **Legal clues** against the local Indian Bare-Act index (`backend/app/bare_acts.py`).
4. **Verify Audio & Voice Dictation:** In the Workspace **Transcript** tab, replay the uploaded audio directly above the transcript. Click the microphone icon on any text input or textarea to dictate text locally.
5. **Explore Tools:** Open **Document library** to view cross-matter documents and download offline intake checklists, or **Settings** to inspect live diagnostics and switch local models.

---

## Configuration & Hardware Tuning

Copy `backend/.env.example` to `backend/.env` and customize as needed (updating models in the UI **Settings** page via `PATCH /api/settings` also writes changes directly to `backend/.env`):

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:3b
WHISPER_MODEL=small
WHISPER_COMPUTE_TYPE=int8
LEXORA_DATA_DIR=./data
```

- **16 GB RAM + Integrated Graphics (CPU-only):** Keep `WHISPER_MODEL=small` (or `base` if slow) and `OLLAMA_MODEL=qwen2.5:3b` (or `qwen2.5:1.5b` for faster responses).
- **Stronger Indian-language accuracy (16 GB+ Apple Silicon / GPU):** Try `WHISPER_MODEL=large-v3-turbo` with `OLLAMA_MODEL=gemma3:4b` or `qwen2.5:7b` (and integrate AI4Bharat `IndicConformer` + `IndicTrans2` for full 22-language support).
- `OLLAMA_BASE_URL` must stay on localhost (`127.0.0.1` / `localhost` / `::1`).

---

## Data Storage & Deletion

- All runtime data is saved under `backend/data/` (`lexora.json`, `clients.json`, `matters.json`, `audio/`, and `models/`).
- Deleting a consultation via `DELETE /api/consultations/{id}` removes its JSON record in `lexora.json` and corresponding audio file (client/matter entries in `clients.json` / `matters.json` and cached model weights remain).
- Back up `backend/data/` only to an encrypted, access-controlled location, and never delete it while the backend is running.

---

## Legal & Security Boundaries

- **Drafting & research assistant only:** AI output (including **Legal clues**) is an unverified administrative and research draft, **not** legal advice, strategy, or a merits/liability decision. Always verify statutory citations against current Indian Bare Acts and case law.
- **Human verification required:** Speech recognition and local LLMs may hallucinate, omit details, misattribute speakers, or misread dates—always verify against the original audio and source documents.
- **Prototype security notice:** Local-only execution does not protect against someone with direct access to the machine. Authentication, per-user permissions, encryption-at-rest, audit logging, and retention policies are not yet implemented in this MVP. Use synthetic/test recordings and enable OS full-disk encryption (BitLocker / FileVault).

---

## Troubleshooting

- **API offline in UI:** Confirm the backend is running and `http://127.0.0.1:8000/api/health` returns `"status": "ok"`.
- **Local AI setup warning:** Ensure Ollama is running (`ollama serve`) and the model in `OLLAMA_MODEL` is pulled (`ollama pull qwen2.5:3b`).
- **Slow first transcription:** The first run downloads speech model weights into `backend/data/models/`. Subsequent runs use the local cache offline.
- **Python dependency build errors (especially on Python 3.13+ / 3.15):** Use **Python 3.12** (via Conda or `py -3.12`) and run `python -m pip install -r requirements.txt`.
