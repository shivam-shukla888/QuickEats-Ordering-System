// Use the local Spring server during development and Render in production.
const fallback = import.meta.env.DEV
  ? 'http://localhost:8080'
  : 'https://quickeats-ordering-system.onrender.com';

const configured = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = (configured?.trim() || fallback).replace(/\/+$/, '');

// Vercel forwards REST requests. SockJS still connects to the API directly.
export const REST_URL = location.hostname === 'quickeats-sandy.vercel.app' ? location.origin : API_BASE_URL;
