"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/services/api";

const BASE_URL = "http://localhost:3000";

interface Category { id: number; name: string; }
interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: Category;
}

function formatRupiah(n: number | string) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(Number(n));
}

function getImageUrl(image: string) {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  return `${BASE_URL}/uploads/${image}`;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<number | null>(null);

  // Modal
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Form fields
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formImage, setFormImage] = useState<File | null>(null);
  const [formImagePreview, setFormImagePreview] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchData = () => {
    setLoading(true);
    Promise.all([api.get<Product[]>("/products"), api.get<Category[]>("/categories")])
      .then(([p, c]) => { setProducts(p.data); setCategories(c.data); })
      .catch((e) => setError(e?.response?.data?.message || "Gagal memuat data"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setFormName(""); setFormPrice(""); setFormStock(""); setFormCategoryId(""); setFormImage(null); setFormImagePreview(null);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditTarget(p);
    setFormName(p.name); setFormPrice(String(p.price)); setFormStock(String(p.stock)); setFormCategoryId(String(p.category.id));
    setFormImage(null); setFormImagePreview(getImageUrl(p.image));
    setFormError("");
    setShowForm(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormImage(file);
    const reader = new FileReader();
    reader.onload = () => setFormImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!formName.trim() || !formPrice || !formStock || !formCategoryId) {
      setFormError("Semua field wajib diisi"); return;
    }
    setSubmitting(true); setFormError("");
    try {
      if (editTarget) {
        // PATCH: only changed fields, image optional
        if (formImage) {
          const fd = new FormData();
          fd.append("name", formName.trim());
          fd.append("price", formPrice);
          fd.append("stock", formStock);
          fd.append("category_id", formCategoryId);
          fd.append("image", formImage);
          await api.patch(`/products/${editTarget.id}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
        } else {
          await api.patch(`/products/${editTarget.id}`, {
            name: formName.trim(), price: Number(formPrice), stock: Number(formStock), category_id: Number(formCategoryId),
          });
        }
      } else {
        const fd = new FormData();
        fd.append("name", formName.trim());
        fd.append("price", formPrice);
        fd.append("stock", formStock);
        fd.append("category_id", formCategoryId);
        if (formImage) fd.append("image", formImage);
        await api.post("/products", fd, { headers: { "Content-Type": "multipart/form-data" } });
      }
      setShowForm(false);
      fetchData();
    } catch (e: any) {
      setFormError(e?.response?.data?.message || "Gagal menyimpan produk");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setDeleteTarget(null); fetchData();
    } catch (e: any) {
      setError(e?.response?.data?.message || "Gagal menghapus produk");
      setDeleteTarget(null);
    } finally { setSubmitting(false); }
  };

  const filtered = products.filter((p) => {
    const matchCat = filterCat === null || p.category.id === filterCat;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="h-full flex flex-col bg-[#f5f5f7]" style={{ fontFamily: "'DM Sans','Inter',sans-serif" }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <div>
          <h1 className="font-extrabold text-gray-800 text-xl">Produk</h1>
          <p className="text-gray-400 text-sm">{filtered.length} produk</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Cari produk..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-50 border border-gray-100 text-gray-800 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f5a623]/20 focus:border-[#f5a623] transition-all placeholder-gray-300 w-48" />
          </div>
          <select value={filterCat ?? ""} onChange={(e) => setFilterCat(e.target.value ? Number(e.target.value) : null)}
            className="bg-gray-50 border border-gray-100 text-gray-600 px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#f5a623] transition-colors">
            <option value="">Semua Kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={openCreate}
            className="flex items-center gap-2 bg-[#f5a623] text-white px-4 py-2 rounded-xl font-semibold text-sm hover:bg-[#e8962a] transition-colors shadow-sm shadow-[#f5a62330]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Tambah Produk
          </button>
        </div>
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
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Produk</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Kategori</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Harga</th>
                  <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 py-3.5">Stok</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="text-center text-gray-300 py-12 text-sm">Tidak ada produk</td></tr>
                ) : (
                  filtered.map((p) => {
                    const imgUrl = getImageUrl(p.image);
                    return (
                      <tr key={p.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                              {imgUrl ? (
                                <img src={imgUrl} alt={p.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                              ) : (
                                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                                  <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                  </svg>
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-800 text-sm">{p.name}</p>
                              <p className="text-xs text-gray-400">ID: {p.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="bg-gray-100 text-gray-600 text-xs font-semibold px-2.5 py-1 rounded-full">{p.category.name}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-bold text-[#f5a623] text-sm">{formatRupiah(p.price)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`text-sm font-semibold px-2.5 py-1 rounded-full ${p.stock === 0 ? "bg-red-50 text-red-500" : p.stock < 10 ? "bg-orange-50 text-orange-500" : "bg-green-50 text-green-600"}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openEdit(p)}
                              className="w-8 h-8 rounded-lg hover:bg-blue-50 hover:text-blue-500 text-gray-300 flex items-center justify-center transition-colors">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                              </svg>
                            </button>
                            <button onClick={() => setDeleteTarget(p)}
                              className="w-8 h-8 rounded-lg hover:bg-red-50 hover:text-red-500 text-gray-300 flex items-center justify-center transition-colors">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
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

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 text-lg">{editTarget ? "Edit Produk" : "Tambah Produk"}</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-300 hover:text-gray-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4">
              {/* Image upload */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Gambar Produk</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 hover:border-[#f5a623] rounded-2xl overflow-hidden cursor-pointer transition-colors relative"
                >
                  {formImagePreview ? (
                    <div className="relative h-36">
                      <img src={formImagePreview} alt="preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white text-xs font-semibold">Ganti Gambar</p>
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 flex flex-col items-center justify-center gap-2 text-gray-300">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-xs">Klik untuk upload gambar</p>
                    </div>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Nama Produk</label>
                <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Nama produk"
                  className="w-full bg-gray-50 border-2 border-gray-100 focus:border-[#f5a623] text-gray-800 px-4 py-2.5 rounded-xl text-sm font-medium focus:outline-none transition-colors placeholder-gray-300" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Harga (Rp)</label>
                  <input type="number" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} placeholder="0" min={0}
                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-[#f5a623] text-gray-800 px-4 py-2.5 rounded-xl text-sm font-medium focus:outline-none transition-colors placeholder-gray-300" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Stok</label>
                  <input type="number" value={formStock} onChange={(e) => setFormStock(e.target.value)} placeholder="0" min={0}
                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-[#f5a623] text-gray-800 px-4 py-2.5 rounded-xl text-sm font-medium focus:outline-none transition-colors placeholder-gray-300" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Kategori</label>
                <select value={formCategoryId} onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full bg-gray-50 border-2 border-gray-100 focus:border-[#f5a623] text-gray-700 px-4 py-2.5 rounded-xl text-sm font-medium focus:outline-none transition-colors">
                  <option value="">Pilih kategori...</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              {formError && <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2">{formError}</p>}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button onClick={() => setShowForm(false)}
                className="flex-1 py-3 rounded-xl border-2 border-gray-100 text-gray-500 font-semibold text-sm hover:bg-gray-50 transition-colors">
                Batal
              </button>
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-[#f5a623] text-white font-bold text-sm hover:bg-[#e8962a] disabled:opacity-50 transition-colors">
                {submitting ? "Menyimpan..." : editTarget ? "Simpan" : "Tambah"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-6 space-y-5 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-lg">Hapus Produk?</h3>
              <p className="text-gray-500 text-sm mt-1">
                <span className="font-semibold text-gray-700">"{deleteTarget.name}"</span> akan dihapus permanen.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-3 rounded-xl border-2 border-gray-100 text-gray-500 font-semibold text-sm hover:bg-gray-50 transition-colors">Batal</button>
              <button onClick={handleDelete} disabled={submitting} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 disabled:opacity-50 transition-colors">
                {submitting ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}