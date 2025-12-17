import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Line, Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
);

const Dashboard = () => {
    const [portfolio, setPortfolio] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
    const [showAddFunds, setShowAddFunds] = useState(false);
    const [showWithdrawFunds, setShowWithdrawFunds] = useState(false);
    const [fundAmount, setFundAmount] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [qrStep, setQrStep] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [pfRes, txRes, userRes] = await Promise.all([
                    api.get('/portfolio'),
                    api.get('/transactions'),
                    api.get('/auth/me')
                ]);
                setPortfolio(pfRes.data);
                setTransactions(txRes.data.slice(0, 5)); // Recent 5
                setUser(userRes.data);
            } catch (error) {
                console.error('Data fetch error', error);
            }
        };
        fetchData();
    }, []);

    const totalValue = portfolio.reduce((acc, item) => acc + (item.quantity * item.current_price), 0);
    const topAsset = portfolio.sort((a, b) => (b.quantity * b.current_price) - (a.quantity * a.current_price))[0];

    // Chart Data
    const allocationData = {
        labels: portfolio.map(item => item.symbol),
        datasets: [{
            data: portfolio.map(item => item.quantity * item.current_price),
            backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
            borderWidth: 0,
        }]
    };

    // Mock Performance Data
    const performanceData = {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
            label: 'Portfolio Value',
            data: [10000, 12000, 11500, 14000, 13500, totalValue || 15000],
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: '#3b82f6'
        }]
    };

    // Chart Options
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: { color: '#94a3b8' } // text-secondary
            }
        },
        scales: {
            x: {
                grid: { color: '#334155' }, // slate-700
                ticks: { color: '#94a3b8' }
            },
            y: {
                grid: { color: '#334155' },
                ticks: { color: '#94a3b8' }
            }
        }
    };

    const handleDownloadReport = async () => {
        try {
            const response = await api.get('/transactions/report', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'report.csv');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Failed to download report', error);
        }
    };

    const handleAddFunds = async () => {
        try {
            const res = await api.post('/transactions/add-funds', { amount: fundAmount });
            setMessage('Funds added successfully!');
            setTimeout(() => {
                setShowAddFunds(false);
                setQrStep(false);
                setFundAmount('');
                setMessage('');
                // Update balance directly
                setUser(prev => ({ ...prev, wallet_balance: res.data.wallet_balance }));
                // Refresh transactions
                const fetchTransactions = async () => {
                    const txRes = await api.get('/transactions');
                    setTransactions(txRes.data.slice(0, 5));
                }
                fetchTransactions();
            }, 1000);
        } catch (error) {
            setMessage('Failed to add funds');
        }
    };

    const handleWithdrawFunds = async () => {
        try {
            // Basic validation
            if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
                setMessage('Please enter a valid amount');
                return;
            }
            if (parseFloat(withdrawAmount) > user.wallet_balance) {
                setMessage('Insufficient funds');
                return;
            }

            const res = await api.post('/transactions/withdraw-funds', { amount: withdrawAmount });
            setMessage('Funds withdrawn successfully!');
            setTimeout(() => {
                setShowWithdrawFunds(false);
                setWithdrawAmount('');
                setMessage('');
                // Update balance directly
                setUser(prev => ({ ...prev, wallet_balance: res.data.wallet_balance }));
                // Refresh transactions
                const fetchTransactions = async () => {
                    const txRes = await api.get('/transactions');
                    setTransactions(txRes.data.slice(0, 5));
                }
                fetchTransactions();
            }, 1000);
        } catch (error) {
            setMessage(error.response?.data?.message || 'Failed to withdraw funds');
        }
    };

    return (
        <div className="space-y-8 animate-fade-in relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-text-primary">Welcome back, {user?.email?.split('@')[0]}!</h1>
                    <p className="text-text-secondary mt-1">Here's your portfolio performance overview.</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleDownloadReport} className="bg-surface hover:bg-slate-700 text-text-secondary hover:text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700">
                        Download Report
                    </button>
                    <button onClick={() => setShowWithdrawFunds(true)} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-red-500/20">
                        Withdraw Funds
                    </button>
                    <button onClick={() => setShowAddFunds(true)} className="bg-primary hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/20">
                        Add Funds
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Balance', value: `$${totalValue.toFixed(2)}`, color: 'from-blue-500/20 to-blue-600/5', border: 'border-blue-500/20' },
                    { label: 'Available Funds', value: `$${parseFloat(user?.wallet_balance || 0).toFixed(2)}`, color: 'from-emerald-500/20 to-emerald-600/5', border: 'border-emerald-500/20' },
                    { label: 'Total Holdings', value: portfolio.length, color: 'from-purple-500/20 to-purple-600/5', border: 'border-purple-500/20' },
                    { label: 'Recent Trades', value: transactions.length, color: 'from-amber-500/20 to-amber-600/5', border: 'border-amber-500/20' },
                ].map((stat, idx) => (
                    <div key={idx} className={`relative p-6 rounded-2xl border ${stat.border} bg-gradient-to-br ${stat.color} backdrop-blur-sm shadow-xl hover:scale-105 transition-transform duration-300`}>
                        <p className="text-text-secondary text-sm font-medium">{stat.label}</p>
                        <p className="text-3xl font-bold text-white mt-2 tracking-tight">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-surface p-6 rounded-xl shadow-lg border border-slate-700/50">
                    <h2 className="text-lg font-bold text-text-primary mb-6">Portfolio Growth</h2>
                    <div className="h-80">
                        <Line data={performanceData} options={chartOptions} />
                    </div>
                </div>

                <div className="bg-surface p-6 rounded-xl shadow-lg border border-slate-700/50">
                    <h2 className="text-lg font-bold text-text-primary mb-6">Asset Allocation</h2>
                    <div className="h-64 flex justify-center relative">
                        <Doughnut
                            data={allocationData}
                            options={{
                                ...chartOptions,
                                plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 20 } } },
                                cutout: '70%'
                            }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="text-2xl font-bold text-text-primary">{portfolio.length} Assets</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-surface rounded-xl shadow-lg border border-slate-700/50 overflow-hidden">
                <div className="p-6 border-b border-slate-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-text-primary">Recent Activity</h2>
                    <button className="text-primary text-sm hover:underline">View All</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/50 text-text-secondary text-xs uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Type</th>
                                <th className="px-6 py-4 font-semibold">Symbol</th>
                                <th className="px-6 py-4 font-semibold">Date</th>
                                <th className="px-6 py-4 font-semibold">Price</th>
                                <th className="px-6 py-4 font-semibold text-right">Quantity</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                            {transactions.map(t => (
                                <tr key={t.transaction_id} className="hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${t.type === 'BUY' || t.type === 'WITHDRAW'
                                                ? 'bg-red-500/10 text-red-500 ring-1 ring-red-500/20'
                                                : 'bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20'
                                            }`}>
                                            {t.type === 'DEPOSIT' ? '+' : t.type === 'WITHDRAW' ? '-' : t.type === 'BUY' ? '-' : '+'} {t.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-text-primary">{t.symbol || '-'}</td>
                                    <td className="px-6 py-4 text-text-secondary">{new Date(t.timestamp).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 font-mono text-text-primary">${parseFloat(t.price).toFixed(2)}</td>
                                    <td className="px-6 py-4 text-right text-text-primary font-medium">{t.quantity}</td>
                                </tr>
                            ))}
                            {transactions.length === 0 && (
                                <tr><td colSpan="5" className="p-8 text-center text-text-muted">No recent activity found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Funds Modal */}
            {showAddFunds && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface rounded-xl p-6 w-96 max-w-full border border-slate-700 shadow-2xl">
                        <h2 className="text-xl font-bold mb-4 text-text-primary">Add Funds</h2>

                        {!qrStep ? (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-text-secondary mb-2">Amount to Add</label>
                                    <input
                                        type="number"
                                        value={fundAmount}
                                        onChange={(e) => setFundAmount(e.target.value)}
                                        className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
                                        placeholder="Enter amount"
                                    />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => setShowAddFunds(false)}
                                        className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-text-primary transition-colors font-medium"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={() => fundAmount && setQrStep(true)}
                                        className="flex-1 py-2.5 rounded-lg bg-primary hover:bg-blue-600 text-white shadow-lg shadow-blue-500/25 transition-colors font-medium"
                                    >
                                        Proceed
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4 text-center">
                                <p className="text-text-secondary text-sm">Scan QR code to pay</p>
                                <div className="flex justify-center p-4 bg-white rounded-lg">
                                    {/* Mock QR Code */}
                                    <img
                                        src="/qr_code_mock.png"
                                        alt="QR Code"
                                        className="w-48 h-48 object-contain"
                                    />
                                </div>
                                <p className="text-xl font-bold text-text-primary">${parseFloat(fundAmount).toFixed(2)}</p>

                                {message && (
                                    <div className="p-2 text-emerald-500 bg-emerald-500/10 rounded border border-emerald-500/20 text-sm">
                                        {message}
                                    </div>
                                )}

                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => setQrStep(false)}
                                        className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-text-primary transition-colors font-medium"
                                    >
                                        Back
                                    </button>
                                    <button
                                        onClick={handleAddFunds}
                                        className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/25 transition-colors font-medium"
                                    >
                                        Confirm Payment
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Withdraw Funds Modal */}
            {showWithdrawFunds && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-surface rounded-xl p-6 w-96 max-w-full border border-slate-700 shadow-2xl">
                        <h2 className="text-xl font-bold mb-4 text-text-primary">Withdraw Funds</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-2">Amount to Withdraw</label>
                                <input
                                    type="number"
                                    value={withdrawAmount}
                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                    className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all font-mono"
                                    placeholder="Enter amount"
                                />
                            </div>

                            {message && (
                                <div className={`p-2 rounded border text-sm ${message.includes('successfully') ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-red-500 bg-red-500/10 border-red-500/20'}`}>
                                    {message}
                                </div>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => {
                                        setShowWithdrawFunds(false);
                                        setWithdrawAmount('');
                                        setMessage('');
                                    }}
                                    className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-text-primary transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleWithdrawFunds}
                                    className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/25 transition-colors font-medium"
                                >
                                    Confirm Withdraw
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Dashboard;
