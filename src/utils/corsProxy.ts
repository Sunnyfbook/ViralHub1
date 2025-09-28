/**
 * Alternative CORS proxy solutions for HTTP APIs
 */

/**
 * List of public CORS proxy services
 */
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://thingproxy.freeboard.io/fetch/',
  'https://cors-anywhere.herokuapp.com/',
];

/**
 * Try multiple CORS proxy services
 */
export async function fetchWithCorsProxy(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const defaultOptions: RequestInit = {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
  };
  
  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };
  
  console.log('Trying CORS proxy for:', url);
  
  // Try each proxy service
  for (let i = 0; i < CORS_PROXIES.length; i++) {
    const proxy = CORS_PROXIES[i];
    const proxyUrl = proxy + encodeURIComponent(url);
    
    try {
      console.log(`Trying CORS proxy ${i + 1}/${CORS_PROXIES.length}:`, proxy);
      
      const response = await fetch(proxyUrl, mergedOptions);
      
      if (response.ok) {
        // Check if response is actually valid JSON
        try {
          const text = await response.text();
          if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
            console.log(`CORS proxy ${i + 1} returned HTML error page:`, text.substring(0, 100));
            continue; // Try next proxy
          }
          // Try to parse as JSON to validate
          JSON.parse(text);
          console.log(`CORS proxy ${i + 1} succeeded with valid JSON:`, { status: response.status });
          // Return a new response with the text content
          return new Response(text, {
            status: response.status,
            statusText: response.statusText,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            }
          });
        } catch (parseError) {
          console.log(`CORS proxy ${i + 1} returned invalid JSON:`, parseError);
          continue; // Try next proxy
        }
      } else {
        console.log(`CORS proxy ${i + 1} failed:`, { status: response.status });
      }
    } catch (error) {
      console.log(`CORS proxy ${i + 1} error:`, error);
    }
  }
  
  throw new Error('All CORS proxy services failed');
}

/**
 * Enhanced fetch function that tries multiple approaches
 * Version 2.0 - Updated to handle both HTTPS CORS and HTTP Mixed Content issues
 */
export async function fetchWithMultipleFallbacks(
  baseUrl: string,
  endpoint: string = '',
  options: RequestInit = {}
): Promise<Response> {
  const fullUrl = new URL(endpoint, baseUrl).toString();
  
  console.log('🚀 NEW CORS PROXY SYSTEM v2.0 - Fetching with multiple fallbacks:', { baseUrl, endpoint, fullUrl });
  
  // 1. Try direct connection first (for HTTPS APIs)
  if (baseUrl.startsWith('https://')) {
    try {
      console.log('Trying direct HTTPS connection...');
      const response = await fetch(fullUrl, options);
      if (response.ok) {
        console.log('Direct HTTPS connection succeeded');
        return response;
      } else {
        console.log('Direct HTTPS connection failed with status:', response.status);
        // If direct HTTPS fails due to CORS, try CORS proxy
        console.log('Trying CORS proxy for HTTPS API...');
        const corsResponse = await fetchWithCorsProxy(fullUrl, options);
        console.log('CORS proxy for HTTPS succeeded');
        return corsResponse;
      }
    } catch (error) {
      console.log('Direct HTTPS connection failed:', error);
      // Try CORS proxy as fallback for HTTPS APIs
      try {
        console.log('Trying CORS proxy for HTTPS API...');
        const corsResponse = await fetchWithCorsProxy(fullUrl, options);
        console.log('CORS proxy for HTTPS succeeded');
        return corsResponse;
      } catch (corsError) {
        console.log('CORS proxy for HTTPS also failed:', corsError);
      }
    }
  }
  
  // 2. Try CORS proxy for HTTP APIs
  if (baseUrl.startsWith('http://')) {
    try {
      console.log('Trying CORS proxy for HTTP API...');
      const response = await fetchWithCorsProxy(fullUrl, options);
      console.log('CORS proxy for HTTP succeeded');
      return response;
    } catch (error) {
      console.log('CORS proxy for HTTP failed:', error);
    }
  }
  
  // 3. Try our Cloudflare Worker proxy as last resort
  try {
    console.log('Trying Cloudflare Worker proxy...');
    const proxyUrl = `/api/proxy/${fullUrl}`;
    const response = await fetch(proxyUrl, options);
    
    if (response.ok) {
      console.log('Cloudflare Worker proxy succeeded');
      return response;
    } else {
      console.log('Cloudflare Worker proxy failed:', { status: response.status });
    }
  } catch (error) {
    console.log('Cloudflare Worker proxy error:', error);
  }
  
  throw new Error('All connection methods failed');
}
