# Firebase Backend Setup

This is the Node.js/Express backend for the Eyes For You Flutter application, powered by Firebase and Cloud Functions.

## Project Structure

```
backend/
├── src/
│   ├── index.ts              # Main Express server entry point
│   ├── firebase.ts           # Firebase Admin SDK initialization
│   ├── middleware/
│   │   ├── auth.ts          # JWT authentication middleware
│   │   └── errorHandler.ts  # Global error handling
│   ├── routes/
│   │   ├── auth.ts          # Authentication endpoints
│   │   └── users.ts         # User management endpoints
│   └── services/            # Business logic services
├── functions/
│   └── index.ts             # Firebase Cloud Functions
├── config/                  # Configuration files
├── package.json             # Dependencies
├── tsconfig.json           # TypeScript configuration
├── firebase.json           # Firebase configuration
├── firestore.rules         # Firestore security rules
└── .env.example            # Environment variables template
```

## Database Schema

### Users Collection (`/users/{uid}`)

```typescript
{
  uid: string;              // Firebase Auth UID
  email: string;            // User email
  displayName: string;      // User display name
  photoURL: string | null;  // Profile picture URL
  role: string;             // User role (e.g., 'user', 'volunteer', 'admin')
  metadata: {
    creationMethod: string;
    lastSignInTime?: string;
  };
  createdAt: Timestamp;     // Account creation timestamp
  updatedAt: Timestamp;     // Last update timestamp
  status?: string;          // User status (active, inactive, suspended)
}
```

### Audit Logs Collection (`/audit_logs/{id}`)

```typescript
{
  uid: string;              // User ID who performed the action
  action: string;           // Type of action (e.g., 'user_update', 'profile_change')
  previousData: any;        // Data before the change
  newData: any;             // Data after the change
  timestamp: Timestamp;     // When the action occurred
}
```

### Public Profiles Collection (`/public_profiles/{uid}`) - Optional

```typescript
{
  uid: string;              // Firebase Auth UID
  displayName: string;      // Public display name
  photoURL: string | null;  // Public profile picture
  bio: string;              // Short biography
  updatedAt: Timestamp;     // Last update timestamp
}
```

## API Endpoints

### Authentication

- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/signin` - Sign in and get custom token
- `POST /api/auth/verify-token` - Verify ID token
- `POST /api/auth/refresh-token` - Create custom token

### Users

- `GET /api/users/:uid` - Get user profile (requires auth)
- `POST /api/users` - Create/update user profile (requires auth)
- `PUT /api/users/:uid` - Update user profile (requires auth)
- `DELETE /api/users/:uid` - Delete user account (requires auth)

## Cloud Functions

### Auth Triggers
- `onUserCreate` - Automatically creates user document in Firestore when user signs up
- `onUserDelete` - Automatically deletes user document when user is deleted

### Scheduled Functions
- `cleanupInactiveUsers` - Daily job (2 AM UTC) to mark inactive users

### Database Triggers
- `logUserAction` - Logs all changes to user documents in audit_logs collection

## Setup Instructions

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase credentials:

```bash
cp .env.example .env
```

Required variables:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_CLIENT_EMAIL`
- `PORT` (optional, defaults to 5000)
- `NODE_ENV` (development/production)

### 3. Get Firebase Service Account Key

1. Go to Firebase Console: https://console.firebase.google.com
2. Select your project
3. Go to Project Settings → Service Accounts
4. Click "Generate New Private Key"
5. Save the JSON file as `config/serviceAccountKey.json`

Alternatively, set environment variables from the JSON file.

### 4. Build TypeScript

```bash
npm run build
```

### 5. Run Locally

```bash
npm run dev    # Development mode with ts-node
npm start      # Production mode
```

### 6. Deploy to Firebase

```bash
# Install Firebase CLI if not already installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy Cloud Functions
npm run deploy

# Deploy everything
npm run deploy:all
```

## Development

### Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run dev` - Run with hot reload (ts-node)
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run test` - Run Jest tests
- `npm run serve` - Run Firebase Functions emulator
- `npm run logs` - View Firebase Functions logs

### Code Style

This project uses:
- **TypeScript** for type safety
- **ESLint** for linting
- **Prettier** for formatting

Run formatter:
```bash
npm run format
```

Run linter:
```bash
npm run lint
```

## Security

### Firestore Security Rules

Security rules are defined in `firestore.rules`. Key rules:
- Users can only read/write their own documents
- Public profiles can be read by anyone
- Audit logs are read-only to authenticated users

### Authentication

- All protected endpoints require a valid Firebase ID token
- Tokens are verified using Firebase Admin SDK
- Implement role-based access control (RBAC) as needed

## Firebase Features Enabled

- ✅ **Authentication** - Email/password, custom tokens
- ✅ **Firestore** - NoSQL database with real-time capabilities
- ✅ **Cloud Functions** - Serverless functions with triggers
- ⚠️ **Storage** - Configure as needed
- ⚠️ **Hosting** - Configure as needed

## Useful Resources

- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [Cloud Functions Documentation](https://firebase.google.com/docs/functions)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Firebase Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Express.js Documentation](https://expressjs.com)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
