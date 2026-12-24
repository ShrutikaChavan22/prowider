
"use client";

import { useState } from "react";

export default function TestToolsPage() {
  const [providerId, setProviderId] = useState("2");
  const [serviceId, setServiceId] = useState("1");
  const [subscriptionId, setSubscriptionId] = useState("1");
  const [paymentStatus, setPaymentStatus] = useState("SUCCESS");
  const [eventId, setEventId] = useState("payment-test-duplicate-001");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function createSubscription() {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId: Number(providerId) }),
      });

      const data = await response.json();

      if (data.subscription?.id) {
        setSubscriptionId(String(data.subscription.id));
      } else if (data.id) {
        setSubscriptionId(String(data.id));
      }

      setResult(JSON.stringify(data, null, 2));
    } catch {
      setResult("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function createTestLead() {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: "Test Customer",
          mobile: String(Date.now()).slice(-10),
          city: "Kolhapur",
          serviceId: Number(serviceId),
          description: "Test lead created from the protected test tools page",
        }),
      });

      const data = await response.json();
      setResult(JSON.stringify(data, null, 2));
    } catch {
      setResult("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function simulatePayment() {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/test-tools/simulate-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId: Number(providerId),
          subscriptionId: Number(subscriptionId),
          paymentStatus,
          eventId,
        }),
      });

      const data = await response.json();
      setResult(JSON.stringify(data, null, 2));
    } catch {
      setResult("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function processNotifications() {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch("/api/notifications/process", {
        method: "POST",
      });

      const data = await response.json();
      setResult(JSON.stringify(data, null, 2));
    } catch {
      setResult("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/test-tools/logout", { method: "POST" });
    window.location.href = "/test-tools/login";
  }

  return (
    <main style={{
      maxWidth: "850px",
      margin: "40px auto",
      padding: "24px",
      fontFamily: "Arial, sans-serif",
      color: "#172b50"
    }}>
      <h1>Lead Distribution - Test Tools</h1>

      <button onClick={logout} style={{
        padding: "10px 18px",
        background: "#dc2626",
        color: "white",
        border: "none",
        borderRadius: "7px",
        cursor: "pointer",
        marginBottom: "20px",
      }}>
        Logout
      </button>

      <p>Use these tools to test subscriptions, payments, lead allocation and email notifications.</p>

      <section style={sectionStyle}>
        <h2>Subscription Testing</h2>

        <label>Provider ID</label>
        <input
          type="number"
          min="1"
          value={providerId}
          onChange={(e) => setProviderId(e.target.value)}
          style={inputStyle}
        />

        <button onClick={createSubscription} disabled={loading} style={buttonStyle}>
          Create Subscription
        </button>
      </section>

      <section style={sectionStyle}>
        <h2>Payment Simulation</h2>

        <label>Provider ID</label>
        <input
          type="number"
          min="1"
          value={providerId}
          onChange={(e) => setProviderId(e.target.value)}
          style={inputStyle}
        />

        <label>Subscription ID</label>
        <input
          type="number"
          min="1"
          value={subscriptionId}
          onChange={(e) => setSubscriptionId(e.target.value)}
          style={inputStyle}
        />

        <label>Payment Status</label>
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          style={inputStyle}
        >
          <option value="SUCCESS">SUCCESS</option>
          <option value="FAILED">FAILED</option>
        </select>

        <label>Payment Event ID</label>
        <input
          type="text"
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          style={inputStyle}
        />

        <button onClick={simulatePayment} disabled={loading} style={buttonStyle}>
          {loading ? "Processing..." : "Simulate Payment"}
        </button>
      </section>

      <section style={sectionStyle}>
        <h2>Lead Distribution Testing</h2>

        <label>Service</label>
        <select
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          style={inputStyle}
        >
          <option value="1">Service 1</option>
          <option value="2">Service 2</option>
          <option value="3">Service 3</option>
        </select>

        <button onClick={createTestLead} disabled={loading} style={buttonStyle}>
          {loading ? "Processing..." : "Create Test Lead"}
        </button>
      </section>

      <section style={sectionStyle}>
        <h2>Email Notification Testing</h2>

        <p>
          Process pending notifications and retry eligible failed emails.
        </p>

        <button
          onClick={processNotifications}
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Processing..." : "Process Email Notifications"}
        </button>

        <p style={{ fontSize: "13px", color: "#64748b", marginTop: "12px" }}>
          Email results will appear in the API Response section below.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2>API Response</h2>

        <pre style={{
          background: "#f1f5f9",
          padding: "16px",
          borderRadius: "8px",
          overflowX: "auto",
          whiteSpace: "pre-wrap"
        }}>
          {result || "No test performed yet."}
        </pre>
      </section>

      <a href="/dashboard">Back to Dashboard</a>
    </main>
  );
}

const sectionStyle = {
  background: "#ffffff",
  border: "1px solid #dbe3ef",
  borderRadius: "12px",
  padding: "20px",
  marginTop: "20px",
};

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "10px",
  margin: "10px 0 16px",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
};

const buttonStyle = {
  background: "#172b50",
  color: "white",
  border: "none",
  padding: "11px 18px",
  borderRadius: "6px",
  cursor: "pointer",
};
