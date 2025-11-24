import React, { useState, useEffect } from 'react';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async (query = '') => {
    let url = 'http://localhost:8000/products';
    if (query) {
      url = `http://localhost:8000/products/search?q=${query}`;
    }
    try {
      const res = await fetch(url);
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error("Failed to fetch products", err);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProducts(search);
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    const orderData = {
      user_id: 1, // Hardcoded user for demo
      items: cart.map(item => ({ product_id: item.id, quantity: item.quantity }))
    };

    try {
      const res = await fetch('http://localhost:8000/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Checkout failed');
      }

      const data = await res.json();
      setOrderStatus({ success: true, id: data.order_id, total: data.total });
      setCart([]); // Clear cart
      fetchProducts(); // Refresh stock display
    } catch (err) {
      setOrderStatus({ success: false, error: err.message });
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Product Catalog */}
        <div className="lg:col-span-2">
          <h1 className="text-4xl font-bold mb-8 text-gray-800">Mini E-Commerce</h1>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mb-8 flex gap-2">
            <input
              type="text"
              placeholder="Search products..."
              className="flex-1 p-3 rounded-lg border border-gray-300 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Search
            </button>
          </form>

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {products.map((product) => (
              <div key={product.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="text-xl font-bold text-gray-900">{product.name}</h2>
                    <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded">
                      ${product.price}
                    </span>
                  </div>
                  <p className="text-gray-600 mb-4 text-sm">{product.description}</p>

                  {/* JSONB Attributes */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {Object.entries(product.attributes).map(([key, value]) => (
                      <span key={key} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded border border-gray-200">
                        {key}: {value}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-6 pt-0 mt-auto flex justify-between items-center border-t border-gray-100 pt-4">
                  <span className={`text-sm font-medium ${product.stock_quantity > 0 ? 'text-gray-500' : 'text-red-500'}`}>
                    {product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of Stock'}
                  </span>
                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stock_quantity === 0}
                    className={`px-4 py-2 rounded-lg font-medium transition ${product.stock_quantity > 0
                        ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Cart & Checkout */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-lg p-6 sticky top-8">
            <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Your Cart</h2>

            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Your cart is empty.</p>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center">
                    <div>
                      <h3 className="font-medium text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-500">${item.price} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">${(item.price * item.quantity).toFixed(2)}</span>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}

                <div className="border-t pt-4 mt-4">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-lg font-bold text-gray-800">Total</span>
                    <span className="text-xl font-bold text-blue-600">${cartTotal.toFixed(2)}</span>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition shadow-md"
                  >
                    Checkout (${cartTotal.toFixed(2)})
                  </button>
                </div>
              </div>
            )}

            {/* Order Status Messages */}
            {orderStatus && (
              <div className={`mt-6 p-4 rounded-lg ${orderStatus.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                {orderStatus.success ? (
                  <div>
                    <h3 className="text-green-800 font-bold mb-1">Order Placed! 🎉</h3>
                    <p className="text-green-700 text-sm">
                      Order ID: #{orderStatus.id}<br />
                      Total: ${orderStatus.total}
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-red-800 font-bold mb-1">Checkout Failed</h3>
                    <p className="text-red-700 text-sm">{orderStatus.error}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;
