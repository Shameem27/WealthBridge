import { useState } from 'react';
import Sidebar from './Sidebar';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import NotificationCenter from './NotificationCenter';
import Logo from './Logo';

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-background text-white">
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            <div className="flex-1 flex flex-col md:ml-0 min-w-0">
                {/* Header (Mobile & Desktop) */}
                <header className="bg-surface border-b border-slate-700 p-4 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="md:hidden text-text-secondary hover:text-white"
                        >
                            <Menu size={24} />
                        </button>
                        <div className="md:hidden">
                            <Logo className="h-6 w-6 text-primary" textClassName="text-lg font-bold text-primary ml-2" />
                        </div>
                        <h1 className="hidden md:block text-xl font-bold text-text-primary capitalize">
                            {/* We could show page title here if we want, or just empty */}
                            Welcome
                        </h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <NotificationCenter />
                        {/* User Avatar or other items could go here */}
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
