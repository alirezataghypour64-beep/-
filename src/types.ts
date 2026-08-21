export type Currency = 'toman' | 'rial';

export type PartyType = 'customer' | 'supplier' | 'both';

export interface Party {
  id: string;
  name: string;
  phone: string;
  type: PartyType;
  isCreditAllowed: boolean;
  creditLimit: number; // سقف اعتبار نسیه به تومان
  currentBalance: number; // مانده حساب: مثبت = بدهکار به ما (نسیه‌بر)، منفی = بستانکار از ما (ما به او بدهکاریم)
  address?: string;
  nationalId?: string;
  notes?: string;
  createdAt: string;
  dueDateDays?: number; // مهلت تسویه نسیه به روز (مثلا ۳۰ روز)
  lastCreditDate?: string; // تاریخ آخرین خرید نسیه
}

export interface Product {
  id: string;
  code: string;
  title: string;
  category: string;
  unit: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  description?: string;
  createdAt: string;
}

export interface InvoiceItem {
  productId: string;
  productCode: string;
  productTitle: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  purchasePrice: number; // برای محاسبه دقیق سود
  discount: number;
  total: number;
}

export type InvoiceType = 'sale' | 'purchase' | 'sale_return' | 'purchase_return';
export type PaymentMethod = 'cash' | 'credit' | 'partial' | 'bank_transfer' | 'cheque';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: InvoiceType;
  partyId: string;
  partyName: string;
  partyPhone?: string;
  date: string; // تاریخ شمسی مانند 1403/06/15
  createdAt: string; // ISO string
  items: InvoiceItem[];
  subtotal: number;
  discountTotal: number;
  taxPercent: number;
  taxTotal: number;
  grandTotal: number;
  paidAmount: number; // مبلغ پرداخت شده نقدی
  creditAmount: number; // مبلغ باقیمانده نسیه
  paymentMethod: PaymentMethod;
  dueDate?: string; // موعد تسویه نسیه
  isSettled: boolean; // آیا کل مبلغ تسویه شده
  status: 'completed' | 'cancelled';
  notes?: string;
}

export type LedgerEntryType = 
  | 'sale_invoice'
  | 'purchase_invoice'
  | 'debt_collection'
  | 'payment_to_supplier'
  | 'adjustment'
  | 'manual_voucher';

export interface LedgerEntry {
  id: string;
  date: string; // تاریخ شمسی
  createdAt: string;
  partyId: string;
  partyName: string;
  type: LedgerEntryType;
  referenceId?: string; // شماره فاکتور یا سند
  description: string;
  debit: number; // بدهکار (مشتری از ما کالا خریده یا ما به طلبکار وجه داده‌ایم)
  credit: number; // بستانکار (مشتری پول داده یا از تامین‌کننده خرید کرده‌ایم)
  balanceAfter: number; // مانده حساب پس از این تراکنش (مثبت = بدهکار به ما، منفی = بستانکار)
  paymentMethod?: string;
}

export type StockMovementType = 
  | 'in_purchase'
  | 'out_sale'
  | 'in_return'
  | 'out_return'
  | 'manual_adjustment';

export interface StockMovement {
  id: string;
  productId: string;
  productTitle: string;
  date: string;
  createdAt: string;
  type: StockMovementType;
  referenceId?: string;
  quantity: number; // مثبت برای ورود، منفی برای خروج
  remainingStock: number;
  unitPrice: number;
  description: string;
}

export interface StoreSettings {
  storeName: string;
  ownerName: string;
  phone: string;
  mobile: string;
  address: string;
  taxRate: number;
  currency: Currency;
  cardNumber?: string;
  shebaNumber?: string;
  bankName?: string;
  defaultCreditDays: number;
  invoiceFooterNote: string;
}

export interface QuickReminderTemplate {
  id: string;
  title: string;
  text: string;
}
