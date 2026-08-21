import React from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Plus, 
  Menu, 
  BookOpen, 
  ShoppingBag, 
  Settings, 
  X, 
  Smartphone, 
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { StoreSettings } from '../types';
import { toPersianDigits } from '../utils/formatters';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  lowStockCount: number;
  onOpenNewSale: () => void;
  onOpenSettings: () => void;
  onOpenReports: () => void;
  settings: StoreSettings;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  lowStockCount,
  onOpenNewSale,
  onOpenSettings,
  onOpenReports,
  settings,
}) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsMenuOpen(false);
  };

  return (
    <>
      {/* Android Mobile Menu Drawer Modal */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/60 backdrop-blur-xs sm:hidden animate-fade-in no-print">
          <div 
            className="absolute inset-0"
            onClick={() => setIsMenuOpen(false)}
          />
          <div className="relative bg-white rounded-t-3xl border-t border-slate-200 p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto animate-slide-up">
            <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto" />
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">{settings.storeName || 'گل و گیاه شریفی'}</h3>
                  <p className="text-[11px] text-slate-500">منوی کامل سیستم حسابداری</p>
                </div>
              </div>
              <button 
                onClick={() => setIsMenuOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => handleTabClick('purchases')}
                className={`flex flex-col items-start p-3.5 rounded-2xl border text-right transition-all cursor-pointer ${
                  activeTab === 'purchases'
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 font-semibold hover:bg-slate-100'
                }`}
              >
                <ShoppingBag className="w-5 h-5 mb-2 text-indigo-600" />
                <span className="text-xs">خرید و فاکتور تامین</span>
                <span className="text-[10px] text-slate-500 mt-0.5">ثبت خرید کالا و بستانکاری</span>
              </button>

              <button
                onClick={() => handleTabClick('ledger')}
                className={`flex flex-col items-start p-3.5 rounded-2xl border text-right transition-all cursor-pointer ${
                  activeTab === 'ledger'
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 font-semibold hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-5 h-5 mb-2 text-indigo-600" />
                <span className="text-xs">دفتر معین و حساب‌ها</span>
                <span className="text-[10px] text-slate-500 mt-0.5">ریز گردش و تراز اشخاص</span>
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenReports();
                }}
                className="flex flex-col items-start p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-900 font-semibold hover:bg-emerald-100 text-right cursor-pointer col-span-2 shadow-xs"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
                    <span className="text-xs font-bold text-emerald-950">گزارش‌گیری، اکسل و PDF</span>
                  </div>
                  <span className="text-[10px] bg-emerald-200/80 text-emerald-800 px-2 py-0.5 rounded-full font-bold">خروجی اکسل و چاپ</span>
                </div>
                <span className="text-[10px] text-emerald-700/90 mt-1">گزارش جامع خرید، فروش، انبار و دفتر معین با فیلتر تاریخ و طرف‌حساب</span>
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex flex-col items-start p-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold hover:bg-slate-100 text-right cursor-pointer col-span-2"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-900">تنظیمات و پشتیبان‌گیری</span>
                  </div>
                  <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-medium">پشتیبان JSON</span>
                </div>
                <span className="text-[10px] text-slate-500 mt-1">ویرایش نام فروشگاه، اطلاعات بانکی، خروجی و بازیابی داده‌ها</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Android Fixed Bottom Navigation Bar */}
      <nav 
        id="android-bottom-nav" 
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 pt-1.5 pb-safe flex items-center justify-around no-print select-none"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        {/* 1. Dashboard */}
        <button
          id="btn-nav-mobile-dashboard"
          onClick={() => handleTabClick('dashboard')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'dashboard' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <div className={`p-1 rounded-xl transition-transform ${activeTab === 'dashboard' ? 'bg-indigo-50 scale-105' : ''}`}>
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">میز کار</span>
        </button>

        {/* 2. Sales */}
        <button
          id="btn-nav-mobile-sales"
          onClick={() => handleTabClick('sales')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'sales' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <div className={`p-1 rounded-xl transition-transform ${activeTab === 'sales' ? 'bg-indigo-50 scale-105' : ''}`}>
            <ShoppingCart className="w-5 h-5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">فروش</span>
        </button>

        {/* 3. Center FAB: Quick New Sale */}
        <div className="flex-1 flex justify-center -mt-5">
          <button
            id="btn-mobile-fab-sale"
            onClick={onOpenNewSale}
            className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-lg shadow-indigo-600/35 border-2 border-white transition-transform active:scale-90 cursor-pointer"
            title="فاکتور فروش جدید"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* 4. Inventory */}
        <button
          id="btn-nav-mobile-inventory"
          onClick={() => handleTabClick('inventory')}
          className={`relative flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'inventory' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <div className={`p-1 rounded-xl transition-transform relative ${activeTab === 'inventory' ? 'bg-indigo-50 scale-105' : ''}`}>
            <Package className="w-5 h-5" />
            {lowStockCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-amber-500 rounded-full" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">انبار</span>
        </button>

        {/* 5. More / Menu */}
        <button
          id="btn-nav-mobile-more"
          onClick={() => setIsMenuOpen(true)}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
            isMenuOpen || activeTab === 'purchases' || activeTab === 'ledger' ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <div className="p-1 rounded-xl">
            <Menu className="w-5 h-5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">بیشتر</span>
        </button>
      </nav>
    </>
  );
};
