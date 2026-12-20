import i18n from '@/i18n';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions extends RequestInit {
  method?: HttpMethod;
  headers?: HeadersInit;
  body?: BodyInit;
  responseType?: 'json' | 'blob' | 'stream';
}

interface ApiResponse<T> {
  response: T;
  status: number;
  headers: Headers;
  rawResponse?: Response;
}

export type RecruitmentApiErrorResponse = {
  message?: string;
  /** Why a 403 was refused: pack_required, forbidden_platform or forbidden_department. */
  code?: string;
  errors?: Record<string, string[]>;
} | null;

export type RecruitmentApiError = Error & {
  status: number;
  response: RecruitmentApiErrorResponse;
};

const recruitmentApi = async <T>(endpoint: string, options: ApiOptions = {}): Promise<ApiResponse<T>> => {
  const url = new URL(`${process.env.REACT_APP_RECRUITMENT_API_URL}/${endpoint}`);

  const isFormData = options.body instanceof FormData;
  // The recruitment API picks the language of everything it writes in its
  // answer (question labels, job content) from Accept-Language. Left to the
  // browser it reports whatever the machine is set to, which is how a Dutch
  // account read its own questions in French. Send the language the page is
  // actually showing instead.
  const defaultHeaders: HeadersInit = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    Accept: 'application/json',
    'Accept-Language': (i18n.language || 'en').slice(0, 2),
  };

  const token = localStorage.getItem('accessToken');
  const impersonateToken = sessionStorage.getItem('impersonateToken');

  const userHeaders = options.headers || {};
  const headersWithoutContentType = isFormData
    ? Object.fromEntries(Object.entries(userHeaders).filter(([key]) => key.toLowerCase() !== 'content-type'))
    : userHeaders;

  const isPublic = endpoint.startsWith('public/');
  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(!isPublic && (token || impersonateToken) ? { Authorization: `Bearer ${impersonateToken || token}` } : {}),
      ...headersWithoutContentType,
    },
  };

  const res = await fetch(url.toString(), config);

  const isBlob = options.responseType === 'blob';
  const isStream = options.responseType === 'stream';
  const responseData = isBlob
    ? await res.blob()
    : isStream || res.status === 204
    ? {}
    : res.ok
    ? await res.json()
    : await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error(`HTTP error! status: ${res.status}`) as RecruitmentApiError;
    error.response = responseData as RecruitmentApiErrorResponse;
    error.status = res.status;
    throw error;
  }

  return {
    response: (isStream ? (res.body as unknown) : responseData) as T,
    status: res.status,
    headers: res.headers,
    rawResponse: res,
  };
};

export default recruitmentApi;
