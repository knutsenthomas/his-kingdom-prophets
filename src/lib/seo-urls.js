export const SITE_ORIGIN = 'https://www.hkpc.no';

export function canonicalUrlFor(pathname = '/') {
  const [path] = pathname.split(/[?#]/, 1);
  return SITE_ORIGIN + '/' + path.replace(/^\/+|\/+$/g, '');
}
