import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const Portfolio = () => {
    const [portfolio, setPortfolio] = useState([]);
    const [selectedStock, setSelectedStock] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchPortfolio();
    }, []);

    const fetchPortfolio = async () => {
        try {
            const res = await api.get('/portfolio');
            setPortfolio(res.data);
        } catch (error) {
            console.error('Failed to fetch portfolio', error);
        }
    };

    const handleSellClick = (item) => {
        setSelectedStock(item);
        setQuantity(1);
        setMessage('');
        setShowModal(true);
    };

    const handleSellSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/transactions/sell', {
                stock_id: selectedStock.stock_id,
                quantity: parseInt(quantity),
                price: selectedStock.current_price
            });
            setMessage('Stock sold successfully!');
            setTimeout(() => {
                setShowModal(false);
                setMessage('');
                fetchPortfolio(); // Refresh data
            }, 1000);
        } catch (error) {
            setMessage(error.response?.data?.message || 'Failed to sell stock.');
        }
    };

    const totalValue = portfolio.reduce((acc, item) => acc + (item.quantity * item.current_price), 0);
    const totalInvested = portfolio.reduce((acc, item) => acc + (item.quantity * item.average_price), 0);
    const totalReturns = totalValue - totalInvested;

    // Chart Data
    const chartData = {
        labels: portfolio.map(item => item.symbol),
        datasets: [
            {
                data: portfolio.map(item => item.quantity * item.current_price),
                backgroundColor: [
                    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'
                ],
                borderWidth: 0,
            },
        ],
    };

    return (
        <div className="animate-fade-in space-y-8">
            <h1 className="text-3xl font-bold text-text-primary">My Portfolio</h1>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Total Value', value: totalValue, type: 'currency' },
                    { label: 'Invested Amount', value: totalInvested, type: 'currency' },
                    { label: 'Total Returns', value: totalReturns, type: 'returns' },
                ].map((stat, idx) => (
                    <div key={idx} className="bg-surface p-6 rounded-xl shadow-lg border border-slate-700/50">
                        <p className="text-text-secondary text-sm font-medium">{stat.label}</p>
                        <p className={`text-2xl font-bold mt-2 ${stat.type === 'returns'
                                ? (stat.value >= 0 ? 'text-emerald-500' : 'text-red-500')
                                : 'text-text-primary'
                            }`}>
                            ${Math.abs(stat.value).toFixed(2)}
                            {stat.type === 'returns' && ` (${((stat.value / totalInvested || 0) * 100).toFixed(2)}%)`}
                        </p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Holdings Table */}
                <div className="lg:col-span-2 bg-surface rounded-xl shadow-lg border border-slate-700/50 overflow-hidden">
                    <div className="p-6 border-b border-slate-700 flex justify-between items-center">
                        <h2 className="text-lg font-bold text-text-primary">Holdings</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-800/50 text-text-secondary text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Symbol</th>
                                    <th className="px-6 py-4 font-semibold">Qty</th>
                                    <th className="px-6 py-4 font-semibold">Avg Price</th>
                                    <th className="px-6 py-4 font-semibold">Current</th>
                                    <th className="px-6 py-4 font-semibold">P/L</th>
                                    <th className="px-6 py-4 font-semibold">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50 text-text-secondary">
                                {portfolio.map((item) => {
                                    const currentValue = item.quantity * item.current_price;
                                    const invested = item.quantity * item.average_price;
                                    const pl = currentValue - invested;
                                    const plPercent = (pl / invested) * 100;

                                    return (
                                        <tr key={item.stock_id} className="hover:bg-slate-700/30 transition-colors">
                                            <td className="px-6 py-4 font-semibold text-text-primary">{item.symbol}</td>
                                            <td className="px-6 py-4">{item.quantity}</td>
                                            <td className="px-6 py-4 font-mono">${parseFloat(item.average_price).toFixed(2)}</td>
                                            <td className="px-6 py-4 font-mono">${parseFloat(item.current_price).toFixed(2)}</td>
                                            <td className={`px-6 py-4 font-medium ${pl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {pl.toFixed(2)} ({plPercent.toFixed(2)}%)
                                            </td>
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={() => handleSellClick(item)}
                                                    className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 px-4 py-1.5 rounded-lg text-sm font-medium transition-all border border-red-500/20"
                                                >
                                                    Sell
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {portfolio.length === 0 && <p className="text-center p-8 text-text-muted">No holdings found.</p>}
                </div>

                {/* Allocation Chart */}
                <div className="bg-surface p-6 rounded-xl shadow-lg border border-slate-700/50 flex flex-col items-center justify-center">
                    <h2 className="text-lg font-bold text-text-primary mb-6 self-start">Asset Allocation</h2>
                    <div className="h-64 w-full flex justify-center">
                        {portfolio.length > 0 ? (
                            <Pie
                                data={chartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 20 } } },
                                }}
                            />
                        ) : (
                            <p className="text-text-muted">No data to display</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Sell Modal */}
            {showModal && selectedStock && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface rounded-xl p-6 w-96 max-w-full border border-slate-700 shadow-2xl">
                        <h2 className="text-xl font-bold mb-4 text-text-primary">Sell {selectedStock.symbol}</h2>
                        <div className="mb-6 p-4 bg-slate-800/50 rounded-lg text-sm border border-slate-700">
                            <div className="flex justify-between mb-2">
                                <span className="text-text-secondary">Current Price</span>
                                <span className="text-text-primary font-mono">${selectedStock.current_price}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-text-secondary">Available Qty</span>
                                <span className="text-text-primary font-bold">{selectedStock.quantity}</span>
                            </div>
                        </div>

                        {message && (
                            <div className={`p-3 mb-4 rounded-lg text-sm ${message.includes('success')
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                                {message}
                            </div>
                        )}

                        <form onSubmit={handleSellSubmit}>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-text-secondary mb-2">Quantity to Sell</label>
                                <input
                                    type="number"
                                    min="1"
                                    max={selectedStock.quantity}
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-mono"
                                    required
                                />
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
                                    className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/25 transition-colors font-medium"
                                >
                                    Confirm Sell
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Portfolio;
