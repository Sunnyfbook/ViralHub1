// Cloudflare Worker script to serve the React app
export default {
  async fetch(request: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    
    console.log('Worker request:', {
      method: request.method,
      url: request.url,
      pathname: url.pathname,
      searchParams: url.searchParams.toString()
    });
    
    // Handle API routes if needed
    if (url.pathname.startsWith('/api/')) {
      console.log('Handling API request:', url.pathname);
      return handleApiRequest(request, env);
    }
    
    // For all other requests, serve the React app
    return handleStaticRequest(request, env);
  }
};

async function handleApiRequest(request: Request, env: any): Promise<Response> {
  const url = new URL(request.url);
  
  // Handle API proxy for external HTTP APIs
  if (url.pathname.startsWith('/api/proxy/')) {
    return handleApiProxy(request, env);
  }
  
  // Test endpoint to verify worker is working
  if (url.pathname === '/api/test') {
    return new Response(JSON.stringify({ 
      message: 'Cloudflare Worker is working!',
      timestamp: new Date().toISOString(),
      pathname: url.pathname,
      method: request.method
    }), {
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
  
  // Handle any other API routes here if needed
  return new Response(JSON.stringify({ message: 'API endpoint' }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

async function handleApiProxy(request: Request, env: any): Promise<Response> {
  const url = new URL(request.url);
  
  // Extract the target URL from the path
  // Format: /api/proxy/http://example.com/api/endpoint
  const pathParts = url.pathname.split('/api/proxy/');
  if (pathParts.length < 2) {
    return new Response(JSON.stringify({ error: 'Invalid proxy URL' }), {
      status: 400,
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
  
  const targetUrl = pathParts[1];
  console.log('Proxying request to:', targetUrl);
  console.log('Request method:', request.method);
  console.log('Request headers:', Object.fromEntries(request.headers.entries()));
  
  try {
    // Validate the target URL
    new URL(targetUrl);
    
    // Create new request to the target API
    const proxyRequest = new Request(targetUrl, {
      method: request.method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'Cloudflare-Worker-Proxy/1.0',
        // Don't forward all headers to avoid conflicts
      },
      body: request.body,
    });
    
    console.log('Making proxy request to:', targetUrl);
    
    // Make the request to the target API
    const response = await fetch(proxyRequest);
    console.log('Target API response:', { 
      status: response.status, 
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    // Create response with CORS headers
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: headers
    });
    
  } catch (error) {
    console.error('Proxy error:', error);
    return new Response(JSON.stringify({ 
      error: 'Proxy request failed', 
      details: error instanceof Error ? error.message : 'Unknown error',
      targetUrl: targetUrl,
      errorType: error instanceof Error ? error.constructor.name : 'Unknown'
    }), {
      status: 500,
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}

async function handleStaticRequest(request: Request, env: any): Promise<Response> {
  const url = new URL(request.url);
  
  // Get the pathname, defaulting to index.html for root
  let pathname = url.pathname;
  if (pathname === '/') {
    pathname = '/index.html';
  }
  
  // Try to get the file from the KV store or static assets
  try {
    // For Cloudflare Pages, we'll use the built-in asset serving
    // This will be handled by the _worker.js file in the dist folder
    const response = await env.ASSETS.fetch(new Request(url.toString()));
    
    if (response.status === 404) {
      // If file not found, serve index.html for SPA routing
      return await env.ASSETS.fetch(new Request(new URL('/index.html', url.origin).toString()));
    }
    
    return response;
  } catch (error) {
    // Fallback: serve index.html for SPA routing
    return new Response('Not Found', { status: 404 });
  }
}
