# Setup Guide - Firebase Backend

## Prerequisites

Before you begin, make sure you have:

- Node.js 20+ installed
- npm or yarn package manager
- A Google account for Firebase
- Git installed

## Step 1: Create Firebase Project

1. Visit [Firebase Console](https://console.firebase.google.com)
2. Click "Create a project"
3. Enter project name (e.g., "Eyes For You")
4. Select or create a Google Cloud project
5. Click "Create project"

## Step 2: Enable Firebase Services

### 2.1 Enable Authentication
1. Go to "Authentication" in the left sidebar
2. Click "Get Started"
3. Enable "Email/Password" sign-in method
4. Save changes

### 2.2 Create Firestore Database
1. Go to "Firestore Database" in the left sidebar
2. Click "Create database"
3. Choose "Start in test mode" (change later for production)
4. Select a region closest to your users
5. Click "Create"

### 2.3 Enable Cloud Functions
1. Go to "Cloud Functions" in the left sidebar
2. Click "Get Started"
3. This requires linking to a Google Cloud project (already done in step 1)

## Step 3: Get Service Account Key

1. Click the gear icon → "Project Settings"
2. Go to "Service Accounts" tab
3. Click "Generate New Private Key"
4. A JSON file will download automatically
5. Save this file as `backend/config/serviceAccountKey.json`

⚠️ **Security Warning**: Never commit this file to version control. It's in `.gitignore` by default.

## Step 4: Setup Local Development

### 4.1 Install Dependencies

```bash
cd backend
npm install
```

### 4.2 Create Environment File

```bash
cp .env.example .env
```

### 4.3 Configure Environment Variables

Edit `.env` with your Firebase credentials:

**Option A: Using Service Account File**
```
SERVICE_ACCOUNT_KEY_PATH=./config/serviceAccountKey.json
FIREBASE_PROJECT_ID=your-project-id
```

**Option B: Using Environment Variables**
```
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-service-account-email
```

Get these values from your `serviceAccountKey.json`:
- `project_id` → `FIREBASE_PROJECT_ID`
- `private_key` → `FIREBASE_PRIVATE_KEY`
- `client_email` → `FIREBASE_CLIENT_EMAIL`

### 4.4 Set Other Variables

```
PORT=5000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5000
```

## Step 5: Build Project

```bash
npm run build
```

## Step 6: Run Locally

```bash
npm run dev
```

You should see:
```
Server running on port 5000
Environment: development
Firebase initialized with service account key
```

## Step 7: Test API

You can test the health endpoint:

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2026-02-19T00:00:00.000Z",
  "environment": "development"
}
```

## Step 8: Setup Firebase CLI (for deployment)

```bash
npm install -g firebase-tools
firebase login
firebase init
```

When prompted:
- Select "Functions" and "Firestore"
- Choose your project from the list
- Use existing `firebase.json`
- Use existing `firestore.rules`

## Step 9: Deploy to Firebase

### Deploy Cloud Functions Only
```bash
npm run deploy
```

### Deploy Everything
```bash
npm run deploy:all
```

## Step 10: Configure Firestore Rules (Production)

After deployment, update your Firestore security rules:

1. Go to Firestore → Rules tab
2. Replace with contents from `firestore.rules`
3. Click "Publish"

## Verification

After setup, verify:

1. ✅ Express server runs on port 5000
2. ✅ Health check endpoint responds
3. ✅ Firebase Admin SDK initializes without errors
4. ✅ Firestore database is accessible
5. ✅ Cloud Functions are deployed (if applicable)

## Troubleshooting

### "Firebase initialization failed"
- Check that service account key file exists and is valid
- Verify environment variables are set correctly
- Ensure `FIREBASE_PROJECT_ID` matches your project ID

### "Permission denied" errors
- Check Firestore security rules
- Verify user UID matches in rules
- Test with Firebase Emulator first

### Cloud Functions deployment fails
- Run `npm run build` first
- Check that `functions/index.ts` compiles successfully
- Ensure Node.js version is 20+

### CORS errors from Flutter app
- Update `ALLOWED_ORIGINS` in `.env` with Flutter app URL
- For local testing, add `http://localhost:3000` and `http://localhost:5000`

## Next Steps

1. **Connect Flutter app**: Update Flutter app with backend base URL
2. **Test authentication**: Create a test user account
3. **Plan database schema**: Design collections for your specific needs
4. **Set up monitoring**: Use Firebase Console to monitor functions and database
5. **Add roles and permissions**: Implement role-based access control

## Useful Links

- [Firebase Console](https://console.firebase.google.com)
- [Firebase Admin SDK Docs](https://firebase.google.com/docs/admin/setup)
- [Cloud Functions Docs](https://firebase.google.com/docs/functions)
- [Firestore Docs](https://firebase.google.com/docs/firestore)

## Support

For issues or questions:
1. Check the README.md in the backend directory
2. Review Firebase documentation
3. Check Cloud Functions logs: `npm run logs`
4. Debug locally with `npm run dev`
