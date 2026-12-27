# JUOLLARSHAIR — Firestore Security Specification (Phase 0 TDD & Red Team Audit)

## 1. Data Invariants
1. **Default Deny**: All unlisted paths are strictly denied (`allow read, write: if false;`).
2. **PII Split Isolation**: Customer PII (`email`, `phone`, `whatsapp`, `savedAddresses`) is isolated inside `/users/{userId}/private/{docId}` and is accessible ONLY to the document owner (`request.auth.uid == userId`) or verified Admin.
3. **Zero Privilege Escalation**: Users cannot self-assign `role: 'ADMIN'` on `/users/{userId}` creation or update unless `isAdmin()` is true. Admin status is verified via bootstrapped verified email (`olojuolatobi00013662@gmail.com` with `email_verified == true`) or `/admins/{uid}` existence.
4. **Catalogue Integrity**: Only verified Admins can create, update, or delete `/products`, `/categories`, `/services`, `/discountCodes`, `/lookbookItems`, `/galleryItems`, and `/settings`.
5. **Order & Booking Ownership**: Orders (`/orders/{orderId}`) and Bookings (`/bookings/{bookingId}`) require `incoming().userId == request.auth.uid` on authenticated creation, or allow guest creation when `userId == 'guest'` and strict schema validation passes. However, `get` and `list` operations on `/orders` and `/bookings` are strictly restricted to `resource.data.userId == request.auth.uid || isAdmin()` so no customer or guest can read or scrape another customer's PII.
6. **Double-Booking Prevention without PII Leak**: Publicly readable `/bookedSlots/{slotId}` stores only `id`, `date`, `time`, `status`, and `userId` (no customer name, email, or phone) so the booking calendar can check slot availability safely.
7. **Review Moderation**: Customers can create reviews only with `status == 'PENDING'` and `userId == request.auth.uid`. Public `list`/`get` on `/reviews` is strictly restricted to `resource.data.status == 'APPROVED' || resource.data.userId == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Payloads (Adversarial Test Vectors)
1. **Shadow Field Injection on User Profile**: `{ uid: "u1", displayName: "Ada", role: "CUSTOMER", isSuperAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` violation).
2. **Self-Assigned Admin Role**: `{ uid: "u1", displayName: "Ada", role: "ADMIN" }` by non-admin -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Auth token with `email: "olojuolatobi00013662@gmail.com"` and `email_verified: false` writing to `/products/p1` -> `PERMISSION_DENIED`.
4. **Cross-User Private PII Read**: Authenticated user `u2` attempting `get(/users/u1/private/info)` -> `PERMISSION_DENIED`.
5. **Blanket Order List Scraping**: Authenticated user `u2` executing unconstrained `list(/orders)` without `where('userId', '==', 'u2')` -> `PERMISSION_DENIED`.
6. **Review Auto-Approval Bypass**: Customer `u1` creating `/reviews/r1` with `status: "APPROVED"` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Document ID with 200 characters or invalid characters (`../admin`) -> `PERMISSION_DENIED` (`isValidId` guard).
8. **Denial of Wallet Oversized String**: Customer submitting an order with a 10,000-character `notes` string -> `PERMISSION_DENIED` (`size() <= 1000` guard).
9. **Terminal Order State Modification**: Customer attempting to update an order after `status == 'DELIVERED'` or `status == 'CANCELLED'` -> `PERMISSION_DENIED`.
10. **Unauthorized Product Price Mutation**: Customer attempting `update(/products/p1, { price: 1 })` -> `PERMISSION_DENIED`.
11. **Wishlist Cross-User Hijack**: User `u2` attempting to update `/wishlists/u1` -> `PERMISSION_DENIED`.
12. **Settings Takeover**: Non-admin attempting to modify `whatsappNumber` in `/settings/global` -> `PERMISSION_DENIED`.

## 3. Red Team Conflict & Delta Audit Report
- **Identity Spoofing**: Checked across all 14 paths. `userId` and `uid` fields are matched against `request.auth.uid` and locked as immutable on update (`incoming().userId == existing().userId`).
- **State Shortcutting**: Reviews must start as `'PENDING'`. Orders must start as `'ORDER RECEIVED'`. Bookings must start as `'PENDING'`. Terminal states (`'DELIVERED'`, `'CANCELLED'`) block non-admin updates.
- **Resource & Value Poisoning**: Every `allow update` begins with `isValid[Entity](incoming())` and restricts mutated keys via `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
