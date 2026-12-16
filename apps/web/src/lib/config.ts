// Site-wide configuration. Values come from env so the client can change them without code edits.
const env = import.meta.env;

export const site = {
  name: 'Kaieteur El Dorado',
  short: 'Kaieteur',
  tagline: 'Nature Inspires a Brighter Tomorrow',
  description:
    'Kaieteur is a global nature community. Discover breathtaking destinations, meet like-minded people, join communities and plan trips that make a positive impact.',
  apiUrl: (env.PUBLIC_API_URL as string | undefined) || 'http://localhost:8787',
  appStoreUrl: (env.PUBLIC_APP_STORE_URL as string | undefined) || '',
  playStoreUrl: (env.PUBLIC_PLAY_STORE_URL as string | undefined) || '',
  contact: {
    email: (env.PUBLIC_CONTACT_EMAIL as string | undefined) || 'info@kaieteur.uk',
    phone: (env.PUBLIC_CONTACT_PHONE as string | undefined) || '+44 20 7946 0958',
    partnerships: (env.PUBLIC_PARTNERSHIPS_EMAIL as string | undefined) || 'info@kaieteur.uk',
    address: '123 Explorer Lane, London, UK, SW1A 1AA',
    hours: 'Available 9AM – 9PM (GMT)',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=London+SW1A+1AA',
  },
  social: [
    { label: 'Facebook', href: 'https://facebook.com', icon: 'facebook' },
    { label: 'Instagram', href: 'https://instagram.com', icon: 'instagram' },
    { label: 'X', href: 'https://x.com', icon: 'x' },
    { label: 'YouTube', href: 'https://youtube.com', icon: 'youtube' },
    { label: 'LinkedIn', href: 'https://linkedin.com', icon: 'linkedin' },
  ],
} as const;

export const nav = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/features', label: 'Features' },
  { href: '/communities', label: 'Communities' },
  { href: '/trips-events', label: 'Trips & Events' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
] as const;

export const helpLinks = [
  { href: '/delete-account', label: 'Delete your account' },
  { href: '/faq', label: 'FAQs' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/guidelines', label: 'Community Guidelines' },
  { href: '/support', label: 'Support Centre' },
] as const;

/** Store buttons go to the real store when configured, otherwise to /download. */
export const storeHref = (store: 'apple' | 'google') =>
  (store === 'apple' ? site.appStoreUrl : site.playStoreUrl) || `/download?store=${store}`;
