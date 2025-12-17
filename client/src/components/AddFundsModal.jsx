import { useState } from 'react';
import api from '../api/axios';

const AddFundsModal = ({ isOpen, onClose, onSuccess }) => {
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleAddFunds = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        try {
            const res = await api.post('/transactions/add-funds', { amount });
            setMessage('Funds added successfully!');
            setTimeout(() => {
                onSuccess(res.data.wallet_balance);
                onClose();
                setAmount('');
                setMessage('');
            }, 1000);
        } catch (error) {
            setMessage(error.response?.data?.message || 'Failed to add funds');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-surface rounded-xl p-6 w-96 max-w-full border border-slate-700 shadow-2xl">
                <h2 className="text-xl font-bold mb-4 text-text-primary">Add Funds</h2>

                <div className="flex flex-col items-center mb-6">
                    <img
                        src="/mock_qr_code.png"
                        alt="Scan to Pay"
                        className="w-48 h-48 rounded-lg border border-slate-700 mb-4"
                    />
                    <p className="text-text-secondary text-sm text-center">
                        Scan with your banking app to add funds <br />
                        <span className="text-xs text-text-muted">(Simulation: Click confirm below)</span>
                    </p>
                </div>

                {message && (
                    <div className={`p-3 mb-4 rounded-lg text-sm ${message.includes('success')
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : 'bg-red-500/10 text-red-500 border border-red-500/20'
                        }`}>
                        {message}
                    </div>
                )}

                <form onSubmit={handleAddFunds}>
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-text-secondary mb-2">Amount</label>
                        <div className="relative">
                            <span className="absolute left-3 top-3 text-text-secondary">$</span>
                            <input
                                type="number"
                                min="1"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full pl-8 p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                                placeholder="0.00"
                                required
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-text-primary transition-colors font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/25 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Processing...' : 'Confirm'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddFundsModal;
