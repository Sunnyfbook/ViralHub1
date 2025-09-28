# HTTP API Support

This document explains how the application handles HTTP API URLs when served over HTTPS.

## Problem

Modern browsers block HTTP requests from HTTPS pages due to Mixed Content security policies. When your application is served over HTTPS (via Cloudflare Pages), any HTTP API URLs will be blocked by the browser.

## Solution

The application now includes a proxy solution that routes HTTP API requests through the Cloudflare Worker, allowing them to work seamlessly.

## How It Works

### 1. Automatic Detection
The `needsProxy()` function in `src/utils/apiProxy.ts` automatically detects when a URL needs to be proxied:
- If the current page is served over HTTPS (`https:`)
- And the API URL uses HTTP (`http:`)
- Then the request will be proxied

### 2. Proxy Implementation
- **Cloudflare Worker**: Updated to handle `/api/proxy/` routes
- **URL Encoding**: HTTP URLs are encoded and passed through the proxy
- **CORS Headers**: Proper CORS headers are added to allow cross-origin requests

### 3. Usage
Instead of using `fetch()` directly, use the provided utility functions:

```typescript
import { fetchWithProxy, getProxiedApiUrl } from '@/utils/apiProxy';

// For fetch requests
const response = await fetchWithProxy(apiBaseUrl, '/api/endpoint', options);

// For URL generation
const url = getProxiedApiUrl(apiBaseUrl, '/api/endpoint');
```

## Updated Components

The following components have been updated to use the proxy:

1. **VideoPlayer** - API calls for file information
2. **StreamPage** - Video metadata fetching
3. **VideoActions** - Download URL generation

## Configuration

No additional configuration is required. The proxy works automatically when:
- Your app is served over HTTPS
- Your API base URL uses HTTP

## Example

If your API base URL is `http://your-api.com` and your app is served over `https://your-app.com`:

**Before (blocked by browser):**
```
fetch('http://your-api.com/api/file/123')
```

**After (works via proxy):**
```
fetchWithProxy('http://your-api.com', '/api/file/123')
// Internally becomes: fetch('/api/proxy/http%3A//your-api.com/api/file/123')
```

## Security

- The proxy only forwards requests to the configured API base URL
- CORS headers are properly set to allow cross-origin requests
- Error handling is included for failed proxy requests
