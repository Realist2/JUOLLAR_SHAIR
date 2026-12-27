import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpDown,
  Bold,
  Check,
  Copy,
  Edit3,
  Eye,
  Filter,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Category, Product, ProductStatus, ProductVariantOption } from '../types';
import {
  sanitizeRichDescriptionHtml,
  validateAndOptimizeImageFile,
} from '../utils/productHelpers';

interface AdminProductManagerProps {
  mode?: 'products' | 'categories';
  onSwitchMode?: (mode: 'products' | 'categories') => void;
}

export const AdminProductManager: React.FC<AdminProductManagerProps> = ({
  mode = 'products',
  onSwitchMode,
}) => {
  const {
    currentUser,
    allProducts,
    categories,
    saveProduct,
    duplicateProduct,
    archiveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    addToast,
  } = useStore();

  // Table Search, Filter, Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'date-desc' | 'date-asc' | 'name-asc' | 'price-asc' | 'price-desc' | 'stock-asc' | 'bestselling'
  >('date-desc');

  // Product Form Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [priceInputStr, setPriceInputStr] = useState<string>('');
  const [salePriceInputStr, setSalePriceInputStr] = useState<string>('');
  const [discountInputStr, setDiscountInputStr] = useState<string>('');
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Tag / Option Array input drafts
  const [lengthsInput, setLengthsInput] = useState('');
  const [coloursInput, setColoursInput] = useState('');
  const [densitiesInput, setDensitiesInput] = useState('');
  const [laceTypesInput, setLaceTypesInput] = useState('');
  const [capSizesInput, setCapSizesInput] = useState('');

  // Rich Text Editor Ref
  const descriptionTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showRichPreview, setShowRichPreview] = useState(false);

  // Product Preview Modal State
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [previewFromEditor, setPreviewFromEditor] = useState(false);
  const [previewSelectedVariantId, setPreviewSelectedVariantId] = useState<string>('');
  const [previewImageIdx, setPreviewImageIdx] = useState(0);

  // Delete Protection Confirmation Modal State
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Category Editor State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catUploading, setCatUploading] = useState(false);

  // Inventory Summary Metrics
  const inventoryStats = useMemo(() => {
    const activeCount = allProducts.filter((p) => p.status === 'Active').length;
    const outOfStockCount = allProducts.filter(
      (p) => p.status === 'Out of Stock' || p.stock <= 0
    ).length;
    const lowStockCount = allProducts.filter(
      (p) =>
        p.status !== 'Archived' &&
        p.stock > 0 &&
        p.stock <= (p.lowStockThreshold ?? 3)
    ).length;
    const draftOrHiddenCount = allProducts.filter(
      (p) => p.status === 'Draft' || p.status === 'Hidden' || p.status === 'Archived'
    ).length;
    return {
      total: allProducts.length,
      activeCount,
      outOfStockCount,
      lowStockCount,
      draftOrHiddenCount,
    };
  }, [allProducts]);

  // Filtered & Sorted Products for Table
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = allProducts.filter((p) => {
      if (categoryFilter !== 'all') {
        if (
          p.category.toLowerCase() !== categoryFilter.toLowerCase() &&
          p.categoryId !== categoryFilter
        ) {
          return false;
        }
      }

      const resolvedStatus =
        p.status || (!p.isPublished ? 'Draft' : p.stock <= 0 ? 'Out of Stock' : 'Active');

      if (statusFilter === 'low-stock') {
        const threshold = p.lowStockThreshold ?? 3;
        if (p.stock <= 0 || p.stock > threshold) return false;
      } else if (statusFilter !== 'all') {
        if (resolvedStatus !== statusFilter) return false;
      }

      if (q) {
        const variantSkus = (p.variants || []).map((v) => v.sku || '').join(' ');
        const haystack = `${p.name} ${p.sku} ${p.category} ${p.texture} ${p.hairType} ${p.shortDescription || ''} ${variantSkus}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.price;
      const priceB = b.salePrice ?? b.price;
      const dateA = a.createdAt || a.updatedAt || '';
      const dateB = b.createdAt || b.updatedAt || '';

      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'stock-asc') return a.stock - b.stock;
      if (sortBy === 'bestselling') return (b.soldCount || 0) - (a.soldCount || 0);
      if (sortBy === 'date-asc') return dateA.localeCompare(dateB);
      return dateB.localeCompare(dateA);
    });
  }, [allProducts, searchQuery, categoryFilter, statusFilter, sortBy]);

  // Open Add New Product Form (Does NOT invent prices — leaves price fields ready for admin input)
  const handleOpenNewProduct = () => {
    const nowIso = new Date().toISOString();
    const defaultCat = categories[0]?.name || 'Wigs';
    const defaultCatId = categories[0]?.id || 'cat_wigs';
    const blankProduct: Product = {
      id: `prod_${Date.now()}`,
      slug: '',
      name: '',
      sku: `JH-${Math.floor(1000 + Math.random() * 9000)}`,
      category: defaultCat,
      categoryId: defaultCatId,
      shortDescription: '',
      description:
        '<h2>Product Overview</h2>\n<p>Enter your detailed luxury hair description here.</p>\n<ul>\n  <li>100% Cuticle-Aligned Human Hair</li>\n  <li>Pre-plucked hairline with seamless lace melt</li>\n</ul>',
      price: 0,
      currency: 'GBP',
      stock: 5,
      lowStockThreshold: 3,
      status: 'Active',
      images: [],
      hairType: '100% Virgin Human Hair',
      texture: 'Body Wave',
      lengths: ['18"', '20"', '22"', '24"'],
      densities: ['150%', '180%', '200%'],
      laceTypes: ['HD Lace', 'Transparent Lace'],
      colours: ['Natural Black'],
      capSizes: ['Small', 'Medium', 'Large'],
      variants: [],
      occasions: ['Everyday', 'Glam'],
      featured: false,
      newArrival: true,
      bestSeller: false,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      isPublished: true,
      isDemo: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setIsNewProduct(true);
    setEditingProduct(blankProduct);
    setPriceInputStr('');
    setSalePriceInputStr('');
    setDiscountInputStr('');
    setLengthsInput(blankProduct.lengths.join(', '));
    setColoursInput(blankProduct.colours.join(', '));
    setDensitiesInput(blankProduct.densities.join(', '));
    setLaceTypesInput(blankProduct.laceTypes.join(', '));
    setCapSizesInput(blankProduct.capSizes.join(', '));
    setShowRichPreview(false);
  };

  // Open Edit Product Form
  const handleOpenEditProduct = (prod: Product) => {
    setIsNewProduct(false);
    setEditingProduct({
      ...prod,
      variants: prod.variants ? [...prod.variants] : [],
      images: prod.images ? [...prod.images] : [],
    });
    setPriceInputStr(prod.price > 0 ? String(prod.price) : '');
    setSalePriceInputStr(prod.salePrice ? String(prod.salePrice) : '');
    setDiscountInputStr(prod.discountPercent ? String(prod.discountPercent) : '');
    setLengthsInput((prod.lengths || []).join(', '));
    setColoursInput((prod.colours || []).join(', '));
    setDensitiesInput((prod.densities || []).join(', '));
    setLaceTypesInput((prod.laceTypes || []).join(', '));
    setCapSizesInput((prod.capSizes || []).join(', '));
    setShowRichPreview(false);
  };

  // Assemble current editingProduct state with parsed option arrays & prices
  const buildDraftProductFromForm = (overrideStatus?: ProductStatus): Product | null => {
    if (!editingProduct) return null;
    const parseList = (str: string, fallback: string[]) => {
      const items = str
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return items.length > 0 ? items : fallback;
    };

    const parsedPrice = Number(priceInputStr);
    const regularPrice = !Number.isNaN(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0;

    const parsedSale = salePriceInputStr.trim() !== '' ? Number(salePriceInputStr) : undefined;
    const parsedDiscount =
      discountInputStr.trim() !== '' ? Number(discountInputStr) : undefined;

    let finalSalePrice =
      parsedSale !== undefined && !Number.isNaN(parsedSale) && parsedSale > 0
        ? parsedSale
        : undefined;

    if (
      finalSalePrice === undefined &&
      parsedDiscount !== undefined &&
      !Number.isNaN(parsedDiscount) &&
      parsedDiscount > 0 &&
      parsedDiscount < 100 &&
      regularPrice > 0
    ) {
      finalSalePrice = Number((regularPrice * (1 - parsedDiscount / 100)).toFixed(2));
    }

    const finalStatus: ProductStatus =
      overrideStatus ||
      editingProduct.status ||
      (editingProduct.stock <= 0 ? 'Out of Stock' : 'Active');

    const isPublished = finalStatus === 'Active' || finalStatus === 'Out of Stock';
    const matchedCategory = categories.find(
      (c) => c.name === editingProduct.category || c.id === editingProduct.categoryId
    );

    return {
      ...editingProduct,
      slug:
        editingProduct.slug.trim() ||
        editingProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      categoryId: matchedCategory?.id || editingProduct.categoryId || 'cat_wigs',
      price: regularPrice,
      salePrice: finalSalePrice,
      discountPercent: parsedDiscount,
      status: finalStatus,
      isPublished,
      lengths: parseList(lengthsInput, ['18"', '20"', '22"', '24"']),
      colours: parseList(coloursInput, ['Natural Black']),
      densities: parseList(densitiesInput, ['150%', '180%', '200%']),
      laceTypes: parseList(laceTypesInput, ['HD Lace', 'Transparent Lace']),
      capSizes: parseList(capSizesInput, ['Small', 'Medium', 'Large']),
    };
  };

  // Handle Multi-Image File Upload with Compression & Server Security Validation
  const handleProductImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !editingProduct) return;

    setUploadingImages(true);
    try {
      const token = currentUser ? await currentUser.getIdToken() : undefined;
      const uploadedUrls: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const result = await validateAndOptimizeImageFile(file, token, 1000, 0.82);
        uploadedUrls.push(result.dataUrl);
      }

      setEditingProduct((prev) =>
        prev
          ? {
              ...prev,
              images: [...prev.images, ...uploadedUrls].slice(0, 12),
            }
          : null
      );
      addToast(
        'Images Uploaded & Optimized',
        `${uploadedUrls.length} image(s) validated and compressed for fast storefront loading.`,
        'success'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Image upload failed.';
      addToast('Image Upload Rejected', msg, 'error');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  // Set chosen image as Main / Featured Image (index 0)
  const handleSetMainImage = (idx: number) => {
    if (!editingProduct || idx <= 0 || idx >= editingProduct.images.length) return;
    const chosen = editingProduct.images[idx];
    const remaining = editingProduct.images.filter((_, i) => i !== idx);
    setEditingProduct({
      ...editingProduct,
      images: [chosen, ...remaining],
    });
    addToast('Main Image Updated', 'Selected photo is now the primary featured image.', 'info');
  };

  const handleRemoveImage = (idx: number) => {
    if (!editingProduct) return;
    setEditingProduct({
      ...editingProduct,
      images: editingProduct.images.filter((_, i) => i !== idx),
    });
  };

  // Rich Text Formatting Insertion Helper
  const insertRichFormat = (tagType: 'h2' | 'h3' | 'p' | 'bold' | 'italic' | 'ul' | 'ol' | 'link') => {
    if (!editingProduct) return;
    const textarea = descriptionTextareaRef.current;
    const current = editingProduct.description || '';
    const start = textarea ? textarea.selectionStart : current.length;
    const end = textarea ? textarea.selectionEnd : current.length;
    const selected = current.slice(start, end);

    let replacement = '';
    if (tagType === 'h2') {
      replacement = `<h2>${selected || 'Section Heading'}</h2>\n`;
    } else if (tagType === 'h3') {
      replacement = `<h3>${selected || 'Subheading'}</h3>\n`;
    } else if (tagType === 'p') {
      replacement = `<p>${selected || 'New paragraph text...'}</p>\n`;
    } else if (tagType === 'bold') {
      replacement = `<strong>${selected || 'bold text'}</strong>`;
    } else if (tagType === 'italic') {
      replacement = `<em>${selected || 'italic text'}</em>`;
    } else if (tagType === 'ul') {
      replacement = `<ul>\n  <li>${selected || 'First feature point'}</li>\n  <li>Second feature point</li>\n</ul>\n`;
    } else if (tagType === 'ol') {
      replacement = `<ol>\n  <li>${selected || 'Step one'}</li>\n  <li>Step two</li>\n</ol>\n`;
    } else if (tagType === 'link') {
      replacement = `<a href="https://" target="_blank" rel="noopener noreferrer">${selected || 'View Specification'}</a>`;
    }

    const updated = current.slice(0, start) + replacement + current.slice(end);
    setEditingProduct({ ...editingProduct, description: updated });
  };

  // Variant Management Helpers
  const handleAddVariant = () => {
    if (!editingProduct) return;
    const currentVariants = editingProduct.variants || [];
    const basePrice = Number(priceInputStr) || editingProduct.price || 0;
    const newVar: ProductVariantOption = {
      id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label: `Option ${currentVariants.length + 1}`,
      length: '20"',
      density: '180%',
      laceType: 'HD Lace',
      colour: 'Natural Black',
      capSize: 'Medium',
      texture: editingProduct.texture || 'Body Wave',
      customOption: '',
      price: basePrice,
      priceDelta: 0,
      stock: 3,
      sku: `${editingProduct.sku || 'JH'}-V${currentVariants.length + 1}`,
      image: editingProduct.images[0] || '',
    };
    setEditingProduct({
      ...editingProduct,
      variants: [...currentVariants, newVar],
    });
  };

  const handleGenerateLengthVariants = () => {
    if (!editingProduct) return;
    const lengths = lengthsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (lengths.length === 0) {
      addToast('Add Lengths First', 'Enter lengths (e.g. 18", 20", 22", 24") to generate variants.', 'info');
      return;
    }
    const basePrice = Number(priceInputStr) || editingProduct.price || 0;
    const generated: ProductVariantOption[] = lengths.map((len, idx) => ({
      id: `var_${Date.now()}_${idx}`,
      label: `${len} — ${editingProduct.laceTypes[0] || 'HD Lace'}`,
      length: len,
      density: editingProduct.densities[0] || '180%',
      laceType: editingProduct.laceTypes[0] || 'HD Lace',
      colour: editingProduct.colours[0] || 'Natural Black',
      capSize: editingProduct.capSizes[0] || 'Medium',
      texture: editingProduct.texture || 'Body Wave',
      price: basePrice,
      priceDelta: 0,
      stock: Math.max(1, Math.floor((editingProduct.stock || 4) / lengths.length)),
      sku: `${editingProduct.sku || 'JH'}-${len.replace(/[^a-zA-Z0-9]/g, '')}`,
      image: editingProduct.images[0] || '',
    }));
    setEditingProduct({
      ...editingProduct,
      variants: generated,
    });
    addToast(
      'Length Variants Created',
      `Generated ${generated.length} configurable length variants. Enter each variant's exact £ price and stock below.`,
      'success'
    );
  };

  const handleUpdateVariant = (
    variantId: string,
    field: keyof ProductVariantOption,
    value: string | number | undefined
  ) => {
    if (!editingProduct) return;
    setEditingProduct({
      ...editingProduct,
      variants: (editingProduct.variants || []).map((v) =>
        v.id === variantId ? { ...v, [field]: value } : v
      ),
    });
  };

  const handleRemoveVariant = (variantId: string) => {
    if (!editingProduct) return;
    setEditingProduct({
      ...editingProduct,
      variants: (editingProduct.variants || []).filter((v) => v.id !== variantId),
    });
  };

  const handleVariantImageUpload = async (
    variantId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const token = currentUser ? await currentUser.getIdToken() : undefined;
      const optimized = await validateAndOptimizeImageFile(file, token, 800, 0.8);
      handleUpdateVariant(variantId, 'image', optimized.dataUrl);
      addToast('Variant Image Uploaded', 'Image attached to variant.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Variant image upload failed.';
      addToast('Upload Error', msg, 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Save Product Handler
  const handleSaveProductSubmit = async (
    e: React.FormEvent,
    overrideStatus?: ProductStatus
  ) => {
    e.preventDefault();
    const built = buildDraftProductFromForm(overrideStatus);
    if (!built) return;

    if (!built.name.trim()) {
      addToast('Product Name Required', 'Please enter a product name.', 'error');
      return;
    }
    if (priceInputStr.trim() === '' || Number(priceInputStr) < 0) {
      addToast(
        'Price Required',
        'Please enter the product price in GBP (£) before saving.',
        'error'
      );
      return;
    }
    if (built.images.length === 0) {
      addToast(
        'Product Image Required',
        'Please upload at least one product image or enter an image URL.',
        'error'
      );
      return;
    }

    setSavingProduct(true);
    try {
      await saveProduct(built);
      setEditingProduct(null);
      setPreviewProduct(null);
    } finally {
      setSavingProduct(false);
    }
  };

  // Quick Table Toggles (Active/Inactive, Featured, New Arrival, Best Seller, Stock +/-)
  const handleQuickToggleFlag = async (
    prod: Product,
    flag: 'featured' | 'newArrival' | 'bestSeller'
  ) => {
    const nextVal = !Boolean(
      flag === 'featured'
        ? prod.featured ?? prod.isFeatured
        : flag === 'newArrival'
        ? prod.newArrival ?? prod.isNewArrival
        : prod.bestSeller ?? prod.isBestSeller
    );
    const updated: Product = {
      ...prod,
      ...(flag === 'featured' ? { featured: nextVal, isFeatured: nextVal } : {}),
      ...(flag === 'newArrival' ? { newArrival: nextVal, isNewArrival: nextVal } : {}),
      ...(flag === 'bestSeller' ? { bestSeller: nextVal, isBestSeller: nextVal } : {}),
    };
    await saveProduct(updated);
  };

  const handleQuickStatusChange = async (prod: Product, nextStatus: ProductStatus) => {
    const nextStock =
      nextStatus === 'Out of Stock'
        ? 0
        : prod.stock === 0 && nextStatus === 'Active'
        ? 5
        : prod.stock;
    await saveProduct({
      ...prod,
      status: nextStatus,
      stock: nextStock,
      isPublished: nextStatus === 'Active' || nextStatus === 'Out of Stock',
    });
  };

  const handleQuickAdjustStock = async (prod: Product, delta: number) => {
    const nextStock = Math.max(0, prod.stock + delta);
    const nextStatus: ProductStatus =
      nextStock <= 0
        ? 'Out of Stock'
        : prod.status === 'Out of Stock'
        ? 'Active'
        : prod.status || 'Active';
    await saveProduct({
      ...prod,
      stock: nextStock,
      status: nextStatus,
      isPublished: nextStatus === 'Active' || nextStatus === 'Out of Stock',
    });
  };

  // Category Image Upload
  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatUploading(true);
    try {
      const token = currentUser ? await currentUser.getIdToken() : undefined;
      const res = await validateAndOptimizeImageFile(file, token, 900, 0.82);
      setCatImage(res.dataUrl);
      addToast('Category Image Ready', 'Category cover image validated and optimized.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Upload failed.';
      addToast('Upload Error', msg, 'error');
    } finally {
      setCatUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveCategoryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const existingCat = categories.find((c) => c.id === editingCategoryId);
    const catObj: Category = {
      id: editingCategoryId || `cat_${Date.now()}`,
      name: catName.trim(),
      slug:
        catSlug.trim() ||
        catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      description: catDesc.trim(),
      image:
        catImage.trim() ||
        existingCat?.image ||
        '/src/assets/images/product_body_wave_wig_1791170103432.jpg',
      sortOrder: existingCat?.sortOrder || categories.length + 1,
      active: true,
    };
    await saveCategory(catObj);
    setEditingCategoryId(null);
    setCatName('');
    setCatSlug('');
    setCatDesc('');
    setCatImage('');
  };

  return (
    <div className="space-y-8">
      {/* SECTION MODE SWITCHER: PRODUCTS VS CATEGORIES */}
      {mode === 'categories' ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCD0] pb-4">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                Storefront Taxonomy
              </span>
              <h2 className="font-serif text-3xl text-[#231B16]">
                Product Categories Management
              </h2>
            </div>
            {onSwitchMode && (
              <button
                type="button"
                onClick={() => onSwitchMode('products')}
                className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
              >
                ← Back to Products / Manage Products
              </button>
            )}
          </div>

          {/* Create / Edit Category Form */}
          <form
            onSubmit={handleSaveCategoryForm}
            className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#231B16]">
                {editingCategoryId ? 'Edit / Rename Category' : 'Create New Category'}
              </h3>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategoryId(null);
                    setCatName('');
                    setCatSlug('');
                    setCatDesc('');
                    setCatImage('');
                  }}
                  className="text-xs underline text-[#7A5C43]"
                >
                  Cancel Editing
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. HD Lace Frontals, Bridal Wigs, Raw Bundles"
                  className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                />
              </div>
              <div>
                <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                  URL Slug (Auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="e.g. hd-lace-frontals"
                  className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                  Category Description
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Describe this collection for customers..."
                  className="w-full bg-white border border-[#D5C3B0] p-3"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block uppercase tracking-wider text-[#54463C]">
                  Category Image (Upload JPG/PNG/WebP or Paste Image URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <label className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer inline-flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{catUploading ? 'Optimizing...' : 'Upload Category Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={catImage}
                    onChange={(e) => setCatImage(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="flex-1 w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>
                {catImage && (
                  <div className="pt-2 flex items-center gap-3">
                    <img
                      src={catImage}
                      alt="Category preview"
                      referrerPolicy="no-referrer"
                      className="w-16 h-20 object-cover border border-[#D5C3B0]"
                    />
                    <button
                      type="button"
                      onClick={() => setCatImage('')}
                      className="text-xs text-[#9E2A2B] underline"
                    >
                      Remove Image
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
            >
              {editingCategoryId ? 'Save Category Changes' : 'Create Category'}
            </button>
          </form>

          {/* Existing Categories List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => {
              const prodCount = allProducts.filter(
                (p) =>
                  p.category.toLowerCase() === cat.name.toLowerCase() ||
                  p.categoryId === cat.id
              ).length;
              return (
                <div
                  key={cat.id}
                  className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    {cat.image && (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-16 object-cover bg-[#EFE8DF] border border-[#D5C3B0] shrink-0"
                      />
                    )}
                    <div>
                      <h4 className="font-serif text-xl text-[#231B16]">{cat.name}</h4>
                      <p className="text-[11px] font-mono text-[#7A5C43]">
                        /shop/{cat.slug} · {prodCount} {prodCount === 1 ? 'product' : 'products'}
                      </p>
                      {cat.description && (
                        <p className="text-xs text-[#54463C] line-clamp-1 mt-0.5">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategoryId(cat.id);
                        setCatName(cat.name);
                        setCatSlug(cat.slug);
                        setCatDesc(cat.description || '');
                        setCatImage(cat.image || '');
                      }}
                      className="px-3 py-1.5 bg-[#231B16] text-[#FAF7F2]"
                    >
                      Rename / Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="px-3 py-1.5 border border-[#9E2A2B] text-[#9E2A2B]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* MAIN ADMIN PRODUCT MANAGEMENT PANEL */
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCD0] pb-5">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                Storefront Catalogue &amp; Stock Control
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                Products / Manage Products
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onSwitchMode && (
                <button
                  type="button"
                  onClick={() => onSwitchMode('categories')}
                  className="px-4 py-2.5 bg-[#EFE8DF] border border-[#D5C3B0] text-[#231B16] text-xs uppercase tracking-wider font-medium hover:bg-[#E6DCD0]"
                >
                  Manage Categories ({categories.length})
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenNewProduct}
                className="px-5 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold flex items-center gap-2 hover:bg-[#3A2E25]"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>
          </div>

          {/* Inventory & Status Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0]">
              <span className="text-[11px] uppercase tracking-wider text-[#7A5C43] block">
                Total Catalogue
              </span>
              <span className="font-mono text-2xl font-semibold text-[#231B16]">
                {inventoryStats.total}
              </span>
              <span className="text-[11px] text-[#54463C] block mt-0.5">
                {inventoryStats.activeCount} Active on Storefront
              </span>
            </div>

            <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0]">
              <span className="text-[11px] uppercase tracking-wider text-[#7A5C43] block">
                Low Stock Warnings
              </span>
              <span
                className={`font-mono text-2xl font-semibold ${
                  inventoryStats.lowStockCount > 0 ? 'text-[#8B6D52]' : 'text-[#231B16]'
                }`}
              >
                {inventoryStats.lowStockCount}
              </span>
              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === 'low-stock' ? 'all' : 'low-stock')
                }
                className="text-[11px] underline text-[#7A5C43] block mt-0.5"
              >
                {statusFilter === 'low-stock' ? 'Show All' : 'Filter Low Stock'}
              </button>
            </div>

            <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0]">
              <span className="text-[11px] uppercase tracking-wider text-[#7A5C43] block">
                Out of Stock
              </span>
              <span
                className={`font-mono text-2xl font-semibold ${
                  inventoryStats.outOfStockCount > 0 ? 'text-[#9E2A2B]' : 'text-[#231B16]'
                }`}
              >
                {inventoryStats.outOfStockCount}
              </span>
              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === 'Out of Stock' ? 'all' : 'Out of Stock')
                }
                className="text-[11px] underline text-[#7A5C43] block mt-0.5"
              >
                {statusFilter === 'Out of Stock' ? 'Show All' : 'Filter Out of Stock'}
              </button>
            </div>

            <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0]">
              <span className="text-[11px] uppercase tracking-wider text-[#7A5C43] block">
                Draft / Hidden / Archived
              </span>
              <span className="font-mono text-2xl font-semibold text-[#231B16]">
                {inventoryStats.draftOrHiddenCount}
              </span>
              <span className="text-[11px] text-[#54463C] block mt-0.5">
                Not shown in public shop
              </span>
            </div>
          </div>

          {/* Search, Category Filter, Status Filter & Sort Bar */}
          <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center text-xs">
            <div className="lg:col-span-5 flex items-center bg-white border border-[#D5C3B0] px-3 py-2">
              <Search className="w-4 h-4 text-[#7A5C43] mr-2 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU, texture, or variant..."
                className="w-full text-xs text-[#231B16] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Hidden">Hidden</option>
                <option value="Archived">Archived</option>
                <option value="low-stock">Low Stock Warning</option>
              </select>
            </div>

            <div className="lg:col-span-3 flex items-center gap-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#7A5C43] shrink-0" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
              >
                <option value="date-desc">Sort: Newest Added</option>
                <option value="date-asc">Sort: Oldest Added</option>
                <option value="name-asc">Sort: Name (A–Z)</option>
                <option value="price-asc">Sort: Price (Low → High)</option>
                <option value="price-desc">Sort: Price (High → Low)</option>
                <option value="stock-asc">Sort: Stock (Low → High)</option>
                <option value="bestselling">Sort: Best Selling</option>
              </select>
            </div>
          </div>

          {/* Responsive Product Management Table */}
          <div className="bg-[#F7F2EB] border border-[#E6DCD0] overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[980px]">
              <thead className="bg-[#EFE8DF] border-b border-[#E6DCD0] uppercase tracking-wider text-[11px] text-[#54463C]">
                <tr>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Price (GBP)</th>
                  <th className="p-3.5">Stock / Inventory</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-center">Featured</th>
                  <th className="p-3.5 text-center">New Arrival</th>
                  <th className="p-3.5 text-center">Best Seller</th>
                  <th className="p-3.5">Date Added</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DCD0]">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-[#7A5C43]">
                      No products match your current search or filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((prod) => {
                    const status: ProductStatus =
                      prod.status ||
                      (!prod.isPublished
                        ? 'Draft'
                        : prod.stock <= 0
                        ? 'Out of Stock'
                        : 'Active');
                    const threshold = prod.lowStockThreshold ?? 3;
                    const isLowStock = prod.stock > 0 && prod.stock <= threshold;
                    const isOut = status === 'Out of Stock' || prod.stock <= 0;
                    const isFeat = Boolean(prod.featured ?? prod.isFeatured);
                    const isNew = Boolean(prod.newArrival ?? prod.isNewArrival);
                    const isBest = Boolean(prod.bestSeller ?? prod.isBestSeller);
                    const dateAddedStr = prod.createdAt
                      ? new Date(prod.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—';

                    return (
                      <tr
                        key={prod.id}
                        className={`hover:bg-white/70 transition-colors ${
                          status === 'Archived' ? 'opacity-60' : ''
                        }`}
                      >
                        {/* Image + Name + SKU */}
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            {prod.images[0] ? (
                              <img
                                src={prod.images[0]}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-12 h-14 object-cover bg-[#EFE8DF] border border-[#D5C3B0] shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-14 bg-[#EFE8DF] border border-[#D5C3B0] flex items-center justify-center text-[10px] text-[#7A5C43] shrink-0">
                                No Img
                              </div>
                            )}
                            <div className="space-y-0.5">
                              <strong className="text-[#231B16] block font-medium">
                                {prod.name}
                              </strong>
                              <span className="text-[#7A5C43] font-mono text-[11px] block">
                                SKU: {prod.sku}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#54463C]">
                                <span>{prod.texture}</span>
                                {prod.variants && prod.variants.length > 0 && (
                                  <span className="px-1.5 py-0.5 bg-[#EFE8DF] border border-[#D5C3B0]">
                                    {prod.variants.length} variants
                                  </span>
                                )}
                                {prod.isDemo && (
                                  <span className="px-1.5 py-0.5 bg-[#EFE8DF] text-[#7A5C43]">
                                    Demo
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="p-3.5 font-medium text-[#231B16]">{prod.category}</td>

                        {/* Price */}
                        <td className="p-3.5 font-mono tabular-nums">
                          <div className="font-semibold text-[#231B16]">
                            £{(prod.salePrice ?? prod.price).toFixed(2)}
                          </div>
                          {prod.salePrice && (
                            <div className="text-[11px] text-[#8C7A6B] line-through">
                              £{prod.price.toFixed(2)}
                            </div>
                          )}
                        </td>

                        {/* Stock / Inventory Controls */}
                        <td className="p-3.5">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                title="Decrease stock by 1"
                                onClick={() => handleQuickAdjustStock(prod, -1)}
                                className="w-6 h-6 bg-white border border-[#D5C3B0] flex items-center justify-center hover:border-[#231B16]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span
                                className={`font-mono tabular-nums font-semibold px-1.5 ${
                                  isOut
                                    ? 'text-[#9E2A2B]'
                                    : isLowStock
                                    ? 'text-[#8B6D52]'
                                    : 'text-[#231B16]'
                                }`}
                              >
                                {prod.stock}
                              </span>
                              <button
                                type="button"
                                title="Increase stock by 1"
                                onClick={() => handleQuickAdjustStock(prod, 1)}
                                className="w-6 h-6 bg-white border border-[#D5C3B0] flex items-center justify-center hover:border-[#231B16]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            {isOut ? (
                              <span className="inline-block text-[10px] uppercase tracking-wider font-semibold text-[#9E2A2B]">
                                Out of Stock
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-[#8B6D52]">
                                <AlertTriangle className="w-3 h-3" /> Low Stock (≤{threshold})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(prod, 'Out of Stock')}
                                className="block text-[10px] text-[#7A5C43] underline hover:text-[#9E2A2B]"
                              >
                                Mark Out of Stock
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Status Selector */}
                        <td className="p-3.5">
                          <select
                            aria-label={`Status for ${prod.name}`}
                            value={status}
                            onChange={(e) =>
                              handleQuickStatusChange(prod, e.target.value as ProductStatus)
                            }
                            className={`px-2.5 py-1.5 text-xs font-medium border ${
                              status === 'Active'
                                ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                : status === 'Out of Stock'
                                ? 'bg-[#9E2A2B]/10 text-[#9E2A2B] border-[#9E2A2B]'
                                : 'bg-white text-[#54463C] border-[#D5C3B0]'
                            }`}
                          >
                            <option value="Active">Active</option>
                            <option value="Draft">Draft</option>
                            <option value="Out of Stock">Out of Stock</option>
                            <option value="Hidden">Hidden</option>
                            <option value="Archived">Archived</option>
                          </select>
                        </td>

                        {/* Featured Toggle */}
                        <td className="p-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleFlag(prod, 'featured')}
                            className={`px-2.5 py-1 text-[11px] border transition-colors ${
                              isFeat
                                ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                : 'bg-white text-[#7A5C43] border-[#D5C3B0]'
                            }`}
                          >
                            {isFeat ? 'Yes' : 'No'}
                          </button>
                        </td>

                        {/* New Arrival Toggle */}
                        <td className="p-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleFlag(prod, 'newArrival')}
                            className={`px-2.5 py-1 text-[11px] border transition-colors ${
                              isNew
                                ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                : 'bg-white text-[#7A5C43] border-[#D5C3B0]'
                            }`}
                          >
                            {isNew ? 'Yes' : 'No'}
                          </button>
                        </td>

                        {/* Best Seller Toggle */}
                        <td className="p-3.5 text-center">
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => handleQuickToggleFlag(prod, 'bestSeller')}
                              className={`px-2.5 py-1 text-[11px] border transition-colors ${
                                isBest
                                  ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                  : 'bg-white text-[#7A5C43] border-[#D5C3B0]'
                              }`}
                            >
                              {isBest ? 'Manual' : 'Auto'}
                            </button>
                            {(prod.soldCount || 0) > 0 && (
                              <span className="block text-[10px] font-mono text-[#7A5C43]">
                                {prod.soldCount} sold
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Date Added */}
                        <td className="p-3.5 font-mono text-[11px] text-[#54463C] whitespace-nowrap">
                          {dateAddedStr}
                        </td>

                        {/* Actions: Edit | Duplicate | Preview | Delete */}
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(prod)}
                              className="px-2.5 py-1.5 bg-[#231B16] text-[#FAF7F2] hover:bg-[#3A2E25] inline-flex items-center gap-1"
                              title="Edit Product"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const copy = await duplicateProduct(prod);
                                if (copy) {
                                  handleOpenEditProduct(copy);
                                }
                              }}
                              className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] text-[#231B16] hover:border-[#231B16] inline-flex items-center gap-1"
                              title="Duplicate Product"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewFromEditor(false);
                                setPreviewImageIdx(0);
                                setPreviewSelectedVariantId(prod.variants?.[0]?.id || '');
                                setPreviewProduct(prod);
                              }}
                              className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] text-[#231B16] hover:border-[#231B16] inline-flex items-center gap-1"
                              title="Preview Storefront View"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(prod)}
                              className="px-2.5 py-1.5 border border-[#9E2A2B] text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white inline-flex items-center gap-1"
                              title="Delete or Archive Product"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT COMPREHENSIVE MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setEditingProduct(null)}
          />
          <form
            onSubmit={(e) => handleSaveProductSubmit(e)}
            className="relative z-10 w-full max-w-5xl bg-[#FAF7F2] border border-[#231B16] p-5 sm:p-8 max-h-[92vh] overflow-y-auto space-y-8 text-xs"
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6DCD0] pb-4 sticky top-0 bg-[#FAF7F2] z-20">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#7A5C43]">
                  {isNewProduct ? 'Create Storefront Product' : `Editing SKU: ${editingProduct.sku}`}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#231B16]">
                  {isNewProduct ? 'Add New Product' : `Edit ${editingProduct.name || 'Product'}`}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const built = buildDraftProductFromForm();
                    if (built) {
                      setPreviewFromEditor(true);
                      setPreviewImageIdx(0);
                      setPreviewSelectedVariantId(built.variants?.[0]?.id || '');
                      setPreviewProduct(built);
                    }
                  }}
                  className="px-4 py-2 bg-[#EFE8DF] border border-[#231B16] text-[#231B16] uppercase tracking-wider font-medium inline-flex items-center gap-1.5 hover:bg-[#E6DCD0]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="p-2 text-[#231B16] hover:bg-[#EFE8DF]"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 1. PRODUCT IMAGES UPLOAD & FEATURED IMAGE SELECTION */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-xl text-[#231B16]">
                    1. Product Images &amp; Gallery
                  </h4>
                  <p className="text-[11px] text-[#7A5C43]">
                    Upload main &amp; additional images (JPG/JPEG, PNG, WebP only — max 5MB each). Automatically compressed &amp; security-validated.
                  </p>
                </div>

                <label className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] uppercase tracking-wider font-medium cursor-pointer inline-flex items-center gap-2 self-start">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingImages ? 'Validating & Compressing...' : 'Upload Product Images'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingImages}
                    onChange={handleProductImagesUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Optional Image URL Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={imageUrlDraft}
                  onChange={(e) => setImageUrlDraft(e.target.value)}
                  placeholder="Or paste an image URL (https://... or /src/assets/...)"
                  className="flex-1 bg-white border border-[#D5C3B0] px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!imageUrlDraft.trim()) return;
                    setEditingProduct({
                      ...editingProduct,
                      images: [...editingProduct.images, imageUrlDraft.trim()].slice(0, 12),
                    });
                    setImageUrlDraft('');
                  }}
                  className="px-4 py-2 bg-[#EFE8DF] border border-[#D5C3B0] text-[#231B16] uppercase tracking-wider font-medium"
                >
                  Add Image URL
                </button>
              </div>

              {/* Image Previews Grid */}
              {editingProduct.images.length === 0 ? (
                <div className="p-6 border border-dashed border-[#D5C3B0] text-center text-[#7A5C43]">
                  No images uploaded yet. Upload your main product image above to preview it before saving.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
                  {editingProduct.images.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className={`p-2 bg-white border flex flex-col justify-between space-y-2 ${
                        idx === 0 ? 'border-[#231B16] ring-1 ring-[#231B16]' : 'border-[#D5C3B0]'
                      }`}
                    >
                      <div className="relative aspect-[3/4] bg-[#EFE8DF] overflow-hidden">
                        <img
                          src={imgUrl}
                          alt={`Product preview ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-[#231B16] text-[#FAF7F2] text-[10px] uppercase tracking-wider">
                            Main Image
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        {idx !== 0 ? (
                          <button
                            type="button"
                            onClick={() => handleSetMainImage(idx)}
                            className="text-[#231B16] underline font-medium"
                          >
                            Set as Main
                          </button>
                        ) : (
                          <span className="text-[#7A5C43] font-medium">Featured</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="text-[#9E2A2B] underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2. PRODUCT INFORMATION & SPECIFICATIONS */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
              <h4 className="font-serif text-xl text-[#231B16]">
                2. Product Information &amp; Hair Specifications
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    placeholder="e.g. 13x6 Swiss HD Lace Body Wave Wig"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }
                    placeholder="JH-BW-001"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Category *
                  </label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => {
                      const found = categories.find((c) => c.name === e.target.value);
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value,
                        categoryId: found?.id || editingProduct.categoryId,
                      });
                    }}
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Product Status *
                  </label>
                  <select
                    value={editingProduct.status || 'Active'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        status: e.target.value as ProductStatus,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-medium"
                  >
                    <option value="Active">Active (Visible in Storefront)</option>
                    <option value="Draft">Draft (Hidden from Public)</option>
                    <option value="Out of Stock">Out of Stock (Displays Sold Out)</option>
                    <option value="Hidden">Hidden (Excluded from Shop Listings)</option>
                    <option value="Archived">Archived (Soft Deleted)</option>
                  </select>
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    URL Slug (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.slug}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, slug: e.target.value })
                    }
                    placeholder="auto-generated-from-name"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Short Description (Summary shown at top of product page)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.shortDescription || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        shortDescription: e.target.value,
                      })
                    }
                    placeholder="e.g. Glueless 13x6 Swiss HD Lace unit crafted from single-donor virgin hair."
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Hair Type *
                  </label>
                  <input
                    type="text"
                    value={editingProduct.hairType}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, hairType: e.target.value })
                    }
                    placeholder="e.g. 100% Virgin Human Hair / Raw Hair"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Hair Texture *
                  </label>
                  <input
                    type="text"
                    value={editingProduct.texture}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, texture: e.target.value })
                    }
                    placeholder="e.g. Body Wave, Straight, Deep Wave, Curly"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Available Lengths (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={lengthsInput}
                    onChange={(e) => setLengthsInput(e.target.value)}
                    placeholder='16", 18", 20", 22", 24", 26"'
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Available Colours (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={coloursInput}
                    onChange={(e) => setColoursInput(e.target.value)}
                    placeholder="Natural Black, Espresso Brown, Honey Blonde"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Available Densities (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={densitiesInput}
                    onChange={(e) => setDensitiesInput(e.target.value)}
                    placeholder="150%, 180%, 200%, 250%"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Lace Types (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={laceTypesInput}
                    onChange={(e) => setLaceTypesInput(e.target.value)}
                    placeholder="HD Lace, Transparent Lace, Glueless 5x5"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Cap Sizes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={capSizesInput}
                    onChange={(e) => setCapSizesInput(e.target.value)}
                    placeholder="Small (21.5&quot;), Medium (22.5&quot;), Large (23.5&quot;)"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5"
                  />
                </div>
              </div>
            </section>

            {/* 3. PRICING (GBP £) & INVENTORY MANAGEMENT */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
              <h4 className="font-serif text-xl text-[#231B16]">
                3. Pricing (GBP £) &amp; Inventory Control
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Currency
                  </label>
                  <select
                    value={editingProduct.currency || 'GBP'}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, currency: e.target.value })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  >
                    <option value="GBP">GBP (£) — United Kingdom</option>
                  </select>
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Regular Price (£) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={priceInputStr}
                    onChange={(e) => setPriceInputStr(e.target.value)}
                    placeholder="Enter price in £"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Sale Price (£ Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={salePriceInputStr}
                    onChange={(e) => setSalePriceInputStr(e.target.value)}
                    placeholder="Optional sale £"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Optional Discount (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={discountInputStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDiscountInputStr(val);
                      const reg = Number(priceInputStr);
                      const pct = Number(val);
                      if (reg > 0 && pct > 0 && pct < 100) {
                        setSalePriceInputStr((reg * (1 - pct / 100)).toFixed(2));
                      }
                    }}
                    placeholder="e.g. 10"
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Total Stock Quantity *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          stock: Math.max(0, editingProduct.stock - 1),
                        })
                      }
                      className="px-3 py-2.5 bg-white border border-[#D5C3B0]"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="0"
                      required
                      value={editingProduct.stock}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          stock: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono text-center"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          stock: editingProduct.stock + 1,
                        })
                      }
                      className="px-3 py-2.5 bg-white border border-[#D5C3B0]"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Low-Stock Alert Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.lowStockThreshold ?? 3}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        lowStockThreshold: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2.5 font-mono"
                  />
                </div>

                <div className="sm:col-span-2 flex items-end gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: 0,
                        status: 'Out of Stock',
                      })
                    }
                    className="px-4 py-2.5 border border-[#9E2A2B] text-[#9E2A2B] uppercase tracking-wider font-medium"
                  >
                    Mark Product Out of Stock
                  </button>
                  {editingProduct.stock <= (editingProduct.lowStockThreshold ?? 3) && (
                    <span className="text-xs text-[#8B6D52] font-medium flex items-center gap-1.5 py-2">
                      <AlertTriangle className="w-4 h-4" />
                      {editingProduct.stock <= 0
                        ? 'Currently Out of Stock (0 units)'
                        : `Low Stock Warning (${editingProduct.stock} left)`}
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* 4. CONFIGURABLE PRODUCT VARIANTS BUILDER */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-xl text-[#231B16]">
                    4. Configurable Product Variants (Length, Colour, Density, Lace, Cap Size &amp; Custom)
                  </h4>
                  <p className="text-[11px] text-[#7A5C43]">
                    Configure individual prices (£), sale prices, stock quantities, SKUs, and images per variant (e.g. 18 inch — £XXX, 20 inch — £XXX).
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateLengthVariants}
                    className="px-3.5 py-2 bg-[#EFE8DF] border border-[#D5C3B0] text-[#231B16] uppercase tracking-wider font-medium"
                  >
                    Generate from Lengths
                  </button>
                  <button
                    type="button"
                    onClick={handleAddVariant}
                    className="px-4 py-2 bg-[#231B16] text-[#FAF7F2] uppercase tracking-wider font-medium inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Variant</span>
                  </button>
                </div>
              </div>

              {(!editingProduct.variants || editingProduct.variants.length === 0) ? (
                <div className="p-4 bg-white border border-[#E6DCD0] text-[#7A5C43]">
                  No specific variant overrides added yet. Click <strong>“Generate from Lengths”</strong> or <strong>“+ Add Variant”</strong> to configure per-variant prices, stock levels, SKUs, and images.
                </div>
              ) : (
                <div className="space-y-3">
                  {editingProduct.variants.map((v, index) => (
                    <div
                      key={v.id}
                      className="p-4 bg-white border border-[#D5C3B0] space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-[#E6DCD0] pb-2">
                        <span className="font-mono text-xs font-semibold text-[#231B16]">
                          Variant #{index + 1}: {v.label || `${v.length} ${v.laceType}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(v.id)}
                          className="text-xs text-[#9E2A2B] underline"
                        >
                          Remove Variant
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                        <div className="col-span-2">
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Variant Label (e.g. 18 inch — HD Lace)
                          </label>
                          <input
                            type="text"
                            value={v.label || ''}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'label', e.target.value)
                            }
                            placeholder="18 inch — HD Lace"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Length
                          </label>
                          <input
                            type="text"
                            value={v.length}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'length', e.target.value)
                            }
                            placeholder='18"'
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Density
                          </label>
                          <input
                            type="text"
                            value={v.density}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'density', e.target.value)
                            }
                            placeholder="180%"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Lace Type
                          </label>
                          <input
                            type="text"
                            value={v.laceType}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'laceType', e.target.value)
                            }
                            placeholder="HD Lace"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Colour
                          </label>
                          <input
                            type="text"
                            value={v.colour}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'colour', e.target.value)
                            }
                            placeholder="Natural Black"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Cap Size
                          </label>
                          <input
                            type="text"
                            value={v.capSize}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'capSize', e.target.value)
                            }
                            placeholder="Medium"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Custom Option
                          </label>
                          <input
                            type="text"
                            value={v.customOption || ''}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'customOption', e.target.value)
                            }
                            placeholder="Optional custom spec"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Variant Price (£)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={v.price ?? ''}
                            onChange={(e) =>
                              handleUpdateVariant(
                                v.id,
                                'price',
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                            placeholder="£ Price"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Sale Price (£)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={v.salePrice ?? ''}
                            onChange={(e) =>
                              handleUpdateVariant(
                                v.id,
                                'salePrice',
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                            placeholder="Optional £"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Variant Stock
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={v.stock}
                            onChange={(e) =>
                              handleUpdateVariant(
                                v.id,
                                'stock',
                                Math.max(0, Number(e.target.value))
                              )
                            }
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase text-[#7A5C43]">
                            Variant SKU
                          </label>
                          <input
                            type="text"
                            value={v.sku || ''}
                            onChange={(e) =>
                              handleUpdateVariant(v.id, 'sku', e.target.value)
                            }
                            placeholder="JH-VAR-18"
                            className="w-full border border-[#D5C3B0] px-2.5 py-1.5 font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label className="px-3 py-1 bg-[#EFE8DF] border border-[#D5C3B0] text-[11px] cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3 h-3" />
                          <span>Upload Variant Image</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleVariantImageUpload(v.id, e)}
                            className="hidden"
                          />
                        </label>
                        {v.image && (
                          <div className="flex items-center gap-2">
                            <img
                              src={v.image}
                              alt="Variant"
                              referrerPolicy="no-referrer"
                              className="w-8 h-10 object-cover border border-[#D5C3B0]"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateVariant(v.id, 'image', '')}
                              className="text-[10px] text-[#9E2A2B] underline"
                            >
                              Clear Image
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 5. RICH-TEXT PRODUCT DESCRIPTION EDITOR */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-xl text-[#231B16]">
                    5. Rich-Text Product Description Editor
                  </h4>
                  <p className="text-[11px] text-[#7A5C43]">
                    Format headings, paragraphs, bold, italic, bullet lists, numbered lists, and links for the customer product page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRichPreview((prev) => !prev)}
                  className="px-3 py-1.5 bg-white border border-[#D5C3B0] text-[#231B16] uppercase tracking-wider font-medium self-start"
                >
                  {showRichPreview ? 'Switch to Editor' : 'Preview Formatted Text'}
                </button>
              </div>

              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1.5 p-2 bg-[#EFE8DF] border border-[#D5C3B0]">
                <button
                  type="button"
                  onClick={() => insertRichFormat('h2')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Insert Heading 2"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                  <span>H2</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('h3')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Insert Subheading 3"
                >
                  <Heading3 className="w-3.5 h-3.5" />
                  <span>H3</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('p')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Insert Paragraph"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Paragraph</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('bold')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Bold"
                >
                  <Bold className="w-3.5 h-3.5" />
                  <span>Bold</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('italic')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                  <span>Italic</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('ul')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Bullet List"
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Bullet List</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('ol')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Numbered List"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  <span>Numbered List</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertRichFormat('link')}
                  className="px-2.5 py-1.5 bg-white border border-[#D5C3B0] hover:border-[#231B16] inline-flex items-center gap-1"
                  title="Insert Link"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Link</span>
                </button>
              </div>

              {showRichPreview ? (
                <div
                  className="p-5 bg-white border border-[#D5C3B0] min-h-[180px] text-sm text-[#54463C] leading-relaxed space-y-3 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-[#231B16] [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-[#231B16] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_a]:text-[#231B16]"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichDescriptionHtml(editingProduct.description),
                  }}
                />
              ) : (
                <textarea
                  ref={descriptionTextareaRef}
                  rows={7}
                  required
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  placeholder="Write or format your full product description..."
                  className="w-full bg-white border border-[#D5C3B0] p-3.5 text-xs font-mono leading-relaxed"
                />
              )}
            </section>

            {/* 6. HOMEPAGE & COLLECTION PLACEMENT CONTROLS */}
            <section className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-3">
              <h4 className="font-serif text-xl text-[#231B16]">
                6. Storefront &amp; Homepage Placement
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="p-3.5 bg-white border border-[#D5C3B0] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.featured ?? editingProduct.isFeatured)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        featured: e.target.checked,
                        isFeatured: e.target.checked,
                      })
                    }
                    className="mt-0.5 accent-[#231B16]"
                  />
                  <div>
                    <strong className="block text-[#231B16] uppercase tracking-wider">
                      Featured Product
                    </strong>
                    <span className="text-[11px] text-[#7A5C43]">
                      Displays in Homepage “Signature Collection” (`featured = true`)
                    </span>
                  </div>
                </label>

                <label className="p-3.5 bg-white border border-[#D5C3B0] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.newArrival ?? editingProduct.isNewArrival)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        newArrival: e.target.checked,
                        isNewArrival: e.target.checked,
                      })
                    }
                    className="mt-0.5 accent-[#231B16]"
                  />
                  <div>
                    <strong className="block text-[#231B16] uppercase tracking-wider">
                      New Arrival
                    </strong>
                    <span className="text-[11px] text-[#7A5C43]">
                      Displays in Homepage “New Arrivals” (`newArrival = true`)
                    </span>
                  </div>
                </label>

                <label className="p-3.5 bg-white border border-[#D5C3B0] flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.bestSeller ?? editingProduct.isBestSeller)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        bestSeller: e.target.checked,
                        isBestSeller: e.target.checked,
                      })
                    }
                    className="mt-0.5 accent-[#231B16]"
                  />
                  <div>
                    <strong className="block text-[#231B16] uppercase tracking-wider">
                      Best Seller
                    </strong>
                    <span className="text-[11px] text-[#7A5C43]">
                      Displays in “Best Sellers” alongside top ordered pieces
                    </span>
                  </div>
                </label>
              </div>
            </section>

            {/* Modal Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6DCD0]">
              <button
                type="button"
                onClick={() => {
                  const built = buildDraftProductFromForm();
                  if (built) {
                    setPreviewFromEditor(true);
                    setPreviewImageIdx(0);
                    setPreviewSelectedVariantId(built.variants?.[0]?.id || '');
                    setPreviewProduct(built);
                  }
                }}
                className="px-5 py-3 bg-[#EFE8DF] border border-[#231B16] text-[#231B16] uppercase tracking-widest font-medium inline-flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Product</span>
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-3 border border-[#D5C3B0] text-[#54463C] uppercase tracking-widest"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingProduct}
                  onClick={(e) => handleSaveProductSubmit(e, 'Draft')}
                  className="px-5 py-3 bg-white border border-[#231B16] text-[#231B16] uppercase tracking-widest font-medium"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-7 py-3 bg-[#231B16] text-[#FAF7F2] uppercase tracking-widest font-semibold hover:bg-[#3A2E25]"
                >
                  {savingProduct ? 'Saving...' : 'Publish / Save Product'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* CUSTOMER-FACING PRODUCT PREVIEW MODAL (Requirement #6) */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setPreviewProduct(null)}
          />
          <div className="relative z-10 w-full max-w-5xl bg-[#FAF7F2] border border-[#231B16] max-h-[92vh] overflow-y-auto flex flex-col">
            {/* Preview Top Bar */}
            <div className="p-4 sm:px-8 bg-[#231B16] text-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
              <div className="flex items-center gap-2.5 text-xs uppercase tracking-widest">
                <Eye className="w-4 h-4 text-[#D5C3B0]" />
                <span>Storefront Product Preview — Customer View</span>
                <span className="px-2 py-0.5 bg-[#3A2E25] text-[#D5C3B0] text-[10px]">
                  Status: {previewProduct.status || 'Active'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {previewFromEditor && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewProduct(null)}
                      className="px-4 py-1.5 border border-[#D5C3B0] text-[#FAF7F2] text-xs uppercase tracking-wider"
                    >
                      ← Return to Editing
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await saveProduct({
                          ...previewProduct,
                          status: 'Active',
                          isPublished: true,
                        });
                        setPreviewProduct(null);
                        setEditingProduct(null);
                      }}
                      className="px-4 py-1.5 bg-[#FAF7F2] text-[#231B16] text-xs uppercase tracking-wider font-semibold"
                    >
                      Publish Product Now
                    </button>
                  </>
                )}
                {!previewFromEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      const prod = previewProduct;
                      setPreviewProduct(null);
                      handleOpenEditProduct(prod);
                    }}
                    className="px-4 py-1.5 bg-[#FAF7F2] text-[#231B16] text-xs uppercase tracking-wider font-semibold"
                  >
                    Edit This Product
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewProduct(null)}
                  className="p-1 text-[#FAF7F2]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Storefront Preview Body */}
            {(() => {
              const activeVar = (previewProduct.variants || []).find(
                (v) => v.id === previewSelectedVariantId
              );
              const dispPrice = activeVar
                ? activeVar.salePrice ?? activeVar.price ?? (previewProduct.salePrice ?? previewProduct.price)
                : previewProduct.salePrice ?? previewProduct.price;
              const regPrice = activeVar
                ? activeVar.salePrice && activeVar.price
                  ? activeVar.price
                  : previewProduct.price
                : previewProduct.price;
              const dispStock =
                previewProduct.status === 'Out of Stock'
                  ? 0
                  : activeVar
                  ? activeVar.stock
                  : previewProduct.stock;
              const dispImage =
                activeVar?.image ||
                previewProduct.images[previewImageIdx] ||
                previewProduct.images[0];

              return (
                <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left: Images */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="aspect-[3/4] w-full bg-[#EFE8DF] border border-[#E6DCD0] overflow-hidden relative">
                      {dispImage ? (
                        <img
                          src={dispImage}
                          alt={previewProduct.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-[#7A5C43]">
                          No Image Uploaded
                        </div>
                      )}
                      {dispStock <= 0 && (
                        <span className="absolute top-3 left-3 px-3 py-1 bg-[#9E2A2B] text-white text-xs uppercase tracking-widest">
                          Out of Stock
                        </span>
                      )}
                    </div>
                    {previewProduct.images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto">
                        {previewProduct.images.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setPreviewImageIdx(i)}
                            className={`w-16 h-20 border overflow-hidden shrink-0 ${
                              previewImageIdx === i ? 'border-[#231B16]' : 'border-[#D5C3B0] opacity-70'
                            }`}
                          >
                            <img
                              src={img}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Product Details */}
                  <div className="lg:col-span-7 space-y-5">
                    <div className="space-y-2 border-b border-[#E6DCD0] pb-4">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7A5C43]">
                        <span>{previewProduct.category}</span>
                        <span>·</span>
                        <span>SKU: {activeVar?.sku || previewProduct.sku}</span>
                        <span>·</span>
                        <span
                          className={
                            dispStock <= 0 ? 'text-[#9E2A2B] font-semibold' : 'text-[#231B16]'
                          }
                        >
                          {dispStock <= 0 ? 'Out of Stock' : `In Stock (${dispStock} available)`}
                        </span>
                      </div>

                      <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                        {previewProduct.name || 'Untitled Product'}
                      </h2>

                      <div className="flex items-baseline gap-3 pt-1">
                        <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#231B16]">
                          £{Number(dispPrice || 0).toFixed(2)}
                        </span>
                        {regPrice > dispPrice && (
                          <span className="font-mono text-base text-[#8C7A6B] line-through">
                            £{Number(regPrice).toFixed(2)}
                          </span>
                        )}
                      </div>

                      {previewProduct.shortDescription && (
                        <p className="text-sm text-[#231B16] font-medium pt-1">
                          {previewProduct.shortDescription}
                        </p>
                      )}
                    </div>

                    {/* Variants in Preview */}
                    {previewProduct.variants && previewProduct.variants.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs uppercase tracking-wider text-[#54463C] block">
                          Configured Variants
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {previewProduct.variants.map((v) => {
                            const vP =
                              v.salePrice ??
                              v.price ??
                              (previewProduct.salePrice ?? previewProduct.price);
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setPreviewSelectedVariantId(v.id)}
                                className={`p-2.5 border text-xs flex justify-between items-center ${
                                  previewSelectedVariantId === v.id
                                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                    : 'bg-white text-[#231B16] border-[#D5C3B0]'
                                }`}
                              >
                                <span>
                                  {v.label || `${v.length} · ${v.density} · ${v.laceType}`}
                                </span>
                                <span className="font-mono">£{Number(vP).toFixed(2)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Standard Option Chips Preview */}
                    <div className="grid grid-cols-2 gap-3 text-xs bg-[#F7F2EB] p-4 border border-[#E6DCD0]">
                      <div>
                        <span className="text-[#7A5C43] block">Hair Type &amp; Texture</span>
                        <strong className="text-[#231B16]">
                          {previewProduct.hairType} · {previewProduct.texture}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#7A5C43] block">Lengths</span>
                        <strong className="text-[#231B16]">
                          {(previewProduct.lengths || []).join(', ')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#7A5C43] block">Lace &amp; Density</span>
                        <strong className="text-[#231B16]">
                          {(previewProduct.laceTypes || []).join(', ')} ·{' '}
                          {(previewProduct.densities || []).join(', ')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#7A5C43] block">Colours &amp; Cap Sizes</span>
                        <strong className="text-[#231B16]">
                          {(previewProduct.colours || []).join(', ')}
                        </strong>
                      </div>
                    </div>

                    {/* Rich Description Preview */}
                    <div
                      className="text-sm text-[#54463C] leading-relaxed space-y-2.5 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-[#231B16] [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-[#231B16] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeRichDescriptionHtml(previewProduct.description),
                      }}
                    />

                    {/* Preview Add to Cart Button */}
                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={dispStock <= 0}
                        className="w-full py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          {dispStock <= 0
                            ? 'Out of Stock'
                            : `Add to Bag — £${Number(dispPrice || 0).toFixed(2)}`}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* DELETE PROTECTION CONFIRMATION DIALOG (Requirement #12) */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setProductToDelete(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FAF7F2] border border-[#231B16] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-[#9E2A2B] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-serif text-2xl text-[#231B16]">
                  Are you sure you want to delete this product?
                </h3>
                <p className="text-xs text-[#54463C] leading-relaxed">
                  Deleting <strong>“{productToDelete.name}”</strong> (SKU:{' '}
                  <span className="font-mono">{productToDelete.sku}</span>) will remove it from the public Juollarshair storefront.
                </p>
                <p className="text-xs text-[#7A5C43] leading-relaxed">
                  <strong>Recommended:</strong> Choose <em>Archive / Soft Delete</em> to hide the product from the storefront while preserving historical customer order references.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const id = productToDelete.id;
                  setProductToDelete(null);
                  await archiveProduct(id);
                }}
                className="w-full py-3 px-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2"
              >
                <Archive className="w-4 h-4" />
                <span>Archive / Soft Delete (Recommended)</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const id = productToDelete.id;
                  setProductToDelete(null);
                  await deleteProduct(id);
                }}
                className="w-full py-2.5 px-4 border border-[#9E2A2B] text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white text-xs uppercase tracking-widest font-medium transition-colors"
              >
                Delete Permanently from Database
              </button>

              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="w-full py-2.5 px-4 bg-[#EFE8DF] text-[#231B16] text-xs uppercase tracking-widest"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
