import { useEffect, useState } from "react";
import api from "../api/api";
import { useNavigate } from "react-router-dom";

export default function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get("/orders");
            setOrders(res.data || []);
        } catch (err) {
            console.error("Failed to fetch orders:", err);
            setError(err.response?.data?.message || "Failed to load orders. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const updateOrderStatus = async (orderId, newStatus) => {
        if (!window.confirm(`Change status to "${newStatus}"?`)) return;

        try {
            await api.put(`/orders/${orderId}`, { status: newStatus });
            alert("Status updated successfully");
            fetchOrders();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to update status");
        }
    };


    const deleteOrder = async (orderId, status) => {
        if (status === "Delivered" || status === "Cancelled") {
            alert("Cannot delete completed or cancelled orders.");
            return;
        }

        if (!window.confirm(`Delete order #${orderId}? This cannot be undone.`)) {
            return;
        }

        try {
            await api.delete(`/orders/${orderId}`);
            await new Promise(resolve => setTimeout(resolve, 500));
            alert("Order deleted successfully");
            fetchOrders();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to delete order");
        }
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "pending": return "#f59e0b";
            case "shipped": return "#3b82f6";
            case "delivered": return "#22c55e";
            case "cancelled": return "#ef4444";
            case "created": return "#94a3b8";
            default: return "#94a3b8";
        }
    };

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
                display: "flex",
                flexDirection: "column",
                margin: 0,
                padding: 0,
            }}
        >
            {/* Header */}
            <header
                style={{
                    background: "rgba(15, 23, 42, 0.92)",
                    backdropFilter: "blur(12px)",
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
                <h1 style={{ margin: 0, fontSize: "1.8rem", fontWeight: "700" }}>
                    Orders Management
                </h1>
                <button
                    onClick={() => navigate("/admin")}
                    style={{
                        padding: "10px 20px",
                        background: "rgba(255,255,255,0.08)",
                        color: "#e2e8f0",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: "10px",
                        cursor: "pointer",
                        fontWeight: "500",
                        transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.target.style.background = "rgba(255,255,255,0.14)")}
                    onMouseLeave={(e) => (e.target.style.background = "rgba(255,255,255,0.08)")}
                >
                    ← Back to Dashboard
                </button>
            </header>

            <main
                style={{
                    flex: 1,
                    padding: "40px 20px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    overflowY: "auto",
                    WebkitOverflowScrolling: "touch",
                }}
            >
                <div
                    style={{
                        background: "rgba(30, 41, 59, 0.65)",
                        backdropFilter: "blur(12px)",
                        borderRadius: "16px",
                        padding: "32px",
                        border: "1px solid rgba(255,255,255,0.08)",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                        width: "100%",
                        maxWidth: "1400px",
                    }}
                >
                    <h2 style={{ margin: "0 0 28px 0", fontSize: "1.8rem", color: "#cbd5e1" }}>
                        All Customer Orders
                    </h2>

                    {loading ? (
                        <div style={{ textAlign: "center", padding: "100px 0" }}>
                            <p style={{ fontSize: "1.3rem" }}>Loading orders...</p>
                        </div>
                    ) : error ? (
                        <div style={{ textAlign: "center", padding: "80px 0", color: "#ef4444" }}>
                            <p style={{ fontSize: "1.3rem" }}>{error}</p>
                            <button
                                onClick={fetchOrders}
                                style={{
                                    marginTop: "20px",
                                    padding: "10px 24px",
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
                    ) : orders.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "80px 0", opacity: 0.7 }}>
                            <p style={{ fontSize: "1.3rem" }}>No orders found yet.</p>
                        </div>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <table
                                style={{
                                    width: "100%",
                                    borderCollapse: "separate",
                                    borderSpacing: "0 10px",
                                }}
                            >
                                <thead>
                                    <tr>
                                        <th style={{ padding: "14px 16px", textAlign: "left", background: "rgba(255,255,255,0.06)", borderRadius: "10px 0 0 10px" }}>
                                            Order ID
                                        </th>
                                        <th style={{ padding: "14px 16px", textAlign: "left", background: "rgba(255,255,255,0.06)" }}>
                                            Items
                                        </th>
                                        <th style={{ padding: "14px 16px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Total (Rs.)
                                        </th>
                                        <th style={{ padding: "14px 16px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Status
                                        </th>
                                        <th style={{ padding: "14px 16px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Date
                                        </th>
                                        <th style={{ padding: "14px 16px", textAlign: "right", background: "rgba(255,255,255,0.06)", borderRadius: "0 10px 10px 0" }}>
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => (
                                        <tr
                                            key={order.id}
                                            style={{
                                                background: "rgba(255,255,255,0.04)",
                                                transition: "background 0.2s",
                                            }}
                                            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.09)")}
                                            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                                        >
                                            <td style={{ padding: "16px 16px", borderRadius: "10px 0 0 10px" }}>
                                                #{order.id}
                                            </td>
                                            <td style={{ padding: "16px 16px" }}>
                                                {order.items?.map((item, idx) => (
                                                    <div key={idx}>
                                                        {item.product} × {item.quantity} (Rs.{Number(item.price || 0).toFixed(2)})
                                                    </div>
                                                )) || "—"}
                                            </td>
                                            <td style={{ padding: "16px 16px", textAlign: "center", fontWeight: "600" }}>
                                                Rs.{Number(
                                                    order.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0
                                                ).toFixed(2)}
                                            </td>
                                            <td style={{ padding: "16px 16px", textAlign: "center" }}>
                                                <span
                                                    style={{
                                                        padding: "6px 12px",
                                                        borderRadius: "20px",
                                                        background: getStatusColor(order.status),
                                                        color: "white",
                                                        fontSize: "0.9rem",
                                                        fontWeight: "500",
                                                    }}
                                                >
                                                    {order.status || "Unknown"}
                                                </span>
                                            </td>
                                            <td style={{ padding: "16px 16px", textAlign: "center" }}>
                                                {order.created_at
                                                    ? new Date(order.created_at).toLocaleString()
                                                    : "—"}
                                            </td>
                                            <td style={{ padding: "16px 16px", textAlign: "right", borderRadius: "0 10px 10px 0" }}>
                                                <select
                                                    value={order.status || ""}
                                                    onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                                                    disabled={order.status === "Delivered" || order.status === "Cancelled"}
                                                    style={{
                                                        padding: "8px 28px 8px 12px",
                                                        background: "rgba(30, 41, 59, 0.9)",
                                                        color: "#e2e8f0",
                                                        border: "1px solid rgba(255,255,255,0.25)",
                                                        borderRadius: "8px",
                                                        fontSize: "0.95rem",
                                                        cursor: "pointer",
                                                        appearance: "none",
                                                        backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='white' viewBox='0 0 16 16'><path d='M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/></svg>")`,
                                                        backgroundRepeat: "no-repeat",
                                                        backgroundPosition: "right 10px center",
                                                        backgroundSize: "12px",
                                                        outline: "none",
                                                        minWidth: "120px",
                                                    }}
                                                >
                                                    <option value="Created">Created</option>
                                                    <option value="Pending">Pending</option>
                                                    <option value="Shipped">Shipped</option>
                                                    <option value="Delivered">Delivered</option>
                                                    <option value="Cancelled">Cancelled</option>
                                                </select>

                                                <button
                                                    onClick={() => deleteOrder(order.id, order.status)}
                                                    disabled={order.status === "Delivered" || order.status === "Cancelled"}
                                                    title="Delete order"
                                                    style={{
                                                        marginLeft: "12px",
                                                        padding: "8px 12px",
                                                        background: order.status === "Delivered" || order.status === "Cancelled"
                                                            ? "#4b5563"
                                                            : "#ef4444",
                                                        color: "white",
                                                        border: "none",
                                                        borderRadius: "8px",
                                                        cursor: order.status === "Delivered" || order.status === "Cancelled"
                                                            ? "not-allowed"
                                                            : "pointer",
                                                        fontSize: "0.95rem",
                                                        fontWeight: "500",
                                                        transition: "background 0.2s",
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}