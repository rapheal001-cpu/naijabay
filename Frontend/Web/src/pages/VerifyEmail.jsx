import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HiOutlineArrowLeft, HiOutlineCheckCircle, HiOutlineXCircle } from 'react-icons/hi2';
import { axiosInstance } from '@/service/axiosInstance';

const VerifyEmail = () => {
    const [params] = useSearchParams();
    const key = params.get('key') || '';
    const [status, setStatus] = useState(key ? 'loading' : 'missing');
    const [detail, setDetail] = useState('');
    const attempted = useRef(false);

    useEffect(() => {
        if (!key || attempted.current) return;
        attempted.current = true;

        axiosInstance
            .post('/accounts/auth/registration/verify-email/', { key })
            .then((response) => {
                setDetail(response.data?.detail || 'Your email is verified.');
                setStatus('success');
            })
            .catch((error) => {
                setDetail(
                    error.response?.data?.detail ||
                    'This verification link is invalid or has expired. Request a new one.'
                );
                setStatus('error');
            });
    }, [key]);

    const copy = {
        loading: { title: 'Verifying your email…', text: 'Just a moment while we confirm your address.' },
        success: { title: 'Email verified', text: detail || 'Your account is ready.' },
        error: { title: 'Could not verify', text: detail },
        missing: { title: 'No verification link', text: 'Open the link from the verification email, or request a fresh one.' },
    }[status];

    const Icon = status === 'success' ? HiOutlineCheckCircle : status === 'error' || status === 'missing' ? HiOutlineXCircle : null;

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-linear-to-b from-gray-50 to-white">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8 sm:p-10 text-center">
                <div className="mx-auto w-20 h-20 rounded-2xl bg-brand/10 flex items-center justify-center mb-6 border border-brand/10">
                    {Icon ? (
                        <Icon className={`w-10 h-10 ${status === 'success' ? 'text-emerald-500' : 'text-red-500'}`} strokeWidth={1.5} />
                    ) : (
                        <div className="w-8 h-8 rounded-full border-4 border-brand/20 border-t-brand animate-spin" />
                    )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">{copy.title}</h1>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{copy.text}</p>

                <div className="mt-8 flex flex-col gap-3">
                    <Link
                        to="/sign-in"
                        className="w-full inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-bold text-white bg-brand hover:bg-brand/90 transition-all"
                    >
                        Continue to sign in
                    </Link>
                    <Link
                        to="/resend-email-verification"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all"
                    >
                        <HiOutlineArrowLeft size={14} />
                        Request a new verification link
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
