import logo from '../assets/logo.png';
import P1 from '../assets/P1.webp';
import P2 from '../assets/P2.webp';
import P3 from '../assets/P3.webp';
import P5 from '../assets/P5.webp';
import P6 from '../assets/P6.webp';
import P7 from '../assets/P7.webp';
import googleCalendar from '../assets/google-calendar.webp';
import whatsapp from '../assets/whatsapp.webp';
import bannerGreen from '../assets/banner-green.webp';
import bannerPurple from '../assets/banner-purple.webp';
import bannerRed from '../assets/banner-red.webp';
import bannerWhite from '../assets/banner-white.webp';
import bannerYellow from '../assets/banner-yellow.webp';

const iconFiles = import.meta.glob('../assets/icons/*.webp', { eager: true, import: 'default' });
const avatarFiles = import.meta.glob('../assets/avatars/*.webp', { eager: true, import: 'default' });

const byName = (files) =>
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', '.png'), url])
  );

/** Keys keep the original "C1.png" / "A1.png" naming so existing database values still resolve. */
export const SERVICE_ICONS = byName(iconFiles);
export const AVATARS = byName(avatarFiles);
export const iconFor = (key) => SERVICE_ICONS[key] || SERVICE_ICONS['C1.png'];
export const avatarFor = (key) => AVATARS[key] || AVATARS['A1.png'];

export const art = { logo, P1, P2, P3, P5, P6, P7, googleCalendar, whatsapp };

export const THEMES = {
  indigo: { id: 'indigo', label: 'Violet', accent: '#6C47FF', from: '#1e104f', to: '#4338ca', banner: bannerPurple },
  emerald: { id: 'emerald', label: 'Emerald', accent: '#059669', from: '#052e16', to: '#065f46', banner: bannerGreen },
  rose: { id: 'rose', label: 'Rose', accent: '#e11d48', from: '#4c0519', to: '#9f1239', banner: bannerRed },
  amber: { id: 'amber', label: 'Amber', accent: '#d97706', from: '#451a03', to: '#92400e', banner: bannerYellow },
  slate: { id: 'slate', label: 'Slate', accent: '#334155', from: '#020617', to: '#1e293b', banner: bannerWhite },
};
export const themeFor = (id) => THEMES[id] || THEMES.indigo;
