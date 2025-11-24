import os
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psycopg
from psycopg.rows import dict_row

app = FastAPI(title="Mini E-Commerce API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Allow frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database Connection URL
# In Docker, hostname is the service name 'db'. Locally it would be 'localhost'.
DB_URL = os.getenv("DATABASE_URL", "postgresql://admin:password123@db:5432/ecommerce_db")

def get_db_connection():
    try:
        conn = psycopg.connect(DB_URL, row_factory=dict_row)
        return conn
    except Exception as e:
        print(f"Database connection error: {e}")
        raise HTTPException(status_code=500, detail="Database connection failed")

# --- Pydantic Models ---
class Product(BaseModel):
    id: int
    name: str
    description: Optional[str]
    price: float
    stock_quantity: int
    attributes: Dict[str, Any]

class OrderItemRequest(BaseModel):
    product_id: int
    quantity: int

class OrderRequest(BaseModel):
    user_id: int
    items: List[OrderItemRequest]

# --- Endpoints ---

@app.get("/")
def read_root():
    return {"message": "Welcome to the Mini E-Commerce API"}

@app.get("/products", response_model=List[Product])
def get_products(
    color: Optional[str] = None,
    brand: Optional[str] = None,
    max_price: Optional[float] = None
):
    """
    Get products with optional filtering using JSONB and standard columns.
    """
    query = "SELECT * FROM products WHERE 1=1"
    params = []

    if max_price:
        query += " AND price <= %s"
        params.append(max_price)
    
    # JSONB Query: attributes->>'key' = 'value'
    if color:
        query += " AND attributes->>'color' = %s"
        params.append(color)
    
    if brand:
        query += " AND attributes->>'brand' = %s"
        params.append(brand)

    with get_db_connection() as conn:
        cursor = conn.execute(query, params)
        products = cursor.fetchall()
        return products

@app.get("/products/search", response_model=List[Product])
def search_products(q: str):
    """
    Full-Text Search using PostgreSQL's `plainto_tsquery`.
    """
    query = """
        SELECT * 
        FROM products 
        WHERE search_vector @@ plainto_tsquery('english', %s)
        ORDER BY ts_rank(search_vector, plainto_tsquery('english', %s)) DESC
    """
    with get_db_connection() as conn:
        cursor = conn.execute(query, (q, q))
        products = cursor.fetchall()
        return products

@app.post("/orders")
def create_order(order: OrderRequest):
    """
    Transactional Order Creation.
    1. Check stock.
    2. Deduct stock.
    3. Create Order.
    4. Create Order Items.
    All or nothing.
    """
    with get_db_connection() as conn:
        try:
            # Start Transaction is automatic with psycopg context manager, 
            # but we need to ensure we commit at the end.
            with conn.transaction():
                total_amount = 0
                
                # 1. Validate Stock & Calculate Total
                for item in order.items:
                    cursor = conn.execute(
                        "SELECT price, stock_quantity FROM products WHERE id = %s FOR UPDATE", 
                        (item.product_id,)
                    )
                    product = cursor.fetchone()
                    if not product:
                        raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
                    
                    if product['stock_quantity'] < item.quantity:
                        raise HTTPException(status_code=400, detail=f"Not enough stock for product {item.product_id}")
                    
                    total_amount += float(product['price']) * item.quantity

                # 2. Create Order Record
                cursor = conn.execute(
                    "INSERT INTO orders (user_id, total_amount, status) VALUES (%s, %s, 'pending') RETURNING id",
                    (order.user_id, total_amount)
                )
                order_id = cursor.fetchone()['id']

                # 3. Create Order Items & Deduct Stock
                for item in order.items:
                    # Get price again (or cache it from step 1)
                    cursor = conn.execute("SELECT price FROM products WHERE id = %s", (item.product_id,))
                    price = cursor.fetchone()['price']

                    conn.execute(
                        """
                        INSERT INTO order_items (order_id, product_id, quantity, unit_price)
                        VALUES (%s, %s, %s, %s)
                        """,
                        (order_id, item.product_id, item.quantity, price)
                    )

                    conn.execute(
                        "UPDATE products SET stock_quantity = stock_quantity - %s WHERE id = %s",
                        (item.quantity, item.product_id)
                    )
                
                return {"order_id": order_id, "status": "created", "total": total_amount}
        
        except HTTPException as he:
            # Re-raise HTTP exceptions to be handled by FastAPI
            raise he
        except Exception as e:
            # Rollback is automatic if exception bubbles up from conn.transaction()
            print(f"Transaction failed: {e}")
            raise HTTPException(status_code=500, detail=str(e))
