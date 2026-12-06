import { pageSeo, type PageKey, type PageSeo } from '@/content/seo';

type NavItem = {
  href: string;
  label: string;
};

const NAV_KEYS: readonly PageKey[] = ['about', 'prices', 'firstMassage', 'houseRules', 'contact'];

function toNavItem(key: PageKey): NavItem {
  const page: PageSeo = pageSeo[key];
  return { href: page.path, label: page.navLabel ?? page.title };
}

export const homeItem: NavItem = toNavItem('home');
export const navItems: readonly NavItem[] = NAV_KEYS.map(toNavItem);
export const privacyItem: NavItem = {
  href: pageSeo.privacy.path,
  label: pageSeo.privacy.title,
};
