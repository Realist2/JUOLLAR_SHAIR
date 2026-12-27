import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  BookedSlot,
  Booking,
  CartItem,
  Category,
  DiscountCode,
  GalleryItem,
  LookbookItem,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  Review,
  SelectedVariants,
  Service,
  SiteSettings,
  UserPrivate,
  UserPublic,
} from '../types';
import {
  DEFAULT_SITE_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_DISCOUNT_CODES,
  DEMO_GALLERY,
  DEMO_LOOKBOOK,
  DEMO_PRODUCTS,
  DEMO_SERVICES,
} from '../data/demoData';
import { normalizeImageUrl } from '../utils/productHelpers';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'info';
}

export interface WhatsAppModalState {
  isOpen: boolean;
  title: string;
  message: string;
  contextLabel?: string;
}

interface StoreContextValue {
  // Auth
  currentUser: User | null;
  userPublic: UserPublic | null;
  userPrivate: UserPrivate | null;
  isAdmin: boolean;
  authReady: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfileData: (displayName: string, privateData: Partial<UserPrivate>) => Promise<void>;

  // Data
  products: Product[];
  allProducts: Product[];
  categories: Category[];
  services: Service[];
  lookbook: LookbookItem[];
  gallery: GalleryItem[];
  discountCodes: DiscountCode[];
  settings: SiteSettings;
  bookedSlots: BookedSlot[];
  approvedReviews: Review[];
  myOrders: Order[];
  myBookings: Booking[];

  // Admin Data
  allOrders: Order[];
  allBookings: Booking[];
  allReviews: Review[];
  allUsers: UserPublic[];
  allSubscribers: NewsletterSubscriber[];
  seedDemoCatalogueToFirestore: () => Promise<void>;

  // Cart & Discount
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variants: SelectedVariants, unitPrice: number, quantity?: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartSubtotal: number;
  appliedDiscount: DiscountCode | null;
  discountAmount: number;
  applyPromoCode: (code: string) => boolean;
  removePromoCode: () => void;

  // Wishlist
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;

