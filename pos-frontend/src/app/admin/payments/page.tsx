"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TransactionSnapshot {
  id: number;
  total: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  created_at: string;
}

interface Payment {
  id: number;
  transactionId: number;
  transaction: TransactionSnapshot;
  method: "CASH" | "MIDTRANS";
  amount: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
  externalId: string | null;
  paidAt: string | null;
  createdAt: string;
  snapToken?: string;
  redirectUrl?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatRupiah(n: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(n));
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAYMENT_STATUS = {
  PENDING: { label: "Menunggu", className: "bg-yellow-50 text-yellow-600 border-yellow-100", dot: "#f59e0b" },
  SUCCESS: { label: "Sukses", className: "bg-green-50 text-green-600 border-green-100", dot: "#22c55e" },
  FAILED: { label: "Gagal", className: "bg-red-50 text-red-500 border-red-100", dot: "#ef4444" },
  EXPIRED: { label: "Kadaluarsa", className: "bg-gray-50 text-gray-500 border-gray-100", dot: "#9ca3af" },
};

const METHOD_CONFIG = {
  CASH: { label: "Tunai", icon: "💵", className: "bg-emerald-50 text-emerald-700 border-emerald-100" },
  MIDTRANS: { label: "Midtrans", icon: "📱", className: "bg-blue-50 text-blue-600 border-blue-100" },
};

const TRX_STATUS = {
  PENDING: { label: "Pending", className: "bg-yellow-50 text-yellow-600 border-yellow-100" },
  COMPLETED: { label: "Selesai", className: "bg-green-50 text-green-600 border-green-100" },
  CANCELLED: { label: "Dibatalkan", className: "bg-red-50 text-red-500 border-red-100" },
};

// ─── Row helper ───────────────────────────────────────────────────────────────

function Row({ label, value, bold, accent, mono }: {
  label: string;
  value: React.ReactNode;
  bold?: boolean;
  accent?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-gray-500 flex-shrink-0">{label}</span>
      <span className={`text-sm text-right ${bold ? "font-bold" : "font-medium"} ${accent ? "text-[#f5a623]" : "text-gray-700"} ${mono ? "font-mono text-xs" : ""}`}>
        {value}
      </span>
    </div>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function PaymentDetailModal({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const ps = PAYMENT_STATUS[payment.status];
  const mc = METHOD_CONFIG[payment.method];
  const ts = TRX_STATUS[payment.transaction.status];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#1a1108] to-[#2d200a] px-6 py-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/40 text-xs font-medium mb-1 uppercase tracking-wider">Pembayaran #{payment.id}</p>
              <p className="text-white font-extrabold text-3xl">{formatRupiah(payment.amount)}</p>
              <p className="text-white/40 text-xs mt-1">{formatDate(payment.createdAt)}</p>
            </div>
            <button onClick={onClose} className="text-white/30 hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex gap-2 mt-4">
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${ps.className}`}>{ps.label}</span>
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${mc.className}`}>{mc.icon} {mc.label}</span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Transaction */}
          <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Info Transaksi</p>
            <div className="space-y-2.5">
              <Row label="ID Transaksi" value={`#${payment.transactionId}`} />
              <Row label="Status Transaksi" value={
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${ts.className}`}>{ts.label}</span>
              } />
              <Row label="Total Transaksi" value={formatRupiah(payment.transaction.total)} bold accent />
              <Row label="Waktu Transaksi" value={formatDate(payment.transaction.created_at)} />
            </div>
          </div>

          {/* Payment */}
          <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Info Pembayaran</p>
            <div className="space-y-2.5">
              <Row label="Metode" value={`${mc.icon} ${mc.label}`} />
              <Row label="Jumlah Dibayar" value={formatRupiah(payment.amount)} bold accent />
              {payment.externalId && <Row label="External ID" value={payment.externalId} mono />}
              {payment.paidAt ? (
                <Row label="Waktu Bayar" value={formatDate(payment.paidAt)} />
              ) : (
                <Row label="Waktu Bayar" value={<span className="text-gray-300">Belum dibayar</span>} />
              )}
            </div>
          </div>

          {/* Snap token */}
          {payment.snapToken && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-blue-500 mb-1">Snap Token Midtrans</p>
              <p className="text-xs text-blue-400 font-mono break-all leading-relaxed">{payment.snapToken}</p>
            </div>
          )}

          {/* Midtrans redirect link */}
          {payment.method === "MIDTRANS" && payment.redirectUrl && (
            <a
              href={payment.redirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-50 text-blue-600 font-semibold text-sm hover:bg-blue-100 transition-colors border border-blue-100"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Buka Halaman Pembayaran Midtrans
            </a>
          )}

          <button onClick={onClose} className="w-full py-3 rounded-xl bg-gray-100 text-gray-600 font-semibold text-sm hover:bg-gray-200 transition-colors">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Payment | null>(null);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterMethod, setFilterMethod] = useState("ALL");
  const [search, setSearch] = useState("");

  const fetchPayments = useCallback(() => {
    setLoading(true);
    api
      .get<Payment[]>("/payments")
      .then((res) => setPayments(res.data))
      .catch((e) => setError(e?.response?.data?.message || "Gagal memuat pembayaran"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  const filtered = payments.filter((p) => {
    const matchStatus = filterStatus === "ALL" || p.status === filterStatus;
    const matchMethod = filterMethod === "ALL" || p.method === filterMethod;
    const matchSearch =
      `#${p.id}`.includes(search) ||
      `#${p.transactionId}`.includes(search) ||
      (p.externalId ?? "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchMethod && matchSearch;
  });

  const totalRevenue = payments.filter((p) => p.status === "SUCCESS").reduce((s, p) => s + parseFloat(p.amount), 0);
  const countSuccess = payments.filter((p) => p.status === "SUCCESS").length;
  const countPending = payments.filter((p) => p.status === "PENDING").length;
  const countMidtrans = payments.filter((p) => p.method === "MIDTRANS").length;
  const countCash = payments.filter((p) => p.method === "CASH").length;

  const statusCounts: Record<string, number> = {
    ALL: payments.length,
    SUCCESS: countSuccess,
    PENDING: countPending,
    FAILED: payments.filter((p) => p.status === "FAILED").length,
  };

  return (
    <div className="h-full flex flex-col bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <div>
          <h1 className="font-extrabold text-gray-800 text-xl">Pembayaran</h1>
          <p className="text-gray-400 text-sm">{payments.length} total pembayaran tercatat</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Cari ID, external ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-50 border border-gray-100 text-gray-800 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f5a623]/20 focus:border-[#f5a623] transition-all placeholder-gray-300 w-52"
            />
          </div>
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="bg-gray-50 border border-gray-100 text-gray-600 px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#f5a623] transition-colors"
          >
            <option value="ALL">Semua Metode</option>
            <option value="CASH">💵 Tunai</option>
            <option value="MIDTRANS">📱 Midtrans</option>
          </select>
          <button
            onClick={fetchPayments}
            className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400 hover:text-[#f5a623] hover:border-[#f5a62360] transition-colors"
            title="Refresh data"
          >
            <svg className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* ── Summary Cards ─────────────────────────────────────────────────── */}
        <div className="px-6 pt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: "💰", label: "Total Pendapatan", value: formatRupiah(totalRevenue), sub: "Dari transaksi sukses", accent: "#f5a623" },
            { icon: "✅", label: "Pembayaran Sukses", value: countSuccess, sub: `dari ${payments.length} pembayaran`, accent: "#22c55e" },
            { icon: "⏳", label: "Menunggu Bayar", value: countPending, sub: "Midtrans belum konfirmasi", accent: "#f59e0b" },
            { icon: "💳", label: "Tunai / Midtrans", value: `${countCash} / ${countMidtrans}`, sub: "Perbandingan metode", accent: "#6366f1" },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3" style={{ background: card.accent + "18" }}>
                {card.icon}
              </div>
              <p className="font-extrabold text-gray-800 text-xl leading-tight">{card.value}</p>
              <p className="text-sm font-semibold text-gray-600 mt-0.5">{card.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Filter Tabs ───────────────────────────────────────────────────── */}
        <div className="mx-6 mt-5 bg-white rounded-2xl border border-gray-100 flex gap-1 px-3 py-2">
          {(["ALL", "SUCCESS", "PENDING", "FAILED"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${filterStatus === s ? "bg-[#f5a623]/10 text-[#f5a623]" : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"}`}
            >
              {s === "ALL" ? "Semua" : s === "SUCCESS" ? "Sukses" : s === "PENDING" ? "Pending" : "Gagal"}
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${filterStatus === s ? "bg-[#f5a623] text-white" : "bg-gray-100 text-gray-400"}`}>
                {statusCounts[s]}
              </span>
            </button>
          ))}
        </div>

        {/* ── Table ─────────────────────────────────────────────────────────── */}
        <div className="px-6 py-4">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-100 text-red-500 rounded-xl px-4 py-3 text-sm">{error}</div>
          )}

          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-8 h-8 border-4 border-[#f5a623] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-300 bg-white rounded-2xl border border-gray-100">
              <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <p className="text-sm font-medium">Tidak ada data pembayaran</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    {["ID", "Transaksi", "Metode", "Jumlah", "Status", "Waktu Bayar", ""].map((h) => (
                      <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((payment) => {
                    const ps = PAYMENT_STATUS[payment.status];
                    const mc = METHOD_CONFIG[payment.method];
                    const ts = TRX_STATUS[payment.transaction.status];
                    return (
                      <tr
                        key={payment.id}
                        className="hover:bg-gray-50/60 transition-colors group cursor-pointer"
                        onClick={() => setSelected(payment)}
                      >
                        {/* ID */}
                        <td className="px-5 py-4">
                          <span className="font-bold text-gray-700 text-sm">#{payment.id}</span>
                        </td>

                        {/* Transaksi */}
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-gray-700">#{payment.transactionId}</p>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${ts.className}`}>
                            {ts.label}
                          </span>
                        </td>

                        {/* Metode */}
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${mc.className}`}>
                            {mc.icon} {mc.label}
                          </span>
                        </td>

                        {/* Jumlah */}
                        <td className="px-5 py-4">
                          <span className="font-bold text-[#f5a623] text-sm">{formatRupiah(payment.amount)}</span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: ps.dot }} />
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${ps.className}`}>
                              {ps.label}
                            </span>
                          </div>
                        </td>

                        {/* Waktu Bayar */}
                        <td className="px-5 py-4">
                          {payment.paidAt ? (
  <div>
    <p className="text-sm text-gray-600">
      {new Date(payment.paidAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
    </p>
    <p className="text-xs text-gray-400">
      {new Date(payment.paidAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
    </p>
  </div>
) : payment.status === "FAILED" || payment.status === "EXPIRED" ? (
  <span className="text-gray-300 text-sm">—</span>
) : payment.status === "CANCELLED" ? (
  <span className="text-gray-300 text-sm">—</span>
) : (
  <span className="text-yellow-500 text-sm italic">Menunggu...</span>
)}
                        </td>

                        {/* Action */}
                        <td className="px-5 py-4">
                          <button
                            className="w-8 h-8 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-[#f5a623]/10 text-gray-300 hover:text-[#f5a623] flex items-center justify-center transition-all"
                            onClick={(e) => { e.stopPropagation(); setSelected(payment); }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Menampilkan <span className="font-semibold text-gray-600">{filtered.length}</span> dari{" "}
                  <span className="font-semibold text-gray-600">{payments.length}</span> pembayaran
                </p>
                <p className="text-xs text-gray-400">
                  Pendapatan terkonfirmasi: <span className="font-bold text-[#f5a623]">{formatRupiah(totalRevenue)}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Detail Modal ────────────────────────────────────────────────────── */}
      {selected && <PaymentDetailModal payment={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}