import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Printer, 
  X, 
  Calendar, 
  Filter, 
  BarChart3, 
  ShoppingCart, 
  ShoppingBag, 
  Package, 
  BookOpen, 
  Users, 
  CheckCircle2, 
  Download,
  Search
} from 'lucide-react';
import { Invoice, Product, Party, LedgerEntry, StoreSettings } from '../types';
import { 
  formatCurrency, 
  formatNumber, 
  toPersianDigits, 
  getCurrentJalaliDate, 
  compareJalaliDates 
} from '../utils/formatters';
import { 
  exportSalesToExcel, 
  printSalesReportPDF, 
  exportPurchasesToExcel, 
  printPurchasesReportPDF, 
  exportInventoryToExcel, 
  printInventoryReportPDF, 
  exportPartiesToExcel, 
  printPartiesReportPDF, 
  exportLedgerEntriesToExcel, 
  printLedgerEntriesPDF 
} from '../utils/exportUtils';

interface ReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: Invoice[];
  products: Product[];
  parties: Party[];
  ledger: LedgerEntry[];
  settings: StoreSettings;
}

type ReportType = 'sales' | 'purchases' | 'inventory' | 'parties' | 'ledger';

export const ReportsModal: React.FC<ReportsModalProps> = ({
  isOpen,
  onClose,
  invoices,
  products,
  parties,
  ledger,
  settings,
}) => {
  const [activeReport, setActiveReport] = useState<ReportType>('sales');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedPartyFilter, setSelectedPartyFilter] = useState('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'low' | 'out'>('all');

  if (!isOpen) return null;

  // Filter Sales
  const filteredSales = invoices.filter((i) => {
    if (i.type !== 'sale') return false;
    if (dateFrom && compareJalaliDates(i.date, dateFrom) < 0) return false;
    if (dateTo && compareJalaliDates(i.date, dateTo) > 0) return false;
    if (selectedPartyFilter !== 'all' && i.partyId !== selectedPartyFilter) return false;
    return true;
  });

  // Filter Purchases
  const filteredPurchases = invoices.filter((i) => {
    if (i.type !== 'purchase') return false;
    if (dateFrom && compareJalaliDates(i.date, dateFrom) < 0) return false;
    if (dateTo && compareJalaliDates(i.date, dateTo) > 0) return false;
    if (selectedPartyFilter !== 'all' && i.partyId !== selectedPartyFilter) return false;
    return true;
  });

  // Filter Inventory
  const filteredProducts = products.filter((p) => {
    if (selectedCategoryFilter !== 'all' && p.category !== selectedCategoryFilter) return false;
    if (stockStatusFilter === 'low') return p.stock > 0 && p.stock <= p.minStock;
    if (stockStatusFilter === 'out') return p.stock <= 0;
    return true;
  });

  // Filter Parties
  const filteredParties = parties.filter((p) => {
    if (selectedPartyFilter !== 'all' && p.id !== selectedPartyFilter) return false;
    return true;
  });

  // Filter Ledger
  const filteredLedger = ledger.filter((e) => {
    if (selectedPartyFilter !== 'all' && e.partyId !== selectedPartyFilter) return false;
    if (dateFrom && compareJalaliDates(e.date, dateFrom) < 0) return false;
    if (dateTo && compareJalaliDates(e.date, dateTo) > 0) return false;
    return true;
  });

  const categories = Array.from(new Set(products.map((p) => p.category || 'عمومی')));

  const handleExportExcel = () => {
    if (activeReport === 'sales') {
      exportSalesToExcel(filteredSales, settings);
    } else if (activeReport === 'purchases') {
      exportPurchasesToExcel(filteredPurchases, settings);
    } else if (activeReport === 'inventory') {
      exportInventoryToExcel(filteredProducts, settings);
    } else if (activeReport === 'parties') {
      exportPartiesToExcel(filteredParties, settings);
    } else if (activeReport === 'ledger') {
      const sp = parties.find((p) => p.id === selectedPartyFilter);
      exportLedgerEntriesToExcel(filteredLedger, sp, settings);
    }
  };

  const handleExportPDF = () => {
    if (activeReport === 'sales') {
      printSalesReportPDF(filteredSales, settings);
    } else if (activeReport === 'purchases') {
      printPurchasesReportPDF(filteredPurchases, settings);
    } else if (activeReport === 'inventory') {
      printInventoryReportPDF(filteredProducts, settings);
    } else if (activeReport === 'parties') {
      printPartiesReportPDF(filteredParties, settings);
    } else if (activeReport === 'ledger') {
      const sp = parties.find((p) => p.id === selectedPartyFilter);
      printLedgerEntriesPDF(filteredLedger, sp, settings);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full p-6 text-slate-900 shadow-2xl my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-lg text-slate-900">مرکز گزارش‌گیری و خروجی اکسل و PDF</h3>
              <p className="text-xs text-slate-500">تهیه گزارش‌های رسمی، تحلیل فروش، خرید، انبارداری و دفتر معین</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Report Type Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 my-5">
          <button
            onClick={() => setActiveReport('sales')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
              activeReport === 'sales'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>گزارش فروش</span>
          </button>

          <button
            onClick={() => setActiveReport('purchases')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
              activeReport === 'purchases'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>گزارش خرید</span>
          </button>

          <button
            onClick={() => setActiveReport('inventory')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
              activeReport === 'inventory'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>گزارش انبار</span>
          </button>

          <button
            onClick={() => setActiveReport('parties')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
              activeReport === 'parties'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>طرف‌های حساب</span>
          </button>

          <button
            onClick={() => setActiveReport('ledger')}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer col-span-2 sm:col-span-1 ${
              activeReport === 'ledger'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>دفتر معین</span>
          </button>
        </div>

        {/* Filters Section */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-700">
            <Filter className="w-4 h-4 text-indigo-600" />
            <span>فیلترهای گزارش</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(activeReport === 'sales' || activeReport === 'purchases' || activeReport === 'ledger') && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">از تاریخ (شمسی):</label>
                  <input
                    type="text"
                    placeholder="مثلا: 1403/01/01"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">تا تاریخ (شمسی):</label>
                  <input
                    type="text"
                    placeholder="مثلا: 1403/12/29"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-mono"
                  />
                </div>
              </>
            )}

            {(activeReport === 'sales' || activeReport === 'purchases' || activeReport === 'parties' || activeReport === 'ledger') && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">طرف‌حساب:</label>
                <select
                  value={selectedPartyFilter}
                  onChange={(e) => setSelectedPartyFilter(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800"
                >
                  <option value="all">همه طرف‌های حساب</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.type === 'customer' ? 'مشتری' : p.type === 'supplier' ? 'تامین‌کننده' : 'همکار'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeReport === 'inventory' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">دسته‌بندی کالا:</label>
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800"
                  >
                    <option value="all">همه دسته‌بندی‌ها</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">وضعیت موجودی انبار:</label>
                  <select
                    value={stockStatusFilter}
                    onChange={(e) => setStockStatusFilter(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800"
                  >
                    <option value="all">همه کالاها</option>
                    <option value="low">کالاهای رو به اتمام (کمتر از حداقل)</option>
                    <option value="out">کالاهای ناموجود (صفر یا منفی)</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Quick Summary View */}
        <div className="bg-gradient-to-br from-slate-50 to-indigo-50/20 border border-slate-200 rounded-2xl p-4 mb-5">
          {activeReport === 'sales' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">تعداد فاکتورهای فروش</div>
                <div className="text-base font-black text-slate-900 mt-1">{toPersianDigits(filteredSales.length)}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">مبلغ کل فروش</div>
                <div className="text-sm font-black text-indigo-600 mt-1">
                  {formatCurrency(filteredSales.reduce((s, i) => s + i.grandTotal, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">دریافتی نقد</div>
                <div className="text-sm font-black text-emerald-600 mt-1">
                  {formatCurrency(filteredSales.reduce((s, i) => s + i.paidAmount, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">مانده نسیه و طلب</div>
                <div className="text-sm font-black text-rose-600 mt-1">
                  {formatCurrency(filteredSales.reduce((s, i) => s + i.creditAmount, 0), settings.currency)}
                </div>
              </div>
            </div>
          )}

          {activeReport === 'purchases' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">تعداد فاکتورهای خرید</div>
                <div className="text-base font-black text-slate-900 mt-1">{toPersianDigits(filteredPurchases.length)}</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">مجموع کل خریدها</div>
                <div className="text-sm font-black text-indigo-600 mt-1">
                  {formatCurrency(filteredPurchases.reduce((s, i) => s + i.grandTotal, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">پرداختی به تامین‌کننده</div>
                <div className="text-sm font-black text-emerald-600 mt-1">
                  {formatCurrency(filteredPurchases.reduce((s, i) => s + i.paidAmount, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">مانده بدهی به بازار</div>
                <div className="text-sm font-black text-rose-600 mt-1">
                  {formatCurrency(filteredPurchases.reduce((s, i) => s + i.creditAmount, 0), settings.currency)}
                </div>
              </div>
            </div>
          )}

          {activeReport === 'inventory' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">تعداد اقلام انتخابی</div>
                <div className="text-base font-black text-slate-900 mt-1">{toPersianDigits(filteredProducts.length)} کالا</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">موجودی فیزیکی کل</div>
                <div className="text-base font-black text-indigo-600 mt-1">
                  {formatNumber(filteredProducts.reduce((s, p) => s + Math.max(0, p.stock), 0))} واحد
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">ارزش خرید انبار</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {formatCurrency(filteredProducts.reduce((s, p) => s + Math.max(0, p.stock) * p.purchasePrice, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">ارزش فروش انبار</div>
                <div className="text-sm font-black text-emerald-600 mt-1">
                  {formatCurrency(filteredProducts.reduce((s, p) => s + Math.max(0, p.stock) * p.salePrice, 0), settings.currency)}
                </div>
              </div>
            </div>
          )}

          {activeReport === 'parties' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">تعداد طرف‌های حساب</div>
                <div className="text-base font-black text-slate-900 mt-1">{toPersianDigits(filteredParties.length)} شخص</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">طلب کل از بدهکاران</div>
                <div className="text-sm font-black text-rose-600 mt-1">
                  {formatCurrency(filteredParties.filter((p) => p.currentBalance > 0).reduce((s, p) => s + p.currentBalance, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">بدهی کل به بستانکاران</div>
                <div className="text-sm font-black text-indigo-600 mt-1">
                  {formatCurrency(filteredParties.filter((p) => p.currentBalance < 0).reduce((s, p) => s + Math.abs(p.currentBalance), 0), settings.currency)}
                </div>
              </div>
            </div>
          )}

          {activeReport === 'ledger' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">تعداد ردیف‌های اسناد</div>
                <div className="text-base font-black text-slate-900 mt-1">{toPersianDigits(filteredLedger.length)} سند</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">گردش بدهکار</div>
                <div className="text-sm font-black text-rose-600 mt-1">
                  {formatCurrency(filteredLedger.reduce((s, e) => s + e.debit, 0), settings.currency)}
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100">
                <div className="text-[11px] text-slate-500 font-medium">گردش بستانکار</div>
                <div className="text-sm font-black text-emerald-600 mt-1">
                  {formatCurrency(filteredLedger.reduce((s, e) => s + e.credit, 0), settings.currency)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            خروجی اکسل با فرمت رسمی <b>XLSX</b> و پی‌دی‌اف با طراحی مناسب چاپ A4 تنظیم می‌شود.
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>دانلود فایل اکسل (Excel)</span>
            </button>

            <button
              onClick={handleExportPDF}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>خروجی PDF / چاپ</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
