-- Enable UUID extension for generating unique IDs (optional but good practice)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Products Table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    
    -- JSONB Column for flexible attributes (Color, Size, Brand, Tech Specs)
    attributes JSONB DEFAULT '{}'::jsonb,
    
    -- TSVECTOR Column for Full-Text Search (will be auto-updated via trigger)
    search_vector TSVECTOR,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast JSONB queries (e.g., finding all Red items)
CREATE INDEX idx_products_attributes ON products USING GIN (attributes);

-- Index for Full-Text Search
CREATE INDEX idx_products_search ON products USING GIN (search_vector);


-- 3. Orders Table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, paid, shipped, cancelled
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Order Items Table
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL, -- Price at the moment of purchase
    subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);

-- 5. Function & Trigger to auto-update the Full-Text Search Vector
CREATE OR REPLACE FUNCTION products_search_trigger() RETURNS trigger AS $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.description,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.attributes::text,'')), 'C');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON products FOR EACH ROW EXECUTE PROCEDURE products_search_trigger();


-- 6. Seed Data (Initial Data for Testing)
INSERT INTO users (email, password_hash, full_name) VALUES
('alice@example.com', 'hashed_secret_123', 'Alice Wonderland'),
('bob@builder.com', 'hashed_secret_456', 'Bob Builder');

INSERT INTO products (name, description, price, stock_quantity, attributes) VALUES
('Classic T-Shirt', 'A comfortable cotton t-shirt.', 19.99, 100, '{"color": "blue", "size": "L", "material": "cotton"}'),
('Running Shoes', 'Lightweight sneakers for daily jogging.', 89.50, 50, '{"brand": "Nike", "size": 10, "color": "black"}'),
('Gaming Laptop', 'High-performance laptop with RTX 4060.', 1299.00, 10, '{"brand": "Asus", "cpu": "i7", "ram": "16GB", "storage": "1TB SSD"}'),
('Wireless Mouse', 'Ergonomic mouse with 2 year battery life.', 25.00, 200, '{"color": "grey", "connectivity": "bluetooth"}');
