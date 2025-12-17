import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Watchlist = () => {
    const { user } = useAuth();
    const [watchlist, setWatchlist] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchWatchlist();
    }, []);

    const fetchWatchlist = async () => {
        try {
            const res = await api.get('/watchlist');
            setWatchlist(res.data);
            setLoading(false);
        } catch (error) {
            console.error('Failed to fetch watchlist', error);
            setError('Failed to load watchlist');
            setLoading(false);
        }
    };

    const handleRemove = async (stockId) => {
        try {
            await api.delete(`/watchlist/${stockId}`);
            setWatchlist(watchlist.filter(item => item.stock_id !== stockId));
        } catch (error) {
            console.error('Failed to remove from watchlist', error);
            setError('Failed to remove stock');
        }
    };

    if (loading) {
        return <div className="text-white text-center mt-10">Loading watchlist...</div>;
    }

    return (
        <div className="animate-fade-in space-y-6">
            <h1 className="text-3xl font-bold text-text-primary">My Watchlist</h1>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg">
                    {error}
                </div>
            )}

            {watchlist.length === 0 ? (
                <div className="text-center text-text-secondary py-10 bg-surface rounded-xl border border-slate-700/50">
                    <p>Your watchlist is empty.</p>
                    <p className="text-sm mt-2">Go to Stocks page to add stocks to your watchlist.</p>
                </div>
            ) : (
                <div className="bg-surface rounded-xl shadow-lg border border-slate-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-800/50 text-text-secondary text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Symbol</th>
                                    <th className="px-6 py-4 font-semibold">Name</th>
                                    <th className="px-6 py-4 font-semibold">Sector</th>
                                    <th className="px-6 py-4 font-semibold">Price</th>
                                    <th className="px-6 py-4 font-semibold">Change %</th>
                                    <th className="px-6 py-4 font-semibold">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50 text-text-secondary">
                                {watchlist.map((stock) => (
                                    <tr key={stock.watchlist_id} className="hover:bg-slate-700/30 transition-colors">
                                        <td className="px-6 py-4 font-semibold text-text-primary">{stock.symbol}</td>
                                        <td className="px-6 py-4">{stock.name}</td>
                                        <td className="px-6 py-4">
                                            <span className="px-2.5 py-1 bg-slate-700/50 rounded-full text-xs text-text-secondary border border-slate-600">
                                                {stock.sector}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-mono text-text-primary">${stock.current_price}</td>
                                        <td className={`px-6 py-4 font-medium flex items-center gap-1 ${stock.change_percent >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                            {stock.change_percent >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                            {stock.change_percent > 0 ? '+' : ''}{stock.change_percent}%
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => handleRemove(stock.stock_id)}
                                                className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border border-red-500/20 flex items-center gap-2"
                                            >
                                                <Trash2 size={16} /> Remove
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Watchlist;
