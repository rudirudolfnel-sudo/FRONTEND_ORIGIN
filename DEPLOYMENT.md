# Deployment Guide - ARIA Web IDE

This guide explains how to deploy ARIA Web IDE using Firebase:
- **Frontend**: Firebase Hosting (static site)
- **Backend**: Firebase Functions (serverless)
- **Database**: Firestore (NoSQL database)
- **Vector Storage**: Firestore (for now, can migrate to dedicated vector DB later)

## Prerequisites

- GitHub account with repository: https://github.com/rudirudolfnel-sudo/FRONTEND_ORIGIN
- Firebase account (free tier available)
- Node.js 18+ installed
- Firebase CLI installed: `npm install -g firebase-tools`
- All API keys configured

## Step 1: Create Firebase Project

### 1.1 Create Firebase Console Project
1. Go to https://console.firebase.google.com
2. Click "Create a project"
3. Name your project (e.g., "aria-web-ide")
4. Enable Google Analytics (optional)
5. Click "Create project"

### 1.2 Enable Required Services
In Firebase Console, enable:
- **Firestore Database** (Create database in production mode)
- **Functions** (Enable Blaze plan for Node.js functions)
- **Hosting** (Enable for static site hosting)

## Step 2: Initialize Firebase in Project

### 2.1 Install Firebase CLI
```bash
npm install -g firebase-tools
```

### 2.2 Login to Firebase
```bash
firebase login
```

### 2.3 Initialize Firebase
```bash
cd "C:\Users\asusv\OneDrive\Desktop\Devante IDE\ARIA-Web-IDE"
firebase init
```

Select:
- **Functions**: Yes
- **Hosting**: Yes
- **Firestore**: Yes
- **Use existing project**: Select your Firebase project

## Step 3: Configure Firebase Functions

### 3.1 Install Dependencies
```bash
cd functions
npm install
```

### 3.2 Set Environment Variables
In Firebase Console → Project Settings → Functions:
```
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
NVIDIA_API_KEY=your_nvidia_key
GROQ_API_KEY=your_groq_key
HUGGINGFACE_TOKEN=your_hf_token
GITHUB_TOKEN=your_github_token
```

### 3.3 Update Functions Code
The `functions/index.js` file is already configured with:
- Express.js server
- All API endpoints from backend
- CORS configuration
- Firestore integration

## Step 4: Build Frontend

### 4.1 Install Frontend Dependencies
```bash
cd frontend
npm install
```

### 4.2 Build for Production
```bash
npm run build
```

This creates the `frontend/dist` folder for Firebase Hosting.

## Step 5: Deploy to Firebase

### 5.1 Deploy Functions
```bash
firebase deploy --only functions
```

### 5.2 Deploy Hosting
```bash
firebase deploy --only hosting
```

### 5.3 Deploy Firestore Rules
```bash
firebase deploy --only firestore:rules
```

### 5.4 Deploy All at Once
```bash
firebase deploy
```

## Step 6: Configure Firestore Security Rules

Update `firestore.rules` to match your security requirements. Current rules require authentication.

## Step 7: Test Deployment

### 7.1 Check Functions
```bash
firebase functions:log
```

### 7.2 Test API Endpoints
Your Firebase Functions URL: `https://your-project-region.cloudfunctions.net/api`

Test health check:
```bash
curl https://your-project-region.cloudfunctions.net/api/api/health
```

### 7.3 Test Hosting
Your Firebase Hosting URL: `https://your-project.web.app`

## Architecture Overview

```
User Browser (Firebase Hosting)
    ↓ HTTPS
Firebase Functions (Express.js + API endpoints)
    ↓ Internal
Firestore Database (NoSQL + Vector storage)
```

## Firebase Free Tier Limits

**Functions (Blaze Plan):**
- 125,000 invocations/month
- 40,000 GB-seconds/month
- 10 GB network egress/month

**Hosting:**
- 10 GB/month bandwidth
- Unlimited sites

**Firestore:**
- 50,000 reads/day
- 20,000 writes/day
- 20,000 deletes/day

**Storage:**
- 5 GB storage

## Cost Estimation

**Free Tier:** Sufficient for development and small projects
**Paid Tier:** Pay-as-you-go for scaling

## Limitations with Firebase

**Socket.io/WebSockets:**
- Firebase Functions don't support persistent WebSocket connections
- Terminal functionality will need to be re-implemented using:
  - Firebase Realtime Database for terminal output
  - Server-Sent Events (SSE) for real-time updates
  - Or use a separate WebSocket service

**File System Access:**
- Firebase Functions have limited file system access
- File operations will use:
  - Firebase Storage for file storage
  - Firestore for file metadata
  - Functions for file processing

**ChromaDB:**
- ChromaDB requires persistent storage
- Alternative: Use Firestore for vector storage or migrate to dedicated vector DB

## Migration Notes

**Terminal/Socket.io:**
The current Socket.io implementation won't work directly with Firebase Functions. Options:
1. Use Firebase Realtime Database for terminal I/O
2. Implement SSE (Server-Sent Events) in Functions
3. Use a separate WebSocket service (like Pusher)

**File Operations:**
- Migrate from local file system to Firebase Storage
- Update file operations to use Storage API
- Keep file metadata in Firestore

## Troubleshooting

### Functions Deployment Fails
- Check Firebase CLI version: `firebase --version`
- Verify Node.js version: `node --version` (should be 18+)
- Check functions logs: `firebase functions:log`

### Hosting Deployment Fails
- Ensure `frontend/dist` folder exists
- Run `npm run build` in frontend directory
- Check firebase.json hosting configuration

### Firestore Permission Errors
- Update firestore.rules to allow required operations
- Check Firestore database is created
- Verify Firestore indexes are deployed

### API Key Errors
- Verify environment variables are set in Firebase Console
- Check Functions logs for authentication errors
- Ensure API keys are valid

## Maintenance

### Regular Updates
- Update Firebase CLI: `npm update -g firebase-tools`
- Update Functions dependencies: `cd functions && npm update`
- Monitor Firebase Console for usage

### Backups
- Firestore has automatic backups
- Export Firestore data regularly
- Keep API keys secure in Firebase Console

## Support

For issues with:
- **Firebase**: https://firebase.google.com/docs
- **Firebase Functions**: https://firebase.google.com/docs/functions
- **Firestore**: https://firebase.google.com/docs/firestore
- **Firebase Hosting**: https://firebase.google.com/docs/hosting
