import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import AppLayout from '@/components/AppLayout.jsx';
import { useFetchOrders } from '@/hooks/UseShopQuery.js';

const formatNgn = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function Orders() {
  const navigate = useNavigate();
  const isAuthenticated = useSelector((s) => s.auth.isAuthenticated);
  const { data, isLoading, isError } = useFetchOrders(isAuthenticated);

  useEffect(() => { if (!isAuthenticated) navigate('/sign-in'); }, [isAuthenticated, navigate]);

  const orders = data?.results || data || [];

  return (
    <AppLayout>
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-black text-slate-900">My orders</h1>
      <p className="mt-1 text-sm text-slate-500">Track your purchases and payment status.</p>

      {isLoading ? <p className="mt-6 text-sm text-slate-500">Loading orders...</p> : null}
      {isError ? <p className="mt-6 text-sm text-red-600">Could not load orders.</p> : null}

      {!isLoading && !orders.length ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">No orders yet.</div>
      ) : null}

      <div className="mt-6 space-y-4">
        {orders.map((order) => (
          <Link key={order.reference} to={`/orders/${order.reference}`} className="block rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{order.reference}</p>
                <p className="text-xs text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-900">{formatNgn(order.total)}</p>
                <p className="text-xs text-slate-500 capitalize">{order.payment_status} · {order.status}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
    </AppLayout>
  );
}
