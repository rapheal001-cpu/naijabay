export function normalizeError(error) {
  const data = error?.response?.data;
  const status = error?.response?.status || 0;

  let message = 'Something went wrong. Please try again.';
  if (typeof data === 'string' && data) message = data;
  else if (data && typeof data === 'object') {
    message = data.detail || data.error || data.message || message;
  } else if (error?.message) message = error.message;

  const code = (data && typeof data === 'object' && data.code) || `HTTP_${status || 'NETWORK'}`;

  return {
    code,
    message,
    status,
    fieldErrors: data && typeof data === 'object' && !Array.isArray(data) ? data : null,
  };
}
