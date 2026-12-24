
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [service, setService] = useState("ALL");

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error("Dashboard data could not be loaded.");
      }

      setData(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();

    const interval = setInterval(fetchDashboard, 5000);

    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const filteredLeads = useMemo(() => {
    if (!data) return [];

    return data.leads.filter((lead) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        lead.customerName.toLowerCase().includes(searchText) ||
        lead.mobile.includes(searchText) ||
        String(lead.id).includes(searchText);

      const matchesStatus =
        status === "ALL" || lead.status === status;

      const matchesService =
        service === "ALL" || lead.service === service;

      return matchesSearch && matchesStatus && matchesService;
    });
  }, [data, search, status, service]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        Loading Prowider dashboard...
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-slate-100 p-8">
        Unable to load dashboard. Please refresh the page.
      </main>
    );
  }

  const cards = [
    {
      title: "Total Providers",
      value: data.summary.totalProviders,
    },
    {
      title: "Total Leads",
      value: data.summary.totalLeads,
    },
    {
      title: "Allocated Leads",
      value: data.summary.allocatedLeads,
    },
    {
      title: "Pending Leads",
      value: data.summary.pendingLeads,
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">
              Prowider Dashboard
            </h1>
            <p className="mt-1 text-slate-500">
              Lead Distribution and Provider Management
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-green-700">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Auto-refresh enabled
          </div>
        </header>

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-slate-500">
                {card.title}
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-800">
                {card.value}
              </h2>
            </div>
          ))}
        </section>

        <section className="mb-8">
          <h2 className="mb-4 text-xl font-bold text-slate-800">
            Provider Monthly Quota
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.providers.map((provider) => {
              const percentage = Math.min(
                (provider.receivedCount / provider.monthlyQuota) * 100,
                100
              );

              return (
                <div
                  key={provider.id}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >
                  <div className="flex justify-between gap-2">
                    <h3 className="font-bold text-slate-800">
                      {provider.name}
                    </h3>

                    <span
                      className={`text-xs font-semibold ${
                        provider.status === "ACTIVE"
                          ? "text-green-700"
                          : "text-red-700"
                      }`}
                    >
                      {provider.status}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-500">
                    Received: {provider.receivedCount} /{" "}
                    {provider.monthlyQuota}
                  </p>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        percentage >= 100
                          ? "bg-red-500"
                          : "bg-blue-600"
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Remaining quota: {provider.remainingQuota}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Services: {provider.services.join(", ")}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-xl font-bold text-slate-800">
            Lead Management
          </h2>

          <div className="mb-5 grid gap-3 md:grid-cols-3">
            <input
              type="text"
              placeholder="Search name, mobile or lead ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="rounded-lg border border-slate-300 px-4 py-3 text-slate-800"
            />

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800"
            >
              <option value="ALL">All Statuses</option>
              <option value="ALLOCATED">Allocated</option>
              <option value="PENDING">Pending</option>
            </select>

            <select
              value={service}
              onChange={(event) => setService(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800"
            >
              <option value="ALL">All Services</option>
              <option value="Service 1">Service 1</option>
              <option value="Service 2">Service 2</option>
              <option value="Service 3">Service 3</option>
            </select>
          </div>

          <p className="mb-3 text-sm text-slate-500">
            Showing {filteredLeads.length} leads
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Lead ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Mobile</th>
                  <th className="p-3">City</th>
                  <th className="p-3">Service</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Assigned Providers</th>
                </tr>
              </thead>

              <tbody>
                {filteredLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="border-b border-slate-100"
                  >
                    <td className="p-3 font-medium text-slate-700">
                      #{lead.id}
                    </td>
                    <td className="p-3 text-slate-700">
                      {lead.customerName}
                    </td>
                    <td className="p-3 text-slate-700">
                      {lead.mobile}
                    </td>
                    <td className="p-3 text-slate-700">
                      {lead.city}
                    </td>
                    <td className="p-3 text-slate-700">
                      {lead.service}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          lead.status === "ALLOCATED"
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700">
                      {lead.allocatedProviders.length
                        ? lead.allocatedProviders.join(", ")
                        : lead.pendingReason || "Not allocated"}
                    </td>
                  </tr>
                ))}

                {filteredLeads.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-slate-500"
                    >
                      No matching leads found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Prowider Lead Distribution System
        </p>
      </div>
    </main>
  );
}
