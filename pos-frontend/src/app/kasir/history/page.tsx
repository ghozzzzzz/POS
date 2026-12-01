"use client";

import { useEffect, useState } from "react";
import { api } from "@/services/api";

interface Category {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: Category;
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

function formatRupiah(amount: number | string) {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(num);
}

const STATUS_CONFIG = {
  PENDING: { label: "Pending", className: "bg-yellow-50 text-yellow-600 border-yellow-100" },
  COMPLETED: { label: "Selesai", className: "bg-green-50 text-green-600 border-green-100" },
  CANCELLED: { label: "Dibatalkan", className: "bg-red-50 text-red-500 border-red-100" },
};

export default function HistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get<Transaction[]>("/transactions")
      .then((res) => setTransactions(res.data))
      .catch((e) => setError(e?.response?.data?.message || "Gagal memuat riwayat"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = transactions
    .filter((t) => filterStatus === "ALL" || t.status === filterStatus)
    .filter((t) => `#${t.id}`.includes(search) || t.items.some((i) => i.product.name.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="h-full flex flex-col bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <div>
          <h1 className="font-bold text-gray-800 text-lg">Riwayat Transaksi</h1>
          <p className="text-xs text-gray-400">{transactions.length} total transaksi</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Cari transaksi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-50 border border-gray-100 text-gray-800 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f5a623]/20 focus:border-[#f5a623] transition-all placeholder-gray-300 w-52"
            />
          </div>
          {/* Filter */}
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {["ALL", "PENDING", "COMPLETED", "CANCELLED"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterStatus === s ? "bg-white text-gray-800 shadow-sm" : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {s === "ALL" ? "Semua" : s === "PENDING" ? "Pending" : s === "COMPLETED" ? "Selesai" : "Batal"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-[#f5a623] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-100 text-red-500 rounded-xl px-4 py-3 text-sm">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-300">
            <svg className="w-14 h-14 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-sm font-medium">Tidak ada transaksi</p>
          </div>
        ) : (
          <div className="space-y-3 max-w-3xl">
            {filtered.map((trx) => {
              const status = STATUS_CONFIG[trx.status];
              return (
                <button
                  key={trx.id}
                  onClick={() => setSelected(trx)}
                  className="w-full bg-white rounded-2xl border border-gray-100 hover:border-[#f5a62350] hover:shadow-md transition-all p-4 text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#f5a623]/10 flex items-center justify-center flex-shrink-0">
                        <svg className="w-5 h-5 text-[#f5a623]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">Transaksi #{trx.id}</p>
                        <p className="text-xs text-gray-400">
                          {new Date(trx.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold text-[#f5a623]">{formatRupiah(trx.total)}</p>
                        <p className="text-xs text-gray-400">{trx.items.length} produk</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                  </div>

                  {/* Items preview */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {trx.items.slice(0, 3).map((item) => (
                      <span key={item.id} className="bg-gray-50 text-gray-500 text-xs px-2.5 py-1 rounded-lg">
                        {item.product.name} ×{item.quantity}
                      </span>
                    ))}
                    {trx.items.length > 3 && (
                      <span className="bg-gray-50 text-gray-400 text-xs px-2.5 py-1 rounded-lg">
                        +{trx.items.length - 3} lainnya
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800">Transaksi #{selected.id}</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(selected.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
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

            {/* Items */}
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

            {/* Total */}
            <div className="px-6 pb-6">
              <div className="bg-gray-50 rounded-2xl px-5 py-4 flex justify-between items-center">
                <span className="font-bold text-gray-700">Total</span>
                <span className="font-extrabold text-[#f5a623] text-xl">{formatRupiah(selected.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}