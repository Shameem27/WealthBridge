import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { User, Lock, LogOut, Save } from 'lucide-react';

const Profile = () => {
    const { user, logout } = useAuth();
    const [profile, setProfile] = useState({ full_name: '', email: '', phone_number: '' });
    const [passwords, setPasswords] = useState({ old_password: '', new_password: '' });
    const [message, setMessage] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/auth/profile');
                setProfile({
                    full_name: res.data.full_name,
                    email: res.data.email,
                    phone_number: res.data.phone_number || ''
                });
            } catch (error) {
                console.error(error);
            }
        };
        fetchProfile();
    }, []);

    const showMessage = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.put('/auth/profile', {
                full_name: profile.full_name,
                phone_number: profile.phone_number
            });
            showMessage('success', 'Profile updated successfully');
        } catch (error) {
            showMessage('error', error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.put('/auth/password', passwords);
            showMessage('success', 'Password changed successfully');
            setPasswords({ old_password: '', new_password: '' });
        } catch (error) {
            showMessage('error', error.response?.data?.message || 'Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    const handleLogoutAll = async () => {
        if (!window.confirm('Are you sure you want to log out from all devices? This current session will also be terminated.')) return;

        try {
            await api.post('/auth/logout-all');
            logout(); // Logout frontend
        } catch (error) {
            showMessage('error', 'Failed to logout devices');
        }
    };

    return (
        <div className="animate-fade-in space-y-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-text-primary">Profile & Security</h1>

            {message.text && (
                <div className={`p-4 rounded-lg border ${message.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                        : 'bg-red-500/10 border-red-500/20 text-red-500'
                    } transition-all`}>
                    {message.text}
                </div>
            )}

            <div className="grid md:grid-cols-2 gap-8">
                {/* Profile Settings */}
                <div className="bg-surface rounded-xl p-6 border border-slate-700 shadow-lg">
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-700 pb-4">
                        <User className="text-primary" size={24} />
                        <h2 className="text-xl font-bold text-text-primary">Personal Details</h2>
                    </div>

                    <form onSubmit={handleProfileUpdate} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1.5">Full Name</label>
                            <input
                                type="text"
                                value={profile.full_name}
                                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                                className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1.5">Email Address</label>
                            <input
                                type="email"
                                value={profile.email}
                                disabled
                                className="w-full p-3 rounded-lg bg-slate-800 border border-slate-700 text-text-muted cursor-not-allowed"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1.5">Phone Number</label>
                            <input
                                type="text"
                                value={profile.phone_number}
                                onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })}
                                className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                placeholder="+1 (555) 000-0000"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-medium transition-colors mt-4"
                        >
                            <Save size={18} /> Update Profile
                        </button>
                    </form>
                </div>

                {/* Security Settings */}
                <div className="space-y-8">
                    {/* Change Password */}
                    <div className="bg-surface rounded-xl p-6 border border-slate-700 shadow-lg">
                        <div className="flex items-center gap-3 mb-6 border-b border-slate-700 pb-4">
                            <Lock className="text-primary" size={24} />
                            <h2 className="text-xl font-bold text-text-primary">Change Password</h2>
                        </div>

                        <form onSubmit={handlePasswordChange} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-1.5">Current Password</label>
                                <input
                                    type="password"
                                    value={passwords.old_password}
                                    onChange={(e) => setPasswords({ ...passwords, old_password: e.target.value })}
                                    className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-secondary mb-1.5">New Password</label>
                                <input
                                    type="password"
                                    value={passwords.new_password}
                                    onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                                    className="w-full p-3 rounded-lg bg-background border border-slate-700 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-medium transition-colors mt-4"
                            >
                                <Lock size={18} /> Change Password
                            </button>
                        </form>
                    </div>

                    {/* Session Management */}
                    <div className="bg-surface rounded-xl p-6 border border-red-500/20 shadow-lg">
                        <h2 className="text-xl font-bold text-red-500 mb-4">Danger Zone</h2>
                        <p className="text-text-secondary text-sm mb-4">
                            Log out from all devices including this one. You will need to log in again everywhere.
                        </p>
                        <button
                            onClick={handleLogoutAll}
                            className="w-full flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 border border-red-500/20 py-3 rounded-lg font-medium transition-all"
                        >
                            <LogOut size={18} /> Logout From All Devices
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
