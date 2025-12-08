
import { FacePPSettings } from '../types';

// Module A: Face++ Client
// Handles the raw API interactions
export class FacePlusPlusService {
  private static FACEPP_HOST_US = 'https://api-us.faceplusplus.com/facepp/v3';
  private static FACEPP_HOST_CN = 'https://api-cn.faceplusplus.com/facepp/v3';
  
  // Public CORS proxies to bypass browser restrictions. 
  // We cycle through them if one fails.
  // NOTE: We only use proxies that support POST requests with FormData.
  private static PROXY_LIST = [
      'https://corsproxy.io/?',
      'https://thingproxy.freeboard.io/fetch/',
  ];
  
  private static OUTER_ID = 'eagleeye_db'; // Simplified ID

  // Concurrency & Rate Limiting
  private static requestQueue: Promise<any> = Promise.resolve();
  private static lastRequestTime = 0;
  private static MIN_REQUEST_INTERVAL_MS = 1200; 
  
  // Initialization State
  private static _facesetReady = false;
  private static _initializationPromise: Promise<void> | null = null;

  private static getCredentials(): FacePPSettings | null {
    try {
        const settings = localStorage.getItem('eagleeye_settings');
        if (settings) {
            return JSON.parse(settings);
        }
    } catch (e) {
        console.error("Failed to parse settings:", e);
    }
    
    return {
        apiKey: '',
        apiSecret: '',
        useProxy: true,
        region: 'US'
    };
  }

  private static updateCredentials(updates: Partial<FacePPSettings>) {
      const current = this.getCredentials() || { apiKey: '', apiSecret: '', useProxy: true, region: 'US' };
      const updated = { ...current, ...updates };
      localStorage.setItem('eagleeye_settings', JSON.stringify(updated));
      console.log("System Settings Updated Automatically:", updates);
  }

  private static getHost(region?: 'US' | 'CN'): string {
      return region === 'CN' ? this.FACEPP_HOST_CN : this.FACEPP_HOST_US;
  }

  private static toFormData(params: Record<string, any>): FormData {
    const creds = this.getCredentials();
    if (!creds || !creds.apiKey || !creds.apiSecret) {
        throw new Error("API Credentials missing. Please configure API Key & Secret in Settings.");
    }

    const formData = new FormData();
    formData.append('api_key', creds.apiKey);
    formData.append('api_secret', creds.apiSecret);
    
    for (const key in params) {
      if (params[key] !== undefined && params[key] !== null) {
          formData.append(key, String(params[key]));
      }
    }
    return formData;
  }

