import React, { useState, useRef, useEffect } from 'react';
import {
    Shield, Mail, Lock, User, ArrowRight, Eye, EyeOff, Loader2,
    Smartphone, Check, Sparkles, ChevronLeft, AlertCircle, Hash, ChevronDown
} from 'lucide-react';
import { UserRole } from '../types';
import { authService } from '../services/authService';

interface AuthProps {
    onLogin: (user: any) => void;
}

type AuthMethod = 'PHONE' | 'EMAIL';

const COUNTRY_CODES = [
    { code: '+1', country: 'US', flag: '🇺🇸', name: 'United States' },
    { code: '+1', country: 'CA', flag: '🇨🇦', name: 'Canada' },
    { code: '+44', country: 'UK', flag: '🇬🇧', name: 'United Kingdom' },
    { code: '+91', country: 'IN', flag: '🇮🇳', name: 'India' },
    { code: '+61', country: 'AU', flag: '🇦🇺', name: 'Australia' },
    { code: '+49', country: 'DE', flag: '🇩🇪', name: 'Germany' },
    { code: '+33', country: 'FR', flag: '🇫🇷', name: 'France' },
    { code: '+81', country: 'JP', flag: '🇯🇵', name: 'Japan' },
    { code: '+86', country: 'CN', flag: '🇨🇳', name: 'China' },
    { code: '+55', country: 'BR', flag: '🇧🇷', name: 'Brazil' },
    { code: '+52', country: 'MX', flag: '🇲🇽', name: 'Mexico' },
    { code: '+39', country: 'IT', flag: '🇮🇹', name: 'Italy' },
    { code: '+34', country: 'ES', flag: '🇪🇸', name: 'Spain' },
    { code: '+7', country: 'RU', flag: '🇷🇺', name: 'Russia' },
    { code: '+27', country: 'ZA', flag: '🇿🇦', name: 'South Africa' },
    { code: '+82', country: 'KR', flag: '🇰🇷', name: 'South Korea' },
    { code: '+971', country: 'AE', flag: '🇦🇪', name: 'UAE' },
    { code: '+92', country: 'PK', flag: '🇵🇰', name: 'Pakistan' },
    { code: '+880', country: 'BD', flag: '🇧🇩', name: 'Bangladesh' },
    { code: '+62', country: 'ID', flag: '🇮🇩', name: 'Indonesia' },
    { code: '+90', country: 'TR', flag: '🇹🇷', name: 'Turkey' },
    { code: '+20', country: 'EG', flag: '🇪🇬', name: 'Egypt' },
];

