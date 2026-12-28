// Central runtime configuration. Everything here is a PUBLIC client identifier.
// Override per-environment with VITE_* variables (see .env.example).
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDRkEVsI2swGV5cgn_0gMHTIWUbLhsacfY',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'mbtechstore-17984.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'mbtechstore-17984',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'mbtechstore-17984.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1083008774596',
  appId: env.VITE_FIREBASE_APP_ID || '1:1083008774596:web:110b651c6426116ed43491',
};

export const APP_ID = 'mbtech-public-store';
export const PAYSTACK_KEY = env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_live_6b255b359bbbf6aaf5a69d03d2262f0bd60b7e3c';
export const WHATSAPP_NUM = env.VITE_WHATSAPP_NUMBER || '2347084672771';
export const GA_ID = env.VITE_GA_ID || 'G-213C6T6EJ0';
export const FB_PIXEL_ID = env.VITE_FB_PIXEL_ID || '1973713946881967';
export const SITE_URL = env.VITE_SITE_URL || 'https://mbtech.com.ng';
export const FIREBASE_APPCHECK_SITE_KEY = env.VITE_FIREBASE_APPCHECK_SITE_KEY || '';
export const GOOGLE_SITE_VERIFICATION = env.VITE_GOOGLE_SITE_VERIFICATION || '';
export const BING_SITE_VERIFICATION = env.VITE_BING_SITE_VERIFICATION || '';

export const COLLECTIONS = {
  products: 'mbtech_products',
  courses: 'mbtech_courses',
  updates: 'mbtech_updates',
  events: 'mbtech_events',
  gigs: 'mbtech_gigs',
  orders: 'mbtech_orders',
  leads: 'mbtech_connect_leads',
  users: 'mbtech_users',
  notes: 'mbtech_crm_notes',
  chatFollowups: 'mbtech_chat_followups',
};
