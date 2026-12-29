# Running the current backend

## Storefront and local admin

1. From `backend`, run `npm run dev:shop`. This uses the separate development replica on port 27028 and imports the sample catalog only if the products collection is empty. Use `npm run dev:replica` instead for an empty first catalog.
2. From `frontend`, run `npm run dev -- --host 127.0.0.1 --port 5174`. Vite proxies /api and /uploads to port 5001. Use the same browser origin throughout checkout.
3. Register your own account at /register. In another terminal in `backend`, run `npm run dev:admin -- owner@example.com`, substituting your own registered email. This command only targets the local development replica. It revokes that user's existing sessions. Sign in again at /login and open /admin. Never promote an account you do not control.
4. Customers can choose options, add items to their cart and proceed to checkout. Sign-in is required before a shipping quote and order submission. Cart and wishlist selections persist in the browser. Checkout verifies prices and stock in MongoDB. The /account page shows order history and in-app notifications.
5. In Orders, process a pending order, enter the carrier and tracking number, mark the shipment delivered and confirm cash only after receipt. Daily receipts include shipping and use Pakistan time. Customers receive private in-app messages from the Customers tab. No external email or SMS is sent.

For deployment, configure a reverse proxy for /api and /uploads or set VITE_API_URL to the HTTPS API base ending in /api/v1 before building. The local development scripts and sample catalog are for local use only.

## Environment and verification

Use Node 24 and MongoDB Server. From `backend`, run `npm ci` on a fresh checkout. Copy `.env.example` to `.env` only if it is missing. Set a unique random JWT_SECRET for each environment, for example with a password manager. Keep it private. Restart running servers after secret rotation.

- `npm test` starts a disposable local MongoDB replica set, runs the HTTP suite in production mode and removes the sandbox. Allow free disk space on the project drive. Set MONGOD_BIN if mongod is outside PATH and the usual Windows installation folder.
- `npm run dev:replica` starts a separate single-node replica set on loopback port 27028 and the API on the configured PORT. The database starts empty and persists under `backend/.mongo-dev`. It does not migrate the original database. Use only on a trusted development computer. Stop with Ctrl+C.
- `npm run dev` and `npm start` use MONGODB_URI. Standalone MongoDB cannot process checkout, cancellation or password changes. Use a writable replica set or supported sharded cluster.
- For production configure NODE_ENV=production, an exact HTTPS CLIENT_URL origin, MONGODB_URI, JWT_SECRET, SHIPPING_FLAT_PKR and FREE_SHIPPING_FROM_PKR. Confirm the example rates with the store owner. Use private authenticated database access, persistent upload storage and HTTPS.
- Check `GET /api/ready` before routing traffic. It checks database transaction capability. `GET /api/health` reports connectivity alone.

## Historical overlay instructions

The remaining notes describe the original installation bundle. Skip the installer on this checkout because it can overwrite newer source files.
**For the existing Express 5 / Mongoose 9 / Node 24 project at D:\Maryam-Hoisery-main\backend.**

This is an **overlay**, not a second backend. It uses your existing authenticated User model, JWT/session middleware, register/login/refresh/logout controller and routes, app, database configuration, .env and package.json. No real credentials, node_modules, database dump or uploads are included. The actual project and separate admin frontend were not available here; compare the file preview and back up your source and database before applying.

## Fast install (PowerShell)
1. Extract the ZIP somewhere outside your project, e.g. D:\MaryamBackendBundle. Navigate into the extracted folder that contains Install-Backend.ps1.
2. Commit or back up your current working source, and back up the MongoDB database (Compass export is not a complete database backup; use mongodump if available). Use a disposable database for all test orders. Stop nodemon and close duplicate backend terminals. Do not run more than one server.
3. Preview exactly which files change:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\Install-Backend.ps1 -BackendPath "D:\Maryam-Hoisery-main\backend"
   ```
4. If the preview looks right, install:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\Install-Backend.ps1 -BackendPath "D:\Maryam-Hoisery-main\backend" -Apply
   ```
   Script backs up each previously existing replaced file in a sibling timestamped folder. It doesn't touch .env, the frontend, package.json, or existing authentication/session files. It does replace src/routes/index.js, error.middleware.js, product/cart model compatibility exports and the listed modular source files. No additional npm dependencies are required with your installed stack (Zod 4, Node 24, Express 5, Mongoose 9).
