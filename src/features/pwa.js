import { toast, refreshIcons } from '../lib/ui.js';
import { track } from '../lib/consent.js';

let installPrompt;

export function getTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  try { localStorage.setItem('mbtech.theme', dark ? 'dark' : 'light'); } catch {
    // Theme still applies for this visit when storage is unavailable.
  }

  document.querySelectorAll('.theme-icon').forEach((icon) => {
    icon.setAttribute('data-lucide', dark ? 'sun' : 'palette');
  });
  document.querySelectorAll('.theme-toggle').forEach((button) => {
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });

  document.getElementById('theme-color-meta')?.setAttribute('content', dark ? '#0b1220' : '#0056b3');
  refreshIcons();
}

export function toggleTheme() {
  track('theme_change', { theme: getTheme() === 'dark' ? 'light' : 'dark' });
  applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function updateInstallButtons() {
  // Install availability is handled by the chatbot offer, not persistent nav buttons.
}

export function canOfferAppInstall() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  return !standalone && (!!installPrompt || isIosDevice());
}

export async function installApp() {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    updateInstallButtons();
    return;
  }
  toast(isIosDevice()
    ? 'Tap Share, then choose "Add to Home Screen".'
    : 'Open your browser menu and choose "Add to Home screen" or "Install app".', 'info');
}

export function initPwaExperience() {
  applyTheme(getTheme());
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    updateInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    updateInstallButtons();
    track('app_install', { method: 'pwa' });
    toast('MBTECH was added to your home screen.');
  });
  updateInstallButtons();
}
