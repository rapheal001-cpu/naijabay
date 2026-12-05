import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { RiLoader3Line } from 'react-icons/ri';
import { HiOutlineEye, HiOutlineEyeOff, HiOutlineExclamationCircle } from 'react-icons/hi';
import { HiOutlineEnvelope, HiOutlineLockClosed } from "react-icons/hi2";
import { useGoogleLoginMutation, useSignInMutation } from '../../hooks/UseMutation';
import { requestGoogleAuthorizationCode } from '../../lib/googleAuth.js';
import AuthSplit from './AuthSplit.jsx';

const SignInForm = () => {
    const { register, handleSubmit, formState: { errors }, setError } = useForm();

    const [serverError, setServerError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const signInUser = useSignInMutation(setError, setServerError);
    const googleLogin = useGoogleLoginMutation(setError, setServerError);

    const onSubmit = (data) => {
        setServerError('');
        signInUser.mutate(data);
    };

    const handleGoogleSignIn = async () => {
        setServerError('');
        try {
            const code = await requestGoogleAuthorizationCode();
            googleLogin.mutate({ code });
        } catch (error) {
            if (!error?.silent) setServerError(error?.message || 'Google sign-in failed.');
        }
    };

    return (
        <AuthSplit
            heading="Welcome back"
            subheading="Sign in to continue buying and selling on NaijaBay."
        >
            <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8 sm:p-10">

                    {serverError && (
                        <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 border border-red-100 mb-6">
                            <HiOutlineExclamationCircle size={20} className="text-red-500 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                                <p  className="text-red-600 text-sm font-medium leading-snug">
                                    {serverError}
                                </p>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

                        <div className="space-y-1.5">
                            <label htmlFor="email" className="text-[13px] font-bold text-gray-700 ml-1">
                                Email address
                            </label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                                    <HiOutlineEnvelope size={18} />
                                </span>
                                <input
                                    type="email"
                                    id="email"
                                    placeholder="name@example.com"
                                    aria-invalid={errors.email ? "true" : "false"}
                                    {...register('email', {
                                        required: 'Email is required',
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: 'Enter a valid email address'
                                        }
                                    })}
                                    className={`
                                        w-full border rounded-xl pl-11 pr-4 py-3 text-[15px] placeholder:text-gray-400
                                        focus:outline-none focus:ring-4 transition-all
                                        ${errors.email ? 'border-red-300 focus:border-red-400 bg-red-50/30' : 'border-gray-200 focus:border-brand focus:ring-brand/10'}
                                    `}
                                />
                            </div>
                            {errors.email && (
                                <p className="text-red-500 text-xs font-semibold ml-1">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between ml-1">
                                <label htmlFor="password" className="text-[13px] font-bold text-gray-700">
                                    Password
                                </label>
                                <div className="flex items-center gap-3">
                                    <Link to="/forgot-password" className="text-xs text-brand font-bold hover:underline underline-offset-4">
                                        Forgot password?
                                    </Link>
                                    <Link to="/resend-email-verification" className="text-xs text-brand font-bold hover:underline underline-offset-4">
                                        Verify email
                                    </Link>
                                </div>
                            </div>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                                    <HiOutlineLockClosed size={18} />
                                </span>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    placeholder="Enter your password"
                                    aria-invalid={errors.password ? "true" : "false"}
                                    {...register('password', {
                                        required: 'Password is required',
                                        minLength: {
                                            value: 8,
                                            message: 'Password must be at least 8 characters'
                                        }
                                    })}
                                    className={`
                                        w-full border rounded-xl pl-11 pr-11 py-3 text-[15px] placeholder:text-gray-400
                                        focus:outline-none focus:ring-4 transition-all
                                        ${errors.password ? 'border-red-300 focus:border-red-400 bg-red-50/30' : 'border-gray-200 focus:border-brand focus:ring-brand/10'}
                                    `}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showPassword ? <HiOutlineEyeOff size={18} /> : <HiOutlineEye size={18} />}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="text-red-500 text-xs font-semibold ml-1">{errors.password.message}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={signInUser.isPending || googleLogin.isPending}
                            className="flex items-center justify-center gap-2 bg-brand text-white font-bold text-[15px] rounded-xl py-3.5 mt-2 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-brand/20"
                        >
                            {signInUser.isPending ? (
                                <>
                                    <RiLoader3Line size={20} className="animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                'Sign in'
                            )}
                        </button>

                        <div className="flex items-center gap-3 my-1">
                            <div className="h-px flex-1 bg-gray-200" />
                            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">or</span>
                            <div className="h-px flex-1 bg-gray-200" />
                        </div>

                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={signInUser.isPending || googleLogin.isPending}
                            className="flex items-center justify-center gap-2 border border-gray-200 bg-white text-gray-700 font-bold text-[15px] rounded-xl py-3.5 hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {googleLogin.isPending ? (
                                <>
                                    <RiLoader3Line size={20} className="animate-spin" />
                                    Connecting...
                                </>
                            ) : (
                                <>
                                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                                        <path fill="#4285F4" d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.304-.975 2.41-2.075 3.152v2.62h3.357c1.965-1.809 3.099-4.476 3.099-7.64 0-.737-.066-1.445-.188-2.087Z"/>
                                        <path fill="#34A853" d="M12.015 22c2.79 0 5.13-.925 6.84-2.25l-3.357-2.62c-.93.624-2.12.993-3.483.993-2.678 0-4.946-1.808-5.755-4.239H2.792v2.706A9.996 9.996 0 0 0 12.015 22Z"/>
                                        <path fill="#FBBC05" d="M6.26 13.884A6.01 6.01 0 0 1 5.947 12c0-.654.112-1.287.313-1.884V7.41H2.792A9.996 9.996 0 0 0 1.72 12c0 1.614.386 3.141 1.072 4.59l3.468-2.706Z"/>
                                        <path fill="#EA4335" d="M12.015 5.958c1.517 0 2.88.522 3.951 1.546l2.963-2.963C17.141 2.855 14.801 2 12.015 2A9.996 9.996 0 0 0 2.792 7.41l3.468 2.706c.809-2.431 3.077-4.158 5.755-4.158Z"/>
                                    </svg>
                                    Continue with Google
                                </>
                            )}
                        </button>

                    </form>
                </div>

                <p className="text-center text-sm text-gray-500 mt-8">
                    Don't have an account?{' '}
                    <Link to="/register" className="text-brand font-bold hover:underline underline-offset-4">
                        Create an account
                    </Link>
                </p>
        </AuthSplit>
    )
}

export default SignInForm;