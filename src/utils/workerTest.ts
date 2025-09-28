/**
 * Test utility to check if Cloudflare Worker is working
 */

export async function testWorkerProxy(): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log('Testing Cloudflare Worker proxy...');
    
    // Test a simple proxy request
    const testUrl = '/api/proxy/https://httpbin.org/get';
    console.log('Testing proxy with:', testUrl);
    
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    console.log('Worker test response:', {
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        message: `Worker proxy is working (Status: ${response.status})`,
        details: data
      };
    } else {
      const errorText = await response.text();
      return {
        success: false,
        message: `Worker proxy returned error (Status: ${response.status})`,
        details: errorText
      };
    }
    
  } catch (error) {
    console.error('Worker test failed:', error);
    return {
      success: false,
      message: `Worker test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error
    };
  }
}

// Test if the worker is handling basic API routes
export async function testWorkerApiRoutes(): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    console.log('Testing basic API routes...');
    
    // Test a basic API route
    const testUrl = '/api/test';
    console.log('Testing basic API route:', testUrl);
    
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    
    console.log('Basic API test response:', {
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    const data = await response.text();
    
    return {
      success: response.ok,
      message: `Basic API route ${response.ok ? 'working' : 'not working'} (Status: ${response.status})`,
      details: data
    };
    
  } catch (error) {
    console.error('Basic API test failed:', error);
    return {
      success: false,
      message: `Basic API test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: error
    };
  }
}
