import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderTracker } from './CartAndCheckoutPages';
import { ProductCard } from '../components/ProductCard';
import { SavedAddress } from '../types';

export const AccountPage: React.FC = () => {
  const location = useLocation();
  const {
    currentUser,
    userPublic,
    userPrivate,
    isAdmin,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    updateUserProfileData,
    myOrders,
    myBookings,
    products,
    wishlistIds,
    openWhatsAppModal,
  } = useStore();

  const initialTab = location.pathname.includes('bookings')
    ? 'bookings'
    : location.pathname.includes('wishlist')
    ? 'wishlist'
    : location.pathname.includes('orders')
    ? 'orders'
    : 'orders';

  const [activeTab, setActiveTab] = useState<
    'orders' | 'bookings' | 'wishlist' | 'profile' | 'addresses'
  >(initialTab);

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Profile edit state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');

  // Address form state
  const [addrLabel, setAddrLabel] = useState('Home (UK)');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostcode, setAddrPostcode] = useState('');
  const [addrRegion, setAddrRegion] = useState('England');

  React.useEffect(() => {
    if (userPublic) setEditName(userPublic.displayName);
    if (userPrivate) {
      setEditPhone(userPrivate.phone || '');
      setEditWhatsapp(userPrivate.whatsapp || '');
    }
  }, [userPublic, userPrivate]);

  if (!currentUser) {
    const handleEmailSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthBusy(true);
      try {
        if (authMode === 'login') {
          await loginWithEmail(emailInput, passInput);
        } else {
          await registerWithEmail(nameInput, emailInput, passInput);
        }
      } finally {
        setAuthBusy(false);
      }
    };

    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-24 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Client Portal
          </span>
          <h1 className="font-serif text-4xl text-[#231B16]">
            {authMode === 'login' ? 'Sign In to Juollarshair' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-[#54463C]">
            Access your UK order tracking, appointment bookings, saved addresses, and persistent wishlist.
          </p>
        </div>

        <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-6">
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="w-full py-3.5 px-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold hover:bg-[#3A2E25] transition-colors"
          >
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-[#8C7A6B]">
            <div className="h-px flex-1 bg-[#E6DCD0]" />
            <span>OR EMAIL &amp; PASSWORD</span>
            <div className="h-px flex-1 bg-[#E6DCD0]" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3.5 px-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-semibold hover:bg-[#EFE8DF]"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-xs text-[#7A5C43] underline hover:text-[#231B16]"
            >
              {authMode === 'login'
                ? 'Need an account? Register here'
                : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfileData(editName, {
      phone: editPhone,
      whatsapp: editWhatsapp,
    });
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLine1 || !addrCity || !addrPostcode) return;
    const newAddr: SavedAddress = {
      id: `addr_${Date.now()}`,
      label: addrLabel,
      fullName: editName || userPublic?.displayName || '',
      phone: editPhone,
      addressLine1: addrLine1,
      city: addrCity,
      postcode: addrPostcode,
      region: addrRegion,
    };
    const nextList = [...(userPrivate?.savedAddresses || []), newAddr];
    await updateUserProfileData(editName || userPublic?.displayName || 'Client', {
      savedAddresses: nextList,
    });
    setAddrLine1('');
    setAddrCity('');
    setAddrPostcode('');
  };

  const handleDeleteAddress = async (id: string) => {
    const nextList = (userPrivate?.savedAddresses || []).filter((a) => a.id !== id);
    await updateUserProfileData(editName || userPublic?.displayName || 'Client', {
      savedAddresses: nextList,
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      {/* Welcome Header */}
      <div className="border-b border-[#E6DCD0] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Personal Account
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#231B16]">
            Welcome, {userPublic?.displayName || currentUser.displayName || currentUser.email}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="px-5 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-[#D5C3B0]" />
              <span>Admin Dashboard</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="px-4 py-2.5 border border-[#D5C3B0] text-xs uppercase tracking-wider text-[#54463C] hover:text-[#231B16] flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-3 bg-[#F7F2EB] border border-[#E6DCD0] p-4 space-y-1">
          {[
            { id: 'orders', label: 'My Orders & Tracking', icon: Package },
            { id: 'bookings', label: 'My Bookings', icon: Calendar },
            { id: 'wishlist', label: 'My Wishlist', icon: Heart },
            { id: 'profile', label: 'My Profile', icon: UserIcon },
            { id: 'addresses', label: 'Saved UK Addresses', icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-wider font-medium transition-colors ${
                  active
                    ? 'bg-[#231B16] text-[#FAF7F2]'
                    : 'text-[#54463C] hover:bg-[#EFE8DF] hover:text-[#231B16]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Content Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">
                Order History &amp; Live Tracking
              </h2>
              {myOrders.length === 0 ? (
                <div className="p-10 bg-[#F7F2EB] border border-[#E6DCD0] text-center space-y-3">
                  <p className="font-serif text-2xl text-[#231B16]">No Orders Placed Yet</p>
                  <p className="text-xs text-[#54463C]">
                    Your UK orders and live progress tracking will appear here once placed.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-block px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
                  >
                    Shop Collection
                  </Link>
                </div>
              ) : (
                myOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-6 sm:p-8 bg-[#F7F2EB] border border-[#E6DCD0] space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E6DCD0] pb-4">
                      <div>
                        <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                          Order #{order.orderNumber} ·{' '}
                          {new Date(order.createdIso).toLocaleDateString('en-GB')}
                        </span>
                        <h3 className="font-serif text-2xl text-[#231B16]">
                          Status: {order.status}
                        </h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="font-mono text-xl tabular-nums font-semibold text-[#231B16] block">
                          £{order.total.toFixed(2)}
                        </span>
                        <span className="text-xs text-[#7A5C43]">
                          Payment: {order.paymentMethod}
                        </span>
                      </div>
                    </div>

                    {/* Visual Progress Tracker */}
                    <OrderTracker status={order.status} />

                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={item.cartItemId}
                          className="flex justify-between text-xs sm:text-sm py-1.5 border-b border-[#E6DCD0]/60"
                        >
                          <span>
                            <strong>{item.name}</strong> ({item.variants.length},{' '}
                            {item.variants.density}, {item.variants.laceType}) × {item.quantity}
                          </span>
                          <span className="font-mono tabular-nums">
                            £{(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <span className="text-xs text-[#7A5C43]">
                        Delivery to: {order.shippingAddress.addressLine1},{' '}
                        {order.shippingAddress.city}, {order.shippingAddress.postcode}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          openWhatsAppModal(
                            `Help with Order #${order.orderNumber}`,
                            `Hi Juollarshair, I'm enquiring about my order #${order.orderNumber} (current status: ${order.status}, total £${order.total.toFixed(2)}).`,
                            `Order #${order.orderNumber}`
                          )
                        }
                        className="px-4 py-2 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Order Help on WhatsApp</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">My Appointments</h2>
              {myBookings.length === 0 ? (
                <div className="p-10 bg-[#F7F2EB] border border-[#E6DCD0] text-center space-y-3">
                  <p className="font-serif text-2xl text-[#231B16]">
                    No Appointments Booked Yet
                  </p>
                  <Link
                    to="/services"
                    className="inline-block px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
                  >
                    Book an Appointment
                  </Link>
                </div>
              ) : (
                myBookings.map((bkg) => (
                  <div
                    key={bkg.id}
                    className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                        Ref: {bkg.bookingRef} · Status: {bkg.status}
                      </span>
                      <h3 className="font-serif text-2xl text-[#231B16]">
                        {bkg.serviceName}
                      </h3>
                      <p className="text-xs font-mono text-[#54463C]">
                        Date: {bkg.date} at {bkg.time} · £{(bkg.servicePrice || 0).toFixed(2)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppModal(
                          `Booking Help: ${bkg.bookingRef}`,
                          `Hi Juollarshair, I'm messaging regarding my ${bkg.serviceName} booking (${bkg.bookingRef}) on ${bkg.date} at ${bkg.time}.`,
                          bkg.bookingRef
                        )
                      }
                      className="px-4 py-2.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-wider inline-flex items-center gap-1.5 self-start sm:self-center"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Booking Help on WhatsApp</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl text-[#231B16]">Saved Wishlist</h2>
              {savedProducts.length === 0 ? (
                <p className="text-sm text-[#54463C]">Your wishlist is empty.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFILE */}
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="p-6 sm:p-8 bg-[#F7F2EB] border border-[#E6DCD0] space-y-5 max-w-xl"
            >
              <h2 className="font-serif text-3xl text-[#231B16]">Personal Details</h2>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email || ''}
                  className="w-full bg-[#EFE8DF] border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#7A5C43]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  UK Phone Number
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={editWhatsapp}
                  onChange={(e) => setEditWhatsapp(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium"
              >
                Save Changes
              </button>
            </form>
          )}

          {/* TAB 5: SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-serif text-3xl text-[#231B16]">
                  Saved UK Delivery Addresses
                </h2>
                {(userPrivate?.savedAddresses || []).length === 0 ? (
                  <p className="text-xs text-[#7A5C43]">No saved UK addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(userPrivate?.savedAddresses || []).map((addr) => (
                      <div
                        key={addr.id}
                        className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] flex justify-between items-start"
                      >
                        <div className="text-xs space-y-1 text-[#54463C]">
                          <span className="font-semibold uppercase text-[#231B16] block">
                            {addr.label}
                          </span>
                          <p>{addr.addressLine1}</p>
                          <p>
                            {addr.city}, {addr.postcode}
                          </p>
                          <p>{addr.region}, United Kingdom</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-xs text-[#9E2A2B] underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4 max-w-xl"
              >
                <h3 className="font-serif text-2xl text-[#231B16]">Add UK Address</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                      Postcode
                    </label>
                    <input
                      type="text"
                      required
                      value={addrPostcode}
                      onChange={(e) => setAddrPostcode(e.target.value)}
                      className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs uppercase"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
