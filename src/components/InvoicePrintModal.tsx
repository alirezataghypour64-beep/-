import React from 'react';
import { Printer, X, Download, CheckCircle, ShieldCheck } from 'lucide-react';
import { Invoice, StoreSettings } from '../types';
import { formatCurrency, formatNumber, toPersianDigits } from '../utils/formatters';

interface InvoicePrintModalProps {
  invoice: Invoice | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  invoice,
  settings,
  onClose,
}) => {
  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case 'sale':
        return 'فاکتور رسمی فروش کالا';
      case 'purchase':
        return 'فاکتور خرید کالا و اقلام';
      case 'sale_return':
        return 'صورت‌حساب برگشت از فروش';
      case 'purchase_return':
        return 'صورت‌حساب برگشت از خرید';
      default:
        return 'فاکتور فروش';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto no-print">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-4 sm:p-6 text-slate-900 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Controls - Hidden during print */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 no-print">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-base text-slate-900">پیش‌نمایش و چاپ فاکتور</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-lg border border-indigo-200 font-mono font-bold">
              {invoice.invoiceNumber}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-print-action"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ فاکتور (Print)</span>
            </button>

            <button
              id="btn-close-print-modal"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE AREA */}
        <div 
          id="printable-invoice" 
          className="bg-white text-slate-900 p-6 sm:p-8 rounded-xl shadow-xs border border-slate-200 text-sm font-sans"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4 mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-1">
                {settings.storeName}
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                مدیریت: {settings.ownerName} | تلفن: {settings.phone}
              </p>
              {settings.address && (
                <p className="text-xs text-slate-500 mt-0.5">
                  نشانی: {settings.address}
                </p>
              )}
            </div>

            <div className="text-left">
              <div className="inline-block px-3 py-1 bg-slate-100 border border-slate-300 rounded font-bold text-xs text-slate-800 mb-2">
                {getTypeName(invoice.type)}
              </div>
              <div className="text-xs text-slate-700 space-y-0.5">
                <div><span className="font-semibold">شماره فاکتور:</span> {toPersianDigits(invoice.invoiceNumber)}</div>
                <div><span className="font-semibold">تاریخ:</span> {toPersianDigits(invoice.date)}</div>
                {invoice.dueDate && invoice.creditAmount > 0 && (
                  <div className="text-rose-700 font-bold">
                    <span>موعد تسویه نسیه:</span> {toPersianDigits(invoice.dueDate)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Party Details */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500 font-medium">طرف حساب / خریدار:</span>{' '}
              <span className="font-bold text-slate-900 text-sm">{invoice.partyName}</span>
            </div>
            {invoice.partyPhone && (
              <div>
                <span className="text-slate-500 font-medium">شماره تماس:</span>{' '}
                <span className="font-medium text-slate-800">{toPersianDigits(invoice.partyPhone)}</span>
              </div>
            )}
            <div>
              <span className="text-slate-500 font-medium">نوع تسویه:</span>{' '}
              <span className="font-bold text-slate-800">
                {invoice.creditAmount === 0 
                  ? 'تسویه کامل نقدی' 
                  : invoice.paidAmount === 0 
                    ? 'تماماً نسیه (مدت‌دار)' 
                    : 'ترکیبی (بخشی نقد + مانده نسیه)'}
              </span>
            </div>
            {invoice.notes && (
              <div className="sm:col-span-2">
                <span className="text-slate-500 font-medium">توضیحات:</span>{' '}
                <span className="text-slate-700">{invoice.notes}</span>
              </div>
            )}
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="bg-slate-100 border-y border-slate-300 text-slate-800 font-bold">
                  <th className="py-2 px-2 text-center w-10">ردیف</th>
                  <th className="py-2 px-2">کد</th>
                  <th className="py-2 px-3">شرح کالا یا خدمات</th>
                  <th className="py-2 px-2 text-center">واحد</th>
                  <th className="py-2 px-2 text-center">تعداد</th>
                  <th className="py-2 px-3 text-left">قیمت واحد ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</th>
                  <th className="py-2 px-2 text-left">تخفیف</th>
                  <th className="py-2 px-3 text-left">جمع کل ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-2 px-2 text-center font-medium text-slate-500">{toPersianDigits(idx + 1)}</td>
                    <td className="py-2 px-2 text-slate-600 font-mono text-[11px]">{toPersianDigits(item.productCode)}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">{item.productTitle}</td>
                    <td className="py-2 px-2 text-center text-slate-600">{item.unit}</td>
                    <td className="py-2 px-2 text-center font-bold text-slate-900">{toPersianDigits(item.quantity)}</td>
                    <td className="py-2 px-3 text-left font-mono">{formatNumber(item.unitPrice)}</td>
                    <td className="py-2 px-2 text-left font-mono text-rose-600">{item.discount > 0 ? formatNumber(item.discount) : '-'}</td>
                    <td className="py-2 px-3 text-left font-bold font-mono text-slate-900">{formatNumber(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-300 pt-3">
            
            {/* Bank Card & Payment Note */}
            <div className="bg-slate-50 border border-slate-200 rounded p-3 text-[11px] space-y-1">
              <div className="font-bold text-slate-800">اطلاعات واریز حساب فروشگاه:</div>
              {settings.bankName && <div>بانک: {settings.bankName}</div>}
              {settings.cardNumber && <div>شماره کارت: <span className="font-mono font-bold">{toPersianDigits(settings.cardNumber)}</span></div>}
              {settings.shebaNumber && <div>شماره شبا: <span className="font-mono">{settings.shebaNumber}</span></div>}
              <div className="text-slate-500 pt-1 italic">{settings.invoiceFooterNote}</div>
            </div>

            {/* Financial summary numbers */}
            <div className="bg-slate-100 rounded p-3 text-xs space-y-1.5 border border-slate-300">
              <div className="flex justify-between text-slate-600">
                <span>جمع اقلام:</span>
                <span className="font-mono font-medium">{formatCurrency(invoice.subtotal, settings.currency)}</span>
              </div>

              {invoice.discountTotal > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>تخفیف کل:</span>
                  <span className="font-mono font-medium">- {formatCurrency(invoice.discountTotal, settings.currency)}</span>
                </div>
              )}

              {invoice.taxTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>مالیات بر ارزش افزوده ({toPersianDigits(invoice.taxPercent)}%):</span>
                  <span className="font-mono font-medium">{formatCurrency(invoice.taxTotal, settings.currency)}</span>
                </div>
              )}

              <div className="flex justify-between font-black text-sm border-t border-slate-300 pt-1.5 text-slate-900">
                <span>مبلغ قابل پرداخت فاکتور:</span>
                <span className="font-mono text-emerald-800">{formatCurrency(invoice.grandTotal, settings.currency)}</span>
              </div>

              <div className="flex justify-between text-slate-700 border-t border-dashed border-slate-300 pt-1">
                <span>پرداخت شده نقدی:</span>
                <span className="font-mono font-bold text-emerald-700">{formatCurrency(invoice.paidAmount, settings.currency)}</span>
              </div>

              <div className="flex justify-between font-bold text-rose-700">
                <span>مانده بدهکاری (نسیه):</span>
                <span className="font-mono">{formatCurrency(invoice.creditAmount, settings.currency)}</span>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-8 pt-4 border-t border-slate-200 text-center text-xs text-slate-600">
            <div>
              <div className="font-semibold mb-8">مهر و امضای فروشنده</div>
              <div className="border-b border-dashed border-slate-400 w-32 mx-auto"></div>
            </div>
            <div>
              <div className="font-semibold mb-8">امضا و تایید دریافت‌کننده (خریدار)</div>
              <div className="border-b border-dashed border-slate-400 w-32 mx-auto"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
