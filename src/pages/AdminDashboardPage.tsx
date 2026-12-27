import React, { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Database,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Package,
  Percent,
  Scissors,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  DiscountCode,
  GalleryItem,
  LookbookItem,
  OrderStatus,
  Service,
  SiteSettings,
} from '../types';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import { ORDER_STEPS } from './CartAndCheckoutPages';
import { AdminProductManager } from '../components/AdminProductManager';

type AdminSection =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'bookings'
  | 'reviews'
  | 'promotions'
  | 'lookbook'
  | 'gallery'
  | 'services'
  | 'analytics'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    loginWithGoogle,
    products,
    categories,
    services,
    lookbook,
    gallery,
    discountCodes,
    settings,
    bookedSlots,
    allOrders,
    allBookings,
    allReviews,
    allUsers,
    allSubscribers,
    seedDemoCatalogueToFirestore,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    updateOrderStatus,
    saveService,
    deleteService,
    updateBookingStatus,
    blockTimeSlot,
    unblockTimeSlot,
    moderateReview,
    saveDiscountCode,
    deleteDiscountCode,
    saveLookbookItem,
    deleteLookbookItem,
    saveGalleryItem,
    deleteGalleryItem,
    saveSiteSettings,
  } = useStore();

  const location = useLocation();
  const [activeSection, setActiveSection] = useState<AdminSection>(() =>
    location.pathname.includes('/admin/products') ? 'products' : 'dashboard'
  );
  const [analyticsPeriodDays, setAnalyticsPeriodDays] = useState<number>(30);

  React.useEffect(() => {
    if (location.pathname.includes('/admin/products')) {
      setActiveSection('products');
    }
  }, [location.pathname]);

  // Service Form State
  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState(85);
  const [srvDuration, setSrvDuration] = useState(60);
  const [srvDesc, setSrvDesc] = useState('');

  // Slot Block State
  const [blockDateInput, setBlockDateInput] = useState('');
  const [blockTimeInput, setBlockTimeInput] = useState('10:00');

  // Discount Code Form State
  const [discCode, setDiscCode] = useState('');
  const [discType, setDiscType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [discValue, setDiscValue] = useState(10);
  const [discMinOrder, setDiscMinOrder] = useState(150);

  // Lookbook Form State
  const [lookTitle, setLookTitle] = useState('');
  const [lookCategory, setLookCategory] = useState('Glam');
  const [lookDesc, setLookDesc] = useState('');
  const [lookImage, setLookImage] = useState('');

  // Gallery Form State
  const [galCaption, setGalCaption] = useState('');
  const [galImage, setGalImage] = useState('');
  const [galPlatform, setGalPlatform] = useState('Instagram');

  // Settings Form State
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);

  React.useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Real Analytics Calculation (Never Fabricated)
  const analyticsData = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - analyticsPeriodDays);
    const cutoffIso = cutoff.toISOString();

    const filteredOrders = allOrders.filter(
      (o) => o.createdIso >= cutoffIso && o.status !== 'CANCELLED'
    );
    const filteredBookings = allBookings.filter(
      (b) => b.createdIso >= cutoffIso && b.status !== 'CANCELLED'
    );

    const totalRevenue = filteredOrders.reduce((sum, o) => sum + o.total, 0);
    const avgOrderValue =
      filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0;
    const pendingOrdersCount = allOrders.filter(
      (o) => o.status === 'ORDER RECEIVED' || o.status === 'PROCESSING'
    ).length;

    // Automatic + Manual Best Seller ranking
    const rankedProducts = [...products].sort(
      (a, b) => (b.soldCount || 0) - (a.soldCount || 0)
    );

    return {
      totalRevenue,
      orderCount: filteredOrders.length,
      avgOrderValue,
      pendingOrdersCount,
      bookingCount: filteredBookings.length,
      rankedProducts,
    };
  }, [allOrders, allBookings, products, analyticsPeriodDays]);

  if (!currentUser || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-6">
        <ShieldAlert className="w-12 h-12 text-[#8B6D52] mx-auto" />
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Protected Business Portal
          </span>
          <h1 className="font-serif text-4xl text-[#231B16]">
            Admin Authorization Required
          </h1>
          <p className="text-xs text-[#54463C] leading-relaxed">
            Access to the Juollarshair Admin Dashboard is strictly protected by Firestore Security Rules and restricted to verified administrator accounts ({BOOTSTRAPPED_ADMIN_EMAIL}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => loginWithGoogle()}
          className="px-8 py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
        >
          Sign In with Authorized Google Account
        </button>
      </div>
    );
  }

  const navItems: { id: AdminSection; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products / Manage Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'bookings', label: 'Bookings & Slots', icon: Calendar },
    { id: 'services', label: 'Services', icon: Scissors },
    { id: 'reviews', label: 'Reviews Moderation', icon: Star },
    { id: 'promotions', label: 'Discount Codes', icon: Percent },
    { id: 'lookbook', label: 'Lookbook', icon: BookOpen },
    { id: 'gallery', label: 'Social Gallery', icon: ImageIcon },
    { id: 'customers', label: 'Customers & List', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Website & Business Settings', icon: Settings },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Admin Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E6DCD0] pb-6">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            JUOLLARSHAIR Management Suite
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
            Admin Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => seedDemoCatalogueToFirestore()}
            className="px-4 py-2.5 bg-[#EFE8DF] border border-[#D5C3B0] text-[#231B16] text-xs uppercase tracking-wider font-medium flex items-center gap-2 hover:bg-[#E6DCD0]"
          >
            <Database className="w-3.5 h-3.5 text-[#8B6D52]" />
            <span>Sync Demo Catalogue to Firestore</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('products')}
            className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider font-medium flex items-center gap-1.5"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Products / Manage Products</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-[#F7F2EB] border border-[#E6DCD0] p-3 space-y-1 overflow-x-auto flex lg:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs uppercase tracking-wider font-medium transition-colors whitespace-nowrap w-full text-left ${
                  active
                    ? 'bg-[#231B16] text-[#FAF7F2]'
                    : 'text-[#54463C] hover:bg-[#EFE8DF] hover:text-[#231B16]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-8">
          {/* 1. OVERVIEW DASHBOARD */}
          {activeSection === 'dashboard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5C43]">
                    Stored Revenue
                  </span>
                  <div className="font-mono text-2xl tabular-nums font-semibold text-[#231B16]">
                    £{analyticsData.totalRevenue.toFixed(2)}
                  </div>
                </div>
                <div className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5C43]">
                    Total Orders ({analyticsData.pendingOrdersCount} Pending)
                  </span>
                  <div className="font-mono text-2xl tabular-nums font-semibold text-[#231B16]">
                    {allOrders.length}
                  </div>
                </div>
                <div className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5C43]">
                    Appointments
                  </span>
                  <div className="font-mono text-2xl tabular-nums font-semibold text-[#231B16]">
                    {allBookings.length}
                  </div>
                </div>
                <div className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5C43]">
                    Catalogue Products
                  </span>
                  <div className="font-mono text-2xl tabular-nums font-semibold text-[#231B16]">
                    {products.length}
                  </div>
                </div>
              </div>

              {/* Recent Orders & Bookings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="font-serif text-2xl text-[#231B16]">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('orders')}
                      className="text-xs underline text-[#7A5C43]"
                    >
                      View All
                    </button>
                  </div>
                  {allOrders.length === 0 ? (
                    <p className="text-xs text-[#7A5C43]">
                      No real customer orders stored yet. Place a test order in the storefront to see live order tracking.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {allOrders.slice(0, 5).map((ord) => (
                        <div
                          key={ord.id}
                          className="p-3 bg-white border border-[#E6DCD0] flex justify-between items-center text-xs"
                        >
                          <div>
                            <strong className="text-[#231B16]">
                              #{ord.orderNumber}
                            </strong>{' '}
                            · {ord.customerName}
                            <span className="block text-[#7A5C43]">{ord.status}</span>
                          </div>
                          <span className="font-mono tabular-nums font-semibold">
                            £{ord.total.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="font-serif text-2xl text-[#231B16]">
                      Recent Bookings
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('bookings')}
                      className="text-xs underline text-[#7A5C43]"
                    >
                      View All
                    </button>
                  </div>
                  {allBookings.length === 0 ? (
                    <p className="text-xs text-[#7A5C43]">
                      No appointment bookings stored yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {allBookings.slice(0, 5).map((bkg) => (
                        <div
                          key={bkg.id}
                          className="p-3 bg-white border border-[#E6DCD0] flex justify-between items-center text-xs"
                        >
                          <div>
                            <strong className="text-[#231B16]">
                              {bkg.serviceName}
                            </strong>{' '}
                            · {bkg.customerName}
                            <span className="block font-mono text-[#7A5C43]">
                              {bkg.date} at {bkg.time}
                            </span>
                          </div>
                          <span className="uppercase tracking-wider text-[11px] font-semibold">
                            {bkg.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCTS / MANAGE PRODUCTS */}
          {activeSection === 'products' && (
            <AdminProductManager
              mode="products"
              onSwitchMode={(m) => setActiveSection(m)}
            />
          )}

          {/* 3. CATEGORIES */}
          {activeSection === 'categories' && (
            <AdminProductManager
              mode="categories"
              onSwitchMode={(m) => setActiveSection(m)}
            />
          )}

          {/* 4. ORDERS */}
          {activeSection === 'orders' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">Order Management</h2>
              {allOrders.length === 0 ? (
                <p className="text-xs text-[#7A5C43]">No orders recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {allOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6DCD0] pb-3">
                        <div>
                          <span className="font-mono text-xs text-[#7A5C43]">
                            #{ord.orderNumber} · {new Date(ord.createdIso).toLocaleString('en-GB')}
                          </span>
                          <h3 className="font-serif text-2xl text-[#231B16]">
                            {ord.customerName} ({ord.customerPhone})
                          </h3>
                          <p className="text-xs text-[#54463C]">
                            UK Delivery: {ord.shippingAddress.addressLine1},{' '}
                            {ord.shippingAddress.city}, {ord.shippingAddress.postcode}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-lg font-semibold">
                            £{ord.total.toFixed(2)} ({ord.paymentMethod})
                          </span>
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              updateOrderStatus(ord.id, e.target.value as OrderStatus)
                            }
                            className="bg-white border border-[#231B16] px-3 py-1.5 text-xs font-medium"
                          >
                            {[...ORDER_STEPS, 'CANCELLED'].map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        {ord.items.map((item) => (
                          <div key={item.cartItemId} className="flex justify-between">
                            <span>
                              {item.name} ({item.variants.length}, {item.variants.density},{' '}
                              {item.variants.laceType}) × {item.quantity}
                            </span>
                            <span className="font-mono">
                              £{(item.unitPrice * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. BOOKINGS & SLOT BLOCKING */}
          {activeSection === 'bookings' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-serif text-3xl text-[#231B16]">
                  Appointment Bookings
                </h2>
                {allBookings.length === 0 ? (
                  <p className="text-xs text-[#7A5C43]">No bookings received yet.</p>
                ) : (
                  <div className="space-y-3">
                    {allBookings.map((bkg) => (
                      <div
                        key={bkg.id}
                        className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 text-xs">
                          <span className="font-mono text-[#7A5C43]">
                            {bkg.bookingRef} · {bkg.date} at {bkg.time}
                          </span>
                          <h3 className="font-serif text-xl text-[#231B16]">
                            {bkg.serviceName} — {bkg.customerName}
                          </h3>
                          <p className="text-[#54463C]">
                            Phone: {bkg.customerPhone} · Email: {bkg.customerEmail}
                          </p>
                          {bkg.notes && <p className="italic">Notes: {bkg.notes}</p>}
                        </div>

                        <div className="flex items-center gap-2">
                          {(['PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED'] as const).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => updateBookingStatus(bkg.id, st)}
                                className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border ${
                                  bkg.status === st
                                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                                    : 'bg-white text-[#231B16] border-[#D5C3B0]'
                                }`}
                              >
                                {st}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Block Individual Time Slots */}
              <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
                <h3 className="font-serif text-2xl text-[#231B16]">
                  Block Individual Time Slots
                </h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!blockDateInput || !blockTimeInput) return;
                    await blockTimeSlot(blockDateInput, blockTimeInput);
                  }}
                  className="flex flex-wrap gap-3"
                >
                  <input
                    type="date"
                    required
                    value={blockDateInput}
                    onChange={(e) => setBlockDateInput(e.target.value)}
                    className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono"
                  />
                  <input
                    type="text"
                    required
                    value={blockTimeInput}
                    onChange={(e) => setBlockTimeInput(e.target.value)}
                    placeholder="14:30"
                    className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono w-28"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
                  >
                    Block Slot
                  </button>
                </form>

                {bookedSlots.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {bookedSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="px-3 py-1.5 bg-white border border-[#D5C3B0] text-xs font-mono flex items-center gap-2"
                      >
                        <span>
                          {slot.date} {slot.time} ({slot.status})
                        </span>
                        <button
                          type="button"
                          onClick={() => unblockTimeSlot(slot.id)}
                          className="text-[#9E2A2B] hover:underline"
                        >
                          Release
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. SERVICES */}
          {activeSection === 'services' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Salon &amp; Hair Services
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!srvName) return;
                  const newSrv: Service = {
                    id: `srv_${Date.now()}`,
                    name: srvName,
                    description: srvDesc || 'Bespoke Juollarshair UK appointment.',
                    price: Number(srvPrice),
                    durationMinutes: Number(srvDuration),
                    availableSlots: settings.defaultTimeSlots,
                    active: true,
                    isDemo: false,
                  };
                  await saveService(newSrv);
                  setSrvName('');
                  setSrvDesc('');
                }}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Service Name"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  required
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(Number(e.target.value))}
                  placeholder="Price (£)"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono"
                />
                <input
                  type="number"
                  required
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(Number(e.target.value))}
                  placeholder="Duration (Minutes)"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono"
                />
                <input
                  type="text"
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  placeholder="Description"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs sm:col-span-3"
                />
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest sm:col-span-3 justify-self-start"
                >
                  Add / Save Service
                </button>
              </form>

              <div className="space-y-3">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] flex justify-between items-center"
                  >
                    <div>
                      <h3 className="font-serif text-xl text-[#231B16]">
                        {srv.name} (£{srv.price.toFixed(2)} · {srv.durationMinutes} mins)
                      </h3>
                      <p className="text-xs text-[#54463C]">{srv.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteService(srv.id)}
                      className="text-xs text-[#9E2A2B] underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. REVIEWS MODERATION */}
          {activeSection === 'reviews' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Customer Review Moderation
              </h2>
              {allReviews.length === 0 ? (
                <p className="text-xs text-[#7A5C43]">No reviews submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {allReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <span className="uppercase tracking-wider text-[#7A5C43]">
                          {rev.productName} · {rev.rating} Stars · By {rev.authorName} (
                          {rev.status})
                        </span>
                        <p className="text-sm text-[#231B16]">“{rev.comment}”</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => moderateReview(rev.id, 'APPROVED')}
                          className="px-3 py-1.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => moderateReview(rev.id, 'REJECTED')}
                          className="px-3 py-1.5 border border-[#9E2A2B] text-[#9E2A2B] text-xs uppercase flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 8. PROMOTIONS / DISCOUNT CODES */}
          {activeSection === 'promotions' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Promotions &amp; Discount Codes
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!discCode) return;
                  const newDisc: DiscountCode = {
                    id: `disc_${Date.now()}`,
                    code: discCode.toUpperCase(),
                    type: discType,
                    value: Number(discValue),
                    minOrderValue: Number(discMinOrder),
                    active: true,
                  };
                  await saveDiscountCode(newDisc);
                  setDiscCode('');
                }}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] grid grid-cols-1 sm:grid-cols-4 gap-4"
              >
                <input
                  type="text"
                  required
                  value={discCode}
                  onChange={(e) => setDiscCode(e.target.value)}
                  placeholder="CODE (e.g. LUXURY10)"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs uppercase font-mono"
                />
                <select
                  value={discType}
                  onChange={(e) =>
                    setDiscType(e.target.value as 'PERCENTAGE' | 'FIXED')
                  }
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed Amount (£)</option>
                </select>
                <input
                  type="number"
                  required
                  value={discValue}
                  onChange={(e) => setDiscValue(Number(e.target.value))}
                  placeholder="Value"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono"
                />
                <input
                  type="number"
                  required
                  value={discMinOrder}
                  onChange={(e) => setDiscMinOrder(Number(e.target.value))}
                  placeholder="Min Order (£)"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs font-mono"
                />
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest sm:col-span-4 justify-self-start"
                >
                  Create Discount Code
                </button>
              </form>

              <div className="space-y-2">
                {discountCodes.length === 0 ? (
                  <p className="text-xs text-[#7A5C43]">
                    No active discount codes created yet.
                  </p>
                ) : (
                  discountCodes.map((d) => (
                    <div
                      key={d.id}
                      className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] flex justify-between items-center text-xs"
                    >
                      <div>
                        <strong className="font-mono text-sm text-[#231B16]">
                          {d.code}
                        </strong>{' '}
                        — {d.type === 'PERCENTAGE' ? `${d.value}% OFF` : `£${d.value} OFF`}{' '}
                        (Min spend £{d.minOrderValue})
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDiscountCode(d.id)}
                        className="text-[#9E2A2B] underline"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 9. LOOKBOOK */}
          {activeSection === 'lookbook' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Lookbook Management
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!lookTitle) return;
                  const item: LookbookItem = {
                    id: `look_${Date.now()}`,
                    title: lookTitle,
                    category: lookCategory,
                    description: lookDesc || 'Editorial lookbook feature.',
                    image:
                      lookImage ||
                      '/src/assets/images/hero_editorial_wig_1791170091042.jpg',
                    productIds: [products[0]?.id || 'prod_body_wave_hd'],
                    active: true,
                  };
                  await saveLookbookItem(item);
                  setLookTitle('');
                  setLookDesc('');
                  setLookImage('');
                }}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <input
                  type="text"
                  required
                  value={lookTitle}
                  onChange={(e) => setLookTitle(e.target.value)}
                  placeholder="Look Title"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                />
                <select
                  value={lookCategory}
                  onChange={(e) => setLookCategory(e.target.value)}
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                >
                  {[
                    'Everyday',
                    'Bridal',
                    'Glam',
                    'Natural',
                    'Special Occasion',
                    'New Season',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={lookImage}
                  onChange={(e) => setLookImage(e.target.value)}
                  placeholder="Image URL"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs sm:col-span-2"
                />
                <textarea
                  rows={2}
                  value={lookDesc}
                  onChange={(e) => setLookDesc(e.target.value)}
                  placeholder="Editorial description"
                  className="bg-white border border-[#D5C3B0] p-3 text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest sm:col-span-2 justify-self-start"
                >
                  Add Lookbook Entry
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lookbook.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] flex justify-between items-center gap-3"
                  >
                    <div>
                      <span className="text-[10px] uppercase text-[#7A5C43]">
                        {item.category}
                      </span>
                      <h3 className="font-serif text-xl text-[#231B16]">
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteLookbookItem(item.id)}
                      className="text-xs text-[#9E2A2B] underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. GALLERY */}
          {activeSection === 'gallery' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Social Gallery Management
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!galCaption) return;
                  const item: GalleryItem = {
                    id: `gal_${Date.now()}`,
                    caption: galCaption,
                    image:
                      galImage ||
                      '/src/assets/images/product_body_wave_wig_1791170103432.jpg',
                    platform: galPlatform,
                    active: true,
                  };
                  await saveGalleryItem(item);
                  setGalCaption('');
                  setGalImage('');
                }}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  type="text"
                  required
                  value={galCaption}
                  onChange={(e) => setGalCaption(e.target.value)}
                  placeholder="Caption"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={galImage}
                  onChange={(e) => setGalImage(e.target.value)}
                  placeholder="Image URL"
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                />
                <select
                  value={galPlatform}
                  onChange={(e) => setGalPlatform(e.target.value)}
                  className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                >
                  <option value="Instagram">Instagram</option>
                  <option value="TikTok">TikTok</option>
                  <option value="YouTube">YouTube</option>
                </select>
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest sm:col-span-3 justify-self-start"
                >
                  Add Gallery Photo
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {gallery.map((g) => (
                  <div
                    key={g.id}
                    className="p-3 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2"
                  >
                    <img
                      src={g.image}
                      alt={g.caption}
                      referrerPolicy="no-referrer"
                      className="aspect-square w-full object-cover"
                    />
                    <p className="text-xs line-clamp-1">{g.caption}</p>
                    <button
                      type="button"
                      onClick={() => deleteGalleryItem(g.id)}
                      className="text-xs text-[#9E2A2B] underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. CUSTOMERS & NEWSLETTER */}
          {activeSection === 'customers' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-serif text-3xl text-[#231B16]">
                  Registered Accounts ({allUsers.length})
                </h2>
                <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-4 space-y-2 text-xs">
                  {allUsers.map((u) => (
                    <div
                      key={u.uid}
                      className="flex justify-between py-2 border-b border-[#E6DCD0]"
                    >
                      <span>{u.displayName}</span>
                      <span className="font-mono text-[#7A5C43]">{u.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-serif text-3xl text-[#231B16]">
                  “The Juollarshair Edit” Subscribers ({allSubscribers.length})
                </h2>
                <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-4 space-y-2 text-xs">
                  {allSubscribers.length === 0 ? (
                    <p className="text-[#7A5C43]">No newsletter subscribers yet.</p>
                  ) : (
                    allSubscribers.map((s) => (
                      <div
                        key={s.id}
                        className="flex justify-between py-2 border-b border-[#E6DCD0]"
                      >
                        <span className="font-mono">{s.email}</span>
                        <span className="text-[#7A5C43]">
                          {new Date(s.createdIso).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 12. REAL ANALYTICS */}
          {activeSection === 'analytics' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-3xl text-[#231B16]">
                    Storefront &amp; Atelier Analytics
                  </h2>
                  <p className="text-xs text-[#7A5C43]">
                    Computed strictly from real stored Firestore orders and bookings.
                  </p>
                </div>

                <div className="flex gap-1.5">
                  {[
                    { label: '7 Days', days: 7 },
                    { label: '30 Days', days: 30 },
                    { label: '90 Days', days: 90 },
                    { label: '12 Months', days: 365 },
                  ].map((p) => (
                    <button
                      key={p.days}
                      type="button"
                      onClick={() => setAnalyticsPeriodDays(p.days)}
                      className={`px-3 py-1.5 text-xs border ${
                        analyticsPeriodDays === p.days
                          ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                          : 'bg-white text-[#231B16] border-[#D5C3B0]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0]">
                  <span className="text-xs uppercase tracking-wider text-[#7A5C43]">
                    Period Revenue
                  </span>
                  <p className="font-mono text-3xl tabular-nums font-semibold text-[#231B16] mt-1">
                    £{analyticsData.totalRevenue.toFixed(2)}
                  </p>
                </div>
                <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0]">
                  <span className="text-xs uppercase tracking-wider text-[#7A5C43]">
                    Average Order Value
                  </span>
                  <p className="font-mono text-3xl tabular-nums font-semibold text-[#231B16] mt-1">
                    £{analyticsData.avgOrderValue.toFixed(2)}
                  </p>
                </div>
                <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0]">
                  <span className="text-xs uppercase tracking-wider text-[#7A5C43]">
                    Period Bookings
                  </span>
                  <p className="font-mono text-3xl tabular-nums font-semibold text-[#231B16] mt-1">
                    {analyticsData.bookingCount}
                  </p>
                </div>
              </div>

              {/* Product Performance Bar Chart */}
              <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4">
                <h3 className="font-serif text-2xl text-[#231B16]">
                  Product Performance (Units Sold)
                </h3>
                <div className="space-y-3">
                  {analyticsData.rankedProducts.map((prod) => {
                    const maxSold = Math.max(
                      1,
                      ...analyticsData.rankedProducts.map((p) => p.soldCount || 0)
                    );
                    const pct = Math.round(((prod.soldCount || 0) / maxSold) * 100);
                    return (
                      <div key={prod.id} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="font-medium text-[#231B16]">
                            {prod.name}{' '}
                            {prod.isBestSeller && (
                              <span className="text-[#8B6D52]">(Manual Best Seller)</span>
                            )}
                          </span>
                          <span className="font-mono tabular-nums">
                            {prod.soldCount || 0} sold · {prod.stock} in stock
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#EFE8DF]">
                          <div
                            className="h-full bg-[#231B16]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 13. WEBSITE & BUSINESS SETTINGS */}
          {activeSection === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveSiteSettings(settingsDraft);
              }}
              className="p-6 sm:p-8 bg-[#F7F2EB] border border-[#E6DCD0] space-y-6"
            >
              <h2 className="font-serif text-3xl text-[#231B16] border-b border-[#E6DCD0] pb-3">
                Website &amp; UK Business Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessName}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, businessName: e.target.value })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Editable Hero Tagline
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Announcement Banner Text
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.announcementBanner}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        announcementBanner: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Hero Supporting Statement
                  </label>
                  <textarea
                    rows={2}
                    value={settingsDraft.heroDescription}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        heroDescription: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] p-3"
                  />
                </div>

                {/* Contact & Social Placeholders */}
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    WhatsApp Number (UK)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Business Email
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessEmail}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        businessEmail: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Business Phone
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessPhone}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        businessPhone: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    UK Studio Address
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessAddress}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        businessAddress: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2"
                  />
                </div>

                {/* Social Handles */}
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Instagram Handle / URL
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.instagramUsername}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        instagramUsername: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Facebook Page / URL
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.facebookUsername}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        facebookUsername: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    TikTok Handle / URL
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.tiktokUsername}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        tiktokUsername: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Twitter / X Handle
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.twitterUsername || ''}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        twitterUsername: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Business Opening Hours
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.businessHours}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        businessHours: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2"
                  />
                </div>

                {/* UK Delivery Settings */}
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Standard UK Delivery Price (£)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={settingsDraft.standardDeliveryPrice}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        standardDeliveryPrice: Number(e.target.value),
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Express UK Delivery Price (£)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={settingsDraft.expressDeliveryPrice}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        expressDeliveryPrice: Number(e.target.value),
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-[#54463C] mb-1">
                    Free UK Delivery Threshold (£)
                  </label>
                  <input
                    type="number"
                    value={settingsDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full bg-white border border-[#D5C3B0] px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-8 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
              >
                Save All Website &amp; Business Settings
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
