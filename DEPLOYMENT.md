# Deployment Guide - ARIA Web IDE

This guide explains how to deploy ARIA Web IDE using a mixed architecture:
- **Frontend**: Vercel (static site)
- **Backend**: Railway (Express + Socket.io)
- **ChromaDB**: Railway (vector database)

## Prerequisites

- GitHub account with repository: https://github.com/rudirudolfnel-sudo/DevanteIDE
- Vercel account (free tier)
- Railway account (free tier available)
- All API keys configured

## Step 1: Deploy Backend + ChromaDB to Railway

### 1.1 Create Railway Account
1. Go to https://railway.app
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your `DevanteIDE` repository

### 1.2 Configure Railway Project
1. Railway will detect your project structure
2. Add the following environment variables in Railway dashboard:
   ```
   PORT=3001
   FRONTEND_ORIGIN=https://your-vercel-app.vercel.app
   OPENAI_API_KEY=your_openai_key
   ANTHROPIC_API_KEY=your_anthropic_key
   NVIDIA_API_KEY=your_nvidia_key
   GROQ_API_KEY=your_groq_key
   HUGGINGFACE_TOKEN=your_hf_token
   GITHUB_TOKEN=your_github_token
   ```

### 1.3 Add ChromaDB Service
1. In Railway project, click "+ New Service"
2. Select "ChromaDB" from the database options
3. Railway will provide a connection URL
4. Add this URL to your backend environment variables as `CHROMA_URL`

### 1.4 Update Backend Configuration
1. Once Railway deploys, you'll get a URL like: `https://your-app.railway.app`
2. Copy this URL for the next step

## Step 2: Deploy Frontend to Vercel

### 2.1 Create Vercel Account
1. Go to https://vercel.com
2. Sign up with GitHub
3. Click "Add New Project"

### 2.2 Import Repository
1. Select your `DevanteIDE` repository
2. Vercel will detect the `vercel.json` configuration
3. Configure the following:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### 2.3 Add Environment Variables
1. In Vercel project settings → Environment Variables
2. Add:
   ```
   VITE_API_URL=https://your-railway-app.railway.app
   ```

### 2.4 Deploy
1. Click "Deploy"
2. Vercel will build and deploy your frontend
3. You'll get a URL like: `https://your-app.vercel.app`

### 2.5 Update Railway CORS
1. Go back to Railway project
2. Update `FRONTEND_ORIGIN` to your actual Vercel URL
3. Railway will automatically redeploy

## Step 3: Configure Socket.io for Production

### 3.1 Update Backend Socket.io Configuration
The backend server.js already has Socket.io configured with CORS. The Railway environment variable `FRONTEND_ORIGIN` will handle CORS automatically.

### 3.2 Test WebSocket Connection
1. Open your deployed Vercel app
2. Open browser console
3. Navigate to a file and check terminal connection
4. WebSocket should connect to Railway backend

## Step 4: Update GitHub Repository

### 4.1 Push Configuration Files
Make sure these files are committed to your GitHub repo:
- `vercel.json`
- `railway.json`
- `backend/.env.example`
- `frontend/src/api.js`
- `frontend/vite.config.js` (updated)

### 4.2 Push Changes
```bash
git add .
git commit -m "Add deployment configuration for Vercel + Railway"
git push origin main
```

## Step 5: Verify Deployment

### 5.1 Check Backend Health
```bash
curl https://your-railway-app.railway.app/api/health
```
Should return: `{"status":"ok","timestamp":"..."}`

### 5.2 Check Frontend
1. Open your Vercel URL
2. Verify all features work:
   - File operations
   - Terminal
   - AI chat
   - Settings

## Troubleshooting

### Frontend Can't Connect to Backend
- Check `VITE_API_URL` in Vercel environment variables
- Verify Railway backend is running
- Check CORS settings in Railway (`FRONTEND_ORIGIN`)

### WebSocket Connection Fails
- Verify Socket.io is running on Railway
- Check Railway logs for WebSocket errors
- Ensure `FRONTEND_ORIGIN` matches Vercel URL exactly

### ChromaDB Connection Issues
- Verify ChromaDB service is running on Railway
- Check ChromaDB connection URL in environment variables
- Review Railway logs for ChromaDB errors

### API Key Errors
- Verify all API keys are set in Railway environment variables
- Check keys are valid and not expired
- Review backend logs for authentication errors

## Architecture Overview

```
User Browser (Vercel Static Site)
    ↓ HTTPS
Vercel CDN (Frontend)
    ↓ HTTPS (API calls)
Railway (Backend + Socket.io)
    ↓ Internal
Railway ChromaDB (Vector Database)
```

## Cost Estimation

**Vercel (Free Tier):**
- 100GB bandwidth/month
- Unlimited deployments
- SSL certificate included

**Railway (Free Tier):**
- $5 free credit/month
- 512MB RAM
- 1GB storage
- Sufficient for development/small projects

**Total Cost:** Free for development/small projects

## Scaling

When you need to scale:
1. **Vercel**: Upgrade to Pro plan for higher bandwidth
2. **Railway**: Upgrade to paid plans for more RAM/CPU
3. **ChromaDB**: Consider dedicated vector database (Pinecone, Weaviate)

## Maintenance

### Regular Updates
- Keep dependencies updated
- Monitor Railway logs for errors
- Check Vercel deployment status

### Backups
- Railway provides automatic backups
- Export ChromaDB data regularly
- Keep API keys secure

## Support

For issues with:
- **Vercel**: https://vercel.com/docs
- **Railway**: https://docs.railway.app
- **ChromaDB**: https://docs.trychroma.com
