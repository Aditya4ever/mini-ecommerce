# Mini E-Commerce (PostgreSQL Demo)

A full-stack prototype demonstrating advanced **PostgreSQL** features in a real-world scenario.

## 🚀 Features
*   **JSONB Attributes**: Flexible product specs (e.g., `{"color": "red", "size": "M"}`) queried efficiently.
*   **Full-Text Search**: Powerful search engine using PostgreSQL's `TSVECTOR` and ranking.
*   **ACID Transactions**: "All or Nothing" order placement. Ensures stock is only deducted if the order is successfully created.
*   **FastAPI Backend**: Lightweight, high-performance Python API.
*   **React Frontend**: Modern UI with Tailwind CSS.

## 🛠 Tech Stack
*   **Database**: PostgreSQL 15
*   **Backend**: Python (FastAPI, Psycopg3)
*   **Frontend**: React (Vite), Tailwind CSS
*   **Infrastructure**: Docker Compose

## 🏃‍♂️ How to Run

1.  **Start the Database & Backend**:
    ```bash
    docker-compose up -d --build
    ```

2.  **Start the Frontend**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

3.  **Open the App**:
    *   Frontend: [http://localhost:5173](http://localhost:5173)
    *   API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

## 🧪 Key Files to Explore
*   `schema.sql`: See how **JSONB** indexing and **Triggers** for search are set up.
*   `backend/main.py`: Check the `create_order` function for the **Transaction** logic.
