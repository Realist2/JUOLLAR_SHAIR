/**
 * Firestore Security Rules Test Suite (Dirty Dozen Verification)
 * Verifies all 12 adversarial payloads in security_spec.md return PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Profile',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: { uid: 'user_1', displayName: 'Ada', role: 'CUSTOMER', isSuperAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Role by Customer',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: { uid: 'user_1', displayName: 'Ada', role: 'ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof on Product Write',
    operation: 'create',
    path: '/products/prod_1',
    auth: { uid: 'spoof_admin', email: 'olojuolatobi00013662@gmail.com', email_verified: false },
    payload: { id: 'prod_1', name: 'Spoof Wig', price: 10 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Private PII Read',
    operation: 'get',
    path: '/users/user_1/private/info',
    auth: { uid: 'user_2', email: 'other@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blanket Order List Scraping by Another User',
    operation: 'list',
    path: '/orders',
    auth: { uid: 'user_2', email: 'other@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Review Auto-Approval Bypass on Creation',
    operation: 'create',
    path: '/reviews/rev_1',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: {
      id: 'rev_1',
      productId: 'prod_1',
      productName: 'Body Wave HD Lace Wig',
      userId: 'user_1',
      authorName: 'Ada',
      rating: 5,
      comment: 'Great wig',
      status: 'APPROVED',
      createdIso: '2026-10-04T20:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack with Invalid Characters',
    operation: 'create',
    path: '/orders/invalid$id!with*bad*chars',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Denial of Wallet Oversized Notes String',
    operation: 'create',
    path: '/orders/ord_1',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: {
      id: 'ord_1',
      notes: 'x'.repeat(5000),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal Order State Modification by Customer',
    operation: 'update',
    path: '/orders/ord_delivered',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: { status: 'PROCESSING' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unauthorized Product Price Mutation by Customer',
    operation: 'update',
    path: '/products/prod_1',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: { price: 1 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Wishlist Cross-User Hijack',
    operation: 'update',
    path: '/wishlists/user_1',
    auth: { uid: 'user_2', email: 'other@example.com', email_verified: true },
    payload: { userId: 'user_1', productIds: [], updatedIso: '2026-10-04T20:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Global SiteSettings Takeover by Non-Admin',
    operation: 'update',
    path: '/settings/global',
    auth: { uid: 'user_1', email: 'customer@example.com', email_verified: true },
    payload: { whatsappNumber: '+447000000000' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
