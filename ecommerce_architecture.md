# Mini E-Commerce Architecture Plan

## 🎯 Goal
Build a functional E-Commerce prototype to demonstrate core and advanced **PostgreSQL** features (JSONB, Transactions, Full-Text Search, Views).

## 🏗 Technology Stack
*   **Frontend**: React (Vite) + Tailwind CSS
    *   *Why*: Modern, fast setup, easy to create a responsive UI to interact with the backend.
*   **Backend**: Python (FastAPI)
    *   *Why*: Lightweight, auto-generated API docs (Swagger UI), and excellent libraries (`psycopg`) for executing raw SQL or using ORMs. We will use **Raw SQL** (or a lightweight wrapper) for critical parts to explicitly demonstrate PostgreSQL syntax.
*   **Database**: PostgreSQL
    *   *Why*: The core subject of this project.

## 🗄 Database Schema (PostgreSQL)

### 1. `users`
*   `id`: SERIAL PRIMARY KEY
*   `email`: VARCHAR UNIQUE
*   `created_at`: TIMESTAMP DEFAULT NOW()

### 2. `products`
*   `id`: SERIAL PRIMARY KEY
*   `name`: VARCHAR
*   `description`: TEXT
*   `price`: DECIMAL(10, 2)
*   `stock`: INTEGER
*   `attributes`: **JSONB** (Stores flexible data like `{"color": "red", "size": "L", "brand": "Nike"}`)
*   `search_vector`: **TSVECTOR** (For Full-Text Search optimization)

### 3. `orders`
*   `id`: SERIAL PRIMARY KEY
*   `user_id`: INTEGER REFERENCES users(id)
*   `total`: DECIMAL(10, 2)
*   `status`: VARCHAR (e.g., 'pending', 'paid', 'shipped')
*   `created_at`: TIMESTAMP DEFAULT NOW()

### 4. `order_items`
*   `id`: SERIAL PRIMARY KEY
*   `order_id`: INTEGER REFERENCES orders(id)
*   `product_id`: INTEGER REFERENCES products(id)
*   `quantity`: INTEGER
*   `price_at_purchase`: DECIMAL(10, 2)

## 🔌 API Endpoints & PostgreSQL Features

| Endpoint | Method | Feature Demo | Description |
| :--- | :--- | :--- | :--- |
| `/products` | GET | **JSONB Query** | Filter products by JSON attributes (e.g., `attributes->>'color' = 'red'`). |
| `/products/search` | GET | **Full-Text Search** | Use `to_tsquery` to find products by name/description. |
| `/orders` | POST | **Transactions (ACID)** | **Critical**: Atomically create Order + Items AND decrement Product Stock. Rollback if stock is low. |
| `/admin/stats` | GET | **Views / Aggregates** | Query a Materialized View for "Top Selling Products". |

## 💻 Frontend Pages (Simple UI)

1.  **Product Catalog**:
    *   Grid of product cards.
    *   **Search Bar**: Tests the Full-Text Search.
    *   **Filters**: Sidebar with dynamic filters (Color, Size) powered by JSONB queries.
2.  **Cart / Checkout**:
    *   Simple list of selected items.
    *   **"Place Order" Button**: Triggers the complex Transactional API.
3.  **Admin Dashboard**:
    *   Simple charts/tables showing sales stats (powered by SQL Aggregates).

## 🚀 Implementation Steps
1.  **Setup DB**: Spin up PostgreSQL (Docker or Local).
2.  **Schema Init**: Write `schema.sql` to create tables and indexes.
3.  **Backend Skeleton**: Initialize FastAPI app.
4.  **Core APIs**: Implement Product Search and Order Placement.
5.  **Frontend**: Build the UI to consume these APIs.
