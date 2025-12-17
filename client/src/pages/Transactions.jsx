import { useState, useEffect } from 'react';
import api from '../api/axios';

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const res = await api.get('/transactions');
                setTransactions(res.data);
            } catch (error) {
                console.error('Failed to fetch transactions', error);
            }
        };
        fetchTransactions();
    }, []);

    return (
        <div className="animate-fade-in space-y-6">
            <h1 className="text-3xl font-bold text-text-primary">Transaction History</h1>

            <div className="bg-surface rounded-xl shadow-lg border border-slate-700/50 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/50 text-text-secondary text-xs uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Date</th>
                                <th className="px-6 py-4 font-semibold">Symbol</th>
                                <th className="px-6 py-4 font-semibold">Type</th>
                                <th className="px-6 py-4 font-semibold">Quantity</th>
                                <th className="px-6 py-4 font-semibold">Price</th>
                                <th className="px-6 py-4 font-semibold">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50 text-text-secondary">
                            {transactions.map((t) => (
                                <tr key={t.transaction_id} className="hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4 text-text-secondary">{new Date(t.timestamp).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 font-semibold text-text-primary">{t.symbol || '-'}</td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${t.type === 'BUY' || t.type === 'WITHDRAW'
                                            ? 'bg-red-500/10 text-red-500 ring-1 ring-red-500/20'
                                            : 'bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20'
                                            }`}>
                                            {t.type === 'DEPOSIT' ? '+' : t.type === 'WITHDRAW' ? '-' : t.type === 'BUY' ? '-' : '+'} {t.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{t.quantity}</td>
                                    <td className="px-6 py-4 font-mono">${parseFloat(t.price).toFixed(2)}</td>
                                    <td className="px-6 py-4 font-medium text-text-primary border-l border-slate-700/50">
                                        ${(t.quantity * parseFloat(t.price)).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {transactions.length === 0 && <p className="text-center p-8 text-text-muted">No transactions found.</p>}
            </div>
        </div>
    );
};

export default Transactions;
