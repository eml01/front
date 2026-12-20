import { UNAUTHORIZED_EVENT } from '@/api';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions extends RequestInit {
  method?: HttpMethod;
  headers?: HeadersInit;
  body?: BodyInit;
  responseType?: 'json' | 'blob' | 'stream';
  /** Another API than V3's, e.g. `process.env.REACT_APP_API_URL_V4` for a V4 stream. */
  baseUrl?: string;
}

interface ApiResponse<T> {
  response: T;
  status: number;
  headers: Headers;
  rawResponse?: Response;
}

const apiV3 = async <T>(endpoint: string, { baseUrl, ...options }: ApiOptions = {}): Promise<ApiResponse<T>> => {
  const url = new URL(`${baseUrl ?? process.env.REACT_APP_API_URL}/${endpoint}`);
  const departmentId = sessionStorage.getItem('activeDepartmentId') || localStorage.getItem('activeDepartmentId');

  if (departmentId) {
    url.searchParams.append('departmentId', departmentId);
  }

  const isFormData = options.body instanceof FormData;
  const defaultHeaders: HeadersInit = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    Accept: 'application/json',
  };

  const token = localStorage.getItem('accessToken');
  const impersonateToken = sessionStorage.getItem('impersonateToken');

  const userHeaders = options.headers || {};
  const headersWithoutContentType = isFormData
    ? Object.fromEntries(Object.entries(userHeaders).filter(([key]) => key.toLowerCase() !== 'content-type'))
    : userHeaders;

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...headersWithoutContentType,
      ...(token || impersonateToken ? { Authorization: `Bearer ${impersonateToken || token}` } : {}),
    },
  };

  try {
    const res = await fetch(url.toString(), config);

    const isBlob = options.responseType === 'blob';

    const isStream = options.responseType === 'stream';
    // Un corps vide n'est pas une panne : plusieurs controleurs V3 repondent 200 sans
    // rien ecrire (la suppression d'une dimona, par exemple), et `res.json()` jetait
    // alors une erreur de syntaxe que l'appelant lisait comme un echec.
    const readBody = async () => {
      const text = await res.text();

      return text === '' ? {} : JSON.parse(text);
    };

    const responseData = isBlob ? await res.blob() : isStream ? null : res.status !== 204 ? await readBody() : {};

    if (!res.ok) {
      if (res.status === 401 && (token || impersonateToken)) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }

      const error = new Error(`HTTP error! status: ${res.status}`);
      (error as any).response = responseData;
      (error as any).status = res.status;
      throw error;
    }

    return {
      response: (isStream ? (res.body as unknown) : responseData) as T,
      status: res.status,
      headers: res.headers,
      rawResponse: res,
    };
  } catch (error) {
    throw error;
  }
};

export default apiV3;
