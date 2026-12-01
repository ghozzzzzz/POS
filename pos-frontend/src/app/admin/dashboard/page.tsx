"use client";

import { useEffect, useState } from "react";
import { api } from "@/services/api";
import Link from "next/link";

interface TransactionReport {
  totalTransactions: number;
  totalSuccess: number;
  totalPending: number;
  totalCancelled: number;
  totalRevenue: number;
}

interface Transaction {
  id: number;
  total: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  created_at: string;
  user: { id: number; name: string; role: string };
  items: { id: number; quantity: number; price: number; product: { name: string } }[];
}

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: { id: number; name: string };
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

export default function DashboardPage() {
  const [report, setReport] = useState<TransactionReport | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<TransactionReport>("/transactions/report/summary"),
      api.get<Transaction[]>("/transactions"),
      api.get<Product[]>("/products"),
    ])
      .then(([r, t, p]) => {
        setReport(r.data);
        setTransactions(t.data);
        setProducts(p.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const recentTrx = transactions.slice(0, 5);
  const lowStock = products.filter((p) => p.stock < 10).slice(0, 5);

  const statCards = report
    ? [
        {
          label: "Total Transaksi",
          value: report.totalTransactions,
          icon: "📋",
          color: "blue",
          sub: "Semua waktu",
        },
        {
          label: "Transaksi Selesai",
          value: report.totalSuccess,
          icon: "✅",
          color: "green",
          sub: "Pembayaran sukses",
        },
        {
          label: "Menunggu Bayar",
          value: report.totalPending,
          icon: "⏳",
          color: "yellow",
          sub: "Belum dibayar",
        },
        {
          label: "Total Pendapatan",
          value: formatRupiah(report.totalRevenue),
          icon: "💰",
          color: "orange",
          sub: "Dari transaksi selesai",
          large: true,
        },
      ]
    : [];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    orange: "bg-[#f5a623]/10 text-[#f5a623]",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-[#f5a623] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>
      {/* Page header */}
      <div className="bg-white border-b border-gray-100 px-6 py-5">
        <h1 className="font-extrabold text-gray-800 text-xl">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-0.5">
          {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="p-6 space-y-6">
        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${colorMap[card.color]}`}>
                  {card.icon}
                </span>
              </div>
              <p className={`font-extrabold text-gray-800 ${card.large ? "text-xl" : "text-2xl"}`}>{card.value}</p>
              <p className="text-sm font-semibold text-gray-600 mt-0.5">{card.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent transactions */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">Transaksi Terbaru</h2>
              <Link href="/admin/transactions" className="text-[#f5a623] text-xs font-semibold hover:underline">
                Lihat semua →
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentTrx.length === 0 ? (
                <p className="text-gray-300 text-sm text-center py-8">Belum ada transaksi</p>
              ) : (
                recentTrx.map((trx) => {
                  const status = STATUS_CONFIG[trx.status];
                  return (
                    <div key={trx.id} className="flex items-center justify-between px-5 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-gray-700">#{trx.id} · {trx.user.name}</p>
                        <p className="text-xs text-gray-400">
                          {new Date(trx.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-sm text-gray-800">{formatRupiah(trx.total)}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${status.className}`}>
                          {status.label}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Low stock alert */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">Stok Menipis</h2>
              <Link href="/admin/products" className="text-[#f5a623] text-xs font-semibold hover:underline">
                Kelola produk →
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {lowStock.length === 0 ? (
                <p className="text-gray-300 text-sm text-center py-8">Semua stok aman ✓</p>
              ) : (
                lowStock.map((product) => (
                  <div key={product.id} className="flex items-center justify-between px-5 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{product.name}</p>
                      <p className="text-xs text-gray-400">{product.category.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-gray-800">{formatRupiah(product.price)}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${product.stock === 0 ? "bg-red-50 text-red-500 border-red-100" : "bg-orange-50 text-orange-500 border-orange-100"}`}>
                        Stok: {product.stock}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}