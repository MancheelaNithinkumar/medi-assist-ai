# 💻 MediAssist AI — Frontend Client

This is the Single Page Application (SPA) client for **MediAssist AI**, built with React, Vite, TypeScript, and Tailwind CSS.

For comprehensive details on the entire system architecture, database schemas, backend APIs, and full workspace setup instructions, please refer to the main [Root README.md](../README.md).

---

## 🛠️ Tech Stack & Dependencies

*   **Framework**: React 19
*   **Build Tool**: Vite 8
*   **Language**: TypeScript 6
*   **Styling**: Tailwind CSS v4
*   **Form Management**: React Hook Form with Zod schema validation
*   **HTTP Client**: Axios
*   **Icons**: Lucide React
*   **Router**: React Router DOM v7
*   *Linter**: Oxlint (extremely fast JS/TS linter)

---

## ⚙️ Installation & Development Setup

1.  Make sure the backend server is running (see [Root README.md](../README.md#2-backend-setup)).
2.  Navigate to this folder:
    ```bash
    cd frontend
    ```
3.  Install dependencies:
    ```bash
    npm install
    ```
4.  Create a `.env` configuration file in the `frontend/` folder:
    ```env
    VITE_API_URL=http://localhost:8000/api/v1
    ```
5.  Start the development server:
    ```bash
    npm run dev
    ```
6.  Open [http://localhost:5173](http://localhost:5173) in your web browser.

---

## 🚀 Available Scripts

In the project directory, you can run:

*   `npm run dev` - Runs the application in development mode with hot-reloading.
*   `npm run build` - Compiles TypeScript and builds the production bundle with Vite.
*   `npm run lint` - Runs `oxlint` to lint codebase files.
*   `npm run preview` - Previews the production build locally.
