# MERN App — React Native (Expo) Frontend

Mobile frontend built with Expo + React Native, replacing the web frontend.
Connects to the same Node.js/Express backend.

---

## Tech Stack

| Concern | Library |
|---|---|
| Framework | React Native 0.74 + Expo 51 |
| Navigation | Expo Router (file-based, like Next.js) |
| State | Zustand |
| Forms | React Hook Form |
| HTTP | Axios with silent JWT refresh |
| Secure Storage | expo-secure-store (encrypted on device) |
| Push Notifications | expo-notifications (APNs + FCM) |
| Payments | react-native-razorpay |

---

## Project Structure

```
mobile/
├── app/
│   ├── _layout.jsx          # Root layout (GestureHandler, StatusBar)
│   ├── index.jsx            # Auth redirect guard
│   ├── (auth)/
│   │   ├── _layout.jsx
│   │   ├── login.jsx        # Login screen
│   │   └── signup.jsx       # Signup screen (live password strength)
│   └── (app)/
│       ├── _layout.jsx      # Bottom tab navigator (protected)
│       ├── home.jsx         # Welcome screen + clock + quick pay
│       ├── payments.jsx     # Payment history with infinite scroll
│       └── profile.jsx      # Account info, notifications, logout
└── src/
    ├── api/axios.js          # Axios + SecureStore token management
    ├── store/authStore.js    # Zustand auth state
    ├── hooks/
    │   ├── useAuth.js        # Login/signup/logout with Alert handling
    │   ├── usePush.js        # Expo push notifications
    │   └── usePayment.js     # Razorpay checkout + verification
    ├── components/
    │   ├── UI.jsx            # Button, Input, Card, Badge, Avatar, Loader
    │   ├── NotificationCard.jsx
    │   └── PaymentSheet.jsx  # Modal bottom sheet for payments
    └── utils/theme.js        # Colors, spacing, fonts, shadows
```

---

## Prerequisites

- Node.js >= 18
- Expo CLI: `npm install -g expo-cli`
- For iOS: Xcode + iOS Simulator (macOS only)
- For Android: Android Studio + emulator, or a physical device
- Expo Go app on your phone (for quick testing)
- The backend running (see `backend/README.md`)

---

## Setup

### 1. Install dependencies

```bash
cd mobile
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Android emulator — host machine is reachable at 10.0.2.2
API_BASE_URL=http://10.0.2.2:5000/api

# iOS simulator
# API_BASE_URL=http://localhost:5000/api

# Physical device — use your computer's LAN IP
# API_BASE_URL=http://192.168.1.100:5000/api

RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
```

### 3. Update API URL in source

Edit `src/api/axios.js` line 12:

```js
const BASE_URL = 'http://10.0.2.2:5000/api'; // Android emulator
// const BASE_URL = 'http://localhost:5000/api'; // iOS simulator
// const BASE_URL = 'http://YOUR_LAN_IP:5000/api'; // Physical device
```

### 4. Start the app

```bash
# Start Expo dev server
npm start

# Run on Android emulator
npm run android

# Run on iOS simulator (macOS only)
npm run ios

# Or scan the QR code with Expo Go on your phone
```

---

## Push Notifications Setup

Push notifications **only work on physical devices**, not simulators.

### Android (FCM)
1. Create a Firebase project at console.firebase.google.com
2. Add an Android app with your package name (`com.yourcompany.mernapp`)
3. Download `google-services.json` and place it in `mobile/`
4. Update `app.json` → `android.googleServicesFile`

### iOS (APNs)
1. You need an Apple Developer account ($99/year)
2. Create an App ID with Push Notifications capability
3. Use EAS Build to create a provisioning profile:
   ```bash
   npm install -g eas-cli
   eas build:configure
   eas build --platform ios
   ```

### Using Expo Push Service (easier for development)
Expo provides a push proxy that works without direct FCM/APNs setup during development. The `usePush` hook uses `Notifications.getExpoPushTokenAsync()` which returns an Expo push token. You can send test notifications from https://expo.dev/notifications.

---

## Backend Changes Needed for Expo Push

The backend's `push.service.js` uses `web-push` (VAPID) which is for web browsers.
For React Native you need to also support Expo push tokens.

Add this to `backend/src/services/push.service.js`:

```js
const { Expo } = require('expo-server-sdk'); // npm install expo-server-sdk
const expo = new Expo();

const sendExpoNotification = async (pushToken, payload) => {
  if (!Expo.isExpoPushToken(pushToken)) return;

  const messages = [{
    to: pushToken,
    sound: 'default',
    title: payload.title,
    body: payload.body,
    data: payload.data || {},
  }];

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      await expo.sendPushNotificationsAsync(chunk);
    } catch (err) {
      console.error('Expo push error:', err);
    }
  }
};
```

Then in `sendToUser`, detect if the stored endpoint is an Expo token:

```js
const sendToUser = async (userId, payload) => {
  const user = await User.findById(userId).select('pushSubscriptions');
  for (const sub of user.pushSubscriptions) {
    if (Expo.isExpoPushToken(sub.endpoint)) {
      await sendExpoNotification(sub.endpoint, payload);
    } else {
      await sendToSubscription(userId, sub, payload); // existing VAPID logic
    }
  }
};
```

---

## Razorpay Test Cards

| Card Number | Result |
|---|---|
| 4111 1111 1111 1111 | ✅ Success |
| 5267 3181 8797 5449 | ✅ Success |
| 4000 0000 0000 0002 | ❌ Declined |

UPI: `success@razorpay` / `failure@razorpay`

---

## Building for Production

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Configure EAS
eas build:configure

# Build for Android (APK/AAB)
eas build --platform android

# Build for iOS (IPA)
eas build --platform ios

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

---

## Key Differences vs Web Frontend

| Feature | Web (React + Vite) | Mobile (React Native + Expo) |
|---|---|---|
| Token storage | `localStorage` | `expo-secure-store` (encrypted) |
| Push | VAPID / Service Worker | Expo Notifications (APNs + FCM) |
| Payment UI | Razorpay Checkout.js (iframe) | `react-native-razorpay` (native) |
| Navigation | React Router + browser history | Expo Router + native stack |
| Styling | CSS / className | `StyleSheet.create` |
| Cookies | httpOnly cookies | Bearer token in SecureStore |
| Alerts | `toast` (react-hot-toast) | `Alert.alert` (native dialog) |
