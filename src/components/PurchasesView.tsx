import React, { useState } from 'react';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Printer, 
  Calendar, 
  Building2, 
  Package, 
  Trash2, 
  X, 
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  Edit3
} from 'lucide-react';
import { Invoice, InvoiceItem, Party, Product, StoreSettings } from '../types';
import { formatCurrency, formatNumber, toPersianDigits, getCurrentJalaliDate } from '../utils/formatters';
import { exportPurchasesToExcel, printPurchasesReportPDF } from '../utils/exportUtils';

interface PurchasesViewProps {
  invoices: Invoice[];
  parties: Party[];
  products: Product[];
  settings: StoreSettings;
  onCreatePurchase: (invoice: Invoice) => void;
  onUpdatePurchase?: (invoice: Invoice) => void;
  onDeletePurchase?: (invoiceId: string) => void;
  onPrintInvoice: (invoice: Invoice) => void;
}

export const PurchasesView: React.FC<PurchasesViewProps> = ({
  invoices,
  parties,
  products,
  settings,
  onCreatePurchase,
  onUpdatePurchase,
  onDeletePurchase,
  onPrintInvoice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isNewPurchaseOpen, setIsNewPurchaseOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  // New / Edit Purchase state
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(getCurrentJalaliDate());
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [paidAmount, setPaidAmount] = useState<number | ''>('');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'credit' | 'partial'>('cash');
  const [purchaseNotes, setPurchaseNotes] = useState('');

  // Item form
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQty, setItemQty] = useState<number | ''>(1);
  const [itemCost, setItemCost] = useState<number | ''>('');
  const [itemDiscount, setItemDiscount] = useState<number | ''>(0);
  const [itemError, setItemError] = useState<string | null>(null);

  const suppliers = parties.filter((p) => p.type === 'supplier' || p.type === 'both');
  const purchaseInvoices = invoices.filter((inv) => inv.type === 'purchase');

  const filteredPurchases = purchaseInvoices.filter((inv) => {
    return (
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.partyName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const subtotal = items.reduce((acc, item) => acc + item.total, 0);
  const grandTotal = subtotal;

  let effectivePaid = 0;
  let effectiveCredit = 0;
  if (paymentMode === 'cash') {
    effectivePaid = grandTotal;
    effectiveCredit = 0;
  } else if (paymentMode === 'credit') {
    effectivePaid = 0;
    effectiveCredit = grandTotal;
  } else {
    effectivePaid = Number(paidAmount) || 0;
    effectiveCredit = Math.max(0, grandTotal - effectivePaid);
  }

  const resetForm = () => {
    setEditingInvoice(null);
    setSelectedSupplierId('');
    setPurchaseDate(getCurrentJalaliDate());
    setItems([]);
    setPaidAmount('');
    setPaymentMode('cash');
    setPurchaseNotes('');
    setSelectedProductId('');
    setItemQty(1);
    setItemCost('');
    setItemDiscount(0);
    setItemError(null);
  };

  const handleOpenEdit = (inv: Invoice) => {
    setEditingInvoice(inv);
    setSelectedSupplierId(inv.partyId);
    setPurchaseDate(inv.date);
    setItems([...inv.items]);
    setPaidAmount(inv.paidAmount);
    if (inv.creditAmount === 0) {
      setPaymentMode('cash');
    } else if (inv.paidAmount === 0) {
      setPaymentMode('credit');
    } else {
      setPaymentMode('partial');
    }
    setPurchaseNotes(inv.notes || '');
    setIsNewPurchaseOpen(true);
  };

  const handleAddItem = () => {
    setItemError(null);
    if (!selectedProductId) {
      setItemError('لطفاً کالای مورد نظر را انتخاب کنید');
      return;
    }
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;

    const qty = Number(itemQty) || 1;
    if (qty <= 0) {
      setItemError('تعداد باید حداقل ۱ باشد');
      return;
    }

    const price = itemCost !== '' ? Number(itemCost) : product.purchasePrice;
    const disc = Number(itemDiscount) || 0;
    const rowTotal = Math.max(0, qty * price - disc);

    const newItem: InvoiceItem = {
      productId: product.id,
      productCode: product.code,
      productTitle: product.title,
      unit: product.unit,
      quantity: qty,
      unitPrice: price,
      purchasePrice: price,
      discount: disc,
      total: rowTotal,
    };

    setItems([...items, newItem]);
    setSelectedProductId('');
    setItemQty(1);
    setItemCost('');
    setItemDiscount(0);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleSubmitPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplierId) {
      alert('لطفاً تامین‌کننده را انتخاب کنید');
      return;
    }
    if (items.length === 0) {
      alert('حداقل یک قلم کالا در فاکتور خرید الزامی است');
      return;
    }

    const supplier = parties.find((p) => p.id === selectedSupplierId);

    if (editingInvoice) {
      const updatedInvoice: Invoice = {
        ...editingInvoice,
        partyId: supplier?.id || selectedSupplierId,
        partyName: supplier?.name || editingInvoice.partyName,
        partyPhone: supplier?.phone,
        date: purchaseDate,
        items: [...items],
        subtotal,
        discountTotal: 0,
        taxPercent: 0,
        taxTotal: 0,
        grandTotal,
        paidAmount: effectivePaid,
        creditAmount: effectiveCredit,
        paymentMethod: effectiveCredit === 0 ? 'cash' : effectivePaid === 0 ? 'credit' : 'partial',
        isSettled: effectiveCredit === 0,
        notes: purchaseNotes,
      };

      if (onUpdatePurchase) {
        onUpdatePurchase(updatedInvoice);
      }
      setIsNewPurchaseOpen(false);
      resetForm();
    } else {
      const invoiceNum = `خ-${getCurrentJalaliDate().replace(/\//g, '').slice(2)}${Math.floor(10 + Math.random() * 90)}`;

      const newInvoice: Invoice = {
        id: `inv-pur-${Date.now()}`,
        invoiceNumber: invoiceNum,
        type: 'purchase',
        partyId: supplier?.id || '',
        partyName: supplier?.name || '',
        partyPhone: supplier?.phone,
        date: purchaseDate,
        createdAt: new Date().toISOString(),
        items: [...items],
        subtotal,
        discountTotal: 0,
        taxPercent: 0,
        taxTotal: 0,
        grandTotal,
        paidAmount: effectivePaid,
        creditAmount: effectiveCredit,
        paymentMethod: effectiveCredit === 0 ? 'cash' : effectivePaid === 0 ? 'credit' : 'partial',
        isSettled: effectiveCredit === 0,
        status: 'completed',
        notes: purchaseNotes,
      };

      onCreatePurchase(newInvoice);
      setIsNewPurchaseOpen(false);
      resetForm();
      onPrintInvoice(newInvoice);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-black text-base sm:text-lg text-slate-900">فاکتورهای خرید و ورود به انبار</h2>
            <p className="text-xs text-slate-500">ثبت فاکتور تامین‌کنندگان و افزایش آنی موجودی انبار</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => exportPurchasesToExcel(filteredPurchases, settings)}
            title="خروجی فاکتورهای خرید به اکسل"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>خروجی اکسل</span>
          </button>

          <button
            onClick={() => printPurchasesReportPDF(filteredPurchases, settings)}
            title="گزارش و خروجی PDF فاکتورهای خرید"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>گزارش PDF</span>
          </button>

          <button
            id="btn-new-purchase"
            onClick={() => {
              resetForm();
              setIsNewPurchaseOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer w-full sm:w-auto justify-center active:scale-95 flex-1 sm:flex-initial"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت فاکتور خرید جدید</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجوی شماره فاکتور یا نام شرکت تامین‌کننده..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-4 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Purchases List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4">شماره فاکتور خرید</th>
                <th className="py-3 px-4">تاریخ خرید</th>
                <th className="py-3 px-4">تامین‌کننده / فروشنده</th>
                <th className="py-3 px-3 text-center">اقلام</th>
                <th className="py-3 px-3 text-left">مبلغ کل خرید</th>
                <th className="py-3 px-3 text-left">پرداخت نقدی</th>
                <th className="py-3 px-3 text-left">بستانکاری نسیه</th>
                <th className="py-3 px-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredPurchases.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {toPersianDigits(inv.invoiceNumber)}
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-500">
                    {toPersianDigits(inv.date)}
                  </td>

                  <td className="py-3 px-4 font-bold text-slate-900">
                    {inv.partyName}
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

                  <td className="py-3 px-3 text-left font-mono font-bold text-amber-700">
                    {inv.creditAmount > 0 ? formatCurrency(inv.creditAmount, settings.currency) : '-'}
                  </td>

                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(inv)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white border border-amber-200 hover:border-amber-600 transition-all text-xs font-semibold cursor-pointer shadow-xs"
                        title="ویرایش فاکتور خرید"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>ویرایش</span>
                      </button>

                      <button
                        onClick={() => onPrintInvoice(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all text-xs font-semibold cursor-pointer shadow-xs"
                        title="چاپ فاکتور خرید"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>چاپ</span>
                      </button>

                      {onDeletePurchase && (
                        <button
                          onClick={() => setInvoiceToDelete(inv)}
                          className="p-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-all text-xs cursor-pointer shadow-xs"
                          title="حذف فاکتور خرید"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    هیچ فاکتور خریدی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW / EDIT PURCHASE MODAL */}
      {isNewPurchaseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-5 text-slate-900 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl border ${editingInvoice ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
                  {editingInvoice ? <Edit3 className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingInvoice ? `ویرایش فاکتور خرید شماره ${toPersianDigits(editingInvoice.invoiceNumber)}` : 'ثبت فاکتور خرید و ورود کالا به انبار'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingInvoice ? 'اصلاح اقلام خرید، مبالغ پرداختی و بستانکاری تامین‌کننده' : 'موجودی انبار به صورت خودکار افزایش می‌یابد'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsNewPurchaseOpen(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPurchase} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">تامین‌کننده / فروشنده *</label>
                  <select
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  >
                    <option value="">-- انتخاب تامین‌کننده --</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.phone}) {s.currentBalance < 0 ? `- بستانکاری: ${formatCurrency(Math.abs(s.currentBalance), settings.currency)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">تاریخ خرید</label>
                  <input
                    type="text"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              {/* Add Items Row */}
              <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-indigo-600" />
                  <span>اقلام خریداری شده</span>
                </div>

                {itemError && (
                  <div className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                    {itemError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] text-slate-600 mb-0.5">انتخاب کالا</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        const prod = products.find((p) => p.id === e.target.value);
                        if (prod) setItemCost(prod.purchasePrice);
                      }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 shadow-xs"
                    >
                      <option value="">-- انتخاب کالا --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} - موجودی فعلی: {toPersianDigits(p.stock)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-600 mb-0.5">تعداد ورود</label>
                    <input
                      type="number"
                      value={itemQty}
                      onChange={(e) => setItemQty(e.target.value ? Number(e.target.value) : '')}
                      min="1"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 font-mono shadow-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] text-slate-600 mb-0.5">قیمت خرید واحد (تومان)</label>
                    <input
                      type="number"
                      value={itemCost}
                      onChange={(e) => setItemCost(e.target.value ? Number(e.target.value) : '')}
                      placeholder="قیمت خرید"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 font-mono shadow-xs"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-end">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                    >
                      + افزودن
                    </button>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs shadow-xs">
                <table className="w-full text-right">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">ردیف</th>
                      <th className="py-2 px-3">شرح کالا</th>
                      <th className="py-2 px-2 text-center">تعداد</th>
                      <th className="py-2 px-3 text-left">قیمت خرید</th>
                      <th className="py-2 px-3 text-left">جمع کل</th>
                      <th className="py-2 px-2 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        <td className="py-2 px-3 text-slate-400 font-mono">{toPersianDigits(idx + 1)}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.productTitle}</td>
                        <td className="py-2 px-2 text-center font-bold text-slate-900 font-mono">{toPersianDigits(item.quantity)} {item.unit}</td>
                        <td className="py-2 px-3 text-left font-mono text-slate-700">{formatNumber(item.unitPrice)}</td>
                        <td className="py-2 px-3 text-left font-mono font-bold text-indigo-600">{formatNumber(item.total)}</td>
                        <td className="py-2 px-2 text-center">
                          <button type="button" onClick={() => handleRemoveItem(idx)} className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {items.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-5 text-center text-slate-400">
                          هنوز اقلامی به فاکتور خرید اضافه نشده است.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Payment Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">وضعیت تسویه فاکتور با تامین‌کننده</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('cash')}
                      className={`py-1.5 text-xs rounded-lg font-semibold transition-all cursor-pointer ${
                        paymentMode === 'cash' ? 'bg-indigo-50 text-indigo-700 border border-indigo-300 shadow-xs' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      نقدی کامل
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMode('credit')}
                      className={`py-1.5 text-xs rounded-lg font-semibold transition-all cursor-pointer ${
                        paymentMode === 'credit' ? 'bg-amber-50 text-amber-800 border border-amber-300 shadow-xs' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      بستانکاری نسیه
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMode('partial')}
                      className={`py-1.5 text-xs rounded-lg font-semibold transition-all cursor-pointer ${
                        paymentMode === 'partial' ? 'bg-indigo-50 text-indigo-700 border border-indigo-300 shadow-xs' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      ترکیبی
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-slate-200 text-xs space-y-1.5 shadow-xs">
                  <div className="flex justify-between font-extrabold text-slate-900">
                    <span>مبلغ کل فاکتور خرید:</span>
                    <span className="font-mono text-indigo-600">{formatCurrency(grandTotal, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>پرداخت شده:</span>
                    <span className="font-mono font-bold text-emerald-600">{formatCurrency(effectivePaid, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-amber-700">
                    <span>مانده بدهی ما به تامین‌کننده:</span>
                    <span className="font-mono">{formatCurrency(effectiveCredit, settings.currency)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewPurchaseOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={items.length === 0 || !selectedSupplierId}
                  className={`px-5 py-2.5 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-40 cursor-pointer active:scale-95 transition-all flex items-center gap-1.5 ${
                    editingInvoice
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {editingInvoice ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ذخیره تغییرات فاکتور خرید</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ثبت خرید و افزایش انبار</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE PURCHASE CONFIRMATION MODAL */}
      {invoiceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">حذف فاکتور خرید</h3>
                <p className="text-xs text-slate-500">شماره: {toPersianDigits(invoiceToDelete.invoiceNumber)}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-rose-50/50 p-3 rounded-xl border border-rose-100">
              آیا از حذف فاکتور خرید مربوط به تامین‌کننده <strong>{invoiceToDelete.partyName}</strong> به مبلغ <strong>{formatCurrency(invoiceToDelete.grandTotal, settings.currency)}</strong> اطمینان دارید؟
              <br />
              <span className="text-rose-700 mt-1 block">
                توجه: اقلام خریداری شده از موجودی انبار کسر شده و حساب بستانکاری تامین‌کننده و دفتر معین اصلاح خواهد شد.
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
                  if (onDeletePurchase) {
                    onDeletePurchase(invoiceToDelete.id);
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
