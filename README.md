# 💊 MediAssist AI — Intelligent Patient Medication Companion

MediAssist AI is a comprehensive, patient-centric web ecosystem designed to improve medication adherence and simplify access to medical information. It combines a React single-page frontend client, an asynchronous FastAPI backend API, a MongoDB datastore with automatic in-memory fallback, and a LangChain + ChromaDB Retrieval-Augmented Generation (RAG) assistant that queries indexed medical leaflets.

---

## 🗺️ System Architecture

The application uses a decoupled multi-tier architecture:
1.  **Frontend SPA Client**: Built with **React 19**, **Vite 8**, **TypeScript 6**, and **Tailwind CSS v4**.
2.  **Backend RESTful API**: Built with **FastAPI** running on **Uvicorn**. It manages user authorization, schedules reminder alerts, and runs the LangChain pipeline.
3.  **Database & Storage**:
    *   **MongoDB (Primary DB)**: Stores structural datasets (Users, Medications, Reminders, Logs) using **Motor** for async communication. If MongoDB is offline on startup, the backend automatically falls back to an **Async In-Memory Mock Database** for testing.
    *   **ChromaDB (Vector store)**: Retains dense vectors of medical brochures (e.g., leaflets) for semantic document parsing and RAG. If local ChromaDB loading fails, the backend switches to a **Lightweight Keyword-Based Parser** fallback.

```mermaid
graph TD
    Client[React SPA client] <-->|HTTP / JSON API| API[FastAPI Web Server]
    API <-->|Motor Async Driver| MongoDB[(MongoDB DB)]
    API <-->|Vector Ingestion / Query| Chroma[(ChromaDB Vector DB)]
    API <-->|Schedule Reminders| APScheduler[APScheduler Engine]
    APScheduler -->|Write Logs| MongoDB
```

---

## 🚀 Key Features

*   **📊 Adherence Dashboard**: Visual tracking metrics (taken/skipped ratios) and medication schedules.
*   **💊 Medication Scheduling CRUD**: Detailed form views with strict client-side verification (Zod, React Hook Form) and backend validation.
*   **💬 RAG AI Assistant**: Contextual chatbot that retrieves facts from medical documents (16 patient information leaflets inside `backend/data/documents/` e.g., Ibuprofen, Paracetamol, Metformin) to answer safety, dosage, and side-effect queries.
*   **📄 AI Prescription Parsing**: Automated extraction of medication data from prescription document scans.
*   **⏰ Background Alerts**: Auto-scheduling engine that tracks reminder schedules, fires notifications, and resolves unattended reminders to `Missed`.
*   **📝 Document Compiler**: A script to compile the full system documentation into a styled Word manual (`MediAssist_AI_Documentation.docx`).

---

## 📂 Repository Layout

```text
MediAssist AI/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── api/              # API Route controllers (auth, medicine, reminder, ai, rag, etc.)
│   │   ├── core/             # Application config and security rules
│   │   ├── database/         # MongoDB client manager & mock fallback engine
│   │   ├── models/           # DB documents mapping models (if applicable)
│   │   ├── repositories/     # Database access layer (e.g., conversations)
│   │   ├── schemas/          # Pydantic v2 schemas for API validation
│   │   ├── services/         # Business logic (RAG helper, scheduler worker, Ollama/AI)
│   │   └── main.py           # Application lifespan and gateway
│   ├── data/
│   │   ├── chroma/           # ChromaDB database folder
│   │   └── documents/        # 16 Medical Leaflet Markdown guides (Aspirin.md, Metformin.md, etc.)
│   ├── requirements.txt      # Python package requirements
│   ├── test_app.py           # Endpoint integration tests
│   ├── test_conversation.py  # Conversation history repository tests
│   ├── test_rag.py           # Markdown RAG pipeline and classification tests
│   └── test_scheduler.py     # Scheduler and notification dispatch tests
│
│── frontend/                 # Vite SPA Client
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── components/       # Common UI elements (Navbar, Cards, Alerts)
│   │   ├── context/          # Auth context and hooks
│   │   ├── pages/            # Page layouts (Dashboard, Medicines, AIChat, Analysis, EditMedicine)
│   │   ├── services/         # Axios API clients
│   │   ├── App.tsx           # React Router v7 configuration
│   │   └── main.tsx          # Client entrypoint
│   ├── package.json          # Node dependency configurations
│   ├── vite.config.ts        # Vite configuration with Tailwind v4 plugin
│   └── README.md             # Frontend-specific documentation
│
├── generate_docx.py          # Script to generate Word Manual
├── MediAssist_AI_Documentation (1).docx  # Styled Word manual
└── README.md                 # Project root documentation (this file)
```

---

## 🔗 Backend Routing & Endpoints Map

All endpoints are grouped under `/api/v1` and handle JSON requests/responses:

