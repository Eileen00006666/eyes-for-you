# Firebase Configuration Directory

This directory contains Firebase Admin SDK configuration files.

## Setup Instructions

### Option 1: Service Account Key File (Recommended for Development)

1. **Get Your Service Account Key:**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Select your project
   - Navigate to **Project Settings** > **Service Accounts**
   - Click **"Generate New Private Key"**
   - Confirm and download the JSON file

2. **Save the File:**
   - Rename the downloaded file to `serviceAccountKey.json`
   - Place it in this `config/` directory
   - The file is automatically ignored by Git for security

3. **Verify:**
   - The file should look like this:
   ```json
   {
     "type": "service_account",
     "project_id": "your-project-id",
     "private_key_id": "...",
     "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
     "client_email": "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com",
     "client_id": "...",
     "auth_uri": "https://accounts.google.com/o/oauth2/auth",
     "token_uri": "https://oauth2.googleapis.com/token",
     "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
     "client_x509_cert_url": "..."
   }
   ```

### Option 2: Environment Variables (Recommended for Production)

For production deployments (Heroku, AWS, etc.):

1. Set these environment variables:
   ```bash
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
   ```

2. The app will automatically use environment variables if no service account file is found

### Option 3: Default Application Credentials

For Google Cloud Platform deployments:

1. Set up [Application Default Credentials](https://cloud.google.com/docs/authentication/provide-credentials-adc)
2. Set the `FIREBASE_PROJECT_ID` environment variable
3. The app will use ADC automatically

## Security Notes

⚠️ **IMPORTANT:**
- Never commit `serviceAccountKey.json` to version control
- Never share your service account key publicly
- Rotate keys regularly for production environments
- Use environment variables for production deployments
- The `.gitignore` file ensures `serviceAccountKey.json` is not tracked

## File Structure

```
config/
├── README.md                  # This file
└── serviceAccountKey.json     # Your Firebase service account key (not in Git)
```

## Troubleshooting

### "Firebase initialization failed"
- Verify your service account key file exists and is valid JSON
- Check that environment variables are set correctly
- Ensure your Firebase project is active

### "Permission denied"
- Verify your service account has the correct IAM roles
- Check Firebase Rules if accessing Firestore/Database

### "File not found"
- Make sure `serviceAccountKey.json` is in the `config/` directory
- Or set `SERVICE_ACCOUNT_KEY_PATH` environment variable to the correct path

## Need Help?

See the main [SETUP_GUIDE.md](../SETUP_GUIDE.md) for complete setup instructions.
