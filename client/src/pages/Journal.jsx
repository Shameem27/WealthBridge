import { useState, useEffect } from 'react';
import api from '../api/axios';
import { BookOpen, TrendingUp, DollarSign, PieChart as PieChartIcon, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const Journal = () => {
    const [insights, setInsights] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInsights = async () => {
            try {
                const res = await api.get('/transactions/journal');
                setInsights(res.data);
            } catch (error) {
                console.error('Failed to fetch journal insights', error);
            } finally {
                setLoading(false);
            }
        };

        fetchInsights();
    }, []);

    if (loading) {
        return <div className="p-8 text-center text-text-secondary animate-pulse">Loading Journal Insights...</div>;
    }

    if (!insights) {
        return <div className="p-8 text-center text-text-secondary">Failed to load insights.</div>;
    }

    const { buyPerformance, sellStats } = insights;

    // Prepare Buy Performance Data for Chart
    const buyReasons = Object.keys(buyPerformance);
    const buyReturns = buyReasons.map(r => buyPerformance[r].returnPercent.toFixed(2));
    const buyColors = buyReturns.map(val => val >= 0 ? 'rgba(16, 185, 129, 0.7)' : 'rgba(239, 68, 68, 0.7)');

    const buyChartData = {
        labels: buyReasons,
        datasets: [
            {
                label: 'Return %',
                data: buyReturns,
                backgroundColor: buyColors,
                borderColor: buyColors.map(c => c.replace('0.7', '1')),
                borderWidth: 1,
            },
        ],
    };

    const buyChartOptions = {
        responsive: true,
        plugins: {
            legend: { display: false },
            title: { display: true, text: 'Theoretical Return by Buy Reason', color: '#94a3b8' }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(148, 163, 184, 0.1)' },
                ticks: { color: '#94a3b8' }
            },
            x: {
                grid: { display: false },
                ticks: { color: '#94a3b8' }
            }
        }
    };

    // Prepare Sell Stats Data (Pie Chart for Frequency)
    const sellReasons = sellStats.map(s => s.trade_reason);
    const sellCounts = sellStats.map(s => s.count);
    const sellColors = [
        'rgba(59, 130, 246, 0.7)',
        'rgba(16, 185, 129, 0.7)',
        'rgba(245, 158, 11, 0.7)',
        'rgba(239, 68, 68, 0.7)',
        'rgba(139, 92, 246, 0.7)',
    ];

    const sellChartData = {
        labels: sellReasons,
        datasets: [
            {
                data: sellCounts,
                backgroundColor: sellColors,
                borderColor: '#1e293b',
                borderWidth: 2,
            },
        ],
    };

    const sellChartOptions = {
        responsive: true,
        plugins: {
            legend: { position: 'right', labels: { color: '#94a3b8' } },
            title: { display: true, text: 'Sell Decisions Distribution', color: '#94a3b8' }
        }
    };

    return (
        <div className="animate-fade-in space-y-6">
            <h1 className="text-3xl font-bold text-text-primary flex items-center gap-3">
                <BookOpen className="text-primary" /> Trade Decision Journal
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Buy Performance Card */}
                <div className="bg-surface rounded-xl p-6 shadow-lg border border-slate-700/50">
                    <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
                        <TrendingUp size={20} className="text-emerald-500" /> Buy Strategy Performance
                    </h2>
                    <div className="h-64 flex items-center justify-center">
                        {buyReasons.length > 0 ? (
                            <Bar data={buyChartData} options={buyChartOptions} />
                        ) : (
                            <p className="text-text-muted italic">No buy data with reasons yet.</p>
                        )}
                    </div>
                </div>

                {/* Sell Distribution Card */}
                <div className="bg-surface rounded-xl p-6 shadow-lg border border-slate-700/50">
                    <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
                        <PieChartIcon size={20} className="text-blue-500" /> Sell Decision Framework
                    </h2>
                    <div className="h-64 flex items-center justify-center">
                        {sellReasons.length > 0 ? (
                            <Pie data={sellChartData} options={sellChartOptions} />
                        ) : (
                            <p className="text-text-muted italic">No sell data with reasons yet.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Detailed Stats Table */}
            <div className="bg-surface rounded-xl shadow-lg border border-slate-700/50 overflow-hidden">
                <div className="p-6 border-b border-slate-700/50">
                    <h3 className="text-lg font-bold text-text-primary">Strategy Deep Dive</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/50 text-text-secondary text-xs uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Strategy / Reason</th>
                                <th className="px-6 py-4 font-semibold"># Trades (Buy)</th>
                                <th className="px-6 py-4 font-semibold">Total Invested</th>
                                <th className="px-6 py-4 font-semibold">Current Value</th>
                                <th className="px-6 py-4 font-semibold">Return</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50 text-text-secondary">
                            {buyReasons.map((reason) => {
                                const stats = buyPerformance[reason];
                                const isPositive = stats.returnPercent >= 0;
                                return (
                                    <tr key={reason} className="hover:bg-slate-700/30 transition-colors">
                                        <td className="px-6 py-4 font-medium text-text-primary">{reason}</td>
                                        <td className="px-6 py-4">{stats.count}</td>
                                        <td className="px-6 py-4 font-mono">${stats.totalInvested.toFixed(2)}</td>
                                        <td className="px-6 py-4 font-mono">${stats.currentValue.toFixed(2)}</td>
                                        <td className={`px-6 py-4 font-bold flex items-center gap-1 ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                                            {isPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                                            {stats.returnPercent.toFixed(2)}%
                                        </td>
                                    </tr>
                                );
                            })}
                            {buyReasons.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-text-muted">
                                        No trading data available. Start trading to populate your journal.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Journal;
