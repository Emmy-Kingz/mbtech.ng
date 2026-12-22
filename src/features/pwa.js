import { toast, refreshIcons } from '../lib/ui.js';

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
  applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function updateInstallButtons() {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  document.querySelectorAll('[data-install-app]').forEach((button) => {
    const available = !standalone && (!!installPrompt || isIosDevice());
    button.classList.toggle('hidden', !available);
    if (available) button.classList.add('flex');
  });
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
    toast('MBTECH was added to your home screen.');
  });
  updateInstallButtons();
}
