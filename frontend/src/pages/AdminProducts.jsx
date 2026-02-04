import { useEffect, useState } from "react";
import api from "../api/api";
import { useNavigate } from "react-router-dom";

export default function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [newProduct, setNewProduct] = useState({
        name: "",
        description: "",
        price: "",
        stock: ""
    });
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [adjustQty, setAdjustQty] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await api.get("/inventory/products");
            setProducts(res.data || []);
        } catch (err) {
            alert("Failed to load products");
        }
    };

    const addProduct = async () => {
        const { name, description, price, stock } = newProduct;


        if (!name.trim() || !price || !stock || Number(price) < 0 || Number(stock) < 0) {
            alert("Please fill all fields correctly (name, price ≥ 0, stock ≥ 0)");
            return;
        }

        setIsSubmitting(true);
        try {
            await api.post("/inventory/products", {
                product: name.trim(),
                description: description.trim() || "",
                price: Number(price),
                stock: Number(stock),
            });
            setNewProduct({ name: "", description: "", price: "", stock: "" });
            fetchProducts();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to add product");
        } finally {
            setIsSubmitting(false);
        }
    };

    const startEditing = (product) => {
        setEditingId(product.id);
        setEditForm({
            product: product.product,
            description: product.description || "",
            price: product.price || 0,
            stock: product.stock,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
    };

    const saveEdit = async (id) => {
        try {
            await api.put(`/inventory/products/${id}`, {
                product: editForm.product.trim(),
                description: editForm.description.trim(),
                price: Number(editForm.price),
                quantity: Number(editForm.stock),
            });
            setEditingId(null);
            fetchProducts();
        } catch (err) {
            alert("Failed to update product");
        }
    };

    const deleteProduct = async (id) => {
        if (!window.confirm("Delete this product permanently?")) return;
        try {
            await api.delete(`/inventory/products/${id}`);
            fetchProducts();
        } catch (err) {
            alert("Failed to delete product");
        }
    };

    const adjustStock = async (id, amount) => {
        const qty = Number(adjustQty[id] || 0);
        if (qty <= 0) {
            alert("Please enter a positive number");
            return;
        }

        try {
            await api.post("/inventory/update", {
                id: id,
                quantity: qty,
                type: amount > 0 ? "add" : "deduct"
            });
            setAdjustQty((prev) => ({ ...prev, [id]: "" }));
            fetchProducts();
            alert(`Stock ${amount > 0 ? "increased" : "decreased"} by ${qty}`);
        } catch (err) {
            alert(err.response?.data?.message || "Stock adjustment failed");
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
                    Product Management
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
                {/* Add New Product */}
                <div
                    style={{
                        background: "rgba(30, 41, 59, 0.65)",
                        backdropFilter: "blur(12px)",
                        borderRadius: "16px",
                        padding: "32px",
                        border: "1px solid rgba(255,255,255,0.08)",
                        marginBottom: "48px",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                        width: "100%",
                        maxWidth: "600px",
                        marginLeft: "auto",
                        marginRight: "auto",
                    }}
                >
                    <h2 style={{ margin: "0 0 28px 0", fontSize: "1.6rem", color: "#cbd5e1", textAlign: "center" }}>
                        Add New Product
                    </h2>

                    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                        <input
                            placeholder="Product name (e.g. Wireless Mouse)"
                            value={newProduct.name}
                            onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                            style={{
                                padding: "14px 16px",
                                fontSize: "1.05rem",
                                background: "rgba(255,255,255,0.06)",
                                border: "1px solid rgba(255,255,255,0.12)",
                                borderRadius: "10px",
                                color: "white",
                                outline: "none",
                            }}
                        />

                        <input
                            placeholder="Description (optional)"
                            value={newProduct.description}
                            onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                            style={{
                                padding: "14px 16px",
                                fontSize: "1.05rem",
                                background: "rgba(255,255,255,0.06)",
                                border: "1px solid rgba(255,255,255,0.12)",
                                borderRadius: "10px",
                                color: "white",
                                outline: "none",
                            }}
                        />

                        <input
                            type="number"
                            placeholder="Price (RS)"
                            value={newProduct.price}
                            onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                            min="0"
                            step="0.01"
                            style={{
                                padding: "14px 16px",
                                fontSize: "1.05rem",
                                background: "rgba(255,255,255,0.06)",
                                border: "1px solid rgba(255,255,255,0.12)",
                                borderRadius: "10px",
                                color: "white",
                                outline: "none",
                            }}
                        />


                        <input
                            type="number"
                            placeholder="Initial stock quantity"
                            value={newProduct.stock}
                            onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                            min="0"
                            style={{
                                padding: "14px 16px",
                                fontSize: "1.05rem",
                                background: "rgba(255,255,255,0.06)",
                                border: "1px solid rgba(255,255,255,0.12)",
                                borderRadius: "10px",
                                color: "white",
                                outline: "none",
                            }}
                        />

                        <button
                            onClick={addProduct}
                            disabled={isSubmitting}
                            style={{
                                padding: "14px",
                                fontSize: "1.1rem",
                                fontWeight: "600",
                                background: isSubmitting ? "#4b5563" : "linear-gradient(90deg, #22c55e, #16a34a)",
                                color: "white",
                                border: "none",
                                borderRadius: "10px",
                                cursor: isSubmitting ? "not-allowed" : "pointer",
                            }}
                        >
                            {isSubmitting ? "Adding..." : "Add Product"}
                        </button>
                    </div>
                </div>

                {/* Product List */}
                <div
                    style={{
                        background: "rgba(30, 41, 59, 0.65)",
                        backdropFilter: "blur(12px)",
                        borderRadius: "16px",
                        padding: "32px",
                        border: "1px solid rgba(255,255,255,0.08)",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                        width: "100%",
                        maxWidth: "1200px",
                    }}
                >
                    <h2 style={{ margin: "0 0 28px 0", fontSize: "1.6rem", color: "#cbd5e1" }}>
                        Current Products & Inventory
                    </h2>

                    {products.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "80px 0", opacity: 0.7 }}>
                            <p style={{ fontSize: "1.3rem" }}>No products found</p>
                            <p>Add your first product using the form above</p>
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
                                        <th style={{ padding: "14px 18px", textAlign: "left", background: "rgba(255,255,255,0.06)", borderRadius: "10px 0 0 10px" }}>
                                            Product
                                        </th>
                                        <th style={{ padding: "14px 18px", textAlign: "left", background: "rgba(255,255,255,0.06)" }}>
                                            Description
                                        </th>
                                        <th style={{ padding: "14px 18px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Price
                                        </th>
                                        <th style={{ padding: "14px 18px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Stock
                                        </th>
                                        <th style={{ padding: "14px 18px", textAlign: "center", background: "rgba(255,255,255,0.06)" }}>
                                            Adjust Stock
                                        </th>
                                        <th style={{ padding: "14px 18px", textAlign: "right", background: "rgba(255,255,255,0.06)", borderRadius: "0 10px 10px 0" }}>
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((p) => (
                                        <tr
                                            key={p.id}
                                            style={{
                                                background: "rgba(255,255,255,0.04)",
                                                transition: "background 0.2s",
                                            }}
                                            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.09)")}
                                            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                                        >
                                            {editingId === p.id ? (
                                                <>
                                                    <td style={{ padding: "16px 18px" }}>
                                                        <input
                                                            value={editForm.product}
                                                            onChange={(e) => setEditForm({ ...editForm, product: e.target.value })}
                                                            style={{ width: "100%", padding: "8px", borderRadius: "6px" }}
                                                        />
                                                    </td>
                                                    <td style={{ padding: "16px 18px" }}>
                                                        <input
                                                            value={editForm.description}
                                                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                                            style={{ width: "100%", padding: "8px", borderRadius: "6px" }}
                                                        />
                                                    </td>
                                                    <td style={{ padding: "16px 18px", textAlign: "center" }}>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={editForm.price}
                                                            onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                                                            style={{ width: "100px", padding: "8px", borderRadius: "6px" }}
                                                        />
                                                    </td>
                                                    <td style={{ padding: "16px 18px", textAlign: "center" }}>
                                                        <input
                                                            type="number"
                                                            value={editForm.stock}
                                                            onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                                                            style={{ width: "80px", padding: "8px", borderRadius: "6px" }}
                                                        />
                                                    </td>
                                                    <td style={{ padding: "16px 18px", textAlign: "center" }}></td>
                                                    <td style={{ padding: "16px 18px", textAlign: "right" }}>
                                                        <button
                                                            onClick={() => saveEdit(p.id)}
                                                            style={{ background: "#22c55e", color: "white", padding: "8px 14px", borderRadius: "8px", marginRight: "8px" }}
                                                        >
                                                            Save
                                                        </button>
                                                        <button
                                                            onClick={cancelEdit}
                                                            style={{ background: "#6b7280", color: "white", padding: "8px 14px", borderRadius: "8px" }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td style={{ padding: "16px 18px", fontWeight: "500" }}>{p.product}</td>
                                                    <td style={{ padding: "16px 18px" }}>{p.description || "—"}</td>
                                                    <td style={{ padding: "16px 18px", textAlign: "center" }}>
                                                        Rs.{Number(p.price || 0).toFixed(2)}
                                                    </td>
                                                    <td style={{ padding: "16px 18px", textAlign: "center", fontWeight: "600" }}>
                                                        {p.stock}
                                                    </td>

                                                    <td style={{ padding: "16px 18px", textAlign: "center" }}>
                                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                                                            <input
                                                                type="number"
                                                                min="1"
                                                                placeholder="Qty"
                                                                value={adjustQty[p.id] || ""}
                                                                onChange={(e) => setAdjustQty({ ...adjustQty, [p.id]: e.target.value })}
                                                                style={{
                                                                    width: "70px",
                                                                    padding: "6px",
                                                                    borderRadius: "6px",
                                                                    background: "rgba(255,255,255,0.1)",
                                                                    border: "1px solid rgba(255,255,255,0.2)",
                                                                    color: "white",
                                                                    textAlign: "center",
                                                                }}
                                                            />
                                                            <button
                                                                onClick={() => adjustStock(p.id, 1)}
                                                                style={{
                                                                    background: "#3b82f6",
                                                                    color: "white",
                                                                    padding: "6px 10px",
                                                                    borderRadius: "6px",
                                                                    border: "none",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                +
                                                            </button>
                                                            <button
                                                                onClick={() => adjustStock(p.id, -1)}
                                                                style={{
                                                                    background: "#f97316",
                                                                    color: "white",
                                                                    padding: "6px 10px",
                                                                    borderRadius: "6px",
                                                                    border: "none",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                -
                                                            </button>
                                                        </div>
                                                    </td>

                                                    <td style={{ padding: "16px 18px", textAlign: "right" }}>
                                                        <button
                                                            onClick={() => startEditing(p)}
                                                            style={{
                                                                background: "#3b82f6",
                                                                color: "white",
                                                                padding: "8px 14px",
                                                                borderRadius: "8px",
                                                                border: "none",
                                                                marginRight: "8px",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => deleteProduct(p.id)}
                                                            style={{
                                                                background: "#ef4444",
                                                                color: "white",
                                                                padding: "8px 14px",
                                                                borderRadius: "8px",
                                                                border: "none",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </>
                                            )}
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