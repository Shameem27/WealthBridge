import Logo from '../components/Logo';

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isAdminLogin, setIsAdminLogin] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        const res = await login(email, password);
        if (res.success) {
            navigate('/');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-background relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px]"></div>
            </div>

            <div className="bg-surface p-8 rounded-xl shadow-2xl w-96 text-white border border-slate-700 z-10">
                <div className="text-center mb-8 flex flex-col items-center">
                    <Logo className="h-10 w-10 text-primary" textClassName="text-3xl font-bold text-primary ml-3" />
                    <p className="text-text-secondary text-sm mt-2">
                        {isAdminLogin ? 'Admin Login Portal' : 'Welcome back! Please login to continue.'}
                    </p>
                </div>

                {message && <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm p-3 mb-6 rounded-lg">{message}</div>}
                {error && <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm p-3 mb-6 rounded-lg">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-1.5">Email Address</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                            placeholder="you@example.com"
                        />
                    </div>
                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                            placeholder="••••••••"
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full bg-primary hover:bg-blue-600 text-white py-3 rounded-lg font-semibold transition-all shadow-lg shadow-blue-500/25 active:scale-[0.98]"
                    >
                        Sign In
                    </button>
                </form>
                <div className="mt-6 text-center text-sm text-text-secondary space-y-3">
                    {!isAdminLogin && (
                        <div>
                            Don't have an account? <Link to="/register" className="text-primary hover:text-blue-400 font-medium transition-colors">Create account</Link>
                        </div>
                    )}
                    <button
                        onClick={() => {
                            setIsAdminLogin(!isAdminLogin);
                            setError('');
                            setEmail('');
                            setPassword('');
                        }}
                        className="text-primary hover:text-blue-400 font-medium transition-colors text-xs"
                    >
                        {isAdminLogin ? 'Back to User Login' : 'Admin Login'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