| Endpoint Prefix | Available Methods | Description |
| :--- | :--- | :--- |
| `/auth` | `POST` | User registration and token-based JWT sign-in |
| `/medicine` | `GET`, `POST`, `PUT`, `DELETE` | CRUD operations for patient medication regimens |
| `/dashboard` | `GET` | Summary statistics, next medication, and health metrics |
| `/reminder` | `GET`, `PUT` | List active daily alerts and update intake state |
| `/ai` | `POST` | Scan and parse prescription files |
| `/rag` | `GET`, `POST` | Ask assistant questions or force file ingestion |

---

## 🗄️ Database Architecture & Schemas

### MongoDB Indexes
The application builds target database indexes on startup to optimize lookup speed:
*   `users`: `email` (Unique Index), `username` (Unique Index)
*   `medicines`: `user_id`, `name`
*   `reminder_logs`: `user_id`, `scheduled_date`
*   `conversations`: `conversation_id`, `user_id`
*   `notification_logs`: `user_id`

### Core Data Models

#### 1. Medication Schema (`backend/app/schemas/medicine.py`)
```python
name: str              # Min 1, Max 100 chars
generic_name: str      # Optional, Max 100 chars
strength: str          # e.g., "500mg"
dosage: str            # e.g., "1 tablet"
morning: bool          # Morning trigger flag (default: False)
afternoon: bool        # Afternoon trigger flag (default: False)
night: bool            # Night trigger flag (default: False)
before_food: bool      # Relation flag (default: False)
after_food: bool       # Relation flag (default: False)
start_date: date
end_date: date         # Optional (must be on or after start_date)
notes: str             # Optional notes
```

#### 2. Reminder Log Schema (`backend/app/schemas/reminder.py`)
```python
user_id: str           # User relation
medicine_id: str       # Medicine relation
time_slot: str         # "Morning", "Afternoon", "Night"
status: str            # "Upcoming", "Sent", "Taken", "Skipped", "Missed"
scheduled_date: date
sent_at: datetime      # Optional timestamp when notification was sent
status_updated_at: dt  # Optional timestamp when state was updated
notification_sent: bool
```

---

## ⚙️ Installation & Development Setup

Follow these steps to run the complete MediAssist AI workspace locally.

### 1. Requirements
Ensure you have:
*   **Python 3.11+** installed
*   **Node.js 18+** installed
*   **MongoDB Server** running locally (Optional: backend automatically falls back to an in-memory database if MongoDB is offline).

---

### 2. Backend Setup
1.  Navigate into the `backend` folder:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment:
    ```bash
    python -m venv .venv
    .venv\Scripts\activate  # Windows
    source .venv/bin/activate  # macOS / Linux
    ```
3.  Install the requirements:
    ```bash
    pip install -r requirements.txt
    ```
4.  Create a `.env` file in the `backend/` root directory:
    ```env
    MONGODB_URI=mongodb://localhost:27017
    DATABASE_NAME=mediassist_ai
    SECRET_KEY=your_generate_jwt_secret_key_here
    ACCESS_TOKEN_EXPIRE_MINUTES=1440
    PORT=8000
    HOST=0.0.0.0
    OLLAMA_BASE_URL=http://localhost:11434
    OLLAMA_MODEL=qwen3:8b
    AI_MODEL_TYPE=base
    OLLAMA_ADAPTER_MODEL=qwen3:8b-adapter
    OLLAMA_MERGED_MODEL=qwen3:8b-merged
    ```
5.  Start the FastAPI server:
    ```bash
    uvicorn app.main:app --reload
    ```
    *   The API server will run on `http://localhost:8000`.
    *   Access the interactive documentation (Swagger) at `http://localhost:8000/docs`.

---

### 3. Frontend Setup
1.  Navigate into the `frontend` folder:
    ```bash
    cd frontend
    ```
2.  Install the Node packages:
    ```bash
    npm install
    ```
3.  Create a `.env` configuration file in the `frontend/` folder:
    ```env
    VITE_API_URL=http://localhost:8000/api/v1
    ```
4.  Start the development server:
    ```bash
    npm run dev
    ```
    *   Open [http://localhost:5173](http://localhost:5173) in your browser.

---


### 🧪 Running Tests
You can run integration tests inside the backend virtual environment:

```bash
cd backend
# Run all tests:
pytest

# Or run individual script tests:
python test_app.py
python test_conversation.py
python test_rag.py
python test_scheduler.py
```

---

## 👥 Team & Contributors

This project is built and maintained by:

*   **Nithin Kumar** — *Team Lead*
*   **KOMMANA VIJAYA LAKSHMI**
*   **THOTA PARIPURNA VEERA SWETHA MAHA LAKSHM**
*   **ANDHAVARAPU THANMAYI**
*   **KANDIKONDA NARENDRA**
*   **P.Gokul Surya**
*   **G. Ganga Lakshm**
*   **Harsha Vardhini**