  // Helper to convert File/Blob to Base64 (removes data: prefix)
  private static fileToBase64(file: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => {
              const res = reader.result as string;
              // Remove data:image/jpeg;base64, prefix
              // We split by comma and take the second part
              const base64 = res.split(',')[1];
              resolve(base64);
          };
          reader.onerror = error => reject(error);
      });
  }

  // Enforce Rate Limits by chaining promises
  private static async scheduleRequest<T>(fn: () => Promise<T>): Promise<T> {
      this.requestQueue = this.requestQueue.then(async () => {
          const now = Date.now();
          const timeSinceLast = now - this.lastRequestTime;
          if (timeSinceLast < this.MIN_REQUEST_INTERVAL_MS) {
              await new Promise(r => setTimeout(r, this.MIN_REQUEST_INTERVAL_MS - timeSinceLast));
          }
          this.lastRequestTime = Date.now();
      }).catch(() => {});

      return this.requestQueue.then(fn);
  }

  // Helper for fetch with timeout
  private static async fetchWithTimeout(url: string, options: RequestInit, timeout = 10000): Promise<Response> {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      try {
          const response = await fetch(url, { ...options, signal: controller.signal });
          clearTimeout(id);
          return response;
      } catch (e) {
          clearTimeout(id);
          throw e;
      }
  }

  // Safe Fetch with Retry, Auto-Region, and Multi-Proxy
  private static async safeFetch(endpoint: string, formData: FormData, retryCount = 0, proxyIndex = 0): Promise<any> {
    return this.scheduleRequest(async () => {
        const creds = this.getCredentials();
        const useProxy = creds?.useProxy ?? true;
        const region = creds?.region || 'US';

        const host = this.getHost(region);
        const targetUrl = `${host}${endpoint}`;
        
        // Select Proxy
        let url = targetUrl;
        if (useProxy) {
            const currentProxy = this.PROXY_LIST[proxyIndex % this.PROXY_LIST.length];
            url = `${currentProxy}${encodeURIComponent(targetUrl)}`;
        }

        try {
            if (retryCount === 0) console.log(`[Face++] POST ${endpoint} [${region}] via ${useProxy ? `Proxy(${proxyIndex})` : 'Direct'}`);
            
            const res = await this.fetchWithTimeout(url, { method: 'POST', body: formData });
            
            // Safe JSON Parse
            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                // If HTML returned (proxy error page), throw specific error to trigger proxy rotation
                if (text.trim().startsWith('<')) {
                    console.warn(`[Face++] Proxy ${proxyIndex} returned HTML (likely error page).`);
                    throw new Error("PROXY_ERROR_HTML");
                }
                throw new Error("Invalid JSON response from API");
            }
            
            // API Error Handling
            if (data.error_message) {
                const errMsg = data.error_message;

                // 1. Concurrency
                if (errMsg === 'CONCURRENCY_LIMIT_EXCEEDED' && retryCount < 3) {
                    console.warn(`Rate limit hit. Retrying in 2s... (${retryCount + 1}/3)`);
                    await new Promise(r => setTimeout(r, 2000 * (retryCount + 1)));
                    return this.safeFetch(endpoint, formData, retryCount + 1, proxyIndex);
                }

                // 2. Auth Error (Auto-Region)
                if (errMsg === 'AUTHENTICATION_ERROR' && retryCount === 0) {
                    console.warn(`Auth failed on ${region}. Attempting region switch...`);
                    const newRegion = region === 'US' ? 'CN' : 'US';
                    this.updateCredentials({ region: newRegion });
                    return this.safeFetch(endpoint, formData, retryCount + 1, proxyIndex);
                }

                if (errMsg === 'INVALID_OUTER_ID') throw new Error('INVALID_OUTER_ID');
                
                throw new Error(`API Error: ${errMsg}`);
            }
            
            return data;

        } catch (e: any) {
            // Handle Proxy/Network Failures by rotating proxy
            // We check for timeout (AbortError), network error, or proxy error
            const isNetworkError = e.name === 'AbortError' || e.message === 'PROXY_ERROR_HTML' || e.message.includes('Failed to fetch') || e.name === 'TypeError';

            if (useProxy && isNetworkError) {
                if (proxyIndex < this.PROXY_LIST.length - 1) {
                    console.warn(`Proxy ${proxyIndex} failed or timed out. Switching to backup proxy...`);
                    return this.safeFetch(endpoint, formData, retryCount, proxyIndex + 1);
                }
                 throw new Error("Connection Failed: All Proxies unreachable. Disable 'Proxy' in Settings and install a CORS Extension.");
            }
            
            if (e.message === 'INVALID_OUTER_ID') throw e;
            if (e.message.startsWith('API Error')) throw e;

            throw e;
        }
    });
  }

  // Logic to process image inputs for FormData
  private static async prepareImageFormData(imageFile: File | Blob | string, params: Record<string, any> = {}): Promise<FormData> {
      const formData = this.toFormData(params);
      try {
        if (typeof imageFile === 'string') {
            // Check if it's already a data URI
            if (imageFile.startsWith('data:')) {
                formData.append('image_base64', imageFile.split(',')[1]);
            } else if (imageFile.startsWith('http')) {
                // It's a URL.
                try {
                   const creds = this.getCredentials();
                   const useProxy = creds?.useProxy ?? true;
                   // Use first proxy for simple GET if needed
                   const proxy = this.PROXY_LIST[0]; 
                   const fetchUrl = useProxy ? `${proxy}${encodeURIComponent(imageFile)}` : imageFile;
                   
                   const res = await fetch(fetchUrl);
                   const blob = await res.blob();
                   const base64 = await this.fileToBase64(blob);
                   formData.append('image_base64', base64);
                } catch (e) {
                   console.warn("Failed to fetch image client-side, falling back to direct image_url param", e);
                   formData.append('image_url', imageFile);
                }
            } else {
                formData.append('image_base64', imageFile);
            }
        } else {
            const base64 = await this.fileToBase64(imageFile);
            formData.append('image_base64', base64);
        }
    } catch (e) {
        console.error("Image processing failed:", e);
        throw new Error("Failed to process image for upload.");
    }
    return formData;
  }

  // 1. DETECT API
  static async detectFace(imageFile: File | Blob | string): Promise<string> {
    const formData = await this.prepareImageFormData(imageFile);
    const data = await this.safeFetch('/detect', formData);
    
    if (!data.faces || data.faces.length === 0) {
        throw new Error("No face detected. Please ensure the subject is facing the camera and well-lit.");
    }
    return data.faces[0].face_token;
  }

  // 1b. DETECT & ANALYZE (New)
  // Returns face token AND biometric attributes
  static async detectFaceAndAnalyze(imageFile: File | Blob | string): Promise<{token: string, attributes: any}> {
    const formData = await this.prepareImageFormData(imageFile, {
        return_attributes: 'gender,age,emotion'
    });
    const data = await this.safeFetch('/detect', formData);
    
    if (!data.faces || data.faces.length === 0) {
        throw new Error("No face detected. Please ensure the subject is facing the camera and well-lit.");
    }
    return {
        token: data.faces[0].face_token,
        attributes: data.faces[0].attributes
    };
  }

  // 2. FACESET APIs (Database)
  static async ensureFaceset(): Promise<void> {
    if (this._facesetReady) return;
    if (this._initializationPromise) return this._initializationPromise;

    this._initializationPromise = (async () => {
        try {
            const formData = this.toFormData({ outer_id: this.OUTER_ID });
            await this.safeFetch('/faceset/getdetail', formData);
            console.log("Faceset Verified.");
            this._facesetReady = true;
        } catch (e: any) {
            const errMsg = e.message;
            if (errMsg.includes('INVALID_OUTER_ID') || errMsg.includes('FACESET_NOT_EXIST')) {
                console.log("Faceset missing. Creating...");
                try {
                    const createParams = this.toFormData({ 
                        outer_id: this.OUTER_ID, 
                        display_name: "EagleEye_DB" 
                    });
                    await this.safeFetch('/faceset/create', createParams);
                    console.log("Faceset Created.");
                    this._facesetReady = true;
                } catch (createErr: any) {
                    if (createErr.message.includes('CONCURRENCY_LIMIT_EXCEEDED')) {
                         throw createErr;
                    }
                    console.error("Failed to create faceset:", createErr);
                    throw createErr;
                }
            } else {
                throw e;
            }
        } finally {
            this._initializationPromise = null;
        }
    })();

    return this._initializationPromise;
  }

  static async addFaceToFaceset(faceToken: string): Promise<void> {
    await this.ensureFaceset();
    const formData = this.toFormData({
        outer_id: this.OUTER_ID,
        face_tokens: faceToken
    });
    await this.safeFetch('/faceset/addface', formData);
  }

  // 3. SEARCH API
  static async searchFace(faceToken: string): Promise<any> {
    await this.ensureFaceset();
    const formData = this.toFormData({
        face_token: faceToken,
        outer_id: this.OUTER_ID,
        return_result_count: 5
    });
    return await this.safeFetch('/search', formData);
  }
}
