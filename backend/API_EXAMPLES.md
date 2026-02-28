# API Examples

This document provides example API calls for all endpoints.

## Base URL
```
http://localhost:5000/api
```

## Authentication

Most endpoints require a Firebase ID token in the Authorization header:
```
Authorization: Bearer YOUR_ID_TOKEN
```

## Health Check

### Check server status
```bash
curl http://localhost:5000/health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2026-02-19T00:00:00.000Z",
  "environment": "development"
}
```

## Authentication Endpoints

### Sign Up - Create new user
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!",
    "displayName": "John Doe"
  }'
```

Response:
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "displayName": "John Doe",
  "message": "User created successfully"
}
```

### Sign In - Get custom token
```bash
curl -X POST http://localhost:5000/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

Response:
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "customToken": "eyJhbGciOiJSUzI1NiIs...",
  "message": "Sign in successful"
}
```

### Verify Token
```bash
curl -X POST http://localhost:5000/api/auth/verify-token \
  -H "Content-Type: application/json" \
  -d '{
    "token": "YOUR_ID_TOKEN"
  }'
```

Response:
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "valid": true,
  "message": "Token is valid"
}
```

### Refresh Token - Get new custom token
```bash
curl -X POST http://localhost:5000/api/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "uid": "abc123def456"
  }'
```

Response:
```json
{
  "customToken": "eyJhbGciOiJSUzI1NiIs...",
  "message": "Custom token created"
}
```

## User Management Endpoints

### Get User Profile (Requires Auth)
```bash
curl -X GET http://localhost:5000/api/users/abc123def456 \
  -H "Authorization: Bearer YOUR_ID_TOKEN"
```

Response:
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "displayName": "John Doe",
  "photoURL": "https://example.com/photo.jpg",
  "role": "user",
  "metadata": {},
  "createdAt": "2026-02-19T00:00:00.000Z",
  "updatedAt": "2026-02-19T00:00:00.000Z"
}
```

### Create User Profile (Requires Auth)
```bash
curl -X POST http://localhost:5000/api/users \
  -H "Authorization: Bearer YOUR_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "displayName": "John Doe",
    "photoURL": "https://example.com/photo.jpg",
    "role": "user",
    "metadata": {
      "phone": "+1234567890",
      "location": "New York"
    }
  }'
```

Response:
```json
{
  "uid": "abc123def456",
  "email": "user@example.com",
  "displayName": "John Doe",
  "photoURL": "https://example.com/photo.jpg",
  "role": "user",
  "metadata": {
    "phone": "+1234567890",
    "location": "New York"
  },
  "message": "User profile created/updated successfully"
}
```

### Update User Profile (Requires Auth)
```bash
curl -X PUT http://localhost:5000/api/users/abc123def456 \
  -H "Authorization: Bearer YOUR_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "displayName": "Jane Doe",
    "photoURL": "https://example.com/new-photo.jpg"
  }'
```

Response:
```json
{
  "uid": "abc123def456",
  "message": "User profile updated successfully",
  "displayName": "Jane Doe",
  "photoURL": "https://example.com/new-photo.jpg"
}
```

### Delete User Account (Requires Auth)
```bash
curl -X DELETE http://localhost:5000/api/users/abc123def456 \
  -H "Authorization: Bearer YOUR_ID_TOKEN"
```

Response:
```json
{
  "message": "User account deleted successfully"
}
```

## Error Responses

All errors follow this format:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": "2026-02-19T00:00:00.000Z"
}
```

Common error codes:
- `INVALID_INPUT` - Missing or invalid request data
- `INVALID_EMAIL` - Email format is invalid
- `EMAIL_EXISTS` - Email already registered
- `WEAK_PASSWORD` - Password doesn't meet strength requirements
- `USER_NOT_FOUND` - User doesn't exist
- `UNAUTHORIZED` - Not authorized to perform action
- `NO_TOKEN` - Missing authentication token
- `INVALID_TOKEN` - Token is invalid or expired
- `AUTH_ERROR` - Authentication error
- `INTERNAL_SERVER_ERROR` - Server error

## Testing with Postman

1. Import this collection:
```json
{
  "info": {
    "name": "Eyes For You API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "{{base_url}}/health"
      }
    },
    {
      "name": "Sign Up",
      "request": {
        "method": "POST",
        "url": "{{base_url}}/api/auth/signup",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\"email\": \"user@example.com\", \"password\": \"SecurePassword123!\", \"displayName\": \"John Doe\"}"
        }
      }
    }
  ]
}
```

2. Set variable `base_url` to `http://localhost:5000`

## JavaScript Client Example

```javascript
class FirebaseBackendClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl || 'http://localhost:5000';
    this.token = null;
  }

  async signup(email, password, displayName) {
    const response = await fetch(`${this.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName })
    });
    return response.json();
  }

  async signin(email, password) {
    const response = await fetch(`${this.baseUrl}/api/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return response.json();
  }

  setToken(token) {
    this.token = token;
  }

  async getUserProfile(uid) {
    const response = await fetch(`${this.baseUrl}/api/users/${uid}`, {
      headers: { 'Authorization': `Bearer ${this.token}` }
    });
    return response.json();
  }
}

// Usage
const client = new FirebaseBackendClient();
const user = await client.signup('user@example.com', 'SecurePassword123!', 'John Doe');
console.log(user);
```
