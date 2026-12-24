
"use client";

import { useState } from "react";

export default function RequestServicePage() {
  const [form, setForm] = useState({
    customerName: "",
    mobile: "",
    city: "",
    serviceId: "",
    description: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          serviceId: Number(form.serviceId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Request submission failed.");
        return;
      }

      setSuccess(true);
      setMessage(
        `${data.message} Lead ID: ${data.lead.id}`
      );

      setForm({
        customerName: "",
        mobile: "",
        city: "",
        serviceId: "",
        description: "",
      });
    } catch (error) {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Request a Service</h1>
        <p style={styles.subtitle}>
          Submit your service request. Our team will contact you.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Customer Name</label>
          <input
            style={styles.input}
            name="customerName"
            value={form.customerName}
            onChange={handleChange}
            placeholder="Enter your full name"
            maxLength={100}
            required
          />

          <label style={styles.label}>Mobile Number</label>
          <input
            style={styles.input}
            name="mobile"
            value={form.mobile}
            onChange={handleChange}
            placeholder="Enter 10-digit mobile number"
            type="tel"
            maxLength={10}
            required
          />

          <label style={styles.label}>City</label>
          <input
            style={styles.input}
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="Enter your city"
            maxLength={100}
            required
          />

          <label style={styles.label}>Select Service</label>
          <select
            style={styles.input}
            name="serviceId"
            value={form.serviceId}
            onChange={handleChange}
            required
          >
            <option value="">Choose a service</option>
            <option value="1">Service 1</option>
            <option value="2">Service 2</option>
            <option value="3">Service 3</option>
          </select>

          <label style={styles.label}>Description</label>
          <textarea
            style={{ ...styles.input, minHeight: "100px" }}
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the service you need"
            maxLength={2000}
            required
          />

          <button
            type="submit"
            disabled={loading}
            style={styles.button}
          >
            {loading ? "Submitting..." : "Submit Request"}
          </button>
        </form>

        {message && (
          <p style={{
            ...styles.message,
            color: success ? "green" : "red",
          }}>
            {message}
          </p>
        )}
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f1f5f9",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "25px",
  },
  card: {
    width: "100%",
    maxWidth: "500px",
    background: "white",
    padding: "30px",
    borderRadius: "14px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  heading: {
    color: "#172b50",
    marginBottom: "8px",
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "25px",
  },
  label: {
    display: "block",
    fontWeight: "600",
    marginBottom: "7px",
    marginTop: "15px",
    color: "#334155",
  },
  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    boxSizing: "border-box",
  },
  button: {
    width: "100%",
    padding: "14px",
    marginTop: "25px",
    background: "#172b50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },
  message: {
    marginTop: "20px",
    fontWeight: "600",
  },
};
