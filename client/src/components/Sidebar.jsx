import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, PieChart, History, LogOut, X, User, BarChart2, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const Sidebar = ({ isOpen, onClose }) => {
    const { logout } = useAuth();
    const location = useLocation();

    const menuItems = [
        { path: '/', name: 'Dashboard', icon: LayoutDashboard },
        { path: '/stocks', name: 'Stocks', icon: TrendingUp },
        { path: '/watchlist', name: 'Watchlist', icon: BarChart2 },
        { path: '/portfolio', name: 'Portfolio', icon: PieChart },
        { path: '/transactions', name: 'Transactions', icon: History },
        { path: '/journal', name: 'Journal', icon: BookOpen },
        { path: '/profile', name: 'Profile', icon: User },
    ];

    const sidebarClasses = `
        fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-slate-700 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:static md:block
    `;

    return (
        <>
            {/* Mobile Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden"
                    onClick={onClose}
                />
            )}

            <div className={sidebarClasses}>
                <div className="p-6 flex items-center justify-between">
                    <Logo className="h-8 w-8 text-primary" textClassName="text-xl font-bold text-primary ml-2" />
                    <button onClick={onClose} className="md:hidden text-gray-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>

                <nav className="flex-1 px-4 space-y-2 mt-4">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => onClose && onClose()}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden ${isActive
                                    ? 'bg-gradient-to-r from-primary/20 to-primary/5 text-primary shadow-lg shadow-primary/10 border-l-4 border-primary'
                                    : 'text-text-secondary hover:bg-slate-800/80 hover:text-white'
                                    }`}
                            >
                                <Icon size={20} className={`relative z-10 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-primary' : 'group-hover:text-white'}`} />
                                <span className="font-medium relative z-10">{item.name}</span>
                                {isActive && <div className="absolute inset-0 bg-primary/5 animate-pulse" />}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-slate-700">
                    <button
                        onClick={logout}
                        className="flex items-center gap-3 px-4 py-3 w-full text-text-muted hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-colors"
                    >
                        <LogOut size={20} />
                        <span className="font-medium">Logout</span>
                    </button>
                </div>
            </div>
        </>
    );
};

export default Sidebar;
