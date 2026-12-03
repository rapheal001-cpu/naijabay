import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/AppLayout.jsx';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useFetchCart } from '@/hooks/UseShopQuery.js';
import { useCheckoutMutation, useInitializeOrderPaymentMutation } from '@/hooks/UseShopMutation.js';

const STATES = [
    'abia','adamawa','akwa_ibom','anambra','bauchi','bayelsa','benue','borno','cross_river','delta','ebonyi','edo','ekiti','enugu','gombe','imo','jigawa','kaduna','kano','katsina','kebbi','kogi','kwara','lagos','nasarawa','niger','ogun','ondo','osun','oyo','plateau','rivers','sokoto','taraba','yobe','zamfara','fct'
];

const formatNgn = (value) => `₦${Number(value || 0).toLocaleString()}`;

export default function Checkout() {
    const navigate = useNavigate();
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
    const { data: cart, isLoading } = useFetchCart(isAuthenticated);
    const checkout = useCheckoutMutation();
    const initPayment = useInitializeOrderPaymentMutation();
    const [form, setForm] = useState({ recipient_name: '', phone: '', address: '', state: '', note: '' });
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAuthenticated) navigate('/sign-in');
    }, [isAuthenticated, navigate]);

    const items = cart?.items || [];
    const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const order = await checkout.mutateAsync(form);
            const payment = await initPayment.mutateAsync(order.reference);
            const url = payment?.authorization_url;
            if (typeof url === 'string' && /^https:\/\//i.test(url)) {
                window.location.assign(url);
                return;
            }
            navigate(`/orders/${order.reference}`);
        } catch (err) {
            const data = err?.response?.data;
            const first = data && typeof data === 'object' ? Object.values(data).flat().find(Boolean) : null;
            setError(first || data?.detail || err?.message || 'Could not start checkout.');
        }
    };

    if (isLoading) return <AppLayout><div className="mx-auto max-w-4xl px-4 py-8">Loading checkout...</div></AppLayout>;

    if (!items.length) {
        return (
            <AppLayout>
            <div className="mx-auto max-w-4xl px-4 py-8">
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                    <p className="text-slate-600">Your cart is empty.</p>
                    <button onClick={() => navigate('/products')} className="mt-4 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white">Browse products</button>
                </div>
            </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
        <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
            <h1 className="text-2xl font-black text-slate-900">Checkout</h1>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
                <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                    {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{String(error)}</div> : null}
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">Recipient name</label>
                        <input value={form.recipient_name} onChange={(e) => set('recipient_name', e.target.value)} required className="w-full rounded-xl border border-slate-200 px-4 py-3" />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">Phone</label>
                        <input value={form.phone} onChange={(e) => set('phone', e.target.value)} required className="w-full rounded-xl border border-slate-200 px-4 py-3" placeholder="+2348012345678" />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">Address</label>
                        <textarea value={form.address} onChange={(e) => set('address', e.target.value)} required className="min-h-[96px] w-full rounded-xl border border-slate-200 px-4 py-3" />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">State</label>
                        <select value={form.state} onChange={(e) => set('state', e.target.value)} required className="w-full rounded-xl border border-slate-200 px-4 py-3">
                            <option value="">Select state</option>
                            {STATES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">Note (optional)</label>
                        <textarea value={form.note} onChange={(e) => set('note', e.target.value)} className="min-h-[72px] w-full rounded-xl border border-slate-200 px-4 py-3" />
                    </div>
                    <button type="submit" disabled={checkout.isPending || initPayment.isPending} className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
                        {checkout.isPending || initPayment.isPending ? 'Starting payment...' : 'Pay with Paystack'}
                    </button>
                </form>

                <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
                    <div className="mt-4 space-y-3">
                        {items.map((item) => (
                            <div key={item.product_id} className="flex justify-between gap-3 text-sm">
                                <span className="text-slate-600">{item.name} x {item.quantity}</span>
                                <span className="font-medium">{formatNgn(item.line_total)}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                        <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{formatNgn(cart?.subtotal)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{formatNgn(cart?.delivery_fee)}</span></div>
                        <div className="flex justify-between font-bold text-slate-900"><span>Total</span><span>{formatNgn(cart?.total)}</span></div>
                    </div>
                </aside>
            </div>
        </div>
        </AppLayout>
    );
}
