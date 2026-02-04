import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

export default function CustomerDashboard() {
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [cart, setCart] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [isOrdering, setIsOrdering] = useState(false);
    const [loading, setLoading] = useState(true);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [error, setError] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        fetchProducts();
        fetchMyOrders();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get("products");
            console.log("Products API full response:", res);
            console.log("Products data type:", typeof res.data, res.data);

            setProducts(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Fetch products error:", err.response?.data || err.message);
            setError("Failed to load products. Please try again later.");
        } finally {
            setLoading(false);
        }
    };

    const fetchMyOrders = async () => {
        setOrdersLoading(true);
        try {
            const res = await api.get("/my-orders");
            setOrders(res.data || []);
        } catch (err) {
            console.error("Failed to load order history:", err);
        } finally {
            setOrdersLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
    };

    const addToCart = () => {
        if (!selectedProduct) {
            alert("Please select a product first");
            return;
        }
        if (quantity < 1) {
            alert("Quantity must be at least 1");
            return;
        }
        if (quantity > selectedProduct.stock) {
            alert(`Only ${selectedProduct.stock} available in stock!`);
            return;
        }

        const existingItemIndex = cart.findIndex(item => item.product === selectedProduct.product);

        if (existingItemIndex !== -1) {
            const updatedCart = [...cart];
            updatedCart[existingItemIndex].quantity += quantity;

            if (updatedCart[existingItemIndex].quantity > selectedProduct.stock) {
                alert(`Cannot add more – only ${selectedProduct.stock} available in stock!`);
                return;
            }

            setCart(updatedCart);
            alert(`Added ${quantity} more × ${selectedProduct.product} to cart (total: ${updatedCart[existingItemIndex].quantity})`);
        } else {
            const cartItem = {
                product: selectedProduct.product,
                quantity,
                price: selectedProduct.price,
            };
            setCart([...cart, cartItem]);
            alert(`Added ${quantity} × ${selectedProduct.product} to cart!`);
        }

        setSelectedProduct(null);
        setQuantity(1);
    };

    const removeFromCart = (index) => {
        const updatedCart = cart.filter((_, i) => i !== index);
        setCart(updatedCart);
    };

    const placeOrder = async () => {
        if (cart.length === 0) {
            alert("Your cart is empty. Add at least one item.");
            return;
        }

        setIsOrdering(true);

        try {
            const orderPayload = {
                items: cart.map(item => ({
                    product: item.product,
                    quantity: item.quantity,
                    price: item.price
                }))
            };

            const res = await api.post("/orders", orderPayload);

            alert(`Order placed successfully!\nOrder ID: ${res.data.orderId || "pending"}\n${cart.length} items`);

            setCart([]);
            fetchProducts();
            fetchMyOrders();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to place order. Stock may have changed.");
            fetchProducts();
        } finally {
            setIsOrdering(false);
        }
    };

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100vh",
                background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                color: "#e2e8f0",
                fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Header */}
            <header
                style={{
                    background: "rgba(15, 23, 42, 0.9)",
                    backdropFilter: "blur(10px)",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                    padding: "16px 32px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    position: "sticky",
                    top: 0,
                    zIndex: 100,
                }}
            >
                <div style={{ fontSize: "1.7rem", fontWeight: "bold" }}>
                    Shop <span style={{ color: "#60a5fa" }}>Hub</span>
                </div>
                <button
                    onClick={handleLogout}
                    style={{
                        padding: "10px 20px",
                        background: "#dc2626",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: "500",
                        cursor: "pointer",
                        transition: "background 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.target.style.background = "#b91c1c")}
                    onMouseLeave={(e) => (e.target.style.background = "#dc2626")}
                >
                    Logout
                </button>
            </header>

            <main
                style={{
                    flex: 1,
                    padding: "40px 32px",
                    maxWidth: "1200px",
                    margin: "0 auto",
                    width: "100%",
                    overflowY: "auto",
                }}
            >
                {/* Welcome */}
                <div style={{ textAlign: "center", marginBottom: "40px" }}>
                    <h1 style={{ margin: "0 0 12px 0", fontSize: "2.4rem", fontWeight: "700" }}>
                        Welcome back
                    </h1>
                    <p style={{ margin: 0, fontSize: "1.1rem", opacity: 0.85 }}>
                        Browse available products and place your order below.
                    </p>
                </div>


                {loading ? (
                    <div style={{ textAlign: "center", padding: "100px 0" }}>
                        <p style={{ fontSize: "1.3rem" }}>Loading products...</p>
                    </div>
                ) : error ? (
                    <div style={{ textAlign: "center", padding: "80px 0", color: "#ef4444" }}>
                        <p style={{ fontSize: "1.3rem" }}>{error}</p>
                        <button
                            onClick={fetchProducts}
                            style={{
                                marginTop: "20px",
                                padding: "12px 24px",
                                background: "#ef4444",
                                color: "white",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                            }}
                        >
                            Retry
                        </button>
                    </div>
                ) : !Array.isArray(products) ? (
                    <div style={{ textAlign: "center", padding: "80px 0", color: "#ef4444" }}>
                        <p style={{ fontSize: "1.3rem" }}>
                            Invalid products data received from server (not an array).
                        </p>
                        <button
                            onClick={fetchProducts}
                            style={{
                                marginTop: "20px",
                                padding: "12px 24px",
                                background: "#ef4444",
                                color: "white",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                            }}
                        >
                            Retry
                        </button>
                    </div>
                ) : products.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "80px 0", opacity: 0.7 }}>
                        <p style={{ fontSize: "1.3rem" }}>No products available right now.</p>
                    </div>
                ) : (
                    <>
                        {/* Product Grid */}
                        <section style={{ marginBottom: "48px" }}>
                            <h2 style={{ margin: "0 0 24px 0", fontSize: "1.8rem", fontWeight: "600" }}>
                                Available Products
                            </h2>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                                    gap: "24px",
                                }}
                            >
                                {products.map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => {
                                            setSelectedProduct(item);
                                            setQuantity(1);
                                        }}
                                        style={{
                                            background: "rgba(30, 41, 59, 0.6)",
                                            border:
                                                selectedProduct?.id === item.id
                                                    ? "2px solid #60a5fa"
                                                    : "1px solid rgba(255,255,255,0.1)",
                                            borderRadius: "16px",
                                            padding: "24px",
                                            cursor: "pointer",
                                            transition: "all 0.25s ease",
                                            backdropFilter: "blur(8px)",
                                            textAlign: "center",
                                            boxShadow:
                                                selectedProduct?.id === item.id
                                                    ? "0 12px 32px rgba(96, 165, 250, 0.3)"
                                                    : "0 4px 16px rgba(0,0,0,0.2)",
                                            transform:
                                                selectedProduct?.id === item.id ? "translateY(-6px)" : "translateY(0)",
                                        }}
                                    >
                                        <h3 style={{ margin: "0 0 8px 0", fontSize: "1.35rem" }}>
                                            {item.product}
                                        </h3>
                                        <p style={{ margin: "0 0 8px 0", color: "#94a3b8", fontSize: "1.15rem" }}>
                                            Rs.{Number(item.price || 0).toFixed(2)}
                                        </p>
                                        <p
                                            style={{
                                                margin: "0 0 12px 0",
                                                color: item.stock > 0 ? "#22c55e" : "#ef4444",
                                                fontWeight: "600",
                                            }}
                                        >
                                            Stock: {item.stock}
                                        </p>
                                        {item.description && (
                                            <p style={{ margin: 0, fontSize: "0.95rem", opacity: 0.8 }}>
                                                {item.description.length > 60
                                                    ? item.description.substring(0, 57) + "..."
                                                    : item.description}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Cart & Order Form */}
                        <section
                            style={{
                                background: "rgba(30, 41, 59, 0.65)",
                                backdropFilter: "blur(12px)",
                                borderRadius: "16px",
                                padding: "32px",
                                border: cart.length > 0 ? "1px solid #60a5fa" : "1px solid rgba(255,255,255,0.08)",
                                maxWidth: "600px",
                                margin: "0 auto 48px auto",
                            }}
                        >
                            <h2 style={{ margin: "0 0 28px 0", fontSize: "1.6rem", textAlign: "center", color: "#60a5fa" }}>
                                Your Cart ({cart.length} items)
                            </h2>

                            {cart.length === 0 ? (
                                <p style={{ textAlign: "center", opacity: 0.7 }}>
                                    Cart is empty. Click products above to add items.
                                </p>
                            ) : (
                                <>
                                    <div style={{ marginBottom: "24px" }}>
                                        {cart.map((item, index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    padding: "12px",
                                                    background: "rgba(255,255,255,0.05)",
                                                    borderRadius: "8px",
                                                    marginBottom: "12px",
                                                }}
                                            >
                                                <div>
                                                    <strong>{item.product}</strong> × {item.quantity}
                                                    <br />
                                                    <small>Rs.{Number(item.price * item.quantity).toFixed(2)}</small>
                                                </div>
                                                <button
                                                    onClick={() => removeFromCart(index)}
                                                    style={{
                                                        background: "#ef4444",
                                                        color: "white",
                                                        border: "none",
                                                        borderRadius: "50%",
                                                        width: "32px",
                                                        height: "32px",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    <div
                                        style={{
                                            borderTop: "1px solid rgba(255,255,255,0.12)",
                                            paddingTop: "20px",
                                            marginBottom: "28px",
                                            fontSize: "1.4rem",
                                            display: "flex",
                                            justifyContent: "space-between",
                                            fontWeight: "700",
                                        }}
                                    >
                                        <span>Total:</span>
                                        <span style={{ color: "#60a5fa" }}>Rs.{Number(total).toFixed(2)}</span>
                                    </div>

                                    <button
                                        onClick={placeOrder}
                                        disabled={isOrdering || cart.length === 0}
                                        style={{
                                            width: "100%",
                                            padding: "16px",
                                            fontSize: "1.25rem",
                                            fontWeight: "600",
                                            background:
                                                isOrdering || cart.length === 0
                                                    ? "#4b5563"
                                                    : "linear-gradient(90deg, #3b82f6, #60a5fa)",
                                            color: "white",
                                            border: "none",
                                            borderRadius: "12px",
                                            cursor:
                                                isOrdering || cart.length === 0 ? "not-allowed" : "pointer",
                                            transition: "all 0.25s ease",
                                            boxShadow: "0 8px 25px rgba(59, 130, 246, 0.4)",
                                        }}
                                    >
                                        {isOrdering
                                            ? "Placing Order..."
                                            : "Confirm & Place Order"}
                                    </button>
                                </>
                            )}

                            {selectedProduct && (
                                <div style={{ marginTop: "24px", textAlign: "center" }}>
                                    <div style={{ marginBottom: "12px" }}>
                                        <label style={{ marginRight: "12px", fontSize: "1.1rem" }}>
                                            Quantity:
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            max={selectedProduct.stock}
                                            value={quantity}
                                            onChange={(e) => setQuantity(Math.max(1, Math.min(selectedProduct.stock, Number(e.target.value))))}
                                            style={{
                                                width: "80px",
                                                padding: "8px",
                                                fontSize: "1.1rem",
                                                borderRadius: "8px",
                                                border: "1px solid #94a3b8",
                                                background: "rgba(255,255,255,0.1)",
                                                color: "#e2e8f0",
                                                textAlign: "center",
                                            }}
                                        />
                                    </div>

                                    <button
                                        onClick={addToCart}
                                        style={{
                                            padding: "12px 32px",
                                            fontSize: "1.1rem",
                                            background: "#22c55e",
                                            color: "white",
                                            border: "none",
                                            borderRadius: "12px",
                                            cursor: "pointer",
                                            marginRight: "16px",
                                        }}
                                    >
                                        Add to Cart ({quantity} × {selectedProduct.product})
                                    </button>
                                    <button
                                        onClick={() => setSelectedProduct(null)}
                                        style={{
                                            padding: "12px 24px",
                                            fontSize: "1.1rem",
                                            background: "#6b7280",
                                            color: "white",
                                            border: "none",
                                            borderRadius: "12px",
                                            cursor: "pointer",
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </section>
                    </>
                )}

                {/* Recent Orders */}
                <section style={{ marginTop: "60px" }}>
                    <h3 style={{ margin: "0 0 24px 0", fontSize: "1.6rem", color: "#cbd5e1", textAlign: "center" }}>
                        Your Recent Orders
                    </h3>

                    {ordersLoading ? (
                        <p style={{ textAlign: "center", opacity: 0.7 }}>Loading your orders...</p>
                    ) : orders.length === 0 ? (
                        <p style={{ textAlign: "center", opacity: 0.7 }}>
                            No orders yet. Place your first order above!
                        </p>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 10px" }}>
                                <thead>
                                    <tr>
                                        <th style={{ padding: "12px 16px", textAlign: "left", background: "rgba(255,255,255,0.06)", borderRadius: "10px 0 0 10px" }}>Order ID</th>
                                        <th style={{ padding: "12px 16px", textAlign: "left", background: "rgba(255,255,255,0.06)" }}>Items</th>
                                        <th style={{ padding: "12px 16px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>Status</th>
                                        <th style={{ padding: "12px 16px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => (
                                        <tr
                                            key={order.id}
                                            style={{ background: "rgba(255,255,255,0.04)" }}
                                        >
                                            <td style={{ padding: "16px", borderRadius: "10px 0 0 10px" }}>#{order.id}</td>
                                            <td style={{ padding: "16px" }}>
                                                {order.items?.map((item, idx) => (
                                                    <div key={idx}>
                                                        {item.product} × {item.quantity} (Rs.{Number(item.price || 0).toFixed(2)})
                                                    </div>
                                                )) || "—"}
                                            </td>
                                            <td style={{ padding: "16px", textAlign: "center" }}>
                                                <span style={{
                                                    padding: "6px 12px",
                                                    borderRadius: "20px",
                                                    background: order.status === "Delivered" ? "#22c55e" :
                                                        order.status === "Shipped" ? "#3b82f6" :
                                                            order.status === "Cancelled" ? "#ef4444" : "#f59e0b",
                                                    color: "white",
                                                    fontSize: "0.9rem"
                                                }}>
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td style={{ padding: "16px", textAlign: "center", borderRadius: "0 10px 10px 0" }}>
                                                {order.created_at ? new Date(order.created_at).toLocaleString() : "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div >
    );
}