export const Auth: React.FC<AuthProps> = ({ onLogin }) => {
    // UI State
    const [activeTab, setActiveTab] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
    const [method, setMethod] = useState<AuthMethod>('PHONE');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Data State
    const [role, setRole] = useState<UserRole>('USER');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');

    // Country Code State
    const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
    const [showCountryDropdown, setShowCountryDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Step Control (For Phone Flow)
    const [phoneStep, setPhoneStep] = useState<'INPUT' | 'OTP'>('INPUT');
    const [showPassword, setShowPassword] = useState(false);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowCountryDropdown(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const clearState = () => {
        setError(null);
        setPhoneStep('INPUT');
        setOtp('');
    };

    const switchTab = (tab: 'LOGIN' | 'SIGNUP') => {
        setActiveTab(tab);
        clearState();
        // Default method logic: Signup prefers Email generally, but we can stick to last used or default
        if (tab === 'SIGNUP') setMethod('EMAIL');
    };

    // --- Actions ---

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        try {
            const user = await authService.loginGoogle(role);
            onLogin(user);
        } catch (err: any) {
            setError("Google sign in failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handlePhoneRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const fullNumber = `${selectedCountry.code}${phoneNumber}`;
            const res = await authService.requestOTP(fullNumber);
            if (res.success) {
                setPhoneStep('OTP');
            }
        } catch (err: any) {
            setError(err.message || "Invalid phone number.");
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const fullNumber = `${selectedCountry.code}${phoneNumber}`;
            const user = await authService.verifyOTP(fullNumber, otp, role);
            onLogin(user);
        } catch (err: any) {
            setError(err.message || "Invalid code.");
        } finally {
            setLoading(false);
        }
    };

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            let user;
            if (activeTab === 'LOGIN') {
                user = await authService.loginEmail(email, password, role);
            } else {
                if (!fullName) throw new Error("Full Name is required.");
                user = await authService.registerEmail(fullName, email, password, role);
            }
            onLogin(user);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex bg-[#0f172a] text-white overflow-hidden font-sans">

            {/* LEFT SIDE: Artistic / Branding (Hidden on mobile) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-brand-900 overflow-hidden items-center justify-center p-12">
                <div className="absolute inset-0 z-0">
                    <img
                        src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=2000"
                        alt="Safety Background"
                        className="w-full h-full object-cover opacity-20 mix-blend-overlay"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-transparent to-transparent"></div>
                </div>

                {/* Animated Orbs */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/20 rounded-full blur-[100px] animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-500/20 rounded-full blur-[80px]" style={{ animationDelay: '1s' }}></div>

                <div className="relative z-10 max-w-lg">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-600 shadow-2xl shadow-brand-500/30 mb-8 border border-white/10">
                        <Shield size={32} className="text-white" />
                    </div>
                    <h1 className="text-5xl font-bold leading-tight mb-6 tracking-tight">
                        Intelligence that <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-indigo-300">keeps you safe.</span>
                    </h1>
                    <p className="text-slate-400 text-lg leading-relaxed mb-8">
                        Aura Safe connects you with trusted guardians, provides real-time AI hazard analysis, and ensures you never walk alone.
                    </p>

                    {/* Social Proof */}
                    <div className="flex items-center space-x-4 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/5 w-fit">
                        <div className="flex -space-x-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-10 h-10 rounded-full border-2 border-brand-900 bg-slate-700 flex items-center justify-center text-xs font-bold overflow-hidden">
                                    <img src={`https://ui-avatars.com/api/?name=User+${i}&background=random`} alt="u" />
                                </div>
                            ))}
                            <div className="w-10 h-10 rounded-full border-2 border-brand-900 bg-brand-600 flex items-center justify-center text-xs font-bold text-white">
                                +10k
                            </div>
                        </div>
                        <div className="text-sm">
                            <p className="font-bold text-white">Join the Community</p>
                            <p className="text-slate-400 text-xs">Verified Safe Users</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT SIDE: Auth Form */}
            <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-12 relative">

                {/* Mobile Bg decoration */}
                <div className="absolute inset-0 lg:hidden overflow-hidden pointer-events-none">
                    <div className="absolute -top-20 -right-20 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl"></div>
                </div>

                <div className="w-full max-w-md z-10">

                    {/* Mobile Header */}
                    <div className="lg:hidden text-center mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 mb-4 shadow-lg shadow-brand-600/20">
                            <Shield size={24} className="text-white" />
                        </div>
                        <h2 className="text-2xl font-bold">Welcome to Aura Safe</h2>
                    </div>

                    {/* Main Card */}
                    <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 sm:p-8 shadow-2xl relative overflow-visible">

                        {/* Top Switcher */}
                        <div className="flex p-1 bg-slate-950/50 rounded-xl mb-6 border border-white/5">
                            <button
                                onClick={() => switchTab('LOGIN')}
                                className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === 'LOGIN' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                Login
                            </button>
                            <button
                                onClick={() => switchTab('SIGNUP')}
                                className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === 'SIGNUP' ? 'bg-slate-800 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                Sign Up
                            </button>
                        </div>

                        {/* Role Selection (Subtle Pill) */}
                        <div className="flex justify-center mb-6">
                            <div className="inline-flex bg-slate-950/50 rounded-full p-1 border border-white/5">
                                <button
                                    onClick={() => setRole('USER')}
                                    className={`px-4 py-1 rounded-full text-xs font-bold transition-all ${role === 'USER' ? 'bg-brand-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    Personal
                                </button>
                                <button
                                    onClick={() => setRole('GUARDIAN')}
                                    className={`px-4 py-1 rounded-full text-xs font-bold transition-all ${role === 'GUARDIAN' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                                >
                                    Guardian
                                </button>
                            </div>
                        </div>

                        {/* Error Toast */}
                        {error && (
                            <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-3 animate-fade-in">
                                <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
                                <span className="text-xs text-red-200 font-medium leading-relaxed">{error}</span>
                            </div>
                        )}

                        {/* === LOGIN FLOW === */}
                        {activeTab === 'LOGIN' && (
                            <div className="animate-fade-in">

                                {/* Method Tabs for Login */}
                                <div className="flex space-x-6 border-b border-white/5 pb-4 mb-6">
                                    <button
                                        onClick={() => { setMethod('PHONE'); clearState(); }}
                                        className={`text-sm font-bold pb-4 -mb-4 border-b-2 transition-colors flex items-center gap-2 ${method === 'PHONE' ? 'border-brand-500 text-brand-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <Smartphone size={16} /> Mobile Number
                                    </button>
                                    <button
                                        onClick={() => { setMethod('EMAIL'); clearState(); }}
                                        className={`text-sm font-bold pb-4 -mb-4 border-b-2 transition-colors flex items-center gap-2 ${method === 'EMAIL' ? 'border-brand-500 text-brand-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <Mail size={16} /> Email
                                    </button>
                                </div>

                                {/* Mobile Login Form */}
                                {method === 'PHONE' && (
                                    <form onSubmit={phoneStep === 'INPUT' ? handlePhoneRequest : handleVerifyOTP} className="space-y-5">
                                        {phoneStep === 'INPUT' ? (
                                            <div className="space-y-2">
                                                <div className="relative group" ref={dropdownRef}>

                                                    {/* Country Dropdown Trigger */}
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 font-bold border-r border-slate-700 pr-2 flex items-center gap-2 hover:text-white transition-colors z-20"
                                                    >
                                                        <span className="text-lg">{selectedCountry.flag}</span>
                                                        <span className="text-sm">{selectedCountry.code}</span>
                                                        <ChevronDown size={12} className={`text-slate-500 transition-transform duration-200 ${showCountryDropdown ? 'rotate-180' : ''}`} />
                                                    </button>

                                                    {/* Country Dropdown List */}
                                                    {showCountryDropdown && (
                                                        <div className="absolute top-full left-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900 animate-in fade-in slide-in-from-top-2 duration-200">
                                                            {COUNTRY_CODES.map((c, i) => (
                                                                <button
                                                                    key={i}
                                                                    type="button"
                                                                    className="w-full text-left px-4 py-3 hover:bg-slate-800 flex items-center space-x-3 transition-colors border-b border-slate-800 last:border-0"
                                                                    onClick={() => {
                                                                        setSelectedCountry(c);
                                                                        setShowCountryDropdown(false);
                                                                    }}
                                                                >
                                                                    <span className="text-xl">{c.flag}</span>
                                                                    <span className="text-slate-300 font-mono w-10">{c.code}</span>
                                                                    <span className="text-slate-500 text-xs font-bold truncate">{c.name}</span>
                                                                    {selectedCountry.country === c.country && <Check size={14} className="text-brand-500 ml-auto" />}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}

                                                    <input
                                                        type="tel"
                                                        placeholder="555 123 4567"
                                                        className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-4 pl-28 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all font-mono text-lg"
                                                        value={phoneNumber}
                                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <p className="text-[10px] text-slate-500 pl-1">We'll send a verification code to {selectedCountry.code} {phoneNumber || '...'}</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4 animate-in slide-in-from-right-4">
                                                <div className="flex justify-between items-center">
                                                    <label className="text-xs font-bold text-slate-400 uppercase">Enter OTP Code</label>
                                                    <button type="button" onClick={() => setPhoneStep('INPUT')} className="text-xs text-brand-400 flex items-center hover:underline">
                                                        Change Number
                                                    </button>
                                                </div>
                                                <div className="relative">
                                                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                                                    <input
                                                        type="text"
                                                        placeholder="000000"
                                                        className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-700 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all font-mono text-xl tracking-[0.5em] text-center"
                                                        value={otp}
                                                        onChange={(e) => setOtp(e.target.value)}
                                                        maxLength={6}
                                                        autoFocus
                                                        required
                                                    />
                                                </div>
                                                <p className="text-center text-xs text-slate-500">Sent to {selectedCountry.code} {phoneNumber}</p>
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-brand-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                                        >
                                            {loading ? <Loader2 className="animate-spin" /> : (
                                                <>
                                                    {phoneStep === 'INPUT' ? 'Get OTP Code' : 'Verify & Login'}
                                                    <ArrowRight size={18} />
                                                </>
                                            )}
                                        </button>
                                    </form>
                                )}

                                {/* Email Login Form */}
                                {method === 'EMAIL' && (
                                    <form onSubmit={handleEmailAuth} className="space-y-4">
                                        <div className="space-y-1.5">
                                            <div className="relative group">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={18} />
                                                <input
                                                    type="email"
                                                    placeholder="Email Address"
                                                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="relative group">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={18} />
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="Password"
                                                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-11 pr-11 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    required
                                                />
                                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                            <div className="flex justify-end">
                                                <button type="button" className="text-[10px] text-brand-400 hover:text-brand-300 transition-colors">Forgot Password?</button>
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-brand-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
                                        >
                                            {loading ? <Loader2 className="animate-spin" /> : 'Sign In'}
                                        </button>
                                    </form>
                                )}

                            </div>
                        )}

                        {/* === SIGNUP FLOW === */}
                        {activeTab === 'SIGNUP' && (
                            <form onSubmit={handleEmailAuth} className="space-y-4 animate-fade-in">
                                <div className="space-y-1.5 animate-in slide-in-from-right-2 duration-300">
                                    <div className="relative group">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={18} />
                                        <input
                                            type="text"
                                            placeholder="Full Name"
                                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5 animate-in slide-in-from-right-2 duration-300 delay-75">
                                    <div className="relative group">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={18} />
                                        <input
                                            type="email"
                                            placeholder="Email Address"
                                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5 animate-in slide-in-from-right-2 duration-300 delay-100">
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-brand-400 transition-colors" size={18} />
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Create Password"
                                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-11 pr-11 text-white placeholder-slate-600 focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50 transition-all"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            minLength={6}
                                        />
                                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-brand-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4"
                                >
                                    {loading ? <Loader2 className="animate-spin" /> : (
                                        <>
                                            Create Account <Check size={18} />
                                        </>
                                    )}
                                </button>
                            </form>
                        )}

                        {/* Divider */}
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
                            <div className="relative flex justify-center text-xs uppercase"><span className="bg-slate-900/50 backdrop-blur px-3 text-slate-500 font-bold tracking-wider">Or continue with</span></div>
                        </div>

                        {/* Google Login */}
                        <button
                            onClick={handleGoogleLogin}
                            className="w-full py-3.5 bg-white hover:bg-gray-100 text-slate-900 rounded-xl font-bold text-sm flex items-center justify-center space-x-3 transition-colors shadow-lg active:scale-[0.98]"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05" />
                                <path d="M12 4.66c1.61 0 3.1.56 4.28 1.69l3.21-3.21C17.5 1.48 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            <span>Sign {activeTab === 'LOGIN' ? 'in' : 'up'} with Google</span>
                        </button>

                        <div className="mt-8 text-center text-[10px] text-slate-500">
                            <p>By continuing, you agree to Aura Safe's <a href="#" className="underline hover:text-brand-400">Terms</a> & <a href="#" className="underline hover:text-brand-400">Privacy Policy</a>.</p>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};