5. Edit your existing .env **only** to optionally add these rates (defaults below in development only; obtain client approval):
   ```env
   SHIPPING_FLAT_PKR=250
   FREE_SHIPPING_FROM_PKR=5000
   ```
   Shipping is a flat COD rate; no courier API is called. Free shipping threshold applies to subtotal AFTER coupon discount. PKR is used throughout. The examples are not actual negotiated rates.
6. Start one terminal:
   ```powershell
   cd D:\Maryam-Hoisery-main\backend
   npm run dev
   ```
7. Open http://localhost:5001/api/health and http://localhost:5001/api/v1/products. The old /api/products path also works if your original app.js still mounts the router at both /api/v1 and /api, as shown in our conversation.
8. In Postman import Maryam-Hosiery.postman_collection.json; set adminEmail/adminPassword locally, without sharing credentials. Run folders 00–12 one by one on the disposable DB. Do NOT run manual-only folder 13 in bulk. Folder 08 onward requires the transaction-capable database described below. Access tokens expire after 15 minutes; if a token expires, login again, keep the new token and keep tests moving. Refresh request takes refresh token in JSON body, not Authorization. Postman scripts keep the token variables automatically. The file upload request needs a manually selected image.

## Do not delete authentication or duplicate model registrations
This bundle preserves auth exactly as implemented in the conversation:
- Existing user model must export User as default with wishlist, role, phone, isActive, lastLogin.
- Existing Session model must export Session as default.
- Existing auth middleware must export protect and adminOnly and enforce user + session validation.
- Existing auth routes must include register, login, me, refresh, logout and logout-all; tests assume logout-all was implemented as discussed.
- Original models/product.model.js and models/cart.model.js re-export the new modular models. Do not add another mongoose.model("Product",...) or mongoose.model("Cart",...) elsewhere.
- The old route files are no longer mounted by src/routes/index.js. Keep them during the first test. Once the new API is verified, search all source imports before removing obsolete files. The overlay doesn't generate unused controllers/repositories; short route modules combine controller logic and data access, while complex product/cart/order logic has a service. Existing empty placeholders are not used. You may remove them only after verifying no imports reference them; there is no mass-delete script.
- If you previously use a separate Admin model/service, **do not delete it or promote arbitrary users**. This overlay requires the existing User-backed session middleware with role "admin". Verify the administrator can log in through /auth/login and gets role admin. If it uses a separate collection, adapt the admin auth bridge based on actual code before launch. Use a dedicated administrator account, not the customer test account. Public registration must always produce customers. In a local disposable database only, an authorized operator may register a separate test account and set that particular record's role to "admin" in Compass; never expose a role-upgrade endpoint.

