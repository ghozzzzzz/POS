"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/services/api";

// ─── Extend Window for Midtrans Snap ─────────────────────────────────────────
declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: any) => void;
          onPending?: (result: any) => void;
          onError?: (result: any) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface Category { id: number; name: string; }

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: Category;
}

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  image: string;
}

interface Transaction {
  id: number;
  total: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  created_at: string;
  items: { id: number; quantity: number; price: number; product: Product }[];
}

interface Payment {
  id: number;
  transactionId: number;
  method: "CASH" | "MIDTRANS";
  amount: string;
  status: "PENDING" | "SUCCESS" | "FAILED";
  externalId: string | null;
  paidAt: string | null;
  snapToken?: string;
  redirectUrl?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// ⚠️  Ganti dengan Client Key Midtrans kamu
// Sandbox  : SB-Mid-client-xxxxxxxxxxxxxxxx  → snap URL: https://app.sandbox.midtrans.com/snap/snap.js
// Production: Mid-client-xxxxxxxxxxxxxxxx     → snap URL: https://app.midtrans.com/snap/snap.js
const MIDTRANS_CLIENT_KEY =
  process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "SB-Mid-client-xxxx";
const MIDTRANS_SNAP_URL =
  "https://app.sandbox.midtrans.com/snap/snap.js"; // ganti ke production kalau sudah live

function formatRupiah(amount: number | string) {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(num);
}

function getImageUrl(image: string) {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  return `${BASE_URL}/uploads/${image}`;
}

// ─── Hook: Load Midtrans Snap Script ─────────────────────────────────────────
// Script dimuat sekali dan tetap ada selama sesi. Indikator hijau muncul
// di header saat snap sudah siap dipanggil.

function useMidtransSnap() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.snap) { setReady(true); return; }

    const existing = document.querySelector(
      `script[src="${MIDTRANS_SNAP_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => setReady(true));
      return;
    }

    const script = document.createElement("script");
    script.src = MIDTRANS_SNAP_URL;
    script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
    script.onload = () => setReady(true);
    script.onerror = () =>
      console.error("Gagal memuat Midtrans Snap. Cek Client Key & koneksi.");
    document.head.appendChild(script);
  }, []);

  return ready;
}

// ─── ProductCard ──────────────────────────────────────────────────────────────

function ProductCard({
  product,
  cartQty,
  onAdd,
}: {
  product: Product;
  cartQty: number;
  onAdd: () => void;
}) {
  const outOfStock = product.stock === 0;
  const imgUrl = getImageUrl(product.image);

  return (
    <button
      onClick={onAdd}
      disabled={outOfStock}
      className={`group relative flex flex-col bg-white rounded-2xl overflow-hidden border-2 transition-all duration-150 text-left select-none ${
        outOfStock
          ? "border-gray-100 opacity-50 cursor-not-allowed"
          : cartQty > 0
          ? "border-[#f5a623] shadow-md shadow-[#f5a62320]"
          : "border-transparent hover:border-[#f5a62350] hover:shadow-sm"
      }`}
    >
      {cartQty > 0 && (
        <span className="absolute top-2 right-2 z-10 bg-[#f5a623] text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shadow">
          {cartQty}
        </span>
      )}
      <div className="w-full aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
        )}
      </div>
      <div className="p-3 space-y-1">
        <p className="text-[13px] font-semibold text-gray-800 leading-tight line-clamp-2 min-h-[36px]">
          {product.name}
        </p>
        <p className="text-[#f5a623] font-bold text-sm">{formatRupiah(product.price)}</p>
        <p className={`text-[11px] ${product.stock < 10 ? "text-orange-400 font-medium" : "text-gray-300"}`}>
          Stok: {product.stock}
        </p>
      </div>
      {outOfStock && (
        <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-2xl">
          <span className="bg-red-100 text-red-500 text-xs font-bold px-2 py-1 rounded-full">HABIS</span>
        </div>
      )}
    </button>
  );
}

// ─── Receipt Modal ────────────────────────────────────────────────────────────

function ReceiptModal({
  transaction,
  payment,
  cart,
  cashAmount,
  onClose,
}: {
  transaction: Transaction;
  payment: Payment;
  cart: CartItem[];
  cashAmount: number;
  onClose: () => void;
}) {
  const total = parseFloat(transaction.total);
  const change = payment.method === "CASH" ? cashAmount - total : 0;
  const isPending = payment.status === "PENDING";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
        {/* Header — kuning kalau sukses, biru kalau pending */}
        <div className={`px-6 pt-8 pb-6 text-center ${isPending ? "bg-blue-500" : "bg-[#f5a623]"}`}>
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3">
            {isPending ? (
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <h3 className="text-white font-bold text-xl">
            {isPending ? "Menunggu Pembayaran" : "Pembayaran Berhasil!"}
          </h3>
          <p className="text-white/80 text-sm mt-1">
            #{transaction.id} · {new Date().toLocaleTimeString("id-ID")}
          </p>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="space-y-2">
            {cart.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {item.name} <span className="text-gray-400">×{item.quantity}</span>
                </span>
                <span className="text-gray-800 font-medium">{formatRupiah(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-gray-200 pt-3 space-y-2">
            <div className="flex justify-between font-bold text-base">
              <span className="text-gray-800">Total</span>
              <span className="text-[#f5a623]">{formatRupiah(total)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-500">
              <span>Metode</span>
              <span className="font-medium text-gray-700">
                {payment.method === "CASH" ? "💵 Tunai" : "📱 Midtrans"}
              </span>
            </div>
            {payment.method === "CASH" && cashAmount > 0 && (
              <>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Diterima</span>
                  <span className="font-medium text-gray-700">{formatRupiah(cashAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-green-600">
                  <span>Kembalian</span>
                  <span>{formatRupiah(change)}</span>
                </div>
              </>
            )}
            {isPending && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 text-xs text-blue-600 leading-relaxed">
                Transaksi dicatat. Pembayaran akan dikonfirmasi otomatis saat customer menyelesaikan transfer/QRIS.
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className={`w-full py-3.5 rounded-2xl font-bold text-sm text-white transition-colors ${isPending ? "bg-blue-500 hover:bg-blue-600" : "bg-[#f5a623] hover:bg-[#e8962a]"}`}
          >
            Transaksi Baru
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Midtrans Waiting Backdrop ────────────────────────────────────────────────
// Muncul di belakang popup Snap agar kasir tahu apa yang sedang terjadi

function MidtransWaitingModal({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-end justify-center z-40 p-4 pb-10">
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-6 text-center space-y-4">
        <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-blue-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </div>
        <div>
          <p className="font-bold text-gray-800 text-base">Popup Midtrans Terbuka</p>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed">
            Customer silakan pilih metode pembayaran — QRIS, Transfer Bank, atau metode lainnya di popup yang muncul.
          </p>
        </div>
        <button
          onClick={onCancel}
          className="text-xs text-gray-400 hover:text-red-500 transition-colors underline"
        >
          Tutup & batalkan
        </button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function POSPage() {
  const snapReady = useMidtransSnap();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Checkout
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MIDTRANS">("CASH");
  const [cashInput, setCashInput] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Midtrans
  const [showMidtransWaiting, setShowMidtransWaiting] = useState(false);

  // Struk
  const [receipt, setReceipt] = useState<{
    transaction: Transaction;
    payment: Payment;
    cart: CartItem[];
    cashAmount: number;
  } | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get<Product[]>("/products"),
        api.get<Category[]>("/categories"),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Gagal memuat data produk");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Cart ───────────────────────────────────────────────────────────────────
  const addToCart = (product: Product) => {
    if (product.stock === 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.quantity >= existing.stock) return prev;
        return prev.map((c) =>
          c.productId === product.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        stock: product.stock,
        image: product.image,
      }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.productId !== productId) return c;
        const newQty = c.quantity + delta;
        if (newQty <= 0) return null as any;
        if (newQty > c.stock) return c;
        return { ...c, quantity: newQty };
      }).filter(Boolean)
    );
  };

  const removeFromCart = (productId: number) =>
    setCart((prev) => prev.filter((c) => c.productId !== productId));

  const clearCart = () => setCart([]);

  // ── Computed ───────────────────────────────────────────────────────────────
  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cashAmount = parseInt(cashInput.replace(/\D/g, "") || "0");
  const change = cashAmount - cartTotal;

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === null || p.category.id === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  // ── Quick cash ─────────────────────────────────────────────────────────────
  const quickCash = (() => {
    const candidates = [
      cartTotal,
      Math.ceil(cartTotal / 10000) * 10000,
      Math.ceil(cartTotal / 50000) * 50000,
      50000, 100000, 200000,
    ];
    return [...new Set(candidates)]
      .filter((v) => v >= cartTotal)
      .sort((a, b) => a - b)
      .slice(0, 6);
  })();

  // ── Checkout ───────────────────────────────────────────────────────────────
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === "CASH" && cashAmount < cartTotal) {
      setCheckoutError("Uang yang diterima kurang dari total belanja");
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError("");

    try {
      // 1. Buat transaksi — gunakan product_id (snake_case sesuai backend)
      const items = cart.map((c) => ({ product_id: c.productId, quantity: c.quantity }));
      const txRes = await api.post<Transaction>("/transactions", { items });
      const transaction = txRes.data;

      // 2. Buat pembayaran
      const payRes = await api.post<Payment>("/payments", {
        transactionId: transaction.id,
        method: paymentMethod,
      });
      const payment = payRes.data;

      // 3a. CASH — langsung tampilkan struk
      if (paymentMethod === "CASH") {
        setReceipt({ transaction, payment, cart: [...cart], cashAmount });
        clearCart();
        setShowCheckout(false);
        setCashInput("");
        fetchData();
        return;
      }

      // 3b. MIDTRANS — panggil Snap popup di halaman ini
      if (!payment.snapToken) {
        setCheckoutError("snapToken tidak ditemukan. Periksa konfigurasi Midtrans di backend.");
        return;
      }

      const savedCart = [...cart];

      // Tutup modal checkout, tampilkan waiting backdrop
      setShowCheckout(false);
      setShowMidtransWaiting(true);

      window.snap!.pay(payment.snapToken, {
        // ✅ Customer berhasil bayar (QRIS, transfer, dll)
        onSuccess: () => {
          setShowMidtransWaiting(false);
          setReceipt({
            transaction,
            payment: { ...payment, status: "SUCCESS" },
            cart: savedCart,
            cashAmount: 0,
          });
          clearCart();
          fetchData();
        },

        // ⏳ Customer memilih metode tapi belum selesai bayar (misal transfer bank)
        onPending: () => {
          setShowMidtransWaiting(false);
          setReceipt({
            transaction,
            payment: { ...payment, status: "PENDING" },
            cart: savedCart,
            cashAmount: 0,
          });
          clearCart();
          fetchData();
        },

        // ❌ Pembayaran gagal
        onError: () => {
          setShowMidtransWaiting(false);
          setCheckoutError("Pembayaran Midtrans gagal. Silakan coba lagi.");
          setShowCheckout(true);
        },

        // 🚪 Customer tutup popup tanpa bayar
        onClose: () => {
          setShowMidtransWaiting(false);
          setCheckoutError("Popup ditutup tanpa menyelesaikan pembayaran.");
          setShowCheckout(true);
        },
      });

    } catch (e: any) {
      setCheckoutError(e?.response?.data?.message || "Gagal memproses pembayaran");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#f5f5f7]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#f5a623] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 text-sm">Memuat produk...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>

      {/* ── LEFT: Produk ────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-5 py-3 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              placeholder="Cari produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-100 text-gray-800 pl-9 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f5a623]/30 focus:border-[#f5a623] transition-all placeholder-gray-300"
            />
          </div>
          <div className="text-xs text-gray-400 font-medium ml-auto flex items-center gap-2">
            {/* Indikator Midtrans Snap */}
            <span
              title={snapReady ? "Midtrans Snap siap" : "Memuat Midtrans..."}
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-1 rounded-full border ${
                snapReady
                  ? "bg-green-50 text-green-600 border-green-100"
                  : "bg-yellow-50 text-yellow-600 border-yellow-100"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${snapReady ? "bg-green-500" : "bg-yellow-400 animate-pulse"}`} />
              {snapReady ? "Snap Siap" : "Memuat Snap..."}
            </span>
            {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </div>
        </div>

        {/* Kategori */}
        <div className="bg-white border-b border-gray-100 px-5 flex gap-2 overflow-x-auto py-3 no-scrollbar">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
              selectedCategory === null ? "bg-[#f5a623] text-white shadow-sm shadow-[#f5a62330]" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                selectedCategory === cat.id ? "bg-[#f5a623] text-white shadow-sm shadow-[#f5a62330]" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Grid produk */}
        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-100 text-red-500 rounded-xl px-4 py-3 text-sm">{error}</div>
          )}
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
              <svg className="w-14 h-14 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p className="text-sm">Produk tidak ditemukan</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQty={cart.find((c) => c.productId === product.id)?.quantity ?? 0}
                  onAdd={() => addToCart(product)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT: Keranjang ─────────────────────────────────────────────────── */}
      <div className="w-[340px] flex-shrink-0 bg-white border-l border-gray-100 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-800 text-base">Pesanan</h2>
            {cartCount > 0 && (
              <div className="flex items-center gap-2">
                <span className="bg-[#f5a623]/10 text-[#f5a623] text-xs font-bold px-2 py-0.5 rounded-full">{cartCount} item</span>
                <button onClick={clearCart} className="text-gray-300 hover:text-red-400 transition-colors" title="Kosongkan">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-200 gap-3">
              <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="text-sm font-medium text-gray-300">Keranjang kosong</p>
              <p className="text-xs text-gray-200">Pilih produk di sebelah kiri</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-3 bg-gray-50 rounded-xl p-2.5 group">
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  {getImageUrl(item.image) ? (
                    <img src={getImageUrl(item.image)!} alt={item.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                  ) : (
                    <div className="w-full h-full bg-gray-100" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-gray-700 truncate">{item.name}</p>
                  <p className="text-[11px] text-[#f5a623] font-bold">{formatRupiah(item.price)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => updateQty(item.productId, -1)} className="w-6 h-6 rounded-lg bg-white border border-gray-200 text-gray-600 flex items-center justify-center text-sm font-bold hover:border-[#f5a623] hover:text-[#f5a623] transition-colors">−</button>
                  <span className="text-gray-800 font-bold text-sm w-5 text-center">{item.quantity}</span>
                  <button onClick={() => updateQty(item.productId, 1)} disabled={item.quantity >= item.stock} className="w-6 h-6 rounded-lg bg-white border border-gray-200 text-gray-600 flex items-center justify-center text-sm font-bold hover:border-[#f5a623] hover:text-[#f5a623] transition-colors disabled:opacity-30">+</button>
                  <button onClick={() => removeFromCart(item.productId)} className="w-6 h-6 rounded-lg text-gray-300 flex items-center justify-center hover:text-red-400 hover:bg-red-50 transition-colors ml-0.5">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-100 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Subtotal ({cartCount} item)</span>
            <span className="text-gray-700 font-semibold">{formatRupiah(cartTotal)}</span>
          </div>
          <div className="flex justify-between items-center bg-gray-50 rounded-xl px-4 py-3">
            <span className="font-bold text-gray-800">Total</span>
            <span className="font-extrabold text-[#f5a623] text-xl">{formatRupiah(cartTotal)}</span>
          </div>
          <button
            onClick={() => { if (cart.length === 0) return; setCheckoutError(""); setShowCheckout(true); }}
            disabled={cart.length === 0}
            className="w-full py-4 rounded-2xl font-bold text-base bg-[#f5a623] text-white hover:bg-[#e8962a] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-[#f5a62330]"
          >
            Bayar Sekarang
          </button>
        </div>
      </div>

      {/* ── Checkout Modal ────────────────────────────────────────────────────── */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 text-lg">Proses Pembayaran</h3>
              <button onClick={() => setShowCheckout(false)} className="text-gray-300 hover:text-gray-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Ringkasan */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 max-h-44 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.productId} className="flex justify-between text-sm">
                    <span className="text-gray-500">{item.name} <span className="text-gray-300">×{item.quantity}</span></span>
                    <span className="text-gray-700 font-semibold">{formatRupiah(item.price * item.quantity)}</span>
                  </div>
                ))}
                <div className="border-t border-gray-200 pt-2 flex justify-between font-bold">
                  <span className="text-gray-800">Total</span>
                  <span className="text-[#f5a623] text-lg">{formatRupiah(cartTotal)}</span>
                </div>
              </div>

              {/* Metode */}
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2.5">Metode Pembayaran</p>
                <div className="grid grid-cols-2 gap-3">
                  {(["CASH", "MIDTRANS"] as const).map((method) => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-3.5 rounded-2xl font-semibold text-sm border-2 transition-all flex flex-col items-center gap-1 ${
                        paymentMethod === method
                          ? "border-[#f5a623] bg-[#f5a623]/5 text-[#f5a623]"
                          : "border-gray-100 text-gray-400 hover:border-gray-200"
                      }`}
                    >
                      <span className="text-2xl">{method === "CASH" ? "💵" : "📱"}</span>
                      <span>{method === "CASH" ? "Tunai" : "Midtrans"}</span>
                      {method === "MIDTRANS" && (
                        <span className="text-[10px] opacity-50 font-normal">QRIS · Transfer · Kartu</span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Status Snap */}
                {paymentMethod === "MIDTRANS" && (
                  <div className={`mt-3 flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${
                    snapReady ? "bg-green-50 text-green-600 border border-green-100" : "bg-yellow-50 text-yellow-600 border border-yellow-100"
                  }`}>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${snapReady ? "bg-green-400" : "bg-yellow-400 animate-pulse"}`} />
                    {snapReady
                      ? "Midtrans Snap siap. Popup QRIS/Transfer akan muncul di halaman ini tanpa pindah tab."
                      : "Memuat Midtrans Snap, harap tunggu sebentar..."}
                  </div>
                )}
              </div>

              {/* Input tunai */}
              {paymentMethod === "CASH" && (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2.5">Uang Diterima</p>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold text-sm">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cashInput ? parseInt(cashInput.replace(/\D/g, "") || "0").toLocaleString("id-ID") : ""}
                        onChange={(e) => { const raw = e.target.value.replace(/\D/g, ""); setCashInput(raw); }}
                        placeholder="0"
                        className="w-full bg-gray-50 border-2 border-gray-100 focus:border-[#f5a623] text-gray-800 pl-10 pr-4 py-3 rounded-xl text-lg font-bold focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {quickCash.map((v) => (
                      <button
                        key={v}
                        onClick={() => setCashInput(String(v))}
                        className={`py-2 rounded-xl text-xs font-semibold border-2 transition-all ${
                          cashAmount === v ? "border-[#f5a623] bg-[#f5a623]/5 text-[#f5a623]" : "border-gray-100 text-gray-500 hover:border-gray-200"
                        }`}
                      >
                        {formatRupiah(v)}
                      </button>
                    ))}
                  </div>
                  {cashAmount >= cartTotal && cashAmount > 0 && (
                    <div className="flex justify-between bg-green-50 border border-green-100 rounded-xl px-4 py-3">
                      <span className="text-green-600 font-semibold text-sm">Kembalian</span>
                      <span className="text-green-600 font-bold">{formatRupiah(change)}</span>
                    </div>
                  )}
                  {cashAmount > 0 && cashAmount < cartTotal && (
                    <div className="flex justify-between bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                      <span className="text-red-500 font-semibold text-sm">Kurang</span>
                      <span className="text-red-500 font-bold">{formatRupiah(cartTotal - cashAmount)}</span>
                    </div>
                  )}
                </div>
              )}

              {checkoutError && (
                <div className="bg-red-50 border border-red-100 text-red-500 rounded-xl px-4 py-3 text-sm">
                  {checkoutError}
                </div>
              )}

              <button
                onClick={handleCheckout}
                disabled={
                  checkoutLoading ||
                  (paymentMethod === "CASH" && cashAmount < cartTotal) ||
                  (paymentMethod === "MIDTRANS" && !snapReady)
                }
                className="w-full py-4 rounded-2xl font-bold text-base bg-[#f5a623] text-white hover:bg-[#e8962a] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-[#f5a62330]"
              >
                {checkoutLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Memproses...
                  </span>
                ) : paymentMethod === "MIDTRANS" ? (
                  "Buka Pembayaran Midtrans"
                ) : (
                  "Konfirmasi Pembayaran"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Midtrans Waiting Backdrop ─────────────────────────────────────────── */}
      {showMidtransWaiting && (
        <MidtransWaitingModal
          onCancel={() => {
            setShowMidtransWaiting(false);
            setCheckoutError("Pembayaran dibatalkan.");
            setShowCheckout(true);
          }}
        />
      )}

      {/* ── Struk ─────────────────────────────────────────────────────────────── */}
      {receipt && (
        <ReceiptModal
          transaction={receipt.transaction}
          payment={receipt.payment}
          cart={receipt.cart}
          cashAmount={receipt.cashAmount}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}