  // Storefront Mutations
  createOrder: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdIso' | 'status'>
  ) => Promise<Order>;
  createBooking: (
    bookingData: Omit<Booking, 'id' | 'bookingRef' | 'createdIso' | 'status'>
  ) => Promise<Booking>;
  submitReview: (
    productId: string,
    productName: string,
    rating: number,
    comment: string,
    photoUrl?: string
  ) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<void>;

  // Admin Mutations
  saveProduct: (product: Product) => Promise<void>;
  duplicateProduct: (product: Product) => Promise<Product | null>;
  archiveProduct: (productId: string) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  saveService: (service: Service) => Promise<void>;
  deleteService: (serviceId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: Booking['status']) => Promise<void>;
  blockTimeSlot: (date: string, time: string) => Promise<void>;
  unblockTimeSlot: (slotId: string) => Promise<void>;
  moderateReview: (reviewId: string, status: Review['status']) => Promise<void>;
  saveDiscountCode: (discount: DiscountCode) => Promise<void>;
  deleteDiscountCode: (id: string) => Promise<void>;
  saveLookbookItem: (item: LookbookItem) => Promise<void>;
  deleteLookbookItem: (id: string) => Promise<void>;
  saveGalleryItem: (item: GalleryItem) => Promise<void>;
  deleteGalleryItem: (id: string) => Promise<void>;
  saveSiteSettings: (newSettings: SiteSettings) => Promise<void>;

  // WhatsApp & Toasts
  whatsappModal: WhatsAppModalState;
  openWhatsAppModal: (title: string, message: string, contextLabel?: string) => void;
  closeWhatsAppModal: () => void;
  toasts: ToastMessage[];
  addToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;

  // Quick View Product
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'juollarshair_cart_v1';
const GUEST_WISHLIST_KEY = 'juollarshair_wishlist_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userPublic, setUserPublic] = useState<UserPublic | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  // Storefront state with demo fallback
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbServices, setDbServices] = useState<Service[]>([]);
  const [dbLookbook, setDbLookbook] = useState<LookbookItem[]>([]);
  const [dbGallery, setDbGallery] = useState<GalleryItem[]>([]);
  const [dbDiscountCodes, setDbDiscountCodes] = useState<DiscountCode[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);

  // Customer & Admin records
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [allUsers, setAllUsers] = useState<UserPublic[]>([]);
  const [allSubscribers, setAllSubscribers] = useState<NewsletterSubscriber[]>([]);

  // Cart & Wishlist
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      const parsed: CartItem[] = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.map((item) => ({ ...item, image: normalizeImageUrl(item.image) }))
        : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountCode | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // UI Modals & Toasts
  const [whatsappModal, setWhatsappModal] = useState<WhatsAppModalState>({
    isOpen: false,
    title: '',
    message: '',
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const addToast = (
    title: string,
    description?: string,
    type: ToastMessage['type'] = 'info'
  ) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const openWhatsAppModal = (title: string, message: string, contextLabel?: string) => {
    setWhatsappModal({ isOpen: true, title, message, contextLabel });
  };

  const closeWhatsAppModal = () => {
    setWhatsappModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Persist cart locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setUserPublic(null);
        setUserPrivate(null);
        setIsAdmin(false);
        setMyOrders([]);
        setMyBookings([]);
        setAuthReady(true);
        return;
      }

      const bootstrappedAdmin =
        user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified === true;

      let adminMarkerExists = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        adminMarkerExists = adminSnap.exists();
      } catch {
        adminMarkerExists = false;
      }

      const resolvedAdmin = bootstrappedAdmin || adminMarkerExists;
      setIsAdmin(resolvedAdmin);

      // Ensure UserPublic and UserPrivate exist if user is email_verified
      if (user.emailVerified) {
        try {
          const userPubRef = doc(db, 'users', user.uid);
          const userPubSnap = await getDoc(userPubRef);
          const nowIso = new Date().toISOString();

          if (!userPubSnap.exists()) {
            const newPub: UserPublic = {
              uid: user.uid,
              displayName: (user.displayName || user.email?.split('@')[0] || 'Juollarshair Client').slice(0, 100),
              role: resolvedAdmin ? 'ADMIN' : 'CUSTOMER',
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            await setDoc(userPubRef, newPub);
            setUserPublic(newPub);
          } else {
            setUserPublic(userPubSnap.data() as UserPublic);
          }

          const userPrivRef = doc(db, 'users', user.uid, 'private', 'info');
          const userPrivSnap = await getDoc(userPrivRef);
          if (!userPrivSnap.exists() && user.email) {
            const newPriv: UserPrivate = {
              uid: user.uid,
              email: user.email.slice(0, 200),
              phone: '',
              whatsapp: '',
              savedAddresses: [],
              updatedAt: nowIso,
            };
            await setDoc(userPrivRef, newPriv);
            setUserPrivate(newPriv);
          } else if (userPrivSnap.exists()) {
            setUserPrivate(userPrivSnap.data() as UserPrivate);
          }

          // Load or merge persistent wishlist
          const wishRef = doc(db, 'wishlists', user.uid);
          const wishSnap = await getDoc(wishRef);
          if (wishSnap.exists()) {
            const data = wishSnap.data();
            if (Array.isArray(data.productIds)) {
              setWishlistIds(data.productIds);
            }
          }
        } catch (err) {
          console.warn('Profile initialization notice:', err);
        }
      }

      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Public Catalogue & Settings Listeners
  useEffect(() => {
    const qProducts = query(collection(db, 'products'), where('isPublished', '==', true));
    const unsubProducts = onSnapshot(
      qProducts,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Product);
        setDbProducts(list);
      },
      (err) => {
        console.warn('Products listener notice:', err);
      }
    );

    const qCategories = query(collection(db, 'categories'), where('active', '==', true));
    const unsubCategories = onSnapshot(
      qCategories,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Category);
        setDbCategories(list);
      },
      (err) => console.warn('Categories listener notice:', err)
    );

    const qServices = query(collection(db, 'services'), where('active', '==', true));
    const unsubServices = onSnapshot(
      qServices,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Service);
        setDbServices(list);
      },
      (err) => console.warn('Services listener notice:', err)
    );

    const qLookbook = query(collection(db, 'lookbookItems'), where('active', '==', true));
    const unsubLookbook = onSnapshot(
      qLookbook,
      (snap) => {
        setDbLookbook(snap.docs.map((d) => d.data() as LookbookItem));
      },
      (err) => console.warn('Lookbook listener notice:', err)
    );

    const qGallery = query(collection(db, 'galleryItems'), where('active', '==', true));
    const unsubGallery = onSnapshot(
      qGallery,
      (snap) => {
        setDbGallery(snap.docs.map((d) => d.data() as GalleryItem));
      },
      (err) => console.warn('Gallery listener notice:', err)
    );

    const qDiscounts = query(collection(db, 'discountCodes'), where('active', '==', true));
    const unsubDiscounts = onSnapshot(
      qDiscounts,
      (snap) => {
        setDbDiscountCodes(snap.docs.map((d) => d.data() as DiscountCode));
      },
      (err) => console.warn('Discounts listener notice:', err)
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'global'),
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data() as SiteSettings;
          const isPlaceholder = (val?: string) =>
            !val || val.includes('_HERE') || val.includes('TO_BE_CONFIGURED');
          setSettings({
            ...DEFAULT_SITE_SETTINGS,
            ...raw,
            heroImage: normalizeImageUrl(raw.heroImage) || DEFAULT_SITE_SETTINGS.heroImage,
            tagline:
              raw.tagline === 'Luxury Hair. Effortless Beauty.' || !raw.tagline
                ? DEFAULT_SITE_SETTINGS.tagline
                : raw.tagline,
            whatsappNumber: isPlaceholder(raw.whatsappNumber)
              ? DEFAULT_SITE_SETTINGS.whatsappNumber
              : raw.whatsappNumber,
            businessEmail: isPlaceholder(raw.businessEmail)
              ? DEFAULT_SITE_SETTINGS.businessEmail
              : raw.businessEmail,
            businessPhone: isPlaceholder(raw.businessPhone)
              ? DEFAULT_SITE_SETTINGS.businessPhone
              : raw.businessPhone,
            businessAddress: isPlaceholder(raw.businessAddress)
              ? DEFAULT_SITE_SETTINGS.businessAddress
              : raw.businessAddress,
            instagramUsername: isPlaceholder(raw.instagramUsername)
              ? DEFAULT_SITE_SETTINGS.instagramUsername
              : raw.instagramUsername,
            tiktokUsername: isPlaceholder(raw.tiktokUsername)
              ? DEFAULT_SITE_SETTINGS.tiktokUsername
              : raw.tiktokUsername,
            facebookUsername: isPlaceholder(raw.facebookUsername)
              ? DEFAULT_SITE_SETTINGS.facebookUsername
              : raw.facebookUsername,
            youtubeUsername: isPlaceholder(raw.youtubeUsername)
              ? DEFAULT_SITE_SETTINGS.youtubeUsername
              : raw.youtubeUsername,
            twitterUsername: isPlaceholder(raw.twitterUsername)
              ? DEFAULT_SITE_SETTINGS.twitterUsername
              : raw.twitterUsername,
          });
        }
      },
      (err) => console.warn('Settings listener notice:', err)
    );

    const qSlots = query(
      collection(db, 'bookedSlots'),
      where('status', 'in', ['BOOKED', 'BLOCKED'])
    );
    const unsubSlots = onSnapshot(
      qSlots,
      (snap) => {
        setBookedSlots(snap.docs.map((d) => d.data() as BookedSlot));
      },
      (err) => console.warn('BookedSlots listener notice:', err)
    );

    const qReviews = query(collection(db, 'reviews'), where('status', '==', 'APPROVED'));
    const unsubReviews = onSnapshot(
      qReviews,
      (snap) => {
        setApprovedReviews(
          snap.docs.map((d) => {
            const rev = d.data() as Review;
            return {
              ...rev,
              ...(rev.photoUrl ? { photoUrl: normalizeImageUrl(rev.photoUrl) } : {}),
            };
          })
        );
      },
      (err) => console.warn('Reviews listener notice:', err)
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubServices();
      unsubLookbook();
      unsubGallery();
      unsubDiscounts();
      unsubSettings();
      unsubSlots();
      unsubReviews();
    };
  }, []);

  // Customer Orders & Bookings Listener
  useEffect(() => {
    if (!authReady || !currentUser) return;

    const qMyOrders = query(
      collection(db, 'orders'),
      where('userId', '==', currentUser.uid)
    );
    const unsubOrders = onSnapshot(
      qMyOrders,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const ord = d.data() as Order;
            return {
              ...ord,
              items: (ord.items || []).map((item) => ({
                ...item,
                image: normalizeImageUrl(item.image),
              })),
            };
          })
          .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
        setMyOrders(list);
      },
      (err) => console.warn('MyOrders listener notice:', err)
    );

    const qMyBookings = query(
      collection(db, 'bookings'),
      where('userId', '==', currentUser.uid)
    );
    const unsubBookings = onSnapshot(
      qMyBookings,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Booking)
          .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
        setMyBookings(list);
      },
      (err) => console.warn('MyBookings listener notice:', err)
    );

    return () => {
      unsubOrders();
      unsubBookings();
    };
  }, [authReady, currentUser]);

  // Admin Listeners (All Orders, All Bookings, All Reviews, All Users, All Products, Subscribers)
  useEffect(() => {
    if (!authReady || !currentUser || !isAdmin) return;

    const unsubAllProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (!snap.empty) {
          setDbProducts(snap.docs.map((d) => d.data() as Product));
        }
      },
      (err) => console.warn('Admin products listener:', err)
    );

    const unsubAllOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const ord = d.data() as Order;
            return {
              ...ord,
              items: (ord.items || []).map((item) => ({
                ...item,
                image: normalizeImageUrl(item.image),
              })),
            };
          })
          .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
        setAllOrders(list);
      },
      (err) => console.warn('Admin orders listener:', err)
    );

    const unsubAllBookings = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Booking)
          .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
        setAllBookings(list);
      },
      (err) => console.warn('Admin bookings listener:', err)
    );

    const unsubAllReviews = onSnapshot(
      collection(db, 'reviews'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const rev = d.data() as Review;
            return {
              ...rev,
              ...(rev.photoUrl ? { photoUrl: normalizeImageUrl(rev.photoUrl) } : {}),
            };
          })
          .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
        setAllReviews(list);
      },
      (err) => console.warn('Admin reviews listener:', err)
    );

    const unsubAllUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserPublic));
      },
      (err) => console.warn('Admin users listener:', err)
    );

    const unsubSubscribers = onSnapshot(
      collection(db, 'newsletterSubscribers'),
      (snap) => {
        setAllSubscribers(snap.docs.map((d) => d.data() as NewsletterSubscriber));
      },
      (err) => console.warn('Admin subscribers listener:', err)
    );

    const unsubAllCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        if (!snap.empty) {
          setDbCategories(snap.docs.map((d) => d.data() as Category));
        }
      },
      (err) => console.warn('Admin categories listener:', err)
    );

    return () => {
      unsubAllProducts();
      unsubAllCategories();
      unsubAllOrders();
      unsubAllBookings();
      unsubAllReviews();
      unsubAllUsers();
      unsubSubscribers();
    };
  }, [authReady, currentUser, isAdmin]);

  // Resolved Admin & Storefront Lists
  const allProducts = useMemo(() => {
    const rawList = dbProducts.length > 0 ? dbProducts : DEMO_PRODUCTS;
    return rawList.map((p) => {
      const resolvedStatus =
        p.status ||
        (!p.isPublished
          ? 'Draft'
          : p.stock <= 0
          ? 'Out of Stock'
          : 'Active');
      const featured = Boolean(p.featured ?? p.isFeatured);
      const newArrival = Boolean(p.newArrival ?? p.isNewArrival);
      const bestSeller = Boolean(p.bestSeller ?? p.isBestSeller);
      return {
        ...p,
        images: (p.images || []).map((img) => normalizeImageUrl(img)).filter(Boolean),
        variants: p.variants
          ? p.variants.map((v) => ({
              ...v,
              ...(v.image ? { image: normalizeImageUrl(v.image) } : {}),
            }))
          : p.variants,
        currency: p.currency || 'GBP',
        lowStockThreshold: p.lowStockThreshold ?? 3,
        status: resolvedStatus,
        featured,
        newArrival,
        bestSeller,
        isFeatured: featured,
        isNewArrival: newArrival,
        isBestSeller: bestSeller,
        createdAt: p.createdAt || p.updatedAt || '2026-10-01T10:00:00.000Z',
      };
    });
  }, [dbProducts]);

  // Public storefront products exclude Draft, Hidden, and Archived products
  const products = useMemo(
    () =>
      allProducts.filter(
        (p) =>
          p.isPublished !== false &&
          p.status !== 'Draft' &&
          p.status !== 'Hidden' &&
          p.status !== 'Archived'
      ),
    [allProducts]
  );
  const categories = useMemo(
    () =>
      (dbCategories.length > 0 ? dbCategories : DEMO_CATEGORIES)
        .map((c) => ({ ...c, image: normalizeImageUrl(c.image) }))
        .sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99)),
    [dbCategories]
  );
  const services = useMemo(
    () => (dbServices.length > 0 ? dbServices : DEMO_SERVICES),
    [dbServices]
  );
  const lookbook = useMemo(
    () =>
      (dbLookbook.length > 0 ? dbLookbook : DEMO_LOOKBOOK).map((item) => ({
        ...item,
        image: normalizeImageUrl(item.image),
      })),
    [dbLookbook]
  );
  const gallery = useMemo(
    () =>
      (dbGallery.length > 0 ? dbGallery : DEMO_GALLERY).map((item) => ({
        ...item,
        image: normalizeImageUrl(item.image),
      })),
    [dbGallery]
  );
  const discountCodes = useMemo(
    () => (dbDiscountCodes.length > 0 ? dbDiscountCodes : DEMO_DISCOUNT_CODES),
    [dbDiscountCodes]
  );

  // Seed Demo Data to Firestore for Admin
  const seedDemoCatalogueToFirestore = async () => {
    if (!isAdmin) return;
    try {
      for (const cat of DEMO_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), cat);
      }
      for (const prod of DEMO_PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), prod);
      }
      for (const srv of DEMO_SERVICES) {
        await setDoc(doc(db, 'services', srv.id), srv);
      }
      for (const look of DEMO_LOOKBOOK) {
        await setDoc(doc(db, 'lookbookItems', look.id), look);
      }
      for (const gal of DEMO_GALLERY) {
        await setDoc(doc(db, 'galleryItems', gal.id), gal);
      }
      await setDoc(doc(db, 'settings', 'global'), DEFAULT_SITE_SETTINGS);
      addToast(
        'Demo Catalogue Synced to Database',
        'All demo products, services, lookbook items, and settings are now stored in Firestore for editing.',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedDemoCatalogue');
    }
  };

  // Auth Actions
  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      addToast('Welcome to JUOLLARSHAIR', 'You are now signed in.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      addToast('Sign-In Notice', msg, 'error');
      throw error;
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
      addToast('Welcome Back', 'Signed in to your Juollarshair account.', 'success');
    } catch (error) {
      const msg =
        error instanceof Error && error.message.includes('operation-not-allowed')
          ? 'Email/Password sign-in must be enabled in your Firebase Console > Authentication > Sign-in method, or use Google Sign-In.'
          : 'Invalid email or password. Please check your credentials or sign in with Google.';
      addToast('Authentication Failed', msg, 'error');
      throw error;
    }
  };

  const registerWithEmail = async (name: string, email: string, pass: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
      addToast(
        'Account Created',
        'Welcome to JUOLLARSHAIR. Note: Verify your email or use Google Sign-In for verified account features.',
        'success'
      );
    } catch (error) {
      const msg =
        error instanceof Error && error.message.includes('operation-not-allowed')
          ? 'To use Email/Password registration, enable the Email/Password provider in Firebase Console > Authentication, or continue with Google Sign-In.'
          : error instanceof Error
          ? error.message
          : 'Registration failed.';
      addToast('Registration Notice', msg, 'error');
      throw error;
    }
  };

  const logout = async () => {
    await signOut(auth);
    addToast('Signed Out', 'You have been signed out of your account.', 'info');
  };

  const updateUserProfileData = async (
    displayName: string,
    privateData: Partial<UserPrivate>
  ) => {
    if (!currentUser) return;
    const nowIso = new Date().toISOString();
    try {
      const cleanName = displayName.trim().slice(0, 120);
      await updateDoc(doc(db, 'users', currentUser.uid), {
        displayName: cleanName,
        updatedAt: nowIso,
      });
      setUserPublic((prev) => (prev ? { ...prev, displayName: cleanName, updatedAt: nowIso } : null));

      const privRef = doc(db, 'users', currentUser.uid, 'private', 'info');
      const updatedPriv: UserPrivate = {
        uid: currentUser.uid,
        email: (privateData.email || userPrivate?.email || currentUser.email || '').slice(0, 200),
        phone: (privateData.phone ?? userPrivate?.phone ?? '').slice(0, 40),
        whatsapp: (privateData.whatsapp ?? userPrivate?.whatsapp ?? '').slice(0, 40),
        savedAddresses: (privateData.savedAddresses ?? userPrivate?.savedAddresses ?? []).slice(0, 10),
        updatedAt: nowIso,
      };
      await setDoc(privRef, updatedPriv);
      setUserPrivate(updatedPriv);
      addToast('Profile Updated', 'Your personal details have been saved.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Cart Actions
  const addToCart = (
    product: Product,
    variants: SelectedVariants,
    unitPrice: number,
    quantity = 1
  ) => {
    if (product.stock <= 0) {
      addToast('Out of Stock', `${product.name} is currently unavailable.`, 'error');
      return;
    }

    const cartItemId = `${product.id}_${variants.length}_${variants.density}_${variants.laceType}_${variants.colour}_${variants.capSize}`
      .replace(/\s+/g, '-')
      .toLowerCase();

    setCart((prev) => {
      const existingIndex = prev.findIndex((i) => i.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const existingItem = prev[existingIndex];
        const nextQty = Math.min(existingItem.quantity + quantity, product.stock);
        const updated = [...prev];
        updated[existingIndex] = { ...existingItem, quantity: nextQty };
        return updated;
      }
      return [
        ...prev,
        {
          cartItemId,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.images[0] || '',
          unitPrice,
          quantity: Math.min(quantity, product.stock),
          maxStock: product.stock,
          variants,
        },
      ];
    });

    setIsCartOpen(true);
    addToast('Added to Bag', `${product.name} (${variants.length}, ${variants.density})`, 'success');
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const updateCartQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedDiscount(null);
  };

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedDiscount) return 0;
    if (cartSubtotal < appliedDiscount.minOrderValue) return 0;
    if (appliedDiscount.type === 'PERCENTAGE') {
      return Math.round((cartSubtotal * appliedDiscount.value) / 100);
    }
    return Math.min(cartSubtotal, appliedDiscount.value);
  }, [appliedDiscount, cartSubtotal]);

  const applyPromoCode = (code: string): boolean => {
    const clean = code.trim().toUpperCase();
    const found = discountCodes.find((d) => d.code.toUpperCase() === clean && d.active);
    if (!found) {
      addToast('Invalid Code', 'This promotion code was not found or has expired.', 'error');
      return false;
    }
    if (cartSubtotal < found.minOrderValue) {
      addToast(
        'Minimum Spend Not Met',
        `This code requires a minimum order of £${found.minOrderValue.toFixed(2)}.`,
        'error'
      );
      return false;
    }
    setAppliedDiscount(found);
    addToast('Promotion Applied', `Code ${found.code} applied to your bag.`, 'success');
    return true;
  };

  const removePromoCode = () => {
    setAppliedDiscount(null);
  };

  // Wishlist Actions
  const toggleWishlist = async (productId: string) => {
    const exists = wishlistIds.includes(productId);
    const updated = exists
      ? wishlistIds.filter((id) => id !== productId)
      : [...wishlistIds, productId].slice(0, 100);

    setWishlistIds(updated);
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (currentUser && currentUser.emailVerified) {
      try {
        await setDoc(doc(db, 'wishlists', currentUser.uid), {
          userId: currentUser.uid,
          productIds: updated,
          updatedIso: new Date().toISOString(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `wishlists/${currentUser.uid}`);
      }
    }

    addToast(
      exists ? 'Removed from Wishlist' : 'Saved to Wishlist',
      exists
        ? 'Item removed from your saved pieces.'
        : currentUser
        ? 'Saved to your account wishlist.'
        : 'Saved on this device. Sign in anytime to sync across devices.',
      'info'
    );
  };

  const isInWishlist = (productId: string) => wishlistIds.includes(productId);

  // Order Creation
  const createOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdIso' | 'status'>
  ): Promise<Order> => {
    const id = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `JH-${Date.now().toString().slice(-6)}`;
    const createdIso = new Date().toISOString();

    const userId =
      currentUser && currentUser.emailVerified ? currentUser.uid : 'guest';

    const newOrder: Order = {
      id,
      orderNumber,
      userId,
      customerName: orderData.customerName.trim().slice(0, 150),
      customerEmail: orderData.customerEmail.trim().slice(0, 200),
      customerPhone: orderData.customerPhone.trim().slice(0, 40),
      customerWhatsapp: (orderData.customerWhatsapp || orderData.customerPhone).trim().slice(0, 40),
      shippingAddress: {
        addressLine1: orderData.shippingAddress.addressLine1.trim().slice(0, 200),
        city: orderData.shippingAddress.city.trim().slice(0, 100),
        postcode: orderData.shippingAddress.postcode.trim().slice(0, 30),
        region: orderData.shippingAddress.region.trim().slice(0, 100),
      },
      items: orderData.items.slice(0, 50),
      subtotal: orderData.subtotal,
      deliveryFee: orderData.deliveryFee,
      deliveryOptionName: (orderData.deliveryOptionName || 'UK Delivery').slice(0, 100),
      discountAmount: orderData.discountAmount || 0,
      discountCode: (orderData.discountCode || '').slice(0, 50),
      total: orderData.total,
      paymentMethod: orderData.paymentMethod,
      status: 'ORDER RECEIVED',
      notes: (orderData.notes || '').trim().slice(0, 1000),
      createdIso,
      updatedIso: createdIso,
    };

    try {
      await setDoc(doc(db, 'orders', id), newOrder);

      // If authenticated and product exists in Firestore, decrement stock (and variant stock) & increment soldCount
      if (currentUser && currentUser.emailVerified) {
        for (const item of newOrder.items) {
          const dbProd = dbProducts.find((p) => p.id === item.productId);
          if (dbProd) {
            const nextStock = Math.max(0, dbProd.stock - item.quantity);
            const nextSold = (dbProd.soldCount || 0) + item.quantity;
            const nextStatus =
              nextStock <= 0
                ? 'Out of Stock'
                : dbProd.status || 'Active';

            const updatedVariants = Array.isArray(dbProd.variants)
              ? dbProd.variants.map((v) => {
                  const matchesVariant =
                    (!v.length || v.length === item.variants.length) &&
                    (!v.density || v.density === item.variants.density) &&
                    (!v.laceType || v.laceType === item.variants.laceType) &&
                    (!v.colour || v.colour === item.variants.colour) &&
                    (!v.capSize || v.capSize === item.variants.capSize);
                  if (matchesVariant) {
                    return {
                      ...v,
                      stock: Math.max(0, (v.stock ?? 0) - item.quantity),
                    };
                  }
                  return v;
                })
              : undefined;

            await updateDoc(doc(db, 'products', dbProd.id), {
              stock: nextStock,
              status: nextStatus,
              soldCount: nextSold,
              ...(updatedVariants ? { variants: updatedVariants } : {}),
              updatedAt: createdIso,
            });
          }
        }
      }

      clearCart();
      return newOrder;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
    }
  };

  // Booking Creation with Double-Booking Prevention
  const createBooking = async (
    bookingData: Omit<Booking, 'id' | 'bookingRef' | 'createdIso' | 'status'>
  ): Promise<Booking> => {
    const slotId = `slot_${bookingData.date}_${bookingData.time.replace(/[^0-9a-zA-Z]/g, '')}`;
    const existingSlot = bookedSlots.find(
      (s) => s.id === slotId && (s.status === 'BOOKED' || s.status === 'BLOCKED')
    );
    if (existingSlot) {
      addToast(
        'Slot Unavailable',
        'This appointment time was just taken or blocked. Please select another time.',
        'error'
      );
      throw new Error('Slot already booked');
    }

    const id = `bkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const bookingRef = `JHB-${Date.now().toString().slice(-6)}`;
    const createdIso = new Date().toISOString();
    const userId =
      currentUser && currentUser.emailVerified ? currentUser.uid : 'guest';

    const newBooking: Booking = {
      id,
      bookingRef,
      userId,
      customerName: bookingData.customerName.trim().slice(0, 150),
      customerEmail: bookingData.customerEmail.trim().slice(0, 200),
      customerPhone: bookingData.customerPhone.trim().slice(0, 40),
      customerWhatsapp: (bookingData.customerWhatsapp || bookingData.customerPhone).trim().slice(0, 40),
      serviceId: bookingData.serviceId.slice(0, 128),
      serviceName: bookingData.serviceName.slice(0, 150),
      servicePrice: bookingData.servicePrice || 0,
      date: bookingData.date.slice(0, 20),
      time: bookingData.time.slice(0, 20),
      notes: (bookingData.notes || '').trim().slice(0, 1000),
      status: 'PENDING',
      createdIso,
    };

    try {
      await setDoc(doc(db, 'bookings', id), newBooking);
      await setDoc(doc(db, 'bookedSlots', slotId), {
        id: slotId,
        date: newBooking.date,
        time: newBooking.time,
        status: 'BOOKED',
        userId,
      });

      // Notify server notification architecture endpoint
      fetch('/api/notifications/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking),
      }).catch(() => {});

      addToast(
        'Your Juollarshair appointment has been requested.',
        `Reference ${bookingRef} for ${newBooking.date} at ${newBooking.time}.`,
        'success'
      );
      return newBooking;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `bookings/${id}`);
    }
  };

  // Customer Review Submission (Moderated)
  const submitReview = async (
    productId: string,
    productName: string,
    rating: number,
    comment: string,
    photoUrl?: string
  ) => {
    if (!currentUser || !currentUser.emailVerified) {
      addToast(
        'Verified Account Required',
        'Please sign in with Google or a verified email account to leave a review.',
        'error'
      );
      return;
    }

    const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const review: Review = {
      id,
      productId: productId.slice(0, 128),
      productName: productName.slice(0, 200),
      userId: currentUser.uid,
      authorName: (userPublic?.displayName || currentUser.displayName || 'Verified Client').slice(0, 120),
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: comment.trim().slice(0, 2000),
      ...(photoUrl ? { photoUrl: photoUrl.trim().slice(0, 1500) } : {}),
      status: 'PENDING',
      createdIso: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'reviews', id), review);
      addToast(
        'Review Submitted for Moderation',
        'Thank you. Your review will appear publicly once approved by the Juollarshair team.',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
    }
  };

  // Newsletter Signup
  const subscribeNewsletter = async (email: string) => {
    const cleanEmail = email.trim().slice(0, 200);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      addToast('Invalid Email', 'Please enter a valid email address.', 'error');
      return;
    }
    const id = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'newsletterSubscribers', id), {
        id,
        email: cleanEmail,
        consentGiven: true,
        createdIso: new Date().toISOString(),
      });
      addToast(
        'Subscribed to The Juollarshair Edit',
        'Your email has been saved for new season releases and lookbook edits.',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `newsletterSubscribers/${id}`);
    }
  };

  // Helper to verify admin action on server before mutating Firestore
  const verifyAdminMutationOnServer = async (productPayload: Partial<Product>, action: 'save' | 'delete' = 'save') => {
    if (!currentUser || !isAdmin) {
      throw new Error('Administrator authorization required.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/admin/validate-product', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ product: productPayload, action }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Server rejected product validation.');
    }
  };

  // Ensure demo catalogue is seeded if admin mutates before initial sync
  const ensureCatalogueSeeded = async () => {
    if (dbProducts.length === 0 && isAdmin) {
      for (const cat of DEMO_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), cat);
      }
      for (const prod of DEMO_PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), prod);
      }
    }
  };

  // Sanitize product object so no undefined keys are sent to Firestore and schema matches firestore.rules
  const buildCleanProduct = (product: Product): Product => {
    const nowIso = new Date().toISOString();
    const id = (product.id || `prod_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const name = (product.name || 'Untitled Piece').trim().slice(0, 200);
    const slug = (
      product.slug?.trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
      id
    )
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .slice(0, 160);
    const sku = (product.sku || `JH-${Date.now().toString().slice(-5)}`).trim().slice(0, 80);
    const category = (product.category || 'Wigs').trim().slice(0, 80);
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === category.toLowerCase() || c.id === product.categoryId
    );
    const categoryId = (product.categoryId || matchedCat?.id || 'cat_wigs').slice(0, 128);

    const stock = Math.max(0, Math.round(Number(product.stock) || 0));
    const lowStockThreshold = Math.max(0, Math.round(Number(product.lowStockThreshold ?? 3)));
    const price = Math.max(0, Number(product.price) || 0);
    const hasSalePrice =
      product.salePrice !== undefined &&
      product.salePrice !== null &&
      Number(product.salePrice) > 0;
    const salePrice = hasSalePrice ? Math.max(0, Number(product.salePrice)) : undefined;
    const discountPercent =
      product.discountPercent !== undefined && Number(product.discountPercent) > 0
        ? Math.min(100, Math.max(0, Number(product.discountPercent)))
        : salePrice && price > salePrice
        ? Math.round(((price - salePrice) / price) * 100)
        : undefined;

    const status: Product['status'] =
      product.status &&
      ['Draft', 'Active', 'Out of Stock', 'Hidden', 'Archived'].includes(product.status)
        ? product.status
        : product.isPublished === false
        ? 'Draft'
        : stock <= 0
        ? 'Out of Stock'
        : 'Active';

    const isPublished = status === 'Active' || status === 'Out of Stock';
    const featured = Boolean(product.featured ?? product.isFeatured);
    const newArrival = Boolean(product.newArrival ?? product.isNewArrival);
    const bestSeller = Boolean(product.bestSeller ?? product.isBestSeller);

    const cleanVariants = Array.isArray(product.variants)
      ? product.variants.slice(0, 60).map((v, idx) => {
          const vObj: Record<string, unknown> = {
            id: (v.id || `var_${idx}_${Date.now()}`).slice(0, 80),
            length: String(v.length || '20"').slice(0, 40),
            density: String(v.density || '180%').slice(0, 40),
            laceType: String(v.laceType || 'HD Lace').slice(0, 60),
            colour: String(v.colour || 'Natural Black').slice(0, 60),
            capSize: String(v.capSize || 'Medium').slice(0, 40),
            priceDelta: Number(v.priceDelta) || 0,
            stock: Math.max(0, Math.round(Number(v.stock ?? 0))),
          };
          if (v.label) vObj.label = String(v.label).slice(0, 120);
          if (v.texture) vObj.texture = String(v.texture).slice(0, 60);
          if (v.customOption) vObj.customOption = String(v.customOption).slice(0, 80);
          if (v.price !== undefined && v.price !== null && Number(v.price) >= 0) {
            vObj.price = Number(v.price);
          }
          if (v.salePrice !== undefined && v.salePrice !== null && Number(v.salePrice) > 0) {
            vObj.salePrice = Number(v.salePrice);
          }
          if (v.sku) vObj.sku = String(v.sku).slice(0, 80);
          if (v.image) vObj.image = normalizeImageUrl(String(v.image)).slice(0, 340000);
          return vObj as unknown as NonNullable<Product['variants']>[number];
        })
      : [];

    const clean: Product = {
      id,
      slug,
      name,
      sku,
      category,
      categoryId,
      shortDescription: (product.shortDescription || '').trim().slice(0, 600),
      description: (product.description || '').trim().slice(0, 15000),
      price,
      ...(salePrice !== undefined ? { salePrice } : {}),
      ...(discountPercent !== undefined ? { discountPercent } : {}),
      currency: (product.currency || 'GBP').slice(0, 10),
      stock: status === 'Out of Stock' ? 0 : stock,
      lowStockThreshold,
      status,
      images: (product.images || []).map((img) => normalizeImageUrl(img)).filter(Boolean).slice(0, 12),
      hairType: (product.hairType || '100% Virgin Human Hair').trim().slice(0, 120),
      texture: (product.texture || 'Body Wave').trim().slice(0, 80),
      lengths:
        Array.isArray(product.lengths) && product.lengths.length > 0
          ? product.lengths.slice(0, 20)
          : ['18"', '20"', '22"', '24"'],
      densities:
        Array.isArray(product.densities) && product.densities.length > 0
          ? product.densities.slice(0, 15)
          : ['150%', '180%', '200%'],
      laceTypes:
        Array.isArray(product.laceTypes) && product.laceTypes.length > 0
          ? product.laceTypes.slice(0, 15)
          : ['HD Lace', 'Transparent Lace'],
      colours:
        Array.isArray(product.colours) && product.colours.length > 0
          ? product.colours.slice(0, 20)
          : ['Natural Black'],
      capSizes:
        Array.isArray(product.capSizes) && product.capSizes.length > 0
          ? product.capSizes.slice(0, 10)
          : ['Small', 'Medium', 'Large'],
      variants: cleanVariants,
      occasions: Array.isArray(product.occasions) ? product.occasions.slice(0, 15) : ['Everyday', 'Glam'],
      featured,
      newArrival,
      bestSeller,
      isFeatured: featured,
      isNewArrival: newArrival,
      isBestSeller: bestSeller,
      isPublished,
      isDemo: Boolean(product.isDemo),
      rating: Number(product.rating ?? 5.0),
      reviewCount: Number(product.reviewCount ?? 0),
      soldCount: Number(product.soldCount ?? 0),
      createdAt: (product.createdAt || nowIso).slice(0, 60),
      updatedAt: nowIso,
    };

    return clean;
  };

  // Admin Mutations
  const saveProduct = async (product: Product) => {
    try {
      await ensureCatalogueSeeded();
      const clean = buildCleanProduct(product);
      await verifyAdminMutationOnServer(clean, 'save');
      await setDoc(doc(db, 'products', clean.id), clean);
      addToast('Product Saved', `${clean.name} (${clean.status}) saved to database.`, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not save product.';
      addToast('Save Failed', msg, 'error');
      handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
    }
  };

  const duplicateProduct = async (product: Product): Promise<Product | null> => {
    try {
      await ensureCatalogueSeeded();
      const suffix = Math.floor(100 + Math.random() * 900);
      const nowIso = new Date().toISOString();
      const copy: Product = buildCleanProduct({
        ...product,
        id: `prod_${Date.now()}_${suffix}`,
        name: `${product.name} (Copy)`.slice(0, 200),
        slug: `${product.slug}-copy-${suffix}`.slice(0, 160),
        sku: `${product.sku}-COPY-${suffix}`.slice(0, 80),
        status: 'Draft',
        isPublished: false,
        isDemo: false,
        soldCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      await verifyAdminMutationOnServer(copy, 'save');
      await setDoc(doc(db, 'products', copy.id), copy);
      addToast(
        'Product Duplicated',
        `Created draft copy "${copy.name}". You can now edit and publish it.`,
        'success'
      );
      return copy;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products/duplicate');
      return null;
    }
  };

  const archiveProduct = async (productId: string) => {
    const target = allProducts.find((p) => p.id === productId);
    if (!target) return;
    try {
      await ensureCatalogueSeeded();
      const archived = buildCleanProduct({
        ...target,
        status: 'Archived',
        isPublished: false,
      });
      await verifyAdminMutationOnServer(archived, 'save');
      await setDoc(doc(db, 'products', productId), archived);
      addToast(
        'Product Archived (Soft Deleted)',
        `${target.name} has been removed from the storefront while preserving historical order records.`,
        'info'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      await ensureCatalogueSeeded();
      await verifyAdminMutationOnServer({ id: productId }, 'delete');
      await deleteDoc(doc(db, 'products', productId));
      addToast('Product Permanently Deleted', 'Removed from Firestore catalogue.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
    }
  };

  const saveCategory = async (category: Category) => {
    try {
      await ensureCatalogueSeeded();
      const id = (category.id || `cat_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
      const clean: Category = {
        id,
        name: category.name.trim().slice(0, 100),
        slug: (category.slug || category.name)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 100),
        description: (category.description || '').trim().slice(0, 500),
        image: normalizeImageUrl(category.image || '').slice(0, 340000),
        sortOrder: Number(category.sortOrder) || 1,
        active: Boolean(category.active),
      };
      await setDoc(doc(db, 'categories', id), clean);
      addToast('Category Saved', `${clean.name} updated.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `categories/${category.id}`);
    }
  };

  const deleteCategory = async (categoryId: string) => {
    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      addToast('Category Deleted', 'Category removed.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const existingOrder = allOrders.find((o) => o.id === orderId);
    if (!existingOrder) return;
    try {
      const updated: Order = {
        ...existingOrder,
        status,
        updatedIso: new Date().toISOString(),
      };
      await setDoc(doc(db, 'orders', orderId), updated);
      addToast('Order Status Updated', `${existingOrder.orderNumber} is now ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const saveService = async (service: Service) => {
    try {
      const id = service.id || `srv_${Date.now()}`;
      const clean: Service = {
        id,
        name: service.name.trim().slice(0, 150),
        category: (service.category || 'Atelier Service').trim().slice(0, 100),
        description: service.description.trim().slice(0, 1500),
        price: Math.max(0, Number(service.price) || 0),
        durationMinutes: Math.max(5, Number(service.durationMinutes) || 60),
        availableSlots: (service.availableSlots || settings.defaultTimeSlots).slice(0, 30),
        active: Boolean(service.active),
        isDemo: Boolean(service.isDemo),
      };
      await setDoc(doc(db, 'services', id), clean);
      addToast('Service Saved', `${clean.name} updated.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `services/${service.id}`);
    }
  };

  const deleteService = async (serviceId: string) => {
    try {
      await deleteDoc(doc(db, 'services', serviceId));
      addToast('Service Removed', 'Service deleted.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `services/${serviceId}`);
    }
  };

  const updateBookingStatus = async (bookingId: string, status: Booking['status']) => {
    const existingBooking = allBookings.find((b) => b.id === bookingId);
    if (!existingBooking) return;
    try {
      const updated: Booking = { ...existingBooking, status };
      await setDoc(doc(db, 'bookings', bookingId), updated);

      if (status === 'CANCELLED') {
        const slotId = `slot_${existingBooking.date}_${existingBooking.time.replace(/[^0-9a-zA-Z]/g, '')}`;
        await setDoc(doc(db, 'bookedSlots', slotId), {
          id: slotId,
          date: existingBooking.date,
          time: existingBooking.time,
          status: 'RELEASED',
          userId: existingBooking.userId,
        });
      }
      addToast('Booking Updated', `Booking ${existingBooking.bookingRef} marked ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const blockTimeSlot = async (date: string, time: string) => {
    if (!currentUser) return;
    const slotId = `slot_${date}_${time.replace(/[^0-9a-zA-Z]/g, '')}`;
    try {
      await setDoc(doc(db, 'bookedSlots', slotId), {
        id: slotId,
        date: date.slice(0, 20),
        time: time.slice(0, 20),
        status: 'BLOCKED',
        userId: currentUser.uid,
      });
      addToast('Time Slot Blocked', `${date} at ${time} is now blocked.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `bookedSlots/${slotId}`);
    }
  };

  const unblockTimeSlot = async (slotId: string) => {
    try {
      await deleteDoc(doc(db, 'bookedSlots', slotId));
      addToast('Time Slot Released', 'Slot is now available for booking.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bookedSlots/${slotId}`);
    }
  };

  const moderateReview = async (reviewId: string, status: Review['status']) => {
    const existingReview = allReviews.find((r) => r.id === reviewId);
    if (!existingReview) return;
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        ...existingReview,
        status,
      });
      addToast('Review Moderated', `Review status set to ${status}.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  };

  const saveDiscountCode = async (discount: DiscountCode) => {
    try {
      const id = discount.id || `disc_${Date.now()}`;
      const clean: DiscountCode = {
        id,
        code: discount.code.trim().toUpperCase().slice(0, 50),
        type: discount.type,
        value: Math.max(0, Number(discount.value) || 0),
        minOrderValue: Math.max(0, Number(discount.minOrderValue) || 0),
        categorySlug: (discount.categorySlug || '').slice(0, 100),
        startDate: (discount.startDate || '').slice(0, 40),
        endDate: (discount.endDate || '').slice(0, 40),
        active: Boolean(discount.active),
      };
      await setDoc(doc(db, 'discountCodes', id), clean);
      addToast('Promotion Saved', `Discount code ${clean.code} saved.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `discountCodes/${discount.id}`);
    }
  };

  const deleteDiscountCode = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'discountCodes', id));
      addToast('Discount Code Deleted', 'Promotion removed.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `discountCodes/${id}`);
    }
  };

  const saveLookbookItem = async (item: LookbookItem) => {
    try {
      const id = item.id || `look_${Date.now()}`;
      const clean: LookbookItem = {
        id,
        title: item.title.trim().slice(0, 200),
        category: item.category.trim().slice(0, 80),
        description: item.description.trim().slice(0, 1500),
        image: normalizeImageUrl(item.image).slice(0, 1500),
        productIds: (item.productIds || []).slice(0, 20),
        active: Boolean(item.active),
      };
      await setDoc(doc(db, 'lookbookItems', id), clean);
      addToast('Lookbook Updated', `${clean.title} saved.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `lookbookItems/${item.id}`);
    }
  };

  const deleteLookbookItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'lookbookItems', id));
      addToast('Look Removed', 'Deleted from Lookbook.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `lookbookItems/${id}`);
    }
  };

  const saveGalleryItem = async (item: GalleryItem) => {
    try {
      const id = item.id || `gal_${Date.now()}`;
      const clean: GalleryItem = {
        id,
        caption: item.caption.trim().slice(0, 500),
        image: normalizeImageUrl(item.image).slice(0, 1500),
        socialLink: (item.socialLink || '').trim().slice(0, 1000),
        platform: (item.platform || 'Instagram').trim().slice(0, 40),
        active: Boolean(item.active),
      };
      await setDoc(doc(db, 'galleryItems', id), clean);
      addToast('Gallery Item Saved', 'Social gallery updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `galleryItems/${item.id}`);
    }
  };

  const deleteGalleryItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'galleryItems', id));
      addToast('Gallery Item Removed', 'Deleted from social gallery.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `galleryItems/${id}`);
    }
  };

  const saveSiteSettings = async (newSettings: SiteSettings) => {
    try {
      const clean: SiteSettings = {
        ...newSettings,
        id: 'global',
        businessName: newSettings.businessName.trim().slice(0, 120),
        tagline: newSettings.tagline.trim().slice(0, 200),
        whatsappNumber: newSettings.whatsappNumber.trim().slice(0, 60),
        businessEmail: newSettings.businessEmail.trim().slice(0, 200),
        businessPhone: newSettings.businessPhone.trim().slice(0, 60),
        heroImage: normalizeImageUrl(newSettings.heroImage) || DEFAULT_SITE_SETTINGS.heroImage,
        updatedIso: new Date().toISOString(),
      };
      await setDoc(doc(db, 'settings', 'global'), clean);
      setSettings(clean);
      addToast('Settings Saved', 'Website and business configuration updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/global');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        userPublic,
        userPrivate,
        isAdmin,
        authReady,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        updateUserProfileData,
        products,
        allProducts,
        categories,
        services,
        lookbook,
        gallery,
        discountCodes,
        settings,
        bookedSlots,
        approvedReviews,
        myOrders,
        myBookings,
        allOrders,
        allBookings,
        allReviews,
        allUsers,
        allSubscribers,
        seedDemoCatalogueToFirestore,
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartSubtotal,
        appliedDiscount,
        discountAmount,
        applyPromoCode,
        removePromoCode,
        wishlistIds,
        toggleWishlist,
        isInWishlist,
        createOrder,
        createBooking,
        submitReview,
        subscribeNewsletter,
        saveProduct,
        duplicateProduct,
        archiveProduct,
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
        whatsappModal,
        openWhatsAppModal,
        closeWhatsAppModal,
        toasts,
        addToast,
        removeToast,
        quickViewProduct,
        setQuickViewProduct,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};
