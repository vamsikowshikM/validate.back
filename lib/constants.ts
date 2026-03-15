export const CORS_HEADERS = {
  get 'Access-Control-Allow-Origin'() {
    return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  },
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Credentials': 'true',
};
