import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const login = async () => {
        if (!username || !password) {
            alert("Please fill in both fields");
            return;
        }

        setIsLoading(true);

        try {
            const res = await axios.post("http://localhost:3003/login", {
                username,
                password,
            });

            localStorage.setItem("token", res.data.token);


            setTimeout(() => {
                if (username.toLowerCase() === "admin") {
                    navigate("/admin");
                } else {
                    navigate("/customer");
                }
            }, 600);

        } catch (err) {
            alert(err.response?.data?.message || "Login failed. Please try again.");
            setIsLoading(false);
        }
    };

    return (


        <div
            style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100vh",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
                fontFamily: "system-ui, -apple-system, BlinkMacOS, 'Segoe UI', Roboto, sans-serif",
                zIndex: 9999

            }}
        >
            <div
                style={{
                    background: "rgba(255, 255, 255, 0.15)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    borderRadius: "24px",
                    padding: "48px 40px",
                    width: "100%",
                    maxWidth: "420px",
                    boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
                    border: "1px solid rgba(255, 255, 255, 0.18)",
                    color: "white",
                }}
            >
                <h2
                    style={{
                        fontSize: "2.1rem",
                        fontWeight: "700",
                        margin: "0 0 8px 0",
                        textAlign: "center",
                        letterSpacing: "-0.5px",
                    }}
                >
                    Welcome back
                </h2>

                <p
                    style={{
                        textAlign: "center",
                        opacity: 0.8,
                        margin: "0 0 36px 0",
                        fontSize: "1.05rem",
                    }}
                >
                    Log in to continue
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        disabled={isLoading}
                        style={{
                            padding: "16px 18px",
                            fontSize: "1.05rem",
                            border: "none",
                            borderRadius: "12px",
                            background: "rgba(255, 255, 255, 0.12)",
                            color: "white",
                            outline: "none",
                            transition: "all 0.2s ease",
                            backdropFilter: "blur(4px)",
                        }}
                        onFocus={(e) => {
                            e.target.style.background = "rgba(255, 255, 255, 0.22)";
                            e.target.style.boxShadow = "0 0 0 2px rgba(255,255,255,0.3)";
                        }}
                        onBlur={(e) => {
                            e.target.style.background = "rgba(255, 255, 255, 0.12)";
                            e.target.style.boxShadow = "none";
                        }}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        style={{
                            padding: "16px 18px",
                            fontSize: "1.05rem",
                            border: "none",
                            borderRadius: "12px",
                            background: "rgba(255, 255, 255, 0.12)",
                            color: "white",
                            outline: "none",
                            transition: "all 0.2s ease",
                            backdropFilter: "blur(4px)",
                        }}
                        onFocus={(e) => {
                            e.target.style.background = "rgba(255, 255, 255, 0.22)";
                            e.target.style.boxShadow = "0 0 0 2px rgba(255,255,255,0.3)";
                        }}
                        onBlur={(e) => {
                            e.target.style.background = "rgba(255, 255, 255, 0.12)";
                            e.target.style.boxShadow = "none";
                        }}
                    />

                    <button
                        onClick={login}
                        disabled={isLoading}
                        style={{
                            padding: "16px",
                            fontSize: "1.1rem",
                            fontWeight: "600",
                            background: "linear-gradient(90deg, #f59e0b, #ea580c)",
                            color: "white",
                            border: "none",
                            borderRadius: "12px",
                            cursor: isLoading ? "not-allowed" : "pointer",
                            transition: "all 0.25s ease",
                            marginTop: "12px",
                            boxShadow: "0 8px 25px rgba(245, 158, 11, 0.35)",
                            opacity: isLoading ? 0.7 : 1,
                            transform: isLoading ? "scale(0.98)" : "scale(1)",
                        }}
                        onMouseEnter={(e) => {
                            if (!isLoading) {
                                e.target.style.transform = "translateY(-2px) scale(1.02)";
                                e.target.style.boxShadow = "0 14px 35px rgba(245, 158, 11, 0.45)";
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!isLoading) {
                                e.target.style.transform = "translateY(0) scale(1)";
                                e.target.style.boxShadow = "0 8px 25px rgba(245, 158, 11, 0.35)";
                            }
                        }}
                    >
                        {isLoading ? "Signing in..." : "Sign In"}
                    </button>
                </div>

                <div
                    style={{
                        textAlign: "center",
                        marginTop: "28px",
                        fontSize: "0.95rem",
                        opacity: 0.75,
                    }}
                >
                    Don't have an account?{" "}
                    <span
                        style={{
                            color: "#fde047",
                            cursor: "pointer",
                            fontWeight: "500",
                            textDecoration: "underline",
                        }}
                        onClick={() => alert("Sign up feature coming soon!")}
                    >
                        Sign up
                    </span>
                </div>
            </div>
        </div>
    );
}