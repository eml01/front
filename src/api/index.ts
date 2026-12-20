import { isPayrollLockRefusal, showPayrollLockRefusal } from '@/components/PayrollLockRefusal';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions extends RequestInit {
  method?: HttpMethod;
  headers?: HeadersInit;
  body?: BodyInit;
  responseType?: 'json' | 'blob' | 'arraybuffer';
  isPublic?: boolean;
}

interface ApiResponse<T> {
  response: T;
  status: number;
  headers: Headers;
}

// Fired when a request sent with a token gets a 401; src/index.tsx signs the user out on it.
export const UNAUTHORIZED_EVENT = 'shyfter:unauthorized';

const api = async <T>(endpoint: string, options: ApiOptions = {}): Promise<ApiResponse<T>> => {
  const url = new URL(`${process.env.REACT_APP_API_URL_V4}/${endpoint}`);
  const departmentId = sessionStorage.getItem('activeDepartmentId') || localStorage.getItem('activeDepartmentId');

  // The active department is only a default. A caller that names its own - a report download
  // reads the department out of the notification that stored it, which need not be the one on
  // screen - would otherwise send the parameter twice with two different values.
  if (departmentId && !options.isPublic && !url.searchParams.has('departmentId')) {
    url.searchParams.append('departmentId', departmentId);
  }

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const token = localStorage.getItem('accessToken');
  const impersonateToken = sessionStorage.getItem('impersonateToken');

  const authenticated = !options.isPublic && !!(token || impersonateToken);

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers || {}),
      ...(authenticated ? { Authorization: `Bearer ${impersonateToken || token}` } : {}),
    },
  };

  try {
    const res = await fetch(url.toString(), config);

    const isBlob = options.responseType === 'blob';

    // Un 200 sans corps arrive (une suppression, un no-content mal etiquete) : le lire
    // comme du JSON jetait une erreur de syntaxe, que l'appelant prenait pour un echec.
    const readBody = async () => {
      const text = await res.text();

      return text === '' ? {} : JSON.parse(text);
    };

    const responseData = isBlob ? await res.blob() : res.status !== 204 ? await readBody() : {};

    if (!res.ok) {
      if (res.status === 401 && authenticated) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }

      // Periode verrouillee pour la paie : le refus s'explique, il ne doit pas
      // se perdre dans un appelant qui ignore l'erreur.
      if (res.status === 423 && isPayrollLockRefusal(responseData)) {
        showPayrollLockRefusal(responseData);
      }

      const error = new Error(`HTTP error! status: ${res.status}`);
      (error as any).response = responseData;
      (error as any).status = res.status;
      throw error;
    }

    return {
      response: responseData as T,
      status: res.status,
      headers: res.headers,
    };
  } catch (error) {
    throw error;
  }
};

export default api;
