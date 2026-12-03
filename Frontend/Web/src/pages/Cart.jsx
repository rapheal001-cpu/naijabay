import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { HiOutlineTrash, HiOutlineMinus, HiOutlinePlus, HiOutlineShoppingBag } from 'react-icons/hi2';
import AppLayout from '@/components/AppLayout.jsx';
import { useFetchCart } from '@/hooks/UseShopQuery.js';
import { useClearCartMutation, useRemoveCartItemMutation, useUpdateCartItemMutation } from '@/hooks/UseShopMutation.js';

const formatNgn = (value) => `₦${Number(value || 0).toLocaleString()}`;

const Cart = () => {
    const navigate = useNavigate();
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
    const { data: cart, isLoading, isError } = useFetchCart(isAuthenticated);
    const updateItem = useUpdateCartItemMutation();
    const removeItem = useRemoveCartItemMutation();
    const clearCart = useClearCartMutation();

    useEffect(() => {
        if (!isAuthenticated) navigate('/sign-in');
    }, [isAuthenticated, navigate]);

    const items = cart?.items || [];

    return (
        <AppLayout>
        <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
            <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Your cart</h1>
                    <p className="text-sm text-slate-500">Review items before checkout.</p>
                </div>
                {items.length > 0 && (
                    <button
                        type="button"
                        onClick={() => clearCart.mutate()}
                        className="text-sm font-semibold text-red-600 hover:underline"
                    >
                        Clear cart
                    </button>
                )}
            </div>

            {isLoading ? <p className="text-sm text-slate-500">Loading cart...</p> : null}
            {isError ? <p className="text-sm text-red-600">Could not load your cart.</p> : null}

            {!isLoading && !items.length ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
                    <HiOutlineShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
                    <h2 className="mt-4 text-lg font-bold text-slate-900">Your cart is empty</h2>
                    <p className="mt-2 text-sm text-slate-500">Find something you like and add it to cart.</p>
                    <Link to="/products" className="mt-6 inline-flex rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white">Browse products</Link>
                </div>
            ) : null}

            {items.length > 0 && (
                <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <div className="space-y-4">
                        {items.map((item) => (
                            <div key={item.product_id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                                    {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : null}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <Link to={`/product/detail/${item.slug}`} className="font-bold text-slate-900 hover:text-brand">{item.name}</Link>
                                            <p className="text-xs text-slate-500">Seller: {item.seller}</p>
                                            {!item.available ? <p className="mt-1 text-xs font-semibold text-amber-600">{item.issue || 'Unavailable'}</p> : null}
                                        </div>
                                        <button type="button" onClick={() => removeItem.mutate(item.product_id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove item">
                                            <HiOutlineTrash size={18} />
                                        </button>
                                    </div>
                                    <div className="mt-4 flex items-center justify-between gap-3">
                                        <div className="inline-flex items-center rounded-xl border border-slate-200">
                                            <button type="button" className="p-2 text-slate-600 disabled:opacity-40" disabled={item.quantity <= 1 || updateItem.isPending} onClick={() => updateItem.mutate({ productId: item.product_id, quantity: item.quantity - 1 })}><HiOutlineMinus /></button>
                                            <span className="w-10 text-center text-sm font-semibold">{item.quantity}</span>
                                            <button type="button" className="p-2 text-slate-600 disabled:opacity-40" disabled={item.quantity >= item.stock || updateItem.isPending} onClick={() => updateItem.mutate({ productId: item.product_id, quantity: item.quantity + 1 })}><HiOutlinePlus /></button>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-slate-500">{formatNgn(item.unit_price)} each</p>
                                            <p className="font-bold text-slate-900">{formatNgn(item.line_total)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 className="text-lg font-bold text-slate-900">Summary</h2>
                        <div className="mt-4 space-y-2 text-sm">
                            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{formatNgn(cart?.subtotal)}</span></div>
                            <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{formatNgn(cart?.delivery_fee)}</span></div>
                            <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900"><span>Total</span><span>{formatNgn(cart?.total)}</span></div>
                        </div>
                        {cart?.has_issues ? <p className="mt-3 text-xs text-amber-600">Resolve unavailable items before checkout.</p> : null}
                        <button
                            type="button"
                            disabled={cart?.has_issues || !items.length}
                            onClick={() => navigate('/checkout')}
                            className="mt-5 w-full rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Proceed to checkout
                        </button>
                    </aside>
                </div>
            )}
        </div>
        </AppLayout>
    );
};

export default Cart;
