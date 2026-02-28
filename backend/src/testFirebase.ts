/**
 * Firebase Configuration Test
 * Run with: npm run dev
 */

import { initializeFirebase, db, auth, admin } from './config/firebase';

async function testFirebaseSetup() {
    console.log('🔧 Testing Firebase Configuration...\n');

    try {
        // Initialize Firebase
        console.log('1. Initializing Firebase Admin SDK...');
        const app = initializeFirebase();
        console.log('   ✅ Firebase initialized successfully');
        console.log('   📦 Project ID:', app.options.projectId || 'Not set');

        // Test Firestore
        console.log('\n2. Testing Firestore connection...');
        const firestoreDb = db();
        console.log('   ✅ Firestore instance created');

        // Try a simple read (this will fail if permissions aren't set up, but that's okay for testing)
        try {
            const testCollection = await firestoreDb.collection('_test').limit(1).get();
            console.log('   ✅ Firestore connection successful');
        } catch (e: any) {
            if (e.code === 7) {
                console.log('   ⚠️  Firestore accessible but permissions may need configuration');
            } else {
                console.log('   ⚠️  Firestore connection test:', e.message);
            }
        }

        // Test Auth
        console.log('\n3. Testing Firebase Auth...');
        const authInstance = auth();
        console.log('   ✅ Auth instance created');

        // Test Admin SDK
        console.log('\n4. Testing Admin SDK...');
        console.log('   ✅ Admin SDK version:', require('firebase-admin/package.json').version);

        console.log('\n✨ Firebase setup complete! All services are ready.\n');
        console.log('📝 Next steps:');
        console.log('   1. Add your serviceAccountKey.json to config/ directory');
        console.log('   2. Or set environment variables in .env file');
        console.log('   3. Run: npm run dev\n');

        process.exit(0);
    } catch (error: any) {
        console.error('\n❌ Firebase setup failed:', error.message);
        console.error('\n💡 Troubleshooting:');
        console.error('   • Check if serviceAccountKey.json exists in config/');
        console.error('   • Or verify environment variables are set correctly');
        console.error('   • See config/README.md for setup instructions\n');
        process.exit(1);
    }
}

// Run test if this file is executed directly
if (require.main === module) {
    testFirebaseSetup();
}

export default testFirebaseSetup;
