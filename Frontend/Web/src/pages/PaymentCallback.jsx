import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HiOutlineCheckCircle, HiOutlineClock, HiOutlineXCircle } from 'react-icons/hi2';
import { axiosInstance } from '@/service/axiosInstance';

const PaymentCallback = () => {
    const [params] = useSearchParams();
    // Paystack returns the reference as `reference` (and sometimes `trxref`).
    const reference = params.get('reference') || params.get('trxref') || '';
    const [status, setStatus] = useState(reference ? 'loading' : 'error');
    const [result, setResult] = useState(null);
    const [detail, setDetail] = useState('');
    const attempted = useRef(false);

    useEffect(() => {
        if (!reference || attempted.current) return;
        attempted.current = true;

        axiosInstance
            .get(`/payments/verify/${encodeURIComponent(reference)}/`)
            .then((response) => {
                setResult(response.data);
                setDetail(response.data?.message || '');
                setStatus(response.data?.status === 'success' ? 'success' : 'pending');
            })
            .catch((error) => {
                setDetail(
                    error.response?.data?.detail ||
                    'We could not confirm this payment yet. Check your payments page shortly.'
                );
                setStatus('error');
            });
    }, [reference]);

    const view = {
        loading: { title: 'Confirming your payment…', text: 'Asking Paystack what happened. Please wait.' },
        success: { title: 'Payment successful', text: detail || 'Your payment has been confirmed.' },
        pending: { title: 'Payment not confirmed yet', text: detail || 'Paystack has not confirmed this payment. It may still be processing.' },
        error: { title: 'Payment check failed', text: detail || 'Open the verification link again or contact support.' },
    }[status];

    const Icon = status === 'success' ? HiOutlineCheckCircle : status === 'pending' ? HiOutlineClock : HiOutlineXCircle;

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-linear-to-b from-gray-50 to-white">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8 sm:p-10 text-center">
                <div className="mx-auto w-20 h-20 rounded-2xl bg-brand/10 flex items-center justify-center mb-6 border border-brand/10">
                    {status === 'loading' ? (
                        <div className="w-8 h-8 rounded-full border-4 border-brand/20 border-t-brand animate-spin" />
                    ) : (
                        <Icon className={`w-10 h-10 ${status === 'success' ? 'text-emerald-500' : status === 'pending' ? 'text-amber-500' : 'text-red-500'}`} strokeWidth={1.5} />
                    )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">{view.title}</h1>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{view.text}</p>

                {result?.reference ? (
                    <div className="mt-5 inline-flex flex-col gap-1 px-4 py-3 rounded-xl bg-gray-50 border border-gray-100">
                        <span className="text-xs text-gray-400">Reference</span>
                        <span className="text-sm font-semibold text-gray-700 break-all">{result.reference}</span>
                    </div>
                ) : null}

                <div className="mt-8 flex flex-col gap-3">
                    <Link
                        to={result?.order_reference ? '/profile' : '/my-ads'}
                        className="w-full inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-bold text-white bg-brand hover:bg-brand/90 transition-all"
                    >
                        {result?.order_reference ? 'View your orders' : 'View your ads'}
                    </Link>
                    <Link
                        to="/"
                        className="w-full inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all"
                    >
                        Back to home
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PaymentCallback;
