export const ADMIN_PORTAL_HOST = 'admin3253.engaseel-lab.online';
export const ADMIN_PORTAL_URL = `https://${ADMIN_PORTAL_HOST}`;
export const SECRET_ADMIN_PATH = '/rqeebpro-labs';
export const MAIN_STUDENT_URL = 'https://engaseel-lab.online';

export function isAdminPortalContext(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();

  if (host === ADMIN_PORTAL_HOST || host.startsWith('admin3253.')) {
    return true;
  }

  // Secret owner admin path /rqeebpro-labs and legacy /admin3253
  if (
    path === SECRET_ADMIN_PATH ||
    path.startsWith(`${SECRET_ADMIN_PATH}/`) ||
    path === '/admin3253' ||
    path.startsWith('/admin3253/')
  ) {
    return true;
  }

  return false;
}

export function getStudentPortalOrigin(): string {
  if (typeof window === 'undefined') return MAIN_STUDENT_URL;
  const { protocol, host } = window.location;
  const lowerHost = host.toLowerCase();

  if (lowerHost === ADMIN_PORTAL_HOST) {
    return MAIN_STUDENT_URL;
  }
  if (lowerHost.startsWith('admin3253.')) {
    return `${protocol}//${host.slice('admin3253.'.length)}`;
  }

  return `${protocol}//${host}`;
}
