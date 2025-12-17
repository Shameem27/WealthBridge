import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, Info, Plus, Pencil, Save, X, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Stocks = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [stocks, setStocks] = useState([]);
    const [filteredStocks, setFilteredStocks] = useState([]);
    const [search, setSearch] = useState('');
    const [selectedStock, setSelectedStock] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [watchlistIds, setWatchlistIds] = useState(new Set());

    // Admin Modal State
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [adminStockForm, setAdminStockForm] = useState({
        symbol: '', name: '', sector: '', current_price: '', change_percent: ''
    });
    const [isEditing, setIsEditing] = useState(false);

    const [portfolio, setPortfolio] = useState([]);
    const [actionType, setActionType] = useState('BUY'); // 'BUY' or 'SELL'
    const [orderType, setOrderType] = useState('MARKET'); // 'MARKET', 'LIMIT', 'STOP_LOSS'
    const [targetPrice, setTargetPrice] = useState('');
    const [tradeReason, setTradeReason] = useState('');
    const [tradeNote, setTradeNote] = useState('');
    const [message, setMessage] = useState('');
    const [walletBalance, setWalletBalance] = useState(0);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [stocksRes, portfolioRes, userRes] = await Promise.all([
                    api.get('/stocks'),
                    api.get('/portfolio'),
                    api.get('/auth/me')
                ]);
                setStocks(stocksRes.data);
                setFilteredStocks(stocksRes.data);
                setPortfolio(portfolioRes.data);
                setWalletBalance(userRes.data.wallet_balance);
            } catch (error) {
                console.error('Failed to fetch data', error);
            }
        };

        const fetchWatchlist = async () => {
            try {
                const res = await api.get('/watchlist');
                const ids = new Set(res.data.map(item => item.stock_id));
                setWatchlistIds(ids);
            } catch (error) {
                console.error('Failed to fetch watchlist', error);
            }
        };

        fetchData();
        if (!isAdmin) {
            fetchWatchlist();
        }
    }, [isAdmin]);

    useEffect(() => {
        const results = stocks.filter(stock =>
            stock.symbol.toLowerCase().includes(search.toLowerCase()) ||
            stock.name.toLowerCase().includes(search.toLowerCase())
        );
        setFilteredStocks(results);
    }, [search, stocks]);

    const handleActionClick = (stock, type) => {
        setSelectedStock(stock);
        setActionType(type);
        setQuantity(1);
        setOrderType('MARKET');
        setTargetPrice('');
        setTradeReason('');
        setTradeNote('');
        setMessage('');
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        if (!tradeReason) {
            setMessage('Please select a reason for this trade');
            return;
        }

        try {
            // Validate Logic
            const priceToUse = orderType === 'MARKET' ? selectedStock.current_price : parseFloat(targetPrice);

            if (actionType === 'BUY') {
                const totalCost = priceToUse * quantity;
                // Simple client validation, real check on backend
                if (orderType === 'MARKET' && totalCost > walletBalance) {
                    setMessage('Insufficient funds');
                    return;
                }
            }

            // Using new consolidated orders endpoint
            await api.post('/orders', {
                stock_id: selectedStock.stock_id,
                quantity: parseInt(quantity),
                price: selectedStock.current_price, // Current market price reference
                type: actionType,
                order_type: orderType,
                target_price: orderType !== 'MARKET' ? parseFloat(targetPrice) : null,
                trade_reason: tradeReason,
                trade_note: tradeNote
            });

            setMessage(`${orderType === 'MARKET' ? 'Order executed' : 'Order placed'} successfully!`);

            // Refresh portfolio data to update ownership status
            const portfolioRes = await api.get('/portfolio');
            setPortfolio(portfolioRes.data);

            // Refresh balance
            const userRes = await api.get('/auth/me');
            setWalletBalance(userRes.data.wallet_balance);

            setTimeout(() => {
                setShowModal(false);
                setMessage('');
            }, 1000);
        } catch (error) {
            setMessage(error.response?.data?.message || `Failed to place order.`);
        }
    };

    // Admin Functions
    const handleAddStock = () => {
        setAdminStockForm({ symbol: '', name: '', sector: '', current_price: '', change_percent: '' });
        setIsEditing(false);
        setShowAdminModal(true);
        setMessage('');
    };

    const handleEditStock = (stock) => {
        setAdminStockForm({
            stock_id: stock.stock_id,
            symbol: stock.symbol,
            name: stock.name,
            sector: stock.sector,
            current_price: stock.current_price,
            change_percent: stock.change_percent
        });
        setIsEditing(true);
        setShowAdminModal(true);
        setMessage('');
    };

    const handleAdminSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        try {
            if (isEditing) {
                await api.put(`/stocks/${adminStockForm.stock_id}`, adminStockForm);
                setMessage('Stock updated successfully');
            } else {
                await api.post('/stocks', adminStockForm);
                setMessage('Stock added successfully');
            }

            // Refresh stocks
            const res = await api.get('/stocks');
            setStocks(res.data);

            setTimeout(() => {
                setShowAdminModal(false);
                setMessage('');
            }, 1000);
        } catch (error) {
            setMessage(error.response?.data?.message || 'Operation failed');
        }
    };

    const getEstimatedTotal = () => {
        const price = orderType === 'MARKET' ? selectedStock.current_price : (parseFloat(targetPrice) || 0);
        return (price * quantity).toFixed(2);
    };

    const toggleWatchlist = async (stock) => {
        try {
            if (watchlistIds.has(stock.stock_id)) {
                await api.delete(`/watchlist/${stock.stock_id}`);
                setWatchlistIds(prev => {
                    const next = new Set(prev);
                    next.delete(stock.stock_id);
                    return next;
                });
            } else {
                await api.post('/watchlist', { stock_id: stock.stock_id });
                setWatchlistIds(prev => new Set(prev).add(stock.stock_id));
            }
        } catch (error) {
            console.error('Failed to toggle watchlist', error);
        }
    };

    return (
        <div className="animate-fade-in space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h1 className="text-3xl font-bold text-text-primary">Stocks Market</h1>
                <div className="flex gap-4 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-2.5 text-text-muted" size={20} />
                        <input
                            type="text"
                            placeholder="Search stocks..."
                            className="pl-10 pr-4 py-2 bg-surface rounded-lg border border-slate-700 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary w-full text-white transition-all placeholder-slate-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    {isAdmin && (
                        <button
                            onClick={handleAddStock}
                            className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg font-medium transition-colors"
                        >
                            <Plus size={20} /> Add Stock
                        </button>
                    )}
                </div>
            </div>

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
                                {!isAdmin && <th className="px-6 py-4 font-semibold">Watch</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50 text-text-secondary">
                            {filteredStocks.map((stock) => (
                                <tr key={stock.stock_id} className="hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4 font-semibold text-text-primary">{stock.symbol}</td>
                                    <td className="px-6 py-4">{stock.name}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-2.5 py-1 bg-slate-700/50 rounded-full text-xs text-text-secondary border border-slate-600">
                                            {stock.sector}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-mono text-text-primary">${stock.current_price}</td>
                                    <td className={`px-6 py-4 font-medium ${stock.change_percent >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                        {stock.change_percent > 0 ? '+' : ''}{stock.change_percent}%
                                    </td>
                                    <td className="px-6 py-4">
                                        {isAdmin ? (
                                            <button
                                                onClick={() => handleEditStock(stock)}
                                                className="bg-slate-700 hover:bg-slate-600 text-text-primary px-4 py-1.5 rounded-lg text-sm font-medium transition-colors border border-slate-600 flex items-center gap-2"
                                            >
                                                <Pencil size={14} /> Edit
                                            </button>
                                        ) : (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleActionClick(stock, 'BUY')}
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-500/20"
                                                >
                                                    Buy
                                                </button>
                                                {portfolio.some(p => p.stock_id === stock.stock_id) && (
                                                    <button
                                                        onClick={() => handleActionClick(stock, 'SELL')}
                                                        className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 px-4 py-1.5 rounded-lg text-sm font-medium transition-all border border-red-500/20"
                                                    >
                                                        Sell
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                    {!isAdmin && (
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => toggleWatchlist(stock)}
                                                className={`p-2 rounded-full transition-colors ${watchlistIds.has(stock.stock_id) ? 'text-yellow-400 hover:text-yellow-300' : 'text-slate-500 hover:text-yellow-400'}`}
                                            >
                                                <Star size={20} fill={watchlistIds.has(stock.stock_id) ? "currentColor" : "none"} />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Admin Stock Modal */}
            {showAdminModal && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface rounded-xl p-6 w-[500px] max-w-full border border-slate-700 shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-text-primary">{isEditing ? 'Edit Stock' : 'Add New Stock'}</h2>
                            <button onClick={() => setShowAdminModal(false)} className="text-text-secondary hover:text-white">
                                <X size={24} />
                            </button>
                        </div>

                        {message && (
                            <div className={`p-3 mb-4 rounded-lg text-sm ${message.includes('success') ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleAdminSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1">Symbol</label>
                                    <input
                                        type="text"
                                        value={adminStockForm.symbol}
                                        onChange={(e) => setAdminStockForm({ ...adminStockForm, symbol: e.target.value })}
                                        className="w-full p-2.5 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1">Sector</label>
                                    <input
                                        type="text"
                                        value={adminStockForm.sector}
                                        onChange={(e) => setAdminStockForm({ ...adminStockForm, sector: e.target.value })}
                                        className="w-full p-2.5 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-1">Company Name</label>
                                <input
                                    type="text"
                                    value={adminStockForm.name}
                                    onChange={(e) => setAdminStockForm({ ...adminStockForm, name: e.target.value })}
                                    className="w-full p-2.5 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1">Price ($)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={adminStockForm.current_price}
                                        onChange={(e) => setAdminStockForm({ ...adminStockForm, current_price: e.target.value })}
                                        className="w-full p-2.5 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1">Change (%)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={adminStockForm.change_percent}
                                        onChange={(e) => setAdminStockForm({ ...adminStockForm, change_percent: e.target.value })}
                                        className="w-full p-2.5 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-medium transition-colors mt-6"
                            >
                                <Save size={18} /> {isEditing ? 'Update Stock' : 'Create Stock'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Buy/Sell Modal */}
            {showModal && selectedStock && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface rounded-xl p-6 w-96 max-w-full border border-slate-700 shadow-2xl transform transition-all scale-100">
                        <h2 className="text-xl font-bold mb-4 text-text-primary">{actionType === 'BUY' ? 'Buy' : 'Sell'} {selectedStock.symbol}</h2>
                        {actionType === 'SELL' && (
                            <div className="mb-2 text-xs text-text-secondary">
                                You own: <span className="font-bold text-white">{portfolio.find(p => p.stock_id === selectedStock.stock_id)?.quantity || 0}</span>
                            </div>
                        )}

                        {/* Order Type Selector */}
                        <div className="flex bg-slate-800/50 p-1 rounded-lg mb-4">
                            {['MARKET', 'LIMIT', 'STOP_LOSS'].map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setOrderType(type)}
                                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${orderType === type
                                        ? 'bg-slate-600 text-white shadow-sm'
                                        : 'text-text-secondary hover:text-white hover:bg-slate-700/50'
                                        }`}
                                >
                                    {type.replace('_', ' ')}
                                </button>
                            ))}
                        </div>

                        <div className="mb-6 p-4 bg-slate-800/50 rounded-lg text-sm border border-slate-700">
                            <div className="flex justify-between mb-2">
                                <span className="text-text-secondary">Current Price</span>
                                <span className="text-text-primary font-mono">${selectedStock.current_price}</span>
                            </div>
                            {actionType === 'BUY' && (
                                <div className="flex justify-between mb-2">
                                    <span className="text-text-secondary">Available Funds</span>
                                    <span className="text-text-primary font-mono">${parseFloat(walletBalance).toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-slate-700 pt-2 mt-2">
                                <span className="text-text-secondary">Est. Total</span>
                                <span className={`font-bold font-mono text-lg ${actionType === 'BUY' && parseFloat(getEstimatedTotal()) > walletBalance ? 'text-red-500' : 'text-primary'}`}>
                                    ${getEstimatedTotal()}
                                </span>
                            </div>
                        </div>

                        {message && (
                            <div className={`p-3 mb-4 rounded-lg text-sm ${message.includes('success')
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4 mb-6">
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1.5">Quantity</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={quantity}
                                        onChange={(e) => setQuantity(e.target.value)}
                                        className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1.5">Reason for Trade</label>
                                    <select
                                        value={tradeReason}
                                        onChange={(e) => setTradeReason(e.target.value)}
                                        className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                                        required
                                    >
                                        <option value="" disabled>Select a reason...</option>
                                        <option value="Long-term growth">Long-term growth</option>
                                        <option value="News-based">News-based</option>
                                        <option value="Technical breakout">Technical breakout</option>
                                        <option value="Emotional decision">Emotional decision</option>
                                        <option value="Random / impulse">Random / impulse</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-1.5">Note (Optional)</label>
                                    <textarea
                                        value={tradeNote}
                                        onChange={(e) => setTradeNote(e.target.value)}
                                        className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                                        placeholder="Add a note..."
                                        rows="2"
                                    />
                                </div>

                                {orderType !== 'MARKET' && (
                                    <div className="animate-fade-in">
                                        <label className="block text-sm font-medium text-text-secondary mb-1.5">Target Price</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={targetPrice}
                                            onChange={(e) => setTargetPrice(e.target.value)}
                                            className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                                            placeholder="Enter target price"
                                            required
                                        />
                                        <p className="text-xs text-text-muted mt-1 flex items-center gap-1">
                                            <Info size={12} />
                                            {orderType === 'LIMIT'
                                                ? `Trade executes when price is ${actionType === 'BUY' ? '≤' : '≥'} Target`
                                                : `Trade executes when price is ${actionType === 'BUY' ? '≥' : '≤'} Target`
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-text-primary transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={`flex-1 py-2.5 rounded-lg text-white shadow-lg transition-colors font-medium ${actionType === 'BUY'
                                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'
                                        : 'bg-red-600 hover:bg-red-700 shadow-red-500/25'
                                        }`}
                                >
                                    {orderType === 'MARKET'
                                        ? `Confirm ${actionType === 'BUY' ? 'Buy' : 'Sell'}`
                                        : 'Place Order'
                                    }
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Stocks;
