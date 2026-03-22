import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    BookOpen,
    Mail,
    Lock,
    ArrowRight,
    ShieldCheck,
    CheckCircle,
    User,
    Sparkles,
    Smartphone,
    Eye,
    EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const navigate = useNavigate();
    const { user, login, loading, error, isAuthenticated } = useAuth();
    const [loginType, setLoginType] = useState('student'); // 'student', 'admin', or 'faculty'
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState('');

    useEffect(() => {
        if (isAuthenticated) {
            const role = user?.role || 'student';
            if (role === 'admin') navigate('/admin');
            else if (role === 'faculty') navigate('/faculty');
            else navigate('/');
        }
    }, [isAuthenticated, user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLocalError('');
        try {
            // Note: Currently backend login doesn't strictly separate endpoints, 
            // but we could enforce role checks here if needed. 
            // For now, we just log them in and redirect based on their actual role.
            const loggedInUser = await login(formData.email, formData.password, loginType);

            // Optional: Check if logged in user loginType matches expected
            // if (loginType === 'admin' && loggedInUser.role !== 'admin') {
            //     throw new Error("Not authorized as Admin");
            // } 

            handleRedirect(loggedInUser);
        } catch (err) {
            setLocalError(err.message || "Authentication failed");
        }
    };

    const handleRedirect = (loggedInUser) => {
        const role = loggedInUser?.role || 'student';
        if (role === 'admin') navigate('/admin');
        else if (role === 'faculty') navigate('/faculty');
        else navigate('/');
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="min-h-screen flex relative overflow-hidden" style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)" }}>
            <style>{`
                input:-webkit-autofill,
                input:-webkit-autofill:hover, 
                input:-webkit-autofill:focus, 
                input:-webkit-autofill:active {
                    -webkit-box-shadow: 0 0 0 30px #eff6ff inset !important;
                    -webkit-text-fill-color: #1e3a8a !important;
                    transition: background-color 5000s ease-in-out 0s;
                }
            `}</style>
            {/* Animated Background Blobs */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-indigo-500/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob"></div>
                <div className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] bg-purple-500/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob animation-delay-2000"></div>
            </div>

            {/* Grid overlay */}
            <div className="absolute inset-0 pointer-events-none z-0" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />

            {/* Left Side - Branding */}
            <div className="hidden lg:flex w-5/12 relative bg-black/20 backdrop-blur-md flex-col justify-between p-12 overflow-hidden z-10 border-r border-white/5">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-transparent"></div>

                {/* Floating Elements */}
                <div className="absolute top-1/4 right-[-50px] w-64 h-64 bg-white/5 rounded-full backdrop-blur-3xl animate-blob"></div>
                <div className="absolute bottom-1/4 left-[-50px] w-48 h-48 bg-indigo-500/10 rounded-full backdrop-blur-3xl animate-blob animation-delay-4000"></div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20 truncate shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                            <BookOpen className="w-5 h-5 text-indigo-300" />
                        </div>
                        <span className="text-white font-bold text-xl tracking-wide line-clamp-1">Student - Faculty Portal</span>
                    </div>

                    <h1 className="text-5xl font-extrabold text-white leading-[1.15] mb-6">
                        Unlock Your <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-purple-300">
                            Full Potential.
                        </span>
                    </h1>
                    <p className="text-indigo-200/80 text-lg max-w-sm leading-relaxed">
                        Manage your academic journey and professional career with ease. Apply, track, and succeed.
                    </p>

                    <div className="mt-32 flex gap-6">
                        <div className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl backdrop-blur-md border border-white/10 w-24 shadow-inner">
                            <ShieldCheck className="w-6 h-6 text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]" />
                            <span className="text-xs font-semibold text-white/80">Secure</span>
                        </div>
                        <div className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl backdrop-blur-md border border-white/10 w-24 shadow-inner">
                            <Sparkles className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_rgba(192,132,252,0.5)]" />
                            <span className="text-xs font-semibold text-white/80">Fast</span>
                        </div>
                        <div className="flex flex-col items-center gap-2 p-4 bg-white/5 rounded-2xl backdrop-blur-md border border-white/10 w-24 shadow-inner">
                            <Smartphone className="w-6 h-6 text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]" />
                            <span className="text-xs font-semibold text-white/80">Mobile</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="w-full lg:w-7/12 flex flex-col justify-center items-center p-8 lg:p-16 relative z-10">
                <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-2xl shadow-black/20">
                    <div className="lg:hidden flex justify-center mb-8">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.3)] border border-indigo-100">
                            <BookOpen className="w-6 h-6 text-white" />
                        </div>
                    </div>

                    <div className="mb-8 text-center">
                        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Welcome Back!</h2>
                        <p className="text-gray-500 mt-2 font-medium">Select your role to securely login.</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-1.5 bg-gray-50 rounded-2xl mb-8 border border-gray-100">
                        <button
                            onClick={() => { setLoginType('student'); setLocalError(''); }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl text-[12px] font-bold transition-all duration-300 ${loginType === 'student'
                                ? 'bg-white text-indigo-700 border border-indigo-100 shadow-sm'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-white border border-transparent'
                                }`}
                        >
                            <User className={`w-4 h-4 ${loginType === 'student' ? 'text-indigo-600' : 'text-gray-400'}`} />
                            Student
                        </button>
                        <button
                            onClick={() => { setLoginType('faculty'); setLocalError(''); }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl text-[12px] font-bold transition-all duration-300 ${loginType === 'faculty'
                                ? 'bg-white text-purple-700 border border-purple-100 shadow-sm'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-white border border-transparent'
                                }`}
                        >
                            <CheckCircle className={`w-4 h-4 ${loginType === 'faculty' ? 'text-purple-600' : 'text-gray-400'}`} />
                            Faculty
                        </button>
                        <button
                            onClick={() => { setLoginType('admin'); setLocalError(''); }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl text-[12px] font-bold transition-all duration-300 ${loginType === 'admin'
                                ? 'bg-white text-blue-700 border border-blue-100 shadow-sm'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-white border border-transparent'
                                }`}
                        >
                            <ShieldCheck className={`w-4 h-4 ${loginType === 'admin' ? 'text-blue-600' : 'text-gray-400'}`} />
                            Admin
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-gray-700 ml-1">
                                {loginType === 'student' ? 'Student Email' : loginType === 'faculty' ? 'Faculty Email' : 'Admin Email'}
                            </label>
                            <div className="group relative transition-all duration-300">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-indigo-500 group-focus-within:text-indigo-700 transition-colors" />
                                </div>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    className="block w-full pl-11 pr-4 py-3.5 bg-blue-50/90 border border-blue-200 rounded-xl text-blue-900 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 placeholder-blue-400 font-bold shadow-inner"
                                    placeholder="your.email@example.com"
                                />
                            </div>
                        </div>

                        <div className="space-y-2 animate-fade-in-up">
                            <div className="flex justify-between items-center ml-1">
                                <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Password</label>
                                <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors">
                                    Forgot Password?
                                </Link>
                            </div>
                            <div className="group relative transition-all duration-300">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-indigo-500 group-focus-within:text-indigo-700 transition-colors" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    className="block w-full pl-11 pr-12 py-3.5 bg-blue-50/90 border border-blue-200 rounded-xl text-blue-900 focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 placeholder-blue-400 font-bold shadow-inner"
                                    placeholder="••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-indigo-600 transition-colors focus:outline-none"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {(error || localError) && (
                            <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3 animate-shake">
                                <ShieldCheck className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-red-700 font-medium leading-tight">{localError || error}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full relative group overflow-hidden bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white py-4 px-4 rounded-xl font-bold tracking-wider uppercase text-sm shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none border border-indigo-400/30 mt-4"
                        >
                            <span className="relative z-10 flex items-center justify-center gap-2">
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        Sign In Now
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </span>
                            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-in-out pointer-events-none"></div>
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-sm text-gray-600">
                            Don't have an account?{' '}
                            <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500 transition-colors">
                                Sign up
                            </Link>
                        </p>
                    </div>

                    <div className="absolute bottom-8 left-0 right-0 text-center w-full pointer-events-none opacity-40 hidden lg:block">
                        <p className="text-indigo-200 text-xs font-medium">© 2026 Student-Faculty Portal</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
