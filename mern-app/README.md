# MERN App — Auth · Push Notifications · Razorpay

Full-stack MERN application with JWT authentication, web push notifications, and Razorpay payment integration.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Zustand, React Hook Form, Axios |
| Backend | Node.js 20, Express 5, MongoDB, Mongoose |
| Auth | JWT (access + refresh tokens), bcrypt |
| Payments | Razorpay Node SDK + Checkout.js |
| Push | web-push (VAPID) |
| Security | helmet, cors, express-rate-limit, mongo-sanitize, hpp |

---

## Project Structure

```
mern-app/
├── backend/
│   └── src/
│       ├── config/        # DB, Razorpay, VAPID init
│       ├── controllers/   # auth, payment, notification
│       ├── middleware/    # auth, error, rate-limit
│       ├── models/        # User, Payment
│       ├── routes/        # auth, payment, notification
│       ├── services/      # token, push, payment
│       └── utils/         # AppError, logger, validators
└── frontend/
    └── src/
        ├── api/           # Axios instance + interceptors
        ├── components/    # Navbar, PaymentModal, NotificationBell, ProtectedRoute
        ├── hooks/         # useAuth, usePush, usePayment
        ├── pages/         # Login, Signup, Home, Payments
        └── store/         # Zustand auth store
```

---

## Prerequisites

- Node.js >= 18
- MongoDB (local or MongoDB Atlas)
- Razorpay account (free test account at razorpay.com)

---

## Setup — Backend

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Create environment file

```bash
cp .env.example .env
```

Edit `.env` and fill in all values:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/mern_app

# Generate strong secrets (min 32 chars):
JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here

# Razorpay — get from razorpay.com > Settings > API Keys
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# Generate VAPID keys (run this once):
# npx web-push generate-vapid-keys
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_MAILTO=mailto:admin@yourapp.com
```

### 3. Generate VAPID keys

```bash
npx web-push generate-vapid-keys
```

Copy the output into your `.env`.

### 4. Start the backend

```bash
npm run dev       # development (nodemon)
npm start         # production
```

Backend runs at: `http://localhost:5000`

---

## Setup — Frontend

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Start the frontend

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

The Vite dev server proxies all `/api/*` requests to `http://localhost:5000`.

---

## Razorpay Test Cards

Use these in the Razorpay checkout modal (Test Mode):

| Card Number | Expiry | CVV | Result |
|---|---|---|---|
| 4111 1111 1111 1111 | Any future date | Any 3 digits | ✅ Success |
| 5267 3181 8797 5449 | Any future date | Any 3 digits | ✅ Success |
| 4000 0000 0000 0002 | Any future date | Any 3 digits | ❌ Declined |

UPI Test ID: `success@razorpay` (success) / `failure@razorpay` (failure)

---

## Razorpay Webhook Setup (local development)

Install ngrok to expose your local server:

```bash
npx ngrok http 5000
```

Then in your Razorpay Dashboard:
1. Go to Settings > Webhooks
2. Add webhook URL: `https://your-ngrok-url.ngrok.io/api/payments/webhook`
3. Select events: `payment.captured`, `payment.failed`, `order.paid`
4. Set your webhook secret (must match `RAZORPAY_WEBHOOK_SECRET` in `.env`)

---

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | None | Register new user |
| POST | `/api/auth/login` | None | Login, get tokens |
| POST | `/api/auth/refresh` | Cookie | Rotate access token |
| POST | `/api/auth/logout` | Bearer | Logout current device |
| POST | `/api/auth/logout-all` | Bearer | Logout all devices |
| GET | `/api/auth/me` | Bearer | Get current user |

### Payments
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/payments/create-order` | Bearer | Create Razorpay order |
| POST | `/api/payments/verify` | Bearer | Verify payment signature |
| POST | `/api/payments/webhook` | Razorpay Sig | Receive payment events |
| GET | `/api/payments/history` | Bearer | List user's payments |

### Notifications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/notifications/vapid-key` | None | Get VAPID public key |
| POST | `/api/notifications/subscribe` | Bearer | Save push subscription |
| DELETE | `/api/notifications/unsubscribe` | Bearer | Remove subscription |
| POST | `/api/notifications/send` | Admin | Send push notification |

---

## Error Codes

| Code | Meaning |
|---|---|
| `VALIDATION_ERROR` | Request body failed schema validation |
| `DUPLICATE_EMAIL` | Email already registered |
| `INVALID_CREDENTIALS` | Wrong email or password |
| `ACCOUNT_LOCKED` | Too many failed login attempts |
| `TOKEN_EXPIRED` | Access token has expired |
| `TOKEN_INVALID` | JWT signature is invalid |
| `REFRESH_TOKEN_INVALID` | Refresh token invalid or expired |
| `TOKEN_REUSE` | Refresh token reuse detected |
| `INVALID_AMOUNT` | Payment amount < 100 paise |
| `RAZORPAY_ORDER_FAILED` | Razorpay API unavailable |
| `SIGNATURE_MISMATCH` | Razorpay payment signature invalid |
| `PAYMENT_NOT_FOUND` | No matching payment record |
| `FORBIDDEN` | Insufficient role permissions |
| `RATE_LIMIT_AUTH` | Too many auth attempts |
| `RATE_LIMIT_PAYMENT` | Too many payment requests |

---

## Security Features

- Passwords hashed with bcrypt (12 rounds)
- Access tokens (15 min) + refresh tokens (7 days) in httpOnly cookies
- Refresh token rotation with reuse detection
- Account lockout after 5 failed login attempts
- Rate limiting on all routes (5 req/15min on auth)
- Mongo injection prevention (express-mongo-sanitize)
- HTTP security headers (helmet)
- CORS restricted to frontend origin
- Razorpay webhook signature verification (HMAC-SHA256)
- Push notification VAPID authentication

---

## Production Deployment

### Environment
- Set `NODE_ENV=production`
- Use strong, unique secrets for JWT and CSRF
- Use MongoDB Atlas for hosted database
- Deploy backend to Railway, Render, or AWS
- Deploy frontend to Vercel or Netlify

### Build frontend
```bash
cd frontend
npm run build   # outputs to dist/
```

### Start backend
```bash
cd backend
npm start
```
