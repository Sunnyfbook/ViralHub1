/**
 * Test utility for debugging API connections
 */

export async function testApiConnection(apiBaseUrl: string, endpoint: string = '/api/health'): Promise<{
  success: boolean;
  method: string;
  url: string;
  status?: number;
  error?: string;
  response?: any;
}> {
  console.log('Testing API connection:', { apiBaseUrl, endpoint });
  
  try {
    // Test direct connection first
    const directUrl = new URL(endpoint, apiBaseUrl).toString();
    console.log('Testing direct connection to:', directUrl);
    
    const response = await fetch(directUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    const result = {
      success: response.ok,
      method: 'direct',
      url: directUrl,
      status: response.status,
    };
    
    if (response.ok) {
      try {
        result.response = await response.json();
      } catch {
        result.response = await response.text();
      }
    }
    
    console.log('Direct connection result:', result);
    return result;
    
  } catch (error) {
    console.error('Direct connection failed:', error);
    
    // Test proxy connection
    try {
      const proxyUrl = `/api/proxy/${new URL(endpoint, apiBaseUrl).toString()}`;
      console.log('Testing proxy connection to:', proxyUrl);
      
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });
      
      const result = {
        success: response.ok,
        method: 'proxy',
        url: proxyUrl,
        status: response.status,
      };
      
      if (response.ok) {
        try {
          result.response = await response.json();
        } catch {
          result.response = await response.text();
        }
      } else {
        result.error = await response.text();
      }
      
      console.log('Proxy connection result:', result);
      return result;
      
    } catch (proxyError) {
      console.error('Proxy connection also failed:', proxyError);
      return {
        success: false,
        method: 'both_failed',
        url: apiBaseUrl + endpoint,
        error: `Direct: ${error instanceof Error ? error.message : 'Unknown'}, Proxy: ${proxyError instanceof Error ? proxyError.message : 'Unknown'}`,
      };
    }
  }
}

// Test the specific API URL you mentioned
export async function testLunesApi(): Promise<void> {
  console.log('Testing Lunes API connection...');
  const result = await testApiConnection('http://node64.lunes.host:3131', '/api/health');
  console.log('Lunes API test result:', result);
  return result;
}
