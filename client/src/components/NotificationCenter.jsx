import { useState, useEffect, useRef } from 'react';
import { Bell, Check, X } from 'lucide-react';
import api from '../api/axios';

const NotificationCenter = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Fetch Notifications
    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data);
            setUnreadCount(res.data.filter(n => !n.is_read).length);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        }
    };

    // Initial load and polling (simple polling for updates)
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleMarkAsRead = async () => {
        try {
            await api.put('/notifications/read');
            // Optimistic update
            const updated = notifications.map(n => ({ ...n, is_read: 1 }));
            setNotifications(updated);
            setUnreadCount(0);
        } catch (error) {
            console.error('Failed to mark as read', error);
        }
    };

    const toggleDropdown = () => {
        if (!isOpen && unreadCount > 0) {
            handleMarkAsRead(); // Auto mark read when opening? Or user choice? 
            // Let's mark read when user clicks "Mark all read" or perhaps just reset badge when viewed?
            // "Notification centre (bell icon) where it should be notified when order is executed" suggests visual alert.
            // Let's keep manual or auto on open. Auto on open is cleaner for "center".
            handleMarkAsRead();
        }
        setIsOpen(!isOpen);
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'SUCCESS': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
            case 'WARNING': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
            case 'ERROR': return 'text-red-500 bg-red-500/10 border-red-500/20';
            default: return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={toggleDropdown}
                className="relative p-2 text-text-secondary hover:text-white transition-colors rounded-full hover:bg-slate-800"
            >
                <Bell size={24} />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full ring-2 ring-surface animate-pulse"></span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-surface border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in origin-top-right">
                    <div className="p-3 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
                        <h3 className="font-semibold text-sm">Notifications</h3>
                        {notifications.length > 0 && (
                            <button
                                onClick={handleMarkAsRead}
                                className="text-xs text-primary hover:text-blue-400 flex items-center gap-1"
                            >
                                <Check size={12} /> Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-text-muted text-sm">
                                No notifications yet
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-700/50">
                                {notifications.map((notification) => (
                                    <div key={notification.id} className={`p-4 hover:bg-slate-700/20 transition-colors ${!notification.is_read ? 'bg-slate-800/30' : ''}`}>
                                        <div className="flex gap-3">
                                            <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${notification.type === 'SUCCESS' ? 'bg-emerald-500' :
                                                    notification.type === 'ERROR' ? 'bg-red-500' : 'bg-blue-500'
                                                }`} />
                                            <div>
                                                <p className="text-sm text-text-primary leading-snug">{notification.message}</p>
                                                <span className="text-xs text-text-muted mt-1 block">
                                                    {new Date(notification.created_at).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationCenter;
