"use client";

import { useEffect, useState } from "react";
import { api } from "@/services/api";

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: { id: number; name: string };
}

interface TransactionItem {
  id: number;
  quantity: number;
  price: number;
  product: Product;
}

interface Transaction {
  id: number;
  total: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  created_at: string;
  user: { id: number; name: string; email: string; role: string };
  items: TransactionItem[];
}

function formatRupiah(n: number | string) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(Number(n));
}

const STATUS_CONFIG = {
  PENDING: { label: "Pending", className: "bg-yellow-50 text-yellow-600 border-yellow-100" },
  COMPLETED: { label: "Selesai", className: "bg-green-50 text-green-600 border-green-100" },
  CANCELLED: { label: "Dibatalkan", className: "bg-red-50 text-red-500 border-red-100" },
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Transaction | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");

  const fetchData = () => {
    setLoading(true);
    api.get<Transaction[]>("/transactions")
      .then((res) => setTransactions(res.data))
      .catch((e) => setError(e?.response?.data?.message || "Gagal memuat transaksi"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/transactions/${cancelTarget.id}/cancel`);
      setCancelTarget(null);
      setSelected(null);
      fetchData();
    } catch (e: any) {
      setError(e?.response?.data?.message || "Gagal membatalkan transaksi");
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const filtered = transactions
    .filter((t) => filterStatus === "ALL" || t.status === filterStatus)
    .filter((t) =>
      `#${t.id}`.includes(search) ||
      t.user.name.toLowerCase().includes(search.toLowerCase()) ||
      t.items.some((i) => i.product.name.toLowerCase().includes(search.toLowerCase()))
    );

  // Summary counts
  const counts = {
    ALL: transactions.length,
    PENDING: transactions.filter((t) => t.status === "PENDING").length,
    COMPLETED: transactions.filter((t) => t.status === "COMPLETED").length,
    CANCELLED: transactions.filter((t) => t.status === "CANCELLED").length,
  };

  return (
    <div className="h-full flex flex-col bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <div>
          <h1 className="font-extrabold text-gray-800 text-xl">Transaksi</h1>
          <p className="text-gray-400 text-sm">{filtered.length} transaksi</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Cari transaksi, kasir, produk..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-50 border border-gray-100 text-gray-800 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f5a623]/20 focus:border-[#f5a623] transition-all placeholder-gray-300 w-64" />
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="bg-white border-b border-gray-100 px-6 flex gap-1 py-2">
        {(["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const).map((s) => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${filterStatus === s ? "bg-[#f5a623]/10 text-[#f5a623]" : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"}`}>
            {s === "ALL" ? "Semua" : s === "PENDING" ? "Pending" : s === "COMPLETED" ? "Selesai" : "Dibatalkan"}
            <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${filterStatus === s ? "bg-[#f5a623] text-white" : "bg-gray-100 text-gray-400"}`}>
              {counts[s]}
            </span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-6">
        {error && <div className="mb-4 bg-red-50 border border-red-100 text-red-500 rounded-xl px-4 py-3 text-sm">{error}</div>}

        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-8 h-8 border-4 border-[#f5a623] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">ID</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Kasir</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Item</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Total</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Waktu</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center text-gray-300 py-12 text-sm">Tidak ada transaksi</td></tr>
                ) : (
                  filtered.map((trx) => {
                    const status = STATUS_CONFIG[trx.status];
                    return (
                      <tr key={trx.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-5 py-4">
                          <span className="font-bold text-gray-700 text-sm">#{trx.id}</span>
                        </td>
                        <td className="px-5 py-4">
                          <div>
                            <p className="text-sm font-semibold text-gray-700">{trx.user.name}</p>
                            <p className="text-xs text-gray-400">{trx.user.role}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {trx.items.slice(0, 2).map((item) => (
                              <span key={item.id} className="bg-gray-100 text-gray-500 text-[11px] px-2 py-0.5 rounded-full font-medium">
                                {item.product.name} ×{item.quantity}
                              </span>
                            ))}
                            {trx.items.length > 2 && (
                              <span className="bg-gray-100 text-gray-400 text-[11px] px-2 py-0.5 rounded-full">+{trx.items.length - 2}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-[#f5a623] text-sm">{formatRupiah(trx.total)}</span>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm text-gray-600">{new Date(trx.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
                          <p className="text-xs text-gray-400">{new Date(trx.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${status.className}`}>{status.label}</span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setSelected(trx)}
                              className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-500 text-gray-300 flex items-center justify-center transition-colors">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>
                            {trx.status === "PENDING" && (
                              <button onClick={() => setCancelTarget(trx)}
                                className="w-8 h-8 rounded-lg hover:bg-red-50 hover:text-red-500 text-gray-300 flex items-center justify-center transition-colors">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800">Transaksi #{selected.id}</h3>
                <p className="text-xs text-gray-400 mt-0.5">Kasir: {selected.user.name}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_CONFIG[selected.status].className}`}>
                  {STATUS_CONFIG[selected.status].label}
                </span>
                <button onClick={() => setSelected(null)} className="text-gray-300 hover:text-gray-600 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="px-6 py-4 space-y-3 max-h-64 overflow-y-auto">
              {selected.items.map((item) => (
                <div key={item.id} className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{item.product.name}</p>
                    <p className="text-xs text-gray-400">{formatRupiah(item.price)} × {item.quantity}</p>
                  </div>
                  <p className="text-sm font-bold text-gray-800">{formatRupiah(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="px-6 pb-5 space-y-3">
              <div className="bg-gray-50 rounded-2xl px-5 py-4 flex justify-between items-center">
                <span className="font-bold text-gray-700">Total</span>
                <span className="font-extrabold text-[#f5a623] text-xl">{formatRupiah(selected.total)}</span>
              </div>
              {selected.status === "PENDING" && (
                <button
                  onClick={() => { setCancelTarget(selected); setSelected(null); }}
                  className="w-full py-3 rounded-xl border-2 border-red-100 text-red-500 font-semibold text-sm hover:bg-red-50 transition-colors"
                >
                  Batalkan Transaksi
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel confirm */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-6 space-y-5 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Batalkan Transaksi?</h3>
              <p className="text-gray-500 text-sm mt-1">
                Transaksi <span className="font-semibold text-gray-700">#{cancelTarget.id}</span> senilai{" "}
                <span className="font-semibold text-[#f5a623]">{formatRupiah(cancelTarget.total)}</span> akan dibatalkan.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)} className="flex-1 py-3 rounded-xl border-2 border-gray-100 text-gray-500 font-semibold text-sm hover:bg-gray-50 transition-colors">Kembali</button>
              <button onClick={handleCancel} disabled={cancelling} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 disabled:opacity-50 transition-colors">
                {cancelling ? "Membatalkan..." : "Ya, Batalkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}