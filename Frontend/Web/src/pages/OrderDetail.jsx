import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import AppLayout from '@/components/AppLayout.jsx';
import { useFetchOrder } from '@/hooks/UseShopQuery.js';
import { useCancelOrderMutation, useInitializeOrderPaymentMutation } from '@/hooks/UseShopMutation.js';

const formatNgn = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function OrderDetail() {
  const { reference } = useParams();
  const navigate = useNavigate();
  const isAuthenticated = useSelector((s) => s.auth.isAuthenticated);
  const { data: order, isLoading, isError } = useFetchOrder(isAuthenticated, reference);
  const cancelOrder = useCancelOrderMutation();
  const initPayment = useInitializeOrderPaymentMutation();

  useEffect(() => { if (!isAuthenticated) navigate('/sign-in'); }, [isAuthenticated, navigate]);

  const pay = async () => {
    const payment = await initPayment.mutateAsync(reference);
    const url = payment?.authorization_url;
    if (typeof url === 'string' && /^https:\/\//i.test(url)) window.location.assign(url);
  };

  if (isLoading) return <AppLayout><div className="mx-auto max-w-5xl px-4 py-8">Loading order...</div></AppLayout>;
  if (isError || !order) return <AppLayout><div className="mx-auto max-w-5xl px-4 py-8 text-red-600">Could not load this order.</div></AppLayout>;

  return (
    <AppLayout>
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Order {order.reference}</h1>
          <p className="text-sm text-slate-500 capitalize">{order.payment_status} · {order.status}</p>
        </div>
        <div className="flex gap-2">
          {order.can_pay ? <button onClick={pay} disabled={initPayment.isPending} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Pay now</button> : null}
          {order.can_cancel ? <button onClick={() => cancelOrder.mutate(reference)} disabled={cancelOrder.isPending} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-600 disabled:opacity-60">Cancel</button> : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Items</h2>
          {(order.items || []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
              <div>
                <Link to={item.product_slug ? `/product/detail/${item.product_slug}` : '#'} className="font-medium text-slate-900 hover:text-brand">{item.product_name}</Link>
                <p className="text-slate-500">Qty {item.quantity} · {item.status}</p>
              </div>
              <div className="font-semibold">{formatNgn(item.line_total)}</div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 text-sm">
          <h2 className="font-bold text-slate-900">Delivery</h2>
          <p className="mt-3 text-slate-600">{order.recipient_name}</p>
          <p className="text-slate-600">{order.phone}</p>
          <p className="text-slate-600">{order.address}</p>
          <p className="text-slate-600 capitalize">{String(order.state || '').replace(/_/g, ' ')}</p>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{formatNgn(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{formatNgn(order.delivery_fee)}</span></div>
            <div className="flex justify-between font-bold text-slate-900"><span>Total</span><span>{formatNgn(order.total)}</span></div>
          </div>
        </aside>
      </div>
    </div>
    </AppLayout>
  );
}
