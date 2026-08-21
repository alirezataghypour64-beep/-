import React, { useState } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Printer, 
  Calendar, 
  User, 
  Package, 
  Trash2, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  X, 
  DollarSign,
  CreditCard,
  Percent,
  FileText,
  AlertTriangle,
  UserPlus,
  FileSpreadsheet,
  Edit3
} from 'lucide-react';
import { Invoice, InvoiceItem, Party, Product, StoreSettings } from '../types';
import { 
  formatCurrency, 
  formatNumber, 
  toPersianDigits, 
  getCurrentJalaliDate, 
  getJalaliDueDate, 
  isDateOverdue 
} from '../utils/formatters';
import { exportSalesToExcel, printSalesReportPDF } from '../utils/exportUtils';

interface SalesViewProps {
  invoices: Invoice[];
  parties: Party[];
  products: Product[];
  settings: StoreSettings;
  onCreateInvoice: (invoice: Invoice) => void;
  onUpdateInvoice?: (invoice: Invoice) => void;
  onDeleteInvoice?: (invoiceId: string) => void;
  onPrintInvoice: (invoice: Invoice) => void;
  onCancelInvoice: (invoiceId: string) => void;
  isNewInvoiceOpen: boolean;
  setIsNewInvoiceOpen: (open: boolean) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({
  invoices,
  parties,
  products,
  settings,
  onCreateInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
  onPrintInvoice,
  onCancelInvoice,
  isNewInvoiceOpen,
  setIsNewInvoiceOpen,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'credit' | 'cash' | 'overdue'>('all');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  // New / Edit Invoice Form state
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(getCurrentJalaliDate());
  const [dueDateDays, setDueDateDays] = useState<number>(settings.defaultCreditDays || 30);
  const [dueDate, setDueDate] = useState<string>(getJalaliDueDate(settings.defaultCreditDays || 30));
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [discountTotal, setDiscountTotal] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(settings.taxRate || 0);
  const [paidAmount, setPaidAmount] = useState<number | ''>(0);
  const [paymentMode, setPaymentMode] = useState<'full_cash' | 'full_credit' | 'partial'>('full_cash');
  const [invoiceNotes, setInvoiceNotes] = useState<string>('');

  // Item row form
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [itemQty, setItemQty] = useState<number | ''>(1);
  const [itemPrice, setItemPrice] = useState<number | ''>('');
  const [itemDiscount, setItemDiscount] = useState<number | ''>(0);
  const [itemError, setItemError] = useState<string | null>(null);

  // Quick party add modal inside sale
  const [quickPartyName, setQuickPartyName] = useState('');
  const [quickPartyPhone, setQuickPartyPhone] = useState('');
  const [showQuickPartyAdd, setShowQuickPartyAdd] = useState(false);

  // Customers only
  const customers = parties.filter((p) => p.type === 'customer' || p.type === 'both');
  const selectedParty = parties.find((p) => p.id === selectedPartyId);

  // Calculations
  const subtotal = items.reduce((acc, item) => acc + item.total, 0);
  const totalTax = Math.round((subtotal - discountTotal) * (taxPercent / 100));
  const grandTotal = Math.max(0, subtotal - discountTotal + totalTax);

  // Calculate Credit & Paid amounts based on payment mode
  let effectivePaidAmount = 0;
  let effectiveCreditAmount = 0;

  if (paymentMode === 'full_cash') {
    effectivePaidAmount = grandTotal;
    effectiveCreditAmount = 0;
  } else if (paymentMode === 'full_credit') {
    effectivePaidAmount = 0;
    effectiveCreditAmount = grandTotal;
  } else {
    effectivePaidAmount = Number(paidAmount) || 0;
    effectiveCreditAmount = Math.max(0, grandTotal - effectivePaidAmount);
  }

  // Filter Sales Invoices
  const salesInvoices = invoices.filter((inv) => inv.type === 'sale');

  const filteredInvoices = salesInvoices.filter((inv) => {
    const matchesSearch = 
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.partyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.partyPhone && inv.partyPhone.includes(searchTerm));

    if (!matchesSearch) return false;

    if (filterType === 'credit') return inv.creditAmount > 0;
    if (filterType === 'cash') return inv.creditAmount === 0;
    if (filterType === 'overdue') return inv.creditAmount > 0 && inv.dueDate && isDateOverdue(inv.dueDate);

    return true;
  });

  // Handle adding an item to the invoice
  const handleAddItem = () => {
    setItemError(null);
    if (!selectedProductId) {
      setItemError('لطفاً یک کالا انتخاب کنید');
      return;
    }
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;

    const qty = Number(itemQty) || 1;
    if (qty <= 0) {
      setItemError('تعداد باید حداقل ۱ باشد');
      return;
    }

    if (qty > product.stock) {
      setItemError(`موجودی کالا کافی نیست (موجودی فعلی: ${toPersianDigits(product.stock)} ${product.unit})`);
      return;
    }

    const price = itemPrice !== '' ? Number(itemPrice) : product.salePrice;
    const disc = Number(itemDiscount) || 0;
    const rowTotal = Math.max(0, qty * price - disc);

    const newItem: InvoiceItem = {
      productId: product.id,
      productCode: product.code,
      productTitle: product.title,
      unit: product.unit,
      quantity: qty,
      unitPrice: price,
      purchasePrice: product.purchasePrice,
      discount: disc,
      total: rowTotal,
    };

    setItems([...items, newItem]);
    setSelectedProductId('');
    setItemQty(1);
    setItemPrice('');
    setItemDiscount(0);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  // Reset Form
  const resetForm = () => {
    setEditingInvoice(null);
    setItems([]);
    setSelectedPartyId('');
    setInvoiceDate(getCurrentJalaliDate());
    setDueDate(getJalaliDueDate(settings.defaultCreditDays || 30));
    setDueDateDays(settings.defaultCreditDays || 30);
    setDiscountTotal(0);
    setPaidAmount(0);
    setPaymentMode('full_cash');
    setInvoiceNotes('');
    setItemError(null);
    setSelectedProductId('');
    setItemQty(1);
    setItemPrice('');
    setItemDiscount(0);
  };

  // Open Edit Invoice
  const handleOpenEdit = (inv: Invoice) => {
    setEditingInvoice(inv);
    setSelectedPartyId(inv.partyId);
    setInvoiceDate(inv.date);
    setDueDate(inv.dueDate || getJalaliDueDate(settings.defaultCreditDays || 30));
    setItems([...inv.items]);
    setDiscountTotal(inv.discountTotal || 0);
    setTaxPercent(inv.taxPercent || 0);
    setPaidAmount(inv.paidAmount);
    if (inv.creditAmount === 0) {
      setPaymentMode('full_cash');
    } else if (inv.paidAmount === 0) {
      setPaymentMode('full_credit');
    } else {
      setPaymentMode('partial');
    }
    setInvoiceNotes(inv.notes || '');
    setIsNewInvoiceOpen(true);
  };

  // Quick days selector
  const handleSelectDueDateDays = (days: number) => {
    setDueDateDays(days);
    setDueDate(getJalaliDueDate(days));
  };

  // Submit invoice
  const handleSubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartyId) {
      alert('لطفاً خریدار یا مشتری را انتخاب کنید');
      return;
    }
    if (items.length === 0) {
      alert('حداقل یک کالا باید در فاکتور ثبت شود');
      return;
    }

    // Check credit limit warning
    if (effectiveCreditAmount > 0 && selectedParty) {
      const currentDebt = selectedParty.currentBalance || 0;
      const creditToAdd = editingInvoice 
        ? effectiveCreditAmount - editingInvoice.creditAmount 
        : effectiveCreditAmount;
      const newTotalDebt = currentDebt + creditToAdd;
      
      if (selectedParty.creditLimit > 0 && newTotalDebt > selectedParty.creditLimit) {
        const confirmed = window.confirm(
          `هشدار سقف نسیه: بدهی این مشتری (${formatCurrency(newTotalDebt, settings.currency)}) از سقف اعتبار مجاز وی (${formatCurrency(selectedParty.creditLimit, settings.currency)}) بیشتر خواهد شد.\n\nآیا مایل به ثبت فاکتور نسیه هستید؟`
        );
        if (!confirmed) return;
      }
    }

    if (editingInvoice) {
      const updatedInvoice: Invoice = {
        ...editingInvoice,
        partyId: selectedParty!.id,
        partyName: selectedParty!.name,
        partyPhone: selectedParty!.phone,
        date: invoiceDate,
        items: [...items],
        subtotal,
        discountTotal,
        taxPercent,
        taxTotal: totalTax,
        grandTotal,
        paidAmount: effectivePaidAmount,
        creditAmount: effectiveCreditAmount,
        paymentMethod: effectiveCreditAmount === 0 ? 'cash' : effectivePaidAmount === 0 ? 'credit' : 'partial',
        dueDate: effectiveCreditAmount > 0 ? dueDate : undefined,
        isSettled: effectiveCreditAmount === 0,
        notes: invoiceNotes,
      };

      if (onUpdateInvoice) {
        onUpdateInvoice(updatedInvoice);
      }
      setIsNewInvoiceOpen(false);
      resetForm();
    } else {
      const invoiceNum = `ف-${getCurrentJalaliDate().replace(/\//g, '').slice(2)}${Math.floor(10 + Math.random() * 90)}`;

      const newInvoice: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: invoiceNum,
        type: 'sale',
        partyId: selectedParty!.id,
        partyName: selectedParty!.name,
        partyPhone: selectedParty!.phone,
        date: invoiceDate,
        createdAt: new Date().toISOString(),
        items: [...items],
        subtotal,
        discountTotal,
        taxPercent,
        taxTotal: totalTax,
        grandTotal,
        paidAmount: effectivePaidAmount,
        creditAmount: effectiveCreditAmount,
        paymentMethod: effectiveCreditAmount === 0 ? 'cash' : effectivePaidAmount === 0 ? 'credit' : 'partial',
        dueDate: effectiveCreditAmount > 0 ? dueDate : undefined,
        isSettled: effectiveCreditAmount === 0,
        status: 'completed',
        notes: invoiceNotes,
      };

      onCreateInvoice(newInvoice);
      setIsNewInvoiceOpen(false);
      resetForm();
      // Open print preview immediately
      onPrintInvoice(newInvoice);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-black text-base sm:text-lg text-slate-900">فاکتورهای فروش کالا</h2>
            <p className="text-xs text-slate-500">ثبت فاکتور نقدی و نسیه، چاپ و صدور رسید فروش</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportSalesToExcel(filteredInvoices, settings)}
            title="خروجی فاکتورهای فروش به اکسل"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>خروجی اکسل</span>
          </button>

