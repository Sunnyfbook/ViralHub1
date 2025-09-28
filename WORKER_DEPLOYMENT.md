# Cloudflare Worker Deployment Guide

This guide will help you deploy the HTTP API proxy worker to Cloudflare.

## Prerequisites

1. **Cloudflare Account**: Sign up at [cloudflare.com](https://cloudflare.com)
2. **Node.js**: Make sure you have Node.js installed
3. **Wrangler CLI**: We'll install this automatically

## Method 1: Quick Deploy (Recommended)

### Step 1: Install Dependencies
```bash
npm install -g wrangler
```

### Step 2: Login to Cloudflare
```bash
wrangler login
```
This will open your browser to authenticate with Cloudflare.

### Step 3: Deploy the Worker
```bash
wrangler deploy --config wrangler-worker.toml
```

### Step 4: Test the Worker
After deployment, test if it's working:
```bash
curl https://viralhub-proxy.your-subdomain.workers.dev/api/test
```

## Method 2: Manual Dashboard Deployment

### Step 1: Go to Cloudflare Dashboard
1. Visit [dash.cloudflare.com](https://dash.cloudflare.com)
2. Go to **Workers & Pages**
3. Click **"Create application"**
4. Choose **"Worker"**

### Step 2: Configure the Worker
1. **Name**: `viralhub-proxy`
2. **Code**: Copy the content from `src/worker.ts`
3. **Settings**: 
   - Runtime: `JavaScript`
   - Compatibility Date: `2024-01-15`

### Step 3: Deploy
Click **"Save and Deploy"**

## Method 3: Using the Deployment Script

### Step 1: Run the Script
```bash
node deploy-worker.js
```

This script will:
- Install Wrangler CLI if needed
- Log you in to Cloudflare
- Deploy the worker
- Show you the deployment URL

## Testing the Deployment

### Test 1: Basic Worker Functionality
```bash
curl https://your-worker-name.your-subdomain.workers.dev/api/test
```

Expected response:
```json
{
  "message": "Cloudflare Worker is working!",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "pathname": "/api/test",
  "method": "GET"
}
```

### Test 2: Proxy Functionality
```bash
curl "https://your-worker-name.your-subdomain.workers.dev/api/proxy/https://httpbin.org/get"
```

Expected response: JSON from httpbin.org

### Test 3: Your HTTP API
```bash
curl "https://your-worker-name.your-subdomain.workers.dev/api/proxy/http://node64.lunes.host:3131/api/health"
```

## Updating Your App Configuration

After deploying the worker, you need to update your app to use the worker URL instead of the relative path.

### Option 1: Update the Proxy Function
Modify `src/utils/apiProxy.ts` to use the full worker URL:

```typescript
// Replace this line:
return `/api/proxy/${fullUrl.toString()}`;

// With this:
return `https://your-worker-name.your-subdomain.workers.dev/api/proxy/${fullUrl.toString()}`;
```

### Option 2: Environment Variable
Add the worker URL to your environment variables:

```bash
# In your .env file
VITE_WORKER_URL=https://your-worker-name.your-subdomain.workers.dev
```

Then use it in your code:
```typescript
const workerUrl = import.meta.env.VITE_WORKER_URL || '';
return `${workerUrl}/api/proxy/${fullUrl.toString()}`;
```

## Troubleshooting

### Issue: Worker returns 404
- **Solution**: Make sure the worker is deployed and the URL is correct
- **Check**: Visit the worker URL directly in your browser

### Issue: CORS errors
- **Solution**: The worker includes CORS headers, but make sure you're using the full worker URL

### Issue: Authentication required
- **Solution**: Run `wrangler login` to authenticate with Cloudflare

### Issue: Worker not updating
- **Solution**: Make sure you're deploying to the correct worker name and environment

## Worker URL Format

Your deployed worker will be available at:
```
https://[worker-name].[subdomain].workers.dev
```

For example:
```
https://viralhub-proxy.abc123.workers.dev
```

## Next Steps

1. **Deploy the worker** using one of the methods above
2. **Test the worker** to make sure it's working
3. **Update your app** to use the worker URL
4. **Test your HTTP API** connection in the admin panel

The worker will handle all HTTP API requests and bypass the Mixed Content restrictions!
