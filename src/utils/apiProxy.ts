/**
 * Utility functions for handling API requests with HTTP/HTTPS proxy support
 */

/**
 * Determines if a URL needs to be proxied through our Cloudflare Worker
 * @param url - The API base URL
 * @returns true if the URL needs proxying (HTTP URLs when served over HTTPS)
 */
export function needsProxy(url: string): boolean {
  try {
    const urlObj = new URL(url);
    // If we're on HTTPS and the API is HTTP, we need to proxy
    // Also check if we're in development mode (localhost)
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isHttpApi = urlObj.protocol === 'http:';
    const isHttpsSite = window.location.protocol === 'https:';
    
    console.log('Proxy check:', { 
      url, 
      isLocalhost, 
      isHttpApi, 
      isHttpsSite, 
      needsProxy: !isLocalhost && isHttpsSite && isHttpApi 
    });
    
    return !isLocalhost && isHttpsSite && isHttpApi;
  } catch (error) {
    console.error('Error checking if proxy needed:', error);
    return false;
  }
}

/**
 * Transforms an API URL to use the proxy if needed
 * @param baseUrl - The base API URL
 * @param endpoint - The API endpoint path
 * @returns The transformed URL that can be used for fetch requests
 */
export function getProxiedApiUrl(baseUrl: string, endpoint: string = ''): string {
  try {
    const baseUrlObj = new URL(baseUrl);
    const fullUrl = new URL(endpoint, baseUrl);
    
    if (needsProxy(baseUrl)) {
      // Use our Cloudflare Worker proxy
      // Don't encode the URL, just pass it directly
      const proxyUrl = `/api/proxy/${fullUrl.toString()}`;
      console.log('Generated proxy URL:', { baseUrl, endpoint, proxyUrl });
      return proxyUrl;
    }
    
    const directUrl = fullUrl.toString();
    console.log('Using direct URL:', { baseUrl, endpoint, directUrl });
    return directUrl;
  } catch (error) {
    console.error('Error processing API URL:', error);
    const fallbackUrl = baseUrl + endpoint;
    console.log('Using fallback URL:', fallbackUrl);
    return fallbackUrl;
  }
}

/**
 * Creates a fetch request with proper headers and proxy support
 * @param baseUrl - The base API URL
 * @param endpoint - The API endpoint path
 * @param options - Fetch options
 * @returns Promise<Response>
 */
export async function fetchWithProxy(
  baseUrl: string, 
  endpoint: string = '', 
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
  
  // If we don't need proxy, try direct connection first
  if (!needsProxy(baseUrl)) {
    try {
      const directUrl = new URL(endpoint, baseUrl).toString();
      console.log('Fetching directly:', { baseUrl, endpoint, finalUrl: directUrl });
      const response = await fetch(directUrl, mergedOptions);
      console.log('Direct response:', { status: response.status, ok: response.ok });
      return response;
    } catch (error) {
      console.error('Direct fetch error:', error);
      throw error;
    }
  }
  
  // Use proxy for HTTP URLs on HTTPS
  const url = getProxiedApiUrl(baseUrl, endpoint);
  console.log('Fetching with proxy:', { baseUrl, endpoint, finalUrl: url });
  
  try {
    const response = await fetch(url, mergedOptions);
    console.log('Proxy response:', { status: response.status, ok: response.ok });
    
    // If proxy returns 404, it means the worker isn't deployed or route isn't matched
    if (response.status === 404) {
      console.warn('Proxy returned 404, worker may not be deployed. Trying direct connection...');
      throw new Error('Proxy not available (404)');
    }
    
    return response;
  } catch (error) {
    console.error('Proxy fetch error:', error);
    
    // If proxy fails, try direct connection as fallback
    try {
      const directUrl = new URL(endpoint, baseUrl).toString();
      console.log('Proxy failed, trying direct connection:', directUrl);
      const response = await fetch(directUrl, mergedOptions);
      console.log('Direct fallback response:', { status: response.status, ok: response.ok });
      return response;
    } catch (fallbackError) {
      console.error('Direct fallback also failed:', fallbackError);
      throw error; // Throw original proxy error
    }
  }
}
