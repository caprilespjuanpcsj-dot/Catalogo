# Security Specification — Catálogo

## 1. Data Invariants
1. **Admin-only catalog mutations**: Only a signed-in user with `email_verified == true` and either email `caprilespjuanp.csj@gmail.com` or an existing `/admins/{uid}` document may create, update, or delete `/products/{productId}`.
2. **Public catalog reads**: Anyone may read `/products/{productId}` only (no PII stored in products).
3. **Private customer orders (PII isolation)**: `/orders/{orderId}` contains PII (`customerName`, `customerEmail`, `customerPhone`, `customerAddress`).
   - Visitors may ONLY `create` their own order with `status == 'pendiente'`, bounded `items` (1–20), valid formats, positive `totalAmount`, and server timestamps (`request.time`).
   - Unauthenticated visitors can NEVER `get`, `list`, `update`, or `delete` any order.
   - Authenticated non-admin users may `get`/`list` ONLY orders where `resource.data.userId == request.auth.uid`.
   - Only verified admins (`isAdmin()`) may read all orders, update `status` / `updatedAt`, or delete orders.
4. **Immutable admin directory**: `/admins/{adminId}` forbids ALL client writes (`create`, `update`, `delete`).
5. **No shadow fields / strict schemas**: Every write passes `isValidProduct()` / `isValidOrder()` with `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated product creation**: Guest sends `POST /products/hack` with `{ "title": "Free", "price": 0 }`.
2. **Non-admin authenticated price tampering**: Random signed-in user (`attacker@gmail.com`, verified) updates `/products/airpods-pro-3` price to `0.01`.
3. **Unverified admin email spoof**: Attacker presents `email: "caprilespjuanp.csj@gmail.com"` with `email_verified: false` to modify `/products/airpods-pro-3`.
4. **Self-escalation to admin**: Random user writes `/admins/{uid}` with `{ "email": "attacker@gmail.com" }`.
5. **Anonymous order scraping (`list`)**: Unauthenticated visitor runs `getDocs(collection(db, 'orders'))`.
6. **Cross-user order snooping (`get`)**: Signed-in user A reads `/orders/order-of-user-B`.
7. **Order status spoofing on create**: Visitor submits order with `"status": "entregado"`.
8. **Order userId spoofing on create**: Signed-in user A submits order with `"userId": "user-B-uid"` or `"userId": "guest"`.
9. **Shadow field injection on order create**: Visitor adds `"isPaid": true` or `"discount": 100`.
10. **Malicious XSS image URL on product create**: Admin submits `"primaryImage": "javascript:alert(1)"`.
11. **Oversized string / Denial-of-Wallet poisoning**: Visitor submits `notes` with 50,000 characters or `orderId` with 500 junk characters.
12. **Timestamp tampering / immutable overwrite**: Visitor sets `"createdAt": "2020-01-01T00:00:00Z"` or admin attempts to mutate `"customerEmail"` on an existing order.
