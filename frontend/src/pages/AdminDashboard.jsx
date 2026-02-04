import { useNavigate } from "react-router-dom";
import api from "../api/api";

export default function AdminDashboard() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
    };

    const goToManageProducts = () => {
        navigate("/admin/products");
    };



    const goToViewOrders = () => {
        navigate("/admin/orders");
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
                fontFamily:
                    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                display: "flex",
                flexDirection: "column",
                margin: 0,
                padding: 0,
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
                    Admin <span style={{ color: "#818cf8" }}>Panel</span>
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

            {/* Main Content */}
            <main
                style={{
                    flex: 1,
                    padding: "40px 32px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "48px",
                }}
            >

                <div style={{ textAlign: "center", maxWidth: "700px" }}>
                    <h1
                        style={{
                            margin: "0 0 12px 0",
                            fontSize: "2.6rem",
                            fontWeight: "700",
                            color: "#e2e8f0",
                        }}
                    >
                        Welcome, Administrator
                    </h1>
                    <p
                        style={{
                            margin: 0,
                            fontSize: "1.1rem",
                            opacity: 0.8,
                            lineHeight: 1.5,
                        }}
                    >
                        Manage products, inventory and customer orders from here.<br />

                    </p>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                        gap: "28px",
                        width: "100%",
                        maxWidth: "1200px",
                    }}
                >
                    {/* Manage Products */}
                    <div
                        onClick={goToManageProducts}
                        style={{
                            background: "rgba(30, 41, 59, 0.6)",
                            backdropFilter: "blur(12px)",
                            borderRadius: "16px",
                            padding: "48px 32px",
                            border: "1px solid rgba(129, 140, 248, 0.3)",
                            cursor: "pointer",
                            transition: "all 0.25s ease",
                            textAlign: "center",
                            boxShadow: "0 8px 25px rgba(0,0,0,0.25)",
                        }}
                        onMouseEnter={(e) => {
                            e.target.style.transform = "translateY(-8px)";
                            e.target.style.boxShadow = "0 20px 50px rgba(129, 140, 248, 0.35)";
                            e.target.style.borderColor = "rgba(129, 140, 248, 0.7)";
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.transform = "translateY(0)";
                            e.target.style.boxShadow = "0 8px 25px rgba(0,0,0,0.25)";
                            e.target.style.borderColor = "rgba(129, 140, 248, 0.3)";
                        }}
                    >
                        <div style={{ fontSize: "5rem", marginBottom: "20px", color: "#818cf8" }}>
                            📦
                        </div>
                        <h2 style={{ margin: "0 0 12px 0", fontSize: "1.8rem" }}>Manage Products</h2>
                        <p style={{ margin: 0, opacity: 0.78, fontSize: "1.1rem" }}>
                            Add, edit or remove items from the catalog
                        </p>
                    </div>



                    {/* View Orders */}
                    <div
                        onClick={goToViewOrders}
                        style={{
                            background: "rgba(30, 41, 59, 0.6)",
                            backdropFilter: "blur(12px)",
                            borderRadius: "16px",
                            padding: "48px 32px",
                            border: "1px solid rgba(34, 197, 94, 0.3)",
                            cursor: "pointer",
                            transition: "all 0.25s ease",
                            textAlign: "center",
                            boxShadow: "0 8px 25px rgba(0,0,0,0.25)",
                        }}
                        onMouseEnter={(e) => {
                            e.target.style.transform = "translateY(-8px)";
                            e.target.style.boxShadow = "0 20px 50px rgba(34, 197, 94, 0.4)";
                            e.target.style.borderColor = "rgba(34, 197, 94, 0.7)";
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.transform = "translateY(0)";
                            e.target.style.boxShadow = "0 8px 25px rgba(0,0,0,0.25)";
                            e.target.style.borderColor = "rgba(34, 197, 94, 0.3)";
                        }}
                    >
                        <div style={{ fontSize: "5rem", marginBottom: "20px", color: "#22c55e" }}>
                            📋
                        </div>
                        <h2 style={{ margin: "0 0 12px 0", fontSize: "1.8rem" }}>View Orders</h2>
                        <p style={{ margin: 0, opacity: 0.78, fontSize: "1.1rem" }}>
                            Review and manage all customer orders
                        </p>
                    </div>
                </div>


                <div
                    style={{
                        width: "100%",
                        maxWidth: "1200px",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "20px",
                        justifyContent: "center",
                        opacity: 0.85,
                    }}
                >
                    <div
                        style={{
                            padding: "12px 20px",
                            background: "rgba(30, 41, 59, 0.4)",
                            borderRadius: "10px",
                            border: "1px solid rgba(255,255,255,0.08)",
                            fontSize: "0.95rem",
                        }}
                    >
                        Generate Daily Report
                    </div>
                    <div
                        style={{
                            padding: "12px 20px",
                            background: "rgba(30, 41, 59, 0.4)",
                            borderRadius: "10px",
                            border: "1px solid rgba(255,255,255,0.08)",
                            fontSize: "0.95rem",
                        }}
                    >
                        View System Logs
                    </div>
                    <div
                        style={{
                            padding: "12px 20px",
                            background: "rgba(30, 41, 59, 0.4)",
                            borderRadius: "10px",
                            border: "1px solid rgba(255,255,255,0.08)",
                            fontSize: "0.95rem",
                        }}
                    >
                        Export Product List
                    </div>
                    <div
                        style={{
                            padding: "12px 20px",
                            background: "rgba(30, 41, 59, 0.4)",
                            borderRadius: "10px",
                            border: "1px solid rgba(255,255,255,0.08)",
                            fontSize: "0.95rem",
                        }}
                    >
                        Backup Database
                    </div>
                </div>


                <div
                    style={{
                        marginTop: "auto",
                        padding: "24px 0",
                        opacity: 0.55,
                        fontSize: "0.9rem",
                        textAlign: "center",
                        width: "100%",
                    }}
                >
                    Admin Panel • {new Date().getFullYear()} • Internal Use Only
                </div>
            </main>
        </div>
    );
}