## Checkout database requirement: replica set
Your current URI (mongodb://127.0.0.1:27017/Maryam-ecommerce) points to a local server that may be standalone. Products, cart, wishlist, auth, categories, brands, coupons, reviews read/admin GET routes work without transactions; checkout, cancellation, order status, COD confirmation and password change require a replica set or sharded cluster. The server returns 503 when the topology is standalone, rather than risking a partially created order.
For safe testing, start a **separate** local single-member replica set, leaving your existing data untouched. Single member is for **development only**, not a resilient production deployment.
- Install MongoDB Community Server and mongosh if absent. Locate mongod.exe on your Windows PC.
- In a separate PowerShell terminal:
  ```powershell
  $mongod = Get-ChildItem "C:\Program Files\MongoDB\Server" -Recurse -Filter mongod.exe | Select-Object -First 1
  if (!$mongod) { throw "Find your existing mongod.exe first" }
  New-Item -ItemType Directory -Path "D:\Maryam-replica-test-data" -Force | Out-Null
  & $mongod.FullName --dbpath "D:\Maryam-replica-test-data" --port 27018 --bind_ip 127.0.0.1 --replSet rs0
  ```
  Keep mongod running. In another terminal:
  ```powershell
  mongosh "mongodb://127.0.0.1:27018/admin" --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"127.0.0.1:27018"}]})'
  mongosh "mongodb://127.0.0.1:27018/admin" --eval 'rs.status().members.map(m=>m.stateStr)'
  ```
  Wait for PRIMARY, then temporarily set your backend .env connection string:
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27018/Maryam-ecommerce-test?replicaSet=rs0
  ```
  Restart backend. Register a dedicated test administrator in the new DB as described above. Your original 27017 DB is unaffected. Save the original URI privately and restore it when appropriate; checkout cannot operate on a standalone instance. For production, use a backed-up authenticated replica set such as a suitably configured Atlas cluster; migrate real data with a tested backup/restore process first. MongoDB official docs: https://www.mongodb.com/docs/manual/core/transactions-production-consideration/

## Automated end-to-end testing (outside your project)
The external script Test-Backend.mjs uses Node's native fetch/assert. It makes real writes: customer accounts, a product, coupon, cart, cancelled and delivered orders, payment records, review and more. **Never point it at production.** It needs a running backend connected to the disposable replica-set database. It requires a pre-existing admin and intentionally leaves test records for inspection.
```powershell
$env:RUN_DISPOSABLE_TESTS="YES"
$env:BASE_URL="http://localhost:5001/api/v1"
$env:TEST_ADMIN_EMAIL="YOUR_TEST_ADMIN_EMAIL"
$env:TEST_ADMIN_PASSWORD="YOUR_TEST_ADMIN_PASSWORD"
node .\Test-Backend.mjs
Remove-Item Env:TEST_ADMIN_PASSWORD
Remove-Item Env:RUN_DISPOSABLE_TESTS
```
Use credentials local to your computer. This is a smoke/integration flow, not a complete penetration test. Do not paste tokens or passwords into chat.

## API index (base http://localhost:5001/api/v1)
All protected routes require your current access token. Admin routes require the User-backed admin role. Existing registration/login/me/refresh/logout/logout-all stay unchanged.

| Module | Actual endpoints | Access |
|---|---|---|
| Auth | POST /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/logout-all; GET /auth/me | existing |
| Users | GET/PATCH /users/profile; PATCH /users/password | customer/admin own profile |
| Categories | GET /categories, /categories/:id; POST /categories; PATCH/DELETE /categories/:id | public reads/admin writes |
| Brands | GET /brands, /brands/:id; POST /brands; PATCH/DELETE /brands/:id | public reads/admin writes |
| Products | GET /products, /products/categories, /products/:id; POST /products; PUT/DELETE /products/:id; POST /products/:id/image | public reads/admin writes |
| Cart | GET /cart; POST /cart/items; PUT/DELETE /cart/items/:itemId | own |
| Wishlist | GET /wishlist; POST /wishlist OR /wishlist/:productId; DELETE /wishlist/:productId | own |
| Coupons | POST /coupons/validate; GET/POST /coupons; PATCH/DELETE /coupons/:id | validate authenticated, manage admin |
| Orders | POST /orders/checkout; GET /orders/my-orders, /orders/:id; PATCH /orders/:id/cancel, /orders/:id/status | own or admin; status admin |
| Payments | POST /payments/initiate (COD record only); GET /payments/order/:orderId, /payments/:id; PATCH /payments/:id/confirm-cod | own/admin; confirm admin |
| Shipping | POST /shipping/calculate; GET /shipping/track/:orderId; PATCH /shipping/:shipmentId/status | own/admin; status admin |
| Reviews | GET /reviews/product/:productId; POST /reviews; PATCH/DELETE /reviews/:id; PATCH /reviews/:id/moderate | public read, paid delivered purchaser create, owner edit, owner/admin remove, admin moderate |
| Admin | GET /admin/dashboard, /admin/analytics/sales, /admin/analytics/revenue, /admin/inventory, /admin/users, /admin/orders, /admin/reviews, /admin/categories, /admin/brands; PATCH /admin/users/:id/status | admin |
| Health | GET http://localhost:5001/api/health | existing public |

## Important API contracts and decisions
- Existing products use numeric PKR price, string category, sizes/colors, global stock and image URLs. New products can have optional variants, e.g. variants:[{sku:"SH-M-B",size:"M",color:"Black",stock:10}]. Variant totals/size/color lists are derived. Do not convert existing inventory or remove SKU/size/color identities in place; create a new product when needed. Orders reserve stock at checkout, not add-to-cart; cancellation restores stock in the same DB transaction. Existing products without isActive are considered active. Deletes archive products rather than hard delete, preserving order history. Categories/brands have their own collections, but product category/brand strings are preserved; there is no automatic rename propagation or enforced FK. Admin views can see archived catalog records.
- Product filters: search, category, brand, gender, minPrice, maxPrice, sort=newest|price_asc|price_desc|name, page, limit. Men/women includes unisex. Public list keeps page,total,data. Cart and wishlist shapes match legacy endpoints. Profile responses use success/data.
- Checkout takes the customer's cart, address, paymentMethod:"cod", optional couponCode; requires a unique Idempotency-Key header. Reuse the same key only for the same intended checkout. Server computes prices, discounts, shipping and totals. It creates order, payment, shipping, consumes coupon and clears cart atomically; duplicate requests using the same key return the original order. It does not process card payments, bank transfers, refunds, tax or courier labels. Coupon usage is global, not per-user. Flat delivery fee is illustrative.
- Order state: pending -> processing -> shipped (requires carrier/trackingNumber) -> delivered. Cancel allowed pending/processing if unpaid; after shipping, returns/refunds require a future authorized policy. COD payment confirmation is manual admin acknowledgement of actual receipt, after delivered. Never use a synthetic client "payment succeeded" flag. Revenue is sum of confirmed COD payments; admin charts last 30 days grouped by Pakistan dates.
- Reviews require delivered and paid purchase; one per customer/product. Admin may hide a review. User password changes revoke sessions; account disabling revokes sessions and blocks protected access. Verify your current login/session logic against concurrent password changes, disable/re-enable and refresh races before production.
- Upload uses memory limit, extension-independent signature checks and UUID filenames; it is not full image decoding, malware scanning, or an object storage system. Persistent uploads need a backup and production upload scanning/re-encoding.
- No online gateway or courier was specified, so there is **no fake webhook, card collection or fake refund endpoint**. Integrate the chosen provider with signed webhooks, idempotency, reconciliation and refund policy before accepting online payments.
- The actual admin UI, React auth context, Axios requests, token storage, and session renewal have not been inspected. The backend retains both old and new route mount paths if app.js is unchanged, but UI wiring and any different expected response shapes may need updates.

## Production release gate (do NOT skip)
- Verify the complete Postman and integration flows on a replica-set staging DB. Test simultaneous checkouts/stock updates, same-key retries, cart ownership, other-user payment/order/shipment IDs, disabled users, unauthorized admin calls, token rotation/reuse, logout-all and password changes. Check indexes have been created, including unique indexes, before enabling traffic. Resolve duplicate legacy data first.
- Replace exposed development credentials; revoke old sessions. Store long random secrets in deployment secret storage, never Git. Enforce HTTPS, secure refresh cookies (HttpOnly, Secure, SameSite as deployment requires), CSRF protection for cookie routes and a strict origin allowlist. Current auth returns tokens in JSON for local testing; do not simply store long-lived refresh tokens in browser localStorage. Add reuse detection and session invalidation policy, email verification, forgot/reset password and admin MFA. Avoid anonymous session cleanup races. No claim of production security audit is made.
- NODE_ENV=production; set CLIENT_URL to actual HTTPS frontend origin; configure app trust proxy only for the known reverse proxy, per its actual topology. Rate-limit with shared storage for multiple instances; add auth-specific protections. Run npm audit and review dependency advisories locally. Add centralized monitoring, PII-safe logs and uptime alerting.
- Use authenticated private MongoDB replica set with encrypted connections, least-privilege credentials, backups and verified restore. Do not expose port 27017 to the public. Staging and production DBs separate. Use persistent, scanned image storage. Test migration from old documents and old product/cart collections.
- Deploy Node service with systemd/container supervisor, reverse proxy (e.g. Nginx forwarding /api and /uploads), firewall, HTTPS certificate, graceful restart, and a single managed process per port. React frontend should use the correct API base and automatic refresh. CI/CD should run tests before release. Health check /api/health. Verify client-approved pricing, shipping geography, checkout/returns and payment policy. Obtain credentials from chosen payment and shipping providers if integrations are required.

## Rollback
Stop nodemon. Run Restore-Backend.ps1 with -BackendPath and -BackupPath from the installer output. Without -Apply it previews; with -Apply it restores replaced source files and removes newly introduced ones. It does not roll back DB records. Restore DB from your own verified backup if necessary. Review any post-install source changes before rollback because rollback replaces those files.
