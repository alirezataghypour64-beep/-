import React, { useState } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  AlertTriangle, 
  TrendingUp, 
  DollarSign, 
  Layers, 
  Edit, 
  SlidersHorizontal, 
  Clock, 
  X, 
  Check, 
  RotateCcw,
  ArrowUpRight,
  ArrowDownLeft,
  FileSpreadsheet,
  Printer,
  Tag
} from 'lucide-react';
import { Product, StockMovement, StoreSettings } from '../types';
import { formatCurrency, formatNumber, toPersianDigits, getCurrentJalaliDate } from '../utils/formatters';
import { exportInventoryToExcel, printInventoryReportPDF } from '../utils/exportUtils';

interface InventoryViewProps {
  products: Product[];
  movements: StockMovement[];
  settings: StoreSettings;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onStockAdjustment: (productId: string, quantity: number, type: 'in' | 'out', reason: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  movements,
  settings,
  onAddProduct,
  onUpdateProduct,
  onStockAdjustment,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [cardexProduct, setCardexProduct] = useState<Product | null>(null);
  const [adjustmentProduct, setAdjustmentProduct] = useState<Product | null>(null);

  // New product form
  const [productForm, setProductForm] = useState<Partial<Product>>({
    code: '',
    title: '',
    category: 'عمومی',
    unit: 'عدد',
    purchasePrice: 0,
    salePrice: 0,
    stock: 0,
    minStock: 5,
    description: '',
  });

  // Adjustment form
  const [adjType, setAdjType] = useState<'in' | 'out'>('in');
  const [adjQty, setAdjQty] = useState<number | ''>('');
  const [adjReason, setAdjReason] = useState('انبارگردانی و اصلاح موجودی');

  // Calculate high-level stats
  const totalItemsCount = products.length;
  const totalUnitsInStock = products.reduce((acc, p) => acc + Math.max(0, p.stock), 0);
  const totalPurchaseValue = products.reduce((acc, p) => acc + (Math.max(0, p.stock) * p.purchasePrice), 0);
  const totalSaleValue = products.reduce((acc, p) => acc + (Math.max(0, p.stock) * p.salePrice), 0);
  const potentialProfit = Math.max(0, totalSaleValue - totalPurchaseValue);
  const lowStockItems = products.filter((p) => p.stock > 0 && p.stock <= p.minStock);
  const outOfStockItems = products.filter((p) => p.stock <= 0);

  // Categories list
  const categories = Array.from(new Set(products.map((p) => p.category || 'عمومی')));

  // Filtered products
  const filteredProducts = products.filter((p) => {
    const matchesSearch = 
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.includes(searchTerm) ||
      (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;

    if (stockFilter === 'low') return p.stock > 0 && p.stock <= p.minStock;
    if (stockFilter === 'out') return p.stock <= 0;

    return true;
  });

  // Save Add/Edit Product
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.title) return;

    if (editingProduct) {
      const updated: Product = {
        ...editingProduct,
        title: productForm.title!,
        code: productForm.code || editingProduct.code,
        category: productForm.category || 'عمومی',
        unit: productForm.unit || 'عدد',
        purchasePrice: Number(productForm.purchasePrice) || 0,
        salePrice: Number(productForm.salePrice) || 0,
        stock: Number(productForm.stock) || 0,
        minStock: Number(productForm.minStock) || 5,
        description: productForm.description || '',
      };
      onUpdateProduct(updated);
      setEditingProduct(null);
    } else {
      const newProd: Product = {
        id: `prod-${Date.now()}`,
        title: productForm.title!,
        code: productForm.code || `${Math.floor(1000 + Math.random() * 9000)}`,
        category: productForm.category || 'عمومی',
        unit: productForm.unit || 'عدد',
        purchasePrice: Number(productForm.purchasePrice) || 0,
        salePrice: Number(productForm.salePrice) || 0,
        stock: Number(productForm.stock) || 0,
        minStock: Number(productForm.minStock) || 5,
        description: productForm.description || '',
        createdAt: new Date().toISOString(),
      };
      onAddProduct(newProd);
      setIsAddModalOpen(false);
    }

    setProductForm({
      code: '',
      title: '',
      category: 'عمومی',
      unit: 'عدد',
      purchasePrice: 0,
      salePrice: 0,
      stock: 0,
      minStock: 5,
      description: '',
    });
  };

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      code: prod.code,
      title: prod.title,
      category: prod.category,
      unit: prod.unit,
      purchasePrice: prod.purchasePrice,
      salePrice: prod.salePrice,
      stock: prod.stock,
      minStock: prod.minStock,
      description: prod.description,
    });
    setIsAddModalOpen(true);
  };

  // Submit stock adjustment
  const handleAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustmentProduct || !adjQty || adjQty <= 0) return;

    onStockAdjustment(adjustmentProduct.id, Number(adjQty), adjType, adjReason);
    setAdjustmentProduct(null);
    setAdjQty('');
    setAdjReason('انبارگردانی و اصلاح موجودی');
  };

  return (
    <div className="space-y-6">
      
      {/* Top Valuation Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-sm">
          <div className="p-3.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-semibold">ارزش خرید کل انبار</span>
            <div className="text-lg sm:text-xl font-black text-slate-900 font-mono mt-0.5">
              {formatCurrency(totalPurchaseValue, settings.currency)}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">{toPersianDigits(totalUnitsInStock)} واحد کالا در انبار</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-sm">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-semibold">ارزش فروش کل انبار</span>
            <div className="text-lg sm:text-xl font-black text-emerald-600 font-mono mt-0.5">
              {formatCurrency(totalSaleValue, settings.currency)}
            </div>
            <span className="text-[11px] text-emerald-600 font-medium">سود بالقوه: {formatCurrency(potentialProfit, settings.currency)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-sm">
          <div className="p-3.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-semibold">هشدار کمبود موجودی</span>
            <div className="text-lg sm:text-xl font-black text-amber-700 font-mono mt-0.5">
              {toPersianDigits(lowStockItems.length + outOfStockItems.length)} قلم کالا
            </div>
            <span className="text-[11px] text-amber-700/90 font-medium">
              {toPersianDigits(outOfStockItems.length)} ناموجود، {toPersianDigits(lowStockItems.length)} رو به اتمام
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs text-slate-500 font-semibold">تعریف و ثبت کالای جدید</span>
            <p className="text-xs text-slate-400 mt-0.5">ثبت کد، قیمت خرید و فروش</p>
          </div>
          <button
            id="btn-add-product-trigger"
            onClick={() => {
              setEditingProduct(null);
              setProductForm({
                code: '',
                title: '',
                category: 'عمومی',
                unit: 'عدد',
                purchasePrice: 0,
                salePrice: 0,
                stock: 0,
                minStock: 5,
                description: '',
              });
              setIsAddModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>کالای جدید</span>
          </button>
        </div>

      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجوی نام کالا، کد یا دسته..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-4 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          
          {/* Categories dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-indigo-500"
          >
            <option value="all">همه دسته‌ها ({toPersianDigits(products.length)})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Stock state filter */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              onClick={() => setStockFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                stockFilter === 'all' ? 'bg-white text-slate-900 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              همه
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                stockFilter === 'low' ? 'bg-amber-100 text-amber-800' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              رو به اتمام ({toPersianDigits(lowStockItems.length)})
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                stockFilter === 'out' ? 'bg-rose-100 text-rose-800' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              ناموجود ({toPersianDigits(outOfStockItems.length)})
            </button>
          </div>

          {/* Export Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => exportInventoryToExcel(filteredProducts, settings)}
              title="خروجی گزارش انبار به اکسل"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>خروجی اکسل</span>
            </button>

            <button
              onClick={() => printInventoryReportPDF(filteredProducts, settings)}
              title="گزارش و چاپ PDF انبار"
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>گزارش PDF</span>
            </button>
          </div>

        </div>

      </div>

      {/* Products Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4 w-16 text-center">کد کالا</th>
                <th className="py-3 px-4">عنوان کالا</th>
                <th className="py-3 px-3">دسته‌بندی</th>
                <th className="py-3 px-3 text-center">واحد</th>
                <th className="py-3 px-4 text-center">موجودی انبار</th>
                <th className="py-3 px-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredProducts.map((prod) => {
                const isOut = prod.stock <= 0;
                const isLow = prod.stock > 0 && prod.stock <= prod.minStock;

                return (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-center font-mono text-slate-400 font-medium">
                      {toPersianDigits(prod.code)}
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div>{prod.title}</div>
                      {prod.description && (
                        <div className="text-[11px] text-slate-400 font-normal truncate max-w-xs">{prod.description}</div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[11px] font-medium">
                        {prod.category || 'عمومی'}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center text-slate-500">{prod.unit}</td>

                    <td className="py-3 px-3 text-left font-mono text-slate-600">
                      {formatNumber(prod.purchasePrice)}
                    </td>

                    <td className="py-3 px-3 text-left font-mono font-bold text-slate-900">
                      {formatNumber(prod.salePrice)}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5 font-bold font-mono">
                        <span className={isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-600'}>
                          {toPersianDigits(prod.stock)} {prod.unit}
                        </span>
                        {isOut && (
                          <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.2 rounded font-sans font-bold">
                            ناموجود
                          </span>
                        )}
                        {isLow && (
                          <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded font-sans font-bold">
                            کمبود
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        
                        {/* Cardex history */}
                        <button
                          onClick={() => setCardexProduct(prod)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-indigo-600 transition-colors cursor-pointer"
                          title="مشاهده کاردکس و گردش کالا"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>

                        {/* Adjust stock */}
                        <button
                          onClick={() => {
                            setAdjustmentProduct(prod);
                            setAdjQty('');
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-amber-700 transition-colors cursor-pointer"
                          title="تعدیل موجودی و انبارگردانی"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit */}
                        <button
                          onClick={() => handleOpenEdit(prod)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          title="ویرایش کالا"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    کالایی با این مشخصات در انبار یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                    {editingProduct ? 'ویرایش کالا در انبار' : 'افزودن کالای جدید به انبار'}
                  </h3>
                  <p className="text-xs text-slate-500">ثبت مشخصات و قیمت‌گذاری کالا</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingProduct(null);
                }}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">نام کالا / گیاه / ملزومات *</label>
                  <input
                    type="text"
                    value={productForm.title}
                    onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                    required
                    placeholder="مثلا: زاموفولیا، سانسوریا، خاک برگ، گلدان..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">کد یا بارکد</label>
                  <input
                    type="text"
                    value={productForm.code}
                    onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                    placeholder="1001"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">دسته‌بندی</label>
                  <input
                    type="text"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    placeholder="مثلا: گیاهان آپارتمانی، بستر کشت، کود..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">واحد شمارش</label>
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                  >
                    <option value="گلدان">گلدان</option>
                    <option value="عدد">عدد</option>
                    <option value="شاخه">شاخه</option>
                    <option value="دسته">دسته</option>
                    <option value="بسته">بسته</option>
                    <option value="کیسه">کیسه</option>
                    <option value="قوطی">قوطی</option>
                    <option value="کیلوگرم">کیلوگرم</option>
                    <option value="لیتر">لیتر</option>
                  </select>
                </div>
              </div>

              {/* Show price fields only when editing an existing product (optional) */}
              {editingProduct && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت خرید ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={productForm.purchasePrice || ''}
                      onChange={(e) => setProductForm({ ...productForm, purchasePrice: Number(e.target.value) || 0 })}
                      placeholder="0"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت فروش ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={productForm.salePrice || ''}
                      onChange={(e) => setProductForm({ ...productForm, salePrice: Number(e.target.value) || 0 })}
                      placeholder="0"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">موجودی فعلی در انبار</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">حداقل موجودی (نقطه هشدار سفارش)</label>
                  <input
                    type="number"
                    value={productForm.minStock}
                    onChange={(e) => setProductForm({ ...productForm, minStock: Number(e.target.value) || 5 })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">توضیحات و مشخصات فنی</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="برند، سازگاری، محل قفسه و..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  {editingProduct ? 'ذخیره تغییرات' : 'افزودن کالا به انبار'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STOCK ADJUSTMENT MODAL */}
      {adjustmentProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900">تعدیل موجودی و انبارگردانی</h3>
                  <p className="text-xs text-slate-500">{adjustmentProduct.title}</p>
                </div>
              </div>
              <button
                onClick={() => setAdjustmentProduct(null)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustmentSubmit} className="space-y-4">
              <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 flex justify-between text-xs">
                <span className="text-slate-600">موجودی فعلی در سیستم:</span>
                <span className="font-bold font-mono text-emerald-600">
                  {toPersianDigits(adjustmentProduct.stock)} {adjustmentProduct.unit}
                </span>
              </div>

              {/* In / Out Selector */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjType('in')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    adjType === 'in'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                  <span>افزایش موجودی (ورود)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdjType('out')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    adjType === 'out'
                      ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 text-rose-600" />
                  <span>کاهش موجودی (خروج / ضایعات)</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  تعداد ({adjustmentProduct.unit})
                </label>
                <input
                  type="number"
                  value={adjQty}
                  onChange={(e) => setAdjQty(e.target.value ? Number(e.target.value) : '')}
                  required
                  min="1"
                  placeholder="تعداد..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">علت یا شرح سند تعدیل</label>
                <input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdjustmentProduct(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  ثبت تعدیل در کاردکس
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CARDEX PRODUCT MOVEMENT HISTORY MODAL */}
      {cardexProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-5 text-slate-900 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900">کاردکس و گردش ورود و خروج کالا</h3>
                  <p className="text-xs text-slate-500">{cardexProduct.title} (کد {toPersianDigits(cardexProduct.code)})</p>
                </div>
              </div>
              <button
                onClick={() => setCardexProduct(null)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-slate-100 text-xs">
              {movements.filter((m) => m.productId === cardexProduct.id).length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  هیچ گردش فاکتور یا ورود و خروجی برای این کالا ثبت نشده است.
                </div>
              ) : (
                <table className="w-full text-right">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <th className="py-2.5 px-3">تاریخ</th>
                      <th className="py-2.5 px-3">نوع عملیات</th>
                      <th className="py-2.5 px-3">شرح / شماره فاکتور</th>
                      <th className="py-2.5 px-3 text-center">ورود / خروج</th>
                      <th className="py-2.5 px-3 text-center">مانده موجودی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements
                      .filter((m) => m.productId === cardexProduct.id)
                      .map((mov) => {
                        const isIn = mov.quantity > 0;
                        return (
                          <tr key={mov.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 font-mono text-slate-500">{toPersianDigits(mov.date)}</td>
                            <td className="py-2.5 px-3">
                              {isIn ? (
                                <span className="text-emerald-700 font-semibold">ورود به انبار (خرید/تعدیل)</span>
                              ) : (
                                <span className="text-rose-700 font-semibold">خروج از انبار (فروش)</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-800 font-medium">{mov.description}</td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold">
                              <span className={isIn ? 'text-emerald-600' : 'text-rose-600'}>
                                {isIn ? `+${toPersianDigits(mov.quantity)}` : toPersianDigits(mov.quantity)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-900">
                              {toPersianDigits(mov.remainingStock)} {cardexProduct.unit}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between items-center text-xs shrink-0">
              <span className="text-slate-500 font-medium">موجودی فعلی در انبار:</span>
              <span className="font-bold text-emerald-600 font-mono text-sm">
                {toPersianDigits(cardexProduct.stock)} {cardexProduct.unit}
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
