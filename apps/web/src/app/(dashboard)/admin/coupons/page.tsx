'use client';

import { useState } from 'react';
import { Tag, Plus, Trash2, Copy, Check, Search } from 'lucide-react';
import toast from 'react-hot-toast';

type Coupon = {
  id: string;
  code: string;
  description: string;
  discount: string;
  active: boolean;
  createdAt: string;
};

const INITIAL_COUPONS: Coupon[] = [
  {
    id: '1',
    code: 'SAVE1',
    description: 'Reduces plan price to 1 in selected currency',
    discount: 'Price → 1',
    active: true,
    createdAt: '2026-01-01',
  },
];

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: '', description: '', discount: '' });

  const filtered = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()),
  );

  const handleAdd = () => {
    const code = form.code.trim().toUpperCase();
    if (!code) {
      toast.error('Coupon code is required');
      return;
    }
    if (coupons.some((c) => c.code === code)) {
      toast.error('Coupon code already exists');
      return;
    }
    const next: Coupon = {
      id: Date.now().toString(),
      code,
      description: form.description.trim() || '—',
      discount: form.discount.trim() || '—',
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCoupons((prev) => [next, ...prev]);
    setForm({ code: '', description: '', discount: '' });
    setShowForm(false);
    toast.success(`Coupon "${code}" added`);
  };

  const toggleActive = (id: string) => {
    setCoupons((prev) =>
      prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
    );
  };

  const deleteCoupon = (id: string) => {
    const coupon = coupons.find((c) => c.id === id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    toast.success(`Coupon "${coupon?.code}" deleted`);
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C41E3A]/10">
            <Tag className="h-5 w-5 text-[#C41E3A]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Coupons</h1>
            <p className="text-sm text-gray-500">{coupons.length} coupon{coupons.length !== 1 ? 's' : ''} total</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 rounded-lg bg-[#C41E3A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#a01830]"
        >
          <Plus className="h-4 w-4" />
          Add Coupon
        </button>
      </div>

      {/* Add coupon form */}
      {showForm && (
        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-gray-800">New Coupon</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Code *</label>
              <input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. SAVE50"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#C41E3A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Discount</label>
              <input
                value={form.discount}
                onChange={(e) => setForm((f) => ({ ...f, discount: e.target.value }))}
                placeholder="e.g. 50% off"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#C41E3A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Short description"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#C41E3A]"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={handleAdd}
              className="rounded-lg bg-[#C41E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a01830]"
            >
              Save Coupon
            </button>
            <button
              onClick={() => { setShowForm(false); setForm({ code: '', description: '', discount: '' }); }}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search coupons..."
          className="flex-1 text-sm outline-none placeholder:text-gray-400"
        />
      </div>

      {/* Coupons table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">No coupons found</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Discount</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((coupon) => (
                <tr key={coupon.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-800">
                        {coupon.code}
                      </span>
                      <button
                        onClick={() => copyCode(coupon.code, coupon.id)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Copy code"
                      >
                        {copiedId === coupon.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{coupon.description}</td>
                  <td className="px-5 py-3 font-medium text-gray-800">{coupon.discount}</td>
                  <td className="px-5 py-3 text-gray-500">{coupon.createdAt}</td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => toggleActive(coupon.id)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                        coupon.active
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {coupon.active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => deleteCoupon(coupon.id)}
                      className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      title="Delete coupon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
