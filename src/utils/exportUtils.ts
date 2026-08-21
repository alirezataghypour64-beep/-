import * as XLSX from 'xlsx';
import { Invoice, Product, Party, LedgerEntry, StoreSettings } from '../types';
import { formatCurrency, formatNumber, toPersianDigits, getCurrentJalaliDate } from './formatters';

/**
 * Universal Excel Exporter using SheetJS
 */
export function exportToExcel(
  data: Record<string, any>[],
  fileName: string,
  sheetName: string = 'گزارش'
) {
  try {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);

    // Auto-fit column widths
    const colWidths = Object.keys(data[0] || {}).map((key) => {
      let maxLen = key.length;
      data.forEach((row) => {
        const valStr = row[key] ? String(row[key]) : '';
        if (valStr.length > maxLen) maxLen = valStr.length;
      });
      return { wch: Math.min(Math.max(maxLen + 4, 12), 40) };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  } catch (error) {
    console.error('Error exporting to Excel:', error);
  }
}

/**
 * Open a beautifully formatted printable window designed for saving as PDF or direct printing
 */
export function openPrintableReportWindow(
  title: string,
  subtitle: string,
  summaryCards: { label: string; value: string; color?: string }[],
  columns: { header: string; key: string; align?: 'right' | 'center' | 'left'; width?: string }[],
  rows: Record<string, any>[],
  settings: StoreSettings
) {
  const printWindow = window.open('', '_blank', 'width=1000,height=800');
  if (!printWindow) {
    alert('لطفاً اجازه باز شدن پاپ‌آپ (Pop-up) را در مرورگر خود بدهید.');
    return;
  }

  const currentDate = toPersianDigits(getCurrentJalaliDate());

  const summaryHtml = summaryCards
    .map(
      (card) => `
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 16px; flex: 1; min-width: 160px;">
        <div style="font-size: 11px; color: #64748b; margin-bottom: 4px;">${card.label}</div>
        <div style="font-size: 14px; font-weight: 800; color: ${card.color || '#0f172a'};">${card.value}</div>
      </div>
    `
    )
    .join('');

  const tableHeaderHtml = columns
    .map(
      (col) => `
      <th style="padding: 10px 12px; text-align: ${col.align || 'right'}; border-bottom: 2px solid #cbd5e1; font-weight: 700; font-size: 11px; color: #334155; background: #f1f5f9; ${col.width ? `width: ${col.width};` : ''}">
        ${col.header}
      </th>
    `
    )
    .join('');

  const tableRowsHtml = rows
    .map(
      (row, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9; ${idx % 2 === 1 ? 'background: #fafafa;' : 'background: #ffffff;'}">
        ${columns
          .map(
            (col) => `
          <td style="padding: 9px 12px; text-align: ${col.align || 'right'}; font-size: 11px; color: #1e293b;">
            ${row[col.key] !== undefined && row[col.key] !== null ? row[col.key] : '—'}
          </td>
        `
          )
          .join('')}
      </tr>
    `
    )
    .join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="fa" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>${title} - ${settings.storeName}</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 12mm;
        }
        * {
          box-sizing: border-box;
          font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Tahoma, sans-serif;
        }
        body {
          margin: 0;
          padding: 24px;
          background: #ffffff;
          color: #0f172a;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .header-container {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #0f172a;
          padding-bottom: 16px;
          margin-bottom: 20px;
        }
        .store-title {
          font-size: 20px;
          font-weight: 900;
          color: #0f172a;
          margin: 0;
        }
        .report-subtitle {
          font-size: 13px;
          color: #475569;
          margin-top: 4px;
        }
        .meta-info {
          text-align: left;
          font-size: 11px;
          color: #64748b;
          line-height: 1.6;
        }
        .summary-grid {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 24px;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid #e2e8f0;
          padding-top: 12px;
          font-size: 10px;
          color: #94a3b8;
        }
        .no-print-bar {
          background: #3b82f6;
          color: white;
          padding: 12px 20px;
          border-radius: 8px;
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
        }
        .btn {
          background: #ffffff;
          color: #1e40af;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 700;
          cursor: pointer;
          font-size: 12px;
        }
        @media print {
          .no-print-bar {
            display: none !important;
          }
          body {
            padding: 0 !important;
          }
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <span>برای ذخیره فایل PDF، در پنجره چاپ گزینه <b>Save as PDF</b> یا چاپگر خود را انتخاب فرمایید.</span>
        <button class="btn" onclick="window.print()">چاپ / ذخیره PDF</button>
      </div>

      <div class="header-container">
        <div>
          <h1 class="store-title">${settings.storeName}</h1>
          <div class="report-subtitle">${title} — ${subtitle}</div>
        </div>
        <div class="meta-info">
          <div><b>تاریخ گزارش:</b> ${currentDate}</div>
          ${settings.phone || settings.mobile ? `<div><b>تلفن تماس:</b> ${toPersianDigits(settings.phone || settings.mobile)}</div>` : ''}
          ${settings.address ? `<div><b>آدرس:</b> ${settings.address}</div>` : ''}
        </div>
      </div>

      ${summaryCards.length > 0 ? `<div class="summary-grid">${summaryHtml}</div>` : ''}

      <table>
        <thead>
          <tr>${tableHeaderHtml}</tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <div class="footer">
        <div>تعداد ردیف‌های گزارش: ${toPersianDigits(rows.length)} ردیف</div>
        <div>نرم‌افزار حسابداری و انبارداری فروشگاهی — ${settings.storeName}</div>
      </div>

      <script>
        window.onload = function() {
          // auto trigger after load
          setTimeout(function() {
            window.print();
          }, 400);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

// -------------------------------------------------------------
// 1. SALES REPORT EXPORTS (خرید و فروش - فروش)
// -------------------------------------------------------------
export function exportSalesToExcel(invoices: Invoice[], settings: StoreSettings) {
  const sales = invoices.filter((i) => i.type === 'sale');
  const rows = sales.map((inv, idx) => ({
    'ردیف': idx + 1,
    'شماره فاکتور': inv.invoiceNumber,
    'تاریخ ثبت': inv.date,
    'مشتری / طرف‌حساب': inv.partyName,
    'تعداد اقلام': inv.items.reduce((s, it) => s + it.quantity, 0),
    [`جمع کل (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.grandTotal,
    [`تخفیف (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.discountTotal,
    [`مالیات (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.taxTotal,
    [`مبلغ دریافتی نقد (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.paidAmount,
    [`مانده نسیه (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.creditAmount,
    'وضعیت پرداخت': inv.isSettled ? 'تسویه کامل' : inv.paidAmount > 0 ? 'پرداخت بیعانه' : 'نسیه کامل',
    'وضعیت فاکتور': inv.status === 'cancelled' ? 'ابطال شده' : 'معتبر',
    'توضیحات': inv.notes || '',
  }));

  exportToExcel(rows, `گزارش_فروش_${getCurrentJalaliDate().replace(/\//g, '-')}`, 'گزارش فروش');
}

export function printSalesReportPDF(invoices: Invoice[], settings: StoreSettings) {
  const sales = invoices.filter((i) => i.type === 'sale' && i.status !== 'cancelled');
  const totalSalesAmount = sales.reduce((acc, i) => acc + i.grandTotal, 0);
  const totalCashPaid = sales.reduce((acc, i) => acc + i.paidAmount, 0);
  const totalCreditRemaining = sales.reduce((acc, i) => acc + i.creditAmount, 0);

  const summaryCards = [
    { label: 'تعداد کل فاکتورها', value: `${toPersianDigits(sales.length)} فاکتور`, color: '#3b82f6' },
    { label: 'مجموع فروش کل', value: formatCurrency(totalSalesAmount, settings.currency), color: '#0f172a' },
    { label: 'مجموع دریافتی نقد', value: formatCurrency(totalCashPaid, settings.currency), color: '#10b981' },
    { label: 'مانده طلب نسیه', value: formatCurrency(totalCreditRemaining, settings.currency), color: '#ef4444' },
  ];

  const columns = [
    { header: 'ردیف', key: 'row', align: 'center' as const, width: '45px' },
    { header: 'شماره فاکتور', key: 'invoiceNumber', align: 'center' as const },
    { header: 'تاریخ', key: 'date', align: 'center' as const },
    { header: 'خریدار / طرف‌حساب', key: 'partyName' },
    { header: 'مبلغ کل', key: 'grandTotal', align: 'left' as const },
    { header: 'پرداختی نقد', key: 'paidAmount', align: 'left' as const },
    { header: 'مانده نسیه', key: 'creditAmount', align: 'left' as const },
    { header: 'وضعیت تسویه', key: 'status', align: 'center' as const },
  ];

  const rows = sales.map((inv, idx) => ({
    row: toPersianDigits(idx + 1),
    invoiceNumber: toPersianDigits(inv.invoiceNumber),
    date: toPersianDigits(inv.date),
    partyName: inv.partyName,
    grandTotal: formatCurrency(inv.grandTotal, settings.currency),
    paidAmount: formatCurrency(inv.paidAmount, settings.currency),
    creditAmount: formatCurrency(inv.creditAmount, settings.currency),
    status: inv.isSettled ? 'تسویه شده' : inv.paidAmount > 0 ? 'تسویه ناقص' : 'نسیه',
  }));

  openPrintableReportWindow(
    'گزارش جامع فروش فاکتورها',
    `لیست فاکتورهای فروش ثبت‌شده فروشگاه`,
    summaryCards,
    columns,
    rows,
    settings
  );
}

// -------------------------------------------------------------
// 2. PURCHASES REPORT EXPORTS (خرید و تامین)
// -------------------------------------------------------------
export function exportPurchasesToExcel(invoices: Invoice[], settings: StoreSettings) {
  const purchases = invoices.filter((i) => i.type === 'purchase');
  const rows = purchases.map((inv, idx) => ({
    'ردیف': idx + 1,
    'شماره فاکتور خرید': inv.invoiceNumber,
    'تاریخ ثبت خرید': inv.date,
    'تامین‌کننده / فروشنده': inv.partyName,
    'تعداد اقلام خریداری‌شده': inv.items.reduce((s, it) => s + it.quantity, 0),
    [`مبلغ کل خرید (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.grandTotal,
    [`مبلغ پرداخت‌شده (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.paidAmount,
    [`مانده بدهی به تامین‌کننده (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: inv.creditAmount,
    'وضعیت تسویه': inv.isSettled ? 'تسویه کامل' : inv.paidAmount > 0 ? 'بیعانه' : 'نسیه/مدت‌دار',
    'توضیحات': inv.notes || '',
  }));

  exportToExcel(rows, `گزارش_خریدهای_فروشگاه_${getCurrentJalaliDate().replace(/\//g, '-')}`, 'گزارش خرید');
}

export function printPurchasesReportPDF(invoices: Invoice[], settings: StoreSettings) {
  const purchases = invoices.filter((i) => i.type === 'purchase');
  const totalPurchasesAmount = purchases.reduce((acc, i) => acc + i.grandTotal, 0);
  const totalPaid = purchases.reduce((acc, i) => acc + i.paidAmount, 0);
  const totalRemainingDebt = purchases.reduce((acc, i) => acc + i.creditAmount, 0);

  const summaryCards = [
    { label: 'تعداد فاکتورهای خرید', value: `${toPersianDigits(purchases.length)} فاکتور`, color: '#6366f1' },
    { label: 'مجموع کل خرید و فاکتورها', value: formatCurrency(totalPurchasesAmount, settings.currency), color: '#0f172a' },
    { label: 'مجموع پرداختی به تامین‌کنندگان', value: formatCurrency(totalPaid, settings.currency), color: '#10b981' },
    { label: 'مانده بدهی به بازار', value: formatCurrency(totalRemainingDebt, settings.currency), color: '#ef4444' },
  ];

  const columns = [
    { header: 'ردیف', key: 'row', align: 'center' as const, width: '45px' },
    { header: 'شماره فاکتور', key: 'invoiceNumber', align: 'center' as const },
    { header: 'تاریخ', key: 'date', align: 'center' as const },
    { header: 'تامین‌کننده / فروشنده', key: 'partyName' },
    { header: 'مبلغ کل خرید', key: 'grandTotal', align: 'left' as const },
    { header: 'پرداختی نقد', key: 'paidAmount', align: 'left' as const },
    { header: 'مانده بدهی', key: 'creditAmount', align: 'left' as const },
    { header: 'وضعیت تسویه', key: 'status', align: 'center' as const },
  ];

  const rows = purchases.map((inv, idx) => ({
    row: toPersianDigits(idx + 1),
    invoiceNumber: toPersianDigits(inv.invoiceNumber),
    date: toPersianDigits(inv.date),
    partyName: inv.partyName,
    grandTotal: formatCurrency(inv.grandTotal, settings.currency),
    paidAmount: formatCurrency(inv.paidAmount, settings.currency),
    creditAmount: formatCurrency(inv.creditAmount, settings.currency),
    status: inv.isSettled ? 'تسویه شده' : inv.paidAmount > 0 ? 'ناقص' : 'مدت‌دار/نسیه',
  }));

  openPrintableReportWindow(
    'گزارش جامع فاکتورهای خرید و تامین کالا',
    `لیست کلیه خریدهای انجام‌شده و گردش تامین کالا`,
    summaryCards,
    columns,
    rows,
    settings
  );
}

// -------------------------------------------------------------
// 3. INVENTORY REPORT EXPORTS (انبار و موجودی کالاها)
// -------------------------------------------------------------
export function exportInventoryToExcel(products: Product[], settings: StoreSettings) {
  const rows = products.map((p, idx) => ({
    'ردیف': idx + 1,
    'کد کالا': p.code,
    'عنوان کالا': p.title,
    'دسته‌بندی': p.category || 'عمومی',
    'موجودی فعلی': p.stock,
    'واحد شمارش': p.unit || 'عدد',
    [`قیمت خرید (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: p.purchasePrice,
    [`قیمت فروش (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: p.salePrice,
    [`ارزش ریالی خرید (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: Math.max(0, p.stock) * p.purchasePrice,
    [`ارزش ریالی فروش (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: Math.max(0, p.stock) * p.salePrice,
    'حداقل موجودی هشدار': p.minStock,
    'وضعیت موجودی': p.stock <= 0 ? 'ناموجود' : p.stock <= p.minStock ? 'کسری موجودی' : 'موجود',
    'توضیحات': p.description || '',
  }));

  exportToExcel(rows, `گزارش_موجودی_انبار_${getCurrentJalaliDate().replace(/\//g, '-')}`, 'موجودی انبار');
}

export function printInventoryReportPDF(products: Product[], settings: StoreSettings) {
  const totalItemsCount = products.length;
  const totalUnits = products.reduce((acc, p) => acc + Math.max(0, p.stock), 0);
  const totalPurchaseValue = products.reduce((acc, p) => acc + Math.max(0, p.stock) * p.purchasePrice, 0);
  const totalSaleValue = products.reduce((acc, p) => acc + Math.max(0, p.stock) * p.salePrice, 0);

  const summaryCards = [
    { label: 'تعداد عناوین کالا', value: `${toPersianDigits(totalItemsCount)} کالا`, color: '#3b82f6' },
    { label: 'مجموع تعداد اقلام موجود', value: `${formatNumber(totalUnits)} واحد`, color: '#6366f1' },
    { label: 'ارزش کل انبار (قیمت خرید)', value: formatCurrency(totalPurchaseValue, settings.currency), color: '#0f172a' },
    { label: 'ارزش کل انبار (قیمت فروش)', value: formatCurrency(totalSaleValue, settings.currency), color: '#10b981' },
  ];

  const columns = [
    { header: 'ردیف', key: 'row', align: 'center' as const, width: '45px' },
    { header: 'کد کالا', key: 'code', align: 'center' as const },
    { header: 'عنوان کالا', key: 'title' },
    { header: 'دسته‌بندی', key: 'category', align: 'center' as const },
    { header: 'موجودی', key: 'stock', align: 'center' as const },
    { header: 'قیمت خرید', key: 'purchasePrice', align: 'left' as const },
    { header: 'قیمت فروش', key: 'salePrice', align: 'left' as const },
    { header: 'ارزش موجودی', key: 'totalValue', align: 'left' as const },
    { header: 'وضعیت', key: 'status', align: 'center' as const },
  ];

  const rows = products.map((p, idx) => ({
    row: toPersianDigits(idx + 1),
    code: toPersianDigits(p.code),
    title: p.title,
    category: p.category || 'عمومی',
    stock: `${toPersianDigits(p.stock)} ${p.unit || 'عدد'}`,
    purchasePrice: formatCurrency(p.purchasePrice, settings.currency, false),
    salePrice: formatCurrency(p.salePrice, settings.currency, false),
    totalValue: formatCurrency(Math.max(0, p.stock) * p.purchasePrice, settings.currency),
    status: p.stock <= 0 ? 'ناموجود' : p.stock <= p.minStock ? 'کسری موجودی' : 'موجود',
  }));

  openPrintableReportWindow(
    'گزارش جامع موجودی و ارزش ریالی انبار',
    `برگه گردش و وضعیت فیزیکی و ریالی کالاهای فروشگاه`,
    summaryCards,
    columns,
    rows,
    settings
  );
}

// -------------------------------------------------------------
// 4. LEDGER & PARTIES REPORT EXPORTS (دفتر معین، حساب‌ها و طرف‌های حساب)
// -------------------------------------------------------------
export function exportPartiesToExcel(parties: Party[], settings: StoreSettings) {
  const rows = parties.map((p, idx) => ({
    'ردیف': idx + 1,
    'نام و نام خانوادگی / شرکت': p.name,
    'شماره تماس': p.phone || '—',
    'نقش طرف‌حساب': p.type === 'customer' ? 'مشتری' : p.type === 'supplier' ? 'تامین‌کننده' : 'همکار',
    [`مانده حساب (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: Math.abs(p.currentBalance),
    'وضعیت تراز': p.currentBalance > 0 ? 'بدهکار به ما' : p.currentBalance < 0 ? 'بستانکار از ما' : 'تسویه / بی‌حساب',
    'کد ملی / شناسه': p.nationalId || '',
    'آدرس': p.address || '',
    'یادداشت': p.notes || '',
  }));

  exportToExcel(rows, `لیست_طرف_حسابها_${getCurrentJalaliDate().replace(/\//g, '-')}`, 'طرف‌های حساب');
}

export function printPartiesReportPDF(parties: Party[], settings: StoreSettings) {
  const totalDebtors = parties.filter((p) => p.currentBalance > 0);
  const totalCreditors = parties.filter((p) => p.currentBalance < 0);
  const totalDebtorAmount = totalDebtors.reduce((acc, p) => acc + p.currentBalance, 0);
  const totalCreditorAmount = totalCreditors.reduce((acc, p) => acc + Math.abs(p.currentBalance), 0);

  const summaryCards = [
    { label: 'تعداد کل طرف‌های حساب', value: `${toPersianDigits(parties.length)} شخص/شرکت`, color: '#3b82f6' },
    { label: 'مجموع طلب ما از بدهکاران', value: formatCurrency(totalDebtorAmount, settings.currency), color: '#ef4444' },
    { label: 'مجموع بدهی ما به بستانکاران', value: formatCurrency(totalCreditorAmount, settings.currency), color: '#6366f1' },
    { label: 'تراز خالص دفتر معین', value: formatCurrency(Math.abs(totalDebtorAmount - totalCreditorAmount), settings.currency), color: '#10b981' },
  ];

  const columns = [
    { header: 'ردیف', key: 'row', align: 'center' as const, width: '45px' },
    { header: 'نام طرف‌حساب', key: 'name' },
    { header: 'شماره تماس', key: 'phone', align: 'center' as const },
    { header: 'نقش', key: 'type', align: 'center' as const },
    { header: 'مانده حساب', key: 'balance', align: 'left' as const },
    { header: 'وضعیت تراز', key: 'status', align: 'center' as const },
  ];

  const rows = parties.map((p, idx) => ({
    row: toPersianDigits(idx + 1),
    name: p.name,
    phone: toPersianDigits(p.phone || '—'),
    type: p.type === 'customer' ? 'مشتری' : p.type === 'supplier' ? 'تامین‌کننده' : 'همکار',
    balance: formatCurrency(Math.abs(p.currentBalance), settings.currency),
    status: p.currentBalance > 0 ? 'بدهکار به ما' : p.currentBalance < 0 ? 'بستانکار از ما' : 'بی‌حساب',
  }));

  openPrintableReportWindow(
    'گزارش جامع تراز و لیست طرف‌های حساب',
    `صورت وضعیت مانده حساب کلیه اشخاص و طرف‌های حساب`,
    summaryCards,
    columns,
    rows,
    settings
  );
}

export function exportLedgerEntriesToExcel(
  ledgerEntries: LedgerEntry[],
  selectedParty: Party | undefined,
  settings: StoreSettings
) {
  const rows = ledgerEntries.map((e, idx) => ({
    'ردیف': idx + 1,
    'تاریخ': e.date,
    'طرف‌حساب': e.partyName,
    'شماره سند/فاکتور': e.referenceId || '—',
    'شرح سند': e.description,
    [`بدهکار (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: e.debit,
    [`بستانکار (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: e.credit,
    [`مانده نهایی (${settings.currency === 'toman' ? 'تومان' : 'ریال'})`]: Math.abs(e.balanceAfter),
    'وضعیت مانده': e.balanceAfter > 0 ? 'بدهکار' : e.balanceAfter < 0 ? 'بستانکار' : 'تسویه',
    'روش پرداخت / واریز': e.paymentMethod || '',
  }));

  const prefix = selectedParty ? `دفتر_معین_${selectedParty.name.replace(/\s+/g, '_')}` : 'دفتر_معین_کل';
  exportToExcel(rows, `${prefix}_${getCurrentJalaliDate().replace(/\//g, '-')}`, 'دفتر معین');
}

export function printLedgerEntriesPDF(
  ledgerEntries: LedgerEntry[],
  selectedParty: Party | undefined,
  settings: StoreSettings
) {
  const totalDebit = ledgerEntries.reduce((acc, e) => acc + e.debit, 0);
  const totalCredit = ledgerEntries.reduce((acc, e) => acc + e.credit, 0);
  const netBalance = totalDebit - totalCredit;

  const summaryCards = [
    { label: 'مجموع گردش بدهکار', value: formatCurrency(totalDebit, settings.currency), color: '#ef4444' },
    { label: 'مجموع گردش بستانکار', value: formatCurrency(totalCredit, settings.currency), color: '#10b981' },
    {
      label: 'مانده نهایی حساب',
      value: `${formatCurrency(Math.abs(netBalance), settings.currency)} ${netBalance > 0 ? '(بدهکار)' : netBalance < 0 ? '(بستانکار)' : '(تسویه)'}`,
      color: netBalance > 0 ? '#ef4444' : netBalance < 0 ? '#6366f1' : '#10b981',
    },
  ];

  const columns = [
    { header: 'ردیف', key: 'row', align: 'center' as const, width: '45px' },
    { header: 'تاریخ', key: 'date', align: 'center' as const },
    { header: 'طرف حساب', key: 'partyName' },
    { header: 'شماره سند', key: 'referenceId', align: 'center' as const },
    { header: 'شرح سند', key: 'description' },
    { header: 'بدهکار', key: 'debit', align: 'left' as const },
    { header: 'بستانکار', key: 'credit', align: 'left' as const },
    { header: 'مانده حساب', key: 'balanceAfter', align: 'left' as const },
  ];

  const rows = ledgerEntries.map((e, idx) => ({
    row: toPersianDigits(idx + 1),
    date: toPersianDigits(e.date),
    partyName: e.partyName,
    referenceId: e.referenceId ? toPersianDigits(e.referenceId) : '—',
    description: e.description + (e.paymentMethod ? ` (${e.paymentMethod})` : ''),
    debit: e.debit > 0 ? formatNumber(e.debit) : '—',
    credit: e.credit > 0 ? formatNumber(e.credit) : '—',
    balanceAfter: `${formatNumber(Math.abs(e.balanceAfter))} ${e.balanceAfter > 0 ? 'بد' : e.balanceAfter < 0 ? 'بس' : 'تسویه'}`,
  }));

  const reportTitle = selectedParty
    ? `ریز حساب دفتر معین: ${selectedParty.name}`
    : 'دفتر معین و گردش کل حساب‌ها';

  openPrintableReportWindow(
    reportTitle,
    selectedParty ? `شماره تماس: ${selectedParty.phone || '—'}` : 'گردش کلیه اسناد مالی و فاکتورها',
    summaryCards,
    columns,
    rows,
    settings
  );
}
