
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TestToolsLogin() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/test-tools/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Login failed.");
        return;
      }

      router.replace("/test-tools");
      router.refresh();
    } catch {
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "#f4f7fc",
      padding: "20px"
    }}>
      <form onSubmit={handleLogin} style={{
        width: "100%",
        maxWidth: "400px",
        background: "white",
        padding: "30px",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)"
      }}>
        <h1 style={{ fontSize: "25px", marginBottom: "10px" }}>
          Test Tools Login
        </h1>

        <p style={{ color: "#64748b", marginBottom: "20px" }}>
          Enter your private password to access testing tools.
        </p>

        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter password"
          required
          style={{
            width: "100%",
            padding: "12px",
            border: "1px solid #cbd5e1",
            borderRadius: "7px",
            marginBottom: "15px"
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            background: "#172b50",
            color: "white",
            border: "none",
            borderRadius: "7px",
            cursor: "pointer"
          }}
        >
          {loading ? "Checking..." : "Login"}
        </button>

        {message && (
          <p style={{ color: "red", marginTop: "15px" }}>
            {message}
          </p>
        )}
      </form>
    </main>
  );
}
