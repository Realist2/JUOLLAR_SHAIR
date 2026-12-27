export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface UserPublic {
  uid: string;
  displayName: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  postcode: string;
  region: string;
  isDefault?: boolean;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  savedAddresses?: SavedAddress[];
  updatedAt?: string;
}

export type ProductStatus = 'Draft' | 'Active' | 'Out of Stock' | 'Hidden' | 'Archived';

export interface ProductVariantOption {
  id: string;
  label?: string;
  length: string;
  density: string;
  laceType: string;
  colour: string;
  capSize: string;
  texture?: string;
  customOption?: string;
  price?: number;
  salePrice?: number;
  priceDelta: number;
  stock: number;
  sku?: string;
  image?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  sku: string;
  category: string;
  categoryId?: string;
  shortDescription?: string;
  description: string;
  price: number;
  salePrice?: number;
  discountPercent?: number;
  currency?: string;
  stock: number;
  lowStockThreshold?: number;
  status?: ProductStatus;
  images: string[];
  hairType: string;
  texture: string;
  lengths: string[];
  densities: string[];
  laceTypes: string[];
  colours: string[];
  capSizes: string[];
  variants?: ProductVariantOption[];
  occasions?: string[];
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  isDemo?: boolean;
  rating?: number;
  reviewCount?: number;
  soldCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  sortOrder?: number;
  active: boolean;
}

export interface SelectedVariants {
  length: string;
  density: string;
  laceType: string;
  colour: string;
  capSize: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  variants: SelectedVariants;
}

export type OrderStatus =
  | 'ORDER RECEIVED'
  | 'PROCESSING'
  | 'READY'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethodType = 'CASH' | 'WHATSAPP';

export type FuturePaymentProvider = 'STRIPE' | 'PAYPAL' | 'APPLE_PAY' | 'GOOGLE_PAY';

export interface OrderShippingAddress {
  addressLine1: string;
  city: string;
  postcode: string;
  region: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerWhatsapp?: string;
  shippingAddress: OrderShippingAddress;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  deliveryOptionName?: string;
  discountAmount?: number;
  discountCode?: string;
  total: number;
  paymentMethod: PaymentMethodType;
  status: OrderStatus;
  notes?: string;
  createdIso: string;
  updatedIso?: string;
}

export interface Service {
  id: string;
  name: string;
  category?: string;
  description: string;
  price: number;
  durationMinutes: number;
  availableSlots?: string[];
  active: boolean;
  isDemo?: boolean;
}

export type BookingStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';

export interface Booking {
  id: string;
  bookingRef: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerWhatsapp?: string;
  serviceId: string;
  serviceName: string;
  servicePrice?: number;
  date: string;
  time: string;
  notes?: string;
  status: BookingStatus;
  createdIso: string;
}

export interface BookedSlot {
  id: string;
  date: string;
  time: string;
  status: 'BOOKED' | 'BLOCKED' | 'RELEASED';
  userId: string;
}

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Review {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl?: string;
  status: ReviewStatus;
  createdIso: string;
}

export interface Wishlist {
  userId: string;
  productIds: string[];
  updatedIso: string;
}

export interface DiscountCode {
  id: string;
  code: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minOrderValue: number;
  categorySlug?: string;
  startDate?: string;
  endDate?: string;
  active: boolean;
}

export interface LookbookItem {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  productIds: string[];
  active: boolean;
}

export interface GalleryItem {
  id: string;
  caption: string;
  image: string;
  socialLink?: string;
  platform?: string;
  active: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  consentGiven: boolean;
  createdIso: string;
}

export interface WhyValueItem {
  title: string;
  description: string;
}

export interface SiteSettings {
  id: string;
  businessName: string;
  tagline: string;
  heroHeadline: string;
  heroDescription: string;
  heroImage: string;
  announcementBanner: string;
  announcementEnabled: boolean;
  whatsappNumber: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  businessHours: string;
  instagramUsername: string;
  tiktokUsername: string;
  facebookUsername: string;
  youtubeUsername: string;
  twitterUsername?: string;
  standardDeliveryName: string;
  standardDeliveryPrice: number;
  standardDeliveryEstimate: string;
  expressDeliveryName: string;
  expressDeliveryPrice: number;
  expressDeliveryEstimate: string;
  freeDeliveryThreshold: number;
  blockedDates: string[];
  defaultTimeSlots: string[];
  whyValues: WhyValueItem[];
  updatedIso?: string;
}
