import React from 'react';
import { 
  TrendingUp, 
  ShoppingCart, 
  ShoppingBag, 
  Users, 
  Package, 
  AlertTriangle, 
  Clock, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownLeft, 
  PlusCircle, 
  Printer, 
  MessageSquare,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  FileSpreadsheet
} from 'lucide-react';
import { Invoice, Party, Product, StoreSettings, LedgerEntry } from '../types';
import { formatCurrency, formatNumber, toPersianDigits, isDateOverdue, calculateDaysOverdue } from '../utils/formatters';

interface DashboardViewProps {
  invoices: Invoice[];
  parties: Party[];
  products: Product[];
  ledger: LedgerEntry[];
  settings: StoreSettings;
  onNavigate: (tab: string, extra?: any) => void;
  onOpenNewSale: () => void;
  onPrintInvoice: (invoice: Invoice) => void;
  onOpenReports?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  invoices,
  parties,
  products,
  ledger,
  settings,
  onNavigate,
  onOpenNewSale,
  onPrintInvoice,
  onOpenReports,
}) => {
  // Sales calculations
  const salesInvoices = invoices.filter((i) => i.type === 'sale');
  const totalSalesAmount = salesInvoices.reduce((acc, i) => acc + i.grandTotal, 0);
  const totalCashCollected = salesInvoices.reduce((acc, i) => acc + i.paidAmount, 0);

  // Purchase calculations
  const purchaseInvoices = invoices.filter((i) => i.type === 'purchase');
  const totalPurchasesAmount = purchaseInvoices.reduce((acc, i) => acc + i.grandTotal, 0);

  // Profit calculation (revenue - purchase cost of goods sold)
  const totalCostOfGoodsSold = salesInvoices.reduce((acc, inv) => {
    return acc + inv.items.reduce((itemAcc, item) => itemAcc + (item.quantity * item.purchasePrice), 0);
  }, 0);
  const grossProfit = Math.max(0, totalSalesAmount - totalCostOfGoodsSold);

  // Inventory value
  const totalInventoryPurchaseValue = products.reduce((acc, p) => acc + (Math.max(0, p.stock) * p.purchasePrice), 0);
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  // Recent ledger entries
  const recentLedger = [...ledger].slice(0, 5);

  // Recent invoices
  const recentInvoices = [...invoices].slice(0, 5);

  return (
    <div className="space-y-6">
      
      {/* Welcome & Quick Action Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
            میز کار حسابداری و فروشگاه {settings.storeName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            وضعیت لحظه‌ای فروش، خرید، گردش موجودی انبار و اسناد مالی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {onOpenReports && (
            <button
              onClick={onOpenReports}
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex-1 sm:flex-initial"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>گزارش‌گیری و خروجی‌ها</span>
            </button>
          )}

          <button
            onClick={onOpenNewSale}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all cursor-pointer flex-1 sm:flex-initial active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت فاکتور فروش سریع</span>
          </button>
          
          <button
            onClick={() => onNavigate('ledger')}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs sm:text-sm transition-colors flex-1 sm:flex-initial cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>دفتر معین و حساب‌ها</span>
          </button>
        </div>
      </div>

      {/* Fresh/Blank Setup Helper */}
      {products.length === 0 && (
        <div className="bg-gradient-to-l from-indigo-50/80 via-white to-indigo-50/50 border border-indigo-200/80 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-xs">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-base font-bold text-slate-900">برنامه در حالت خام و آماده برای ورود اطلاعات است</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                می‌توانید برای راه‌اندازی سریع حسابداری خود، از مراحل زیر شروع به ورود اطلاعات فرمایید:
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <button
                  onClick={() => onNavigate('inventory')}
                  className="flex items-center gap-3 p-3 bg-white hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-300 rounded-2xl text-right transition-all cursor-pointer shadow-xs group"
                >
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">۱. تعریف کالاها و انبار</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">افزودن نام گیاهان، قیمت و موجودی</div>
                  </div>
                </button>

                <button
                  onClick={onOpenNewSale}
                  className="flex items-center gap-3 p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 rounded-2xl text-right transition-all cursor-pointer shadow-xs group"
                >
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">۲. صدور فاکتور فروش</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">ثبت فروش و چاپ فاکتور استاندارد</div>
                  </div>
                </button>

                <button
                  onClick={() => onNavigate('ledger')}
                  className="flex items-center gap-3 p-3 bg-white hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-300 rounded-2xl text-right transition-all cursor-pointer shadow-xs group"
                >
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">۳. دفتر معین و اسناد مالی</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">ثبت اسناد دریافت، پرداخت و تراز</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Sales */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-500 font-medium">مجموع فروش ثبت شده</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {formatCurrency(totalSalesAmount, settings.currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1.5 flex items-center justify-between">
              <span className="text-indigo-600 font-semibold">{toPersianDigits(salesInvoices.length)} فاکتور فروش</span>
              <span>دریافتی: {formatCurrency(totalCashCollected, settings.currency, false)}</span>
            </div>
          </div>
        </div>

        {/* Estimated Profit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-500 font-medium">سود ناخالص برآوردی</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 font-mono">
              {formatCurrency(grossProfit, settings.currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1.5 flex justify-between">
              <span>حاشیه سود ناخالص</span>
              <span className="text-emerald-700 font-mono font-bold">
                {totalSalesAmount > 0 ? toPersianDigits(Math.round((grossProfit / totalSalesAmount) * 100)) : 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Purchases / Suppliers */}
        <div 
          onClick={() => onNavigate('purchases')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-500 font-medium">مجموع خریدهای ثبت شده</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {formatCurrency(totalPurchasesAmount, settings.currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1.5 flex justify-between">
              <span>{toPersianDigits(purchaseInvoices.length)} فاکتور خرید</span>
              <span className="text-indigo-600 font-medium">مدیریت تامین</span>
            </div>
          </div>
        </div>

        {/* Inventory Value */}
        <div 
          onClick={() => onNavigate('inventory')}
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-500 font-medium">ارزش ریالی موجودی انبار</span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {formatCurrency(totalInventoryPurchaseValue, settings.currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1.5 flex justify-between">
              <span>{toPersianDigits(products.length)} قلم کالا</span>
              {lowStockProducts.length > 0 && (
                <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-semibold text-[11px]">
                  {toPersianDigits(lowStockProducts.length)} کسری موجودی
                </span>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Low Stock Warning Row */}
      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>کالاهای رو به اتمام در انبار ({toPersianDigits(lowStockProducts.length)} قلم)</span>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs text-amber-800 hover:text-amber-950 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>مدیریت انبار</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {lowStockProducts.slice(0, 6).map((p) => (
              <div key={p.id} className="bg-white p-2.5 rounded-xl border border-amber-200/80 flex items-center justify-between text-xs shadow-xs">
                <div>
                  <span className="font-bold text-slate-900">{p.title}</span>
                  <span className="text-[11px] text-slate-500 mr-2">(کد {toPersianDigits(p.code)})</span>
                </div>
                <div className="text-left font-mono">
                  <span className="text-amber-700 font-bold">
                    {toPersianDigits(p.stock)} {p.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two Column Layout: Recent Ledger Entries & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Ledger Entries Widget */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm sm:text-base text-slate-900">گردش اخیر دفتر معین و اسناد</h3>
              </div>
              <button
                onClick={() => onNavigate('ledger')}
                className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <span>مشاهده دفتر معین</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentLedger.map((entry) => (
                <div key={entry.id} className="bg-slate-50/70 hover:bg-slate-100/70 p-3 rounded-xl border border-slate-200/80 transition-colors flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{entry.partyName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{toPersianDigits(entry.date)}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px] sm:max-w-xs">{entry.description}</p>
                  </div>

                  <div className="text-left font-mono">
                    {entry.debit > 0 && (
                      <div className="font-bold text-rose-600">بدهکار: {formatCurrency(entry.debit, settings.currency, false)}</div>
                    )}
                    {entry.credit > 0 && (
                      <div className="font-bold text-emerald-600">بستانکار: {formatCurrency(entry.credit, settings.currency, false)}</div>
                    )}
                  </div>
                </div>
              ))}

              {recentLedger.length === 0 && (
                <div className="py-8 text-center text-slate-400 text-xs">
                  هنوز سند مالی در دفتر معین ثبت نشده است.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <button
              onClick={() => onNavigate('ledger')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
            >
              مشاهده تمام اسناد و ریز گردش دفتر معین
            </button>
          </div>
        </div>

        {/* Recent Invoices Widget */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm sm:text-base text-slate-900">آخرین فاکتورهای صادر شده</h3>
              </div>
              <button
                onClick={() => onNavigate('sales')}
                className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <span>فهرست فاکتورها</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="font-mono text-slate-500 font-bold bg-white px-2 py-0.5 rounded border border-slate-200">{toPersianDigits(inv.invoiceNumber)}</div>
                    <div>
                      <div className="font-bold text-slate-900">{inv.partyName}</div>
                      <div className="text-[11px] text-slate-500">{toPersianDigits(inv.date)} • {toPersianDigits(inv.items.length)} قلم</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left font-mono">
                      <div className="font-bold text-slate-900">{formatCurrency(inv.grandTotal, settings.currency)}</div>
                      <div className="text-[11px]">
                        <span className="text-emerald-600 font-semibold">{inv.type === 'sale' ? 'فروش' : 'خرید'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => onPrintInvoice(inv)}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-xs cursor-pointer"
                      title="چاپ فاکتور"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {recentInvoices.length === 0 && (
                <div className="py-8 text-center text-slate-400 text-xs">
                  هنوز فاکتوری صادر نشده است.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <button
              onClick={() => onNavigate('sales')}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
            >
              مشاهده گزارش و سوابق تمام فاکتورها
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