          <button
            onClick={() => printSalesReportPDF(filteredInvoices, settings)}
            title="گزارش و خروجی PDF فاکتورهای فروش"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>گزارش PDF</span>
          </button>

          <button
            id="btn-new-sale-invoice"
            onClick={() => {
              resetForm();
              setIsNewInvoiceOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer w-full sm:w-auto justify-center active:scale-95 flex-1 sm:flex-initial"
          >
            <Plus className="w-4 h-4" />
            <span>صدور فاکتور فروش جدید</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجوی شماره فاکتور یا نام خریدار..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-4 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterType === 'all' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            همه فاکتورها ({toPersianDigits(salesInvoices.length)})
          </button>

          <button
            onClick={() => setFilterType('credit')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterType === 'credit' ? 'bg-rose-50 text-rose-700 border border-rose-200 shadow-xs' : 'text-slate-600 hover:text-rose-700 hover:bg-rose-50/50'
            }`}
          >
            فروش نسیه ({toPersianDigits(salesInvoices.filter((i) => i.creditAmount > 0).length)})
          </button>

          <button
            onClick={() => setFilterType('cash')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterType === 'cash' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs' : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/50'
            }`}
          >
            تسویه نقدی
          </button>

          <button
            onClick={() => setFilterType('overdue')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterType === 'overdue' ? 'bg-amber-50 text-amber-800 border border-amber-200 shadow-xs' : 'text-slate-600 hover:text-amber-800 hover:bg-amber-50/50'
            }`}
          >
            سررسید گذشته
          </button>
        </div>
      </div>

      {/* Invoice List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4">شماره فاکتور</th>
                <th className="py-3 px-4">تاریخ</th>
                <th className="py-3 px-4">طرف حساب (خریدار)</th>
                <th className="py-3 px-3 text-center">اقلام</th>
                <th className="py-3 px-3 text-left">مبلغ کل فاکتور</th>
                <th className="py-3 px-3 text-left">پرداخت نقدی</th>
                <th className="py-3 px-3 text-left">مانده نسیه</th>
                <th className="py-3 px-3 text-center">وضعیت تسویه</th>
                <th className="py-3 px-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredInvoices.map((inv) => {
                const isOverdue = inv.creditAmount > 0 && inv.dueDate && isDateOverdue(inv.dueDate);

                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {toPersianDigits(inv.invoiceNumber)}
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-500">
                      {toPersianDigits(inv.date)}
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div>{inv.partyName}</div>
                      {inv.partyPhone && (
                        <div className="text-[11px] font-mono text-slate-400 font-normal">{toPersianDigits(inv.partyPhone)}</div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-slate-500">
                      {toPersianDigits(inv.items.length)} قلم
                    </td>

                    <td className="py-3 px-3 text-left font-mono font-bold text-slate-900">
                      {formatCurrency(inv.grandTotal, settings.currency)}
                    </td>

                    <td className="py-3 px-3 text-left font-mono font-semibold text-emerald-600">
                      {formatCurrency(inv.paidAmount, settings.currency)}
                    </td>

                    <td className="py-3 px-3 text-left font-mono font-bold text-rose-600">
                      {inv.creditAmount > 0 ? formatCurrency(inv.creditAmount, settings.currency) : '-'}
                    </td>

                    <td className="py-3 px-3 text-center">
                      {inv.creditAmount === 0 ? (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                          تسویه نقدی
                        </span>
                      ) : isOverdue ? (
                        <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-bold flex items-center justify-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>سررسید گذشته ({toPersianDigits(inv.dueDate || '')})</span>
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                          نسیه تا {toPersianDigits(inv.dueDate || '')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(inv)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white border border-amber-200 hover:border-amber-600 transition-all cursor-pointer text-xs font-semibold shadow-xs"
                          title="ویرایش فاکتور فروش"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>ویرایش</span>
                        </button>

                        <button
                          onClick={() => onPrintInvoice(inv)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 transition-all cursor-pointer text-xs font-semibold shadow-xs"
                          title="چاپ فاکتور"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>چاپ</span>
                        </button>

                        {onDeleteInvoice && (
                          <button
                            onClick={() => setInvoiceToDelete(inv)}
                            className="p-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-all cursor-pointer text-xs shadow-xs"
                            title="حذف فاکتور فروش"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    هیچ فاکتور فروشی با این شرایط یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT SALE INVOICE MODAL */}
      {isNewInvoiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full p-5 sm:p-6 text-slate-900 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl border ${editingInvoice ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
                  {editingInvoice ? <Edit3 className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingInvoice ? `ویرایش فاکتور فروش شماره ${toPersianDigits(editingInvoice.invoiceNumber)}` : 'صدور فاکتور فروش جدید'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingInvoice ? 'اصلاح اقلام، مبالغ، تخفیف و مانده حساب نسیه مشتری' : 'کسر خودکار موجودی انبار و ثبت حساب نسیه مشتری'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsNewInvoiceOpen(false);
                  resetForm();
                }}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitInvoice} className="space-y-4">
              
              {/* Customer & Date Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">انتخاب مشتری / خریدار *</label>
                    <button
                      type="button"
                      onClick={() => setShowQuickPartyAdd(!showQuickPartyAdd)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{showQuickPartyAdd ? 'بستن' : '+ تعریف سریع مشتری جدید'}</span>
                    </button>
                  </div>

                  <select
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  >
                    <option value="">-- انتخاب طرف‌حساب --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) {c.currentBalance > 0 ? `- بدهی قبلی: ${formatCurrency(c.currentBalance, settings.currency)}` : ''}
                      </option>
                    ))}
                  </select>

                  {/* Customer Credit Info Box */}
                  {selectedParty && (
                    <div className="mt-2 p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2 shadow-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">مانده بدهی فعلی:</span>
                        <span className={`font-bold font-mono ${selectedParty.currentBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {formatCurrency(selectedParty.currentBalance, settings.currency)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">سقف اعتبار مجاز:</span>
                        <span className="font-mono text-slate-800 font-semibold">
                          {formatCurrency(selectedParty.creditLimit, settings.currency)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">تاریخ فاکتور</label>
                  <input
                    type="text"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    placeholder="1403/06/15"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              {/* Add Items Row */}
              <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-indigo-600" />
                  <span>افزودن اقلام کالا به فاکتور</span>
                </div>

                {itemError && (
                  <div className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                    {itemError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-slate-600 mb-0.5">انتخاب کالا از انبار</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        const prod = products.find((p) => p.id === e.target.value);
                        if (prod) {
                          setItemPrice(prod.salePrice);
                        }
                      }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 shadow-xs"
                    >
                      <option value="">-- انتخاب کالا --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                          {p.title} - موجودی: {toPersianDigits(p.stock)} {p.unit} ({formatNumber(p.salePrice)} ت)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-600 mb-0.5">تعداد</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={itemQty}
                      onChange={(e) => setItemQty(e.target.value ? Number(e.target.value) : '')}
                      min="1"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 font-mono shadow-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-slate-600 mb-0.5">قیمت واحد (تومان)</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value ? Number(e.target.value) : '')}
                      placeholder="قیمت واحد"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 font-mono shadow-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-600 mb-0.5">تخفیف ردیف</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={itemDiscount}
                      onChange={(e) => setItemDiscount(e.target.value ? Number(e.target.value) : 0)}
                      placeholder="0"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 font-mono shadow-xs"
                    />
                  </div>

                  <div className="sm:col-span-1 flex items-end">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                    >
                      + ثبت
                    </button>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">ردیف</th>
                      <th className="py-2 px-3">شرح کالا</th>
                      <th className="py-2 px-2 text-center">تعداد</th>
                      <th className="py-2 px-3 text-left">قیمت واحد</th>
                      <th className="py-2 px-2 text-left">تخفیف</th>
                      <th className="py-2 px-3 text-left">جمع کل</th>
                      <th className="py-2 px-2 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        <td className="py-2 px-3 text-slate-400 font-mono">{toPersianDigits(idx + 1)}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.productTitle}</td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-slate-900">{toPersianDigits(item.quantity)} {item.unit}</td>
                        <td className="py-2 px-3 text-left font-mono text-slate-700">{formatNumber(item.unitPrice)}</td>
                        <td className="py-2 px-2 text-left font-mono text-rose-600">{item.discount > 0 ? formatNumber(item.discount) : '-'}</td>
                        <td className="py-2 px-3 text-left font-mono font-bold text-indigo-600">{formatNumber(item.total)}</td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {items.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-slate-400">
                          هنوز هیچ کالایی به فاکتور اضافه نشده است.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Payment & Credit Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
                
                {/* Payment Mode Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">نوع تسویه حساب فاکتور</label>
                  
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('full_cash')}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        paymentMode === 'full_cash'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      تسویه نقدی کامل
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode('full_credit')}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        paymentMode === 'full_credit'
                          ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      تماماً نسیه (مدت‌دار)
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode('partial')}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        paymentMode === 'partial'
                          ? 'bg-amber-50 text-amber-800 border border-amber-300 shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      ترکیبی (نقد + نسیه)
                    </button>
                  </div>

                  {paymentMode === 'partial' && (
                    <div className="mb-3">
                      <label className="block text-xs text-slate-700 mb-1">مبلغ پیش پرداخت نقدی</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value ? Number(e.target.value) : '')}
                        placeholder="مبلغ نقد..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono shadow-xs"
                      />
                    </div>
                  )}

                  {/* Due Date Selector for Credit */}
                  {(paymentMode === 'full_credit' || paymentMode === 'partial') && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-rose-700">موعد تسویه نسیه</label>
                        <span className="text-xs font-mono text-slate-700 font-bold">{toPersianDigits(dueDate)}</span>
                      </div>

                      <div className="flex gap-1.5">
                        {[15, 30, 45, 60].map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() => handleSelectDueDateDays(days)}
                            className={`flex-1 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              dueDateDays === days
                                ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-xs'
                                : 'bg-white text-slate-600 border border-slate-200'
                            }`}
                          >
                            {toPersianDigits(days)} روزه
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Final Calculation Summary Box */}
                <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>جمع اقلام:</span>
                    <span className="font-mono">{formatCurrency(subtotal, settings.currency)}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>تخفیف کلی:</span>
                    <input
                      type="number"
                      value={discountTotal}
                      onChange={(e) => setDiscountTotal(Number(e.target.value) || 0)}
                      className="w-24 bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-xs text-left font-mono text-slate-900"
                    />
                  </div>

                  <div className="flex justify-between font-extrabold text-sm border-t border-slate-100 pt-2 text-slate-900">
                    <span>مبلغ کل فاکتور:</span>
                    <span className="font-mono text-indigo-600">{formatCurrency(grandTotal, settings.currency)}</span>
                  </div>

                  <div className="flex justify-between text-slate-700 border-t border-dashed border-slate-200 pt-1.5">
                    <span>پرداخت نقدی:</span>
                    <span className="font-mono font-bold text-emerald-600">{formatCurrency(effectivePaidAmount, settings.currency)}</span>
                  </div>

                  <div className="flex justify-between font-bold text-rose-600">
                    <span>مانده بدهی نسیه:</span>
                    <span className="font-mono">{formatCurrency(effectiveCreditAmount, settings.currency)}</span>
                  </div>
                </div>

              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">توضیحات فاکتور</label>
                <input
                  type="text"
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="توضیحات اختیاری..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 shadow-xs"
                />
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewInvoiceOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={items.length === 0 || !selectedPartyId}
                  className={`px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-95 ${
                    editingInvoice 
                      ? 'bg-amber-600 hover:bg-amber-700' 
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {editingInvoice ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ذخیره تغییرات فاکتور</span>
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      <span>ثبت فاکتور و صدور چاپی</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* DELETE INVOICE CONFIRMATION MODAL */}
      {invoiceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">حذف فاکتور فروش</h3>
                <p className="text-xs text-slate-500">شماره: {toPersianDigits(invoiceToDelete.invoiceNumber)}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-rose-50/50 p-3 rounded-xl border border-rose-100">
              آیا از حذف فاکتور فروش متعلق به <strong>{invoiceToDelete.partyName}</strong> به مبلغ <strong>{formatCurrency(invoiceToDelete.grandTotal, settings.currency)}</strong> اطمینان دارید؟
              <br />
              <span className="text-rose-700 mt-1 block">
                توجه: موجودی کالاهای این فاکتور به انبار بازگردانده شده و مانده حساب مشتری و دفتر معین به صورت خودکار اصلاح می‌شود.
              </span>
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInvoiceToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteInvoice) {
                    onDeleteInvoice(invoiceToDelete.id);
                  }
                  setInvoiceToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>تایید و حذف فاکتور</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
