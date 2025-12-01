'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    TrendingUp,
    Search,
    Filter,
    Bell,
    BookMarked
} from 'lucide-react';

const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Scanner', href: '/scanner', icon: TrendingUp },
    { name: 'Screener', href: '/screener', icon: Filter },
    { name: 'Signals', href: '/signals', icon: Search },
    { name: 'Watchlist', href: '/watchlist', icon: BookMarked },
    { name: 'Alerts', href: '/alerts', icon: Bell },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0">
            <div className="flex-1 flex flex-col min-h-0 bg-gradient-to-b from-slate-900 to-slate-800 border-r border-slate-700">
                {/* Logo */}
                <div className="flex items-center h-16 flex-shrink-0 px-4 bg-slate-900/50">
                    <Link href="/" className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                            StockIQ
                        </span>
                    </Link>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navigation.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`
                  group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all
                  ${isActive
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/50'
                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                    }
                `}
                            >
                                <Icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer */}
                <div className="flex-shrink-0 flex border-t border-slate-700 p-4">
                    <div className="flex-shrink-0 w-full">
                        <div className="text-xs text-slate-400 text-center">
                            <p className="font-semibold text-slate-300 mb-1">Market Status</p>
                            <div className="flex items-center justify-center space-x-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <span>Live Data</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
