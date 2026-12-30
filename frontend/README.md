# Maryam Hosiery

Run commands from this directory. This is the Vercel project root for both pages and API functions. Use Node 24 and npm ci.

## Development

Copy .env.example to .env.local on a new machine. Generate JWT_SECRET with node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))". Keep this file private. Never put credentials in the tracked .env file.

- npm run dev starts Next.js on port 3000 using MONGODB_URI.
- npm run dev:shop runs Next.js with the local MongoDB replica on port 27028. It uses the existing backend/.mongo-dev data and seeds sample products only if the catalog is empty. Requires mongod.
- npm run dev:admin -- email@example.com promotes an existing local replica customer. Sign in again afterwards.
- npm run lint and npm run typecheck check the UI and TypeScript.
- npm test runs disposable MongoDB API and mail tests.
- npm run build followed by npm run test:next checks the production Next.js server with a disposable replica. Run from a full repository checkout.

## Production

Keep the Vercel root directory set to frontend and framework set to Next.js. Clear any legacy dist output override. No separate Express service or VITE_API_URL is needed. Pages use the same origin as /api/v1. The API uses Express middleware through a Next.js Pages API route. New uploads up to 2 MB are stored in MongoDB and served under /uploads.

Add the following server-side environment variables to Vercel Production and redeploy.

- MONGODB_URI must point to a writable hosted replica set with a database name and permission to create indexes. Local data is not replicated automatically. Use separate test and production databases.
- JWT_SECRET must be a private random value of at least 32 characters.
- CLIENT_URL=https://maryam-hoisery.vercel.app
- SHIPPING_FLAT_PKR=250
- FREE_SHIPPING_FROM_PKR=5000
- For email and checkout OTP set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM and ORDER_NOTIFY_EMAIL together. Omit all mail fields if mail is disabled.

Confirm /api/ready returns HTTP 200 and /api/v1/products returns JSON. Register the owner account. A database administrator can promote that exact verified account by setting its users document role to admin, then sign in again. Test a real order with the owner inbox and a customer address before launch.

Avoid public previews connected to production customer data. The API rate limiter is per function instance. Configure shared rate limiting before high-volume campaigns. Existing Express modules and React components remain JavaScript under allowJs during incremental typing.
