import React from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  ShoppingBag, 
  Package, 
  BookOpen, 
  Users, 
  PlusCircle, 
  Settings, 
  Store,
  Smartphone,
  BarChart3,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { StoreSettings } from '../types';
import { toPersianDigits } from '../utils/formatters';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: StoreSettings;
  lowStockCount: number;
  onOpenNewSale: () => void;
  onOpenSettings: () => void;
  onOpenReports: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  settings,
  lowStockCount,
  onOpenNewSale,
  onOpenSettings,
  onOpenReports,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard },
    { id: 'sales', label: 'فروش و فاکتورها', icon: ShoppingCart },
    { id: 'purchases', label: 'خرید و تامین', icon: ShoppingBag },
    { 
      id: 'inventory', 
      label: 'انبارداری و کالا', 
      icon: Package,
      badge: lowStockCount > 0 ? toPersianDigits(lowStockCount) : undefined,
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200'
    },
    { id: 'ledger', label: 'دفتر معین و حساب‌ها', icon: BookOpen },
  ];

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          
          {/* Brand & Store Info */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/20 text-white font-black">
              <Store className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base text-slate-900 tracking-tight flex items-center gap-1.5 sm:gap-2">
                <span className="truncate max-w-[140px] sm:max-w-none">{settings.storeName || 'گل و گیاه شریفی'}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-1.5 py-0.5 rounded-md">
                  <Smartphone className="w-3 h-3 hidden xs:inline" />
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 font-medium hidden xs:block">مدیریت خرید، فروش، انبارداری و دفتر معین</p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              id="btn-open-reports"
              onClick={onOpenReports}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-xs sm:text-sm shadow-xs transition-all active:scale-95 cursor-pointer"
              title="مرکز گزارش‌گیری، اکسل و PDF"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">گزارش‌گیری و خروجی</span>
              <span className="sm:hidden">گزارش‌ها</span>
            </button>

            <button
              id="btn-quick-sale"
              onClick={onOpenNewSale}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden xs:inline">ثبت فاکتور فروش</span>
              <span className="xs:hidden">فروش +</span>
            </button>

            <button
              id="btn-settings-header"
              onClick={onOpenSettings}
              className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer"
              title="تنظیمات و پشتیبان‌گیری"
            >
              <Settings className="w-4 h-4 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs - Hidden on Mobile (Handled by Android Bottom Nav), Visible on Tablet/Desktop */}
        <nav className="hidden sm:flex items-center gap-1 overflow-x-auto py-2 no-scrollbar border-t border-slate-100">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};


