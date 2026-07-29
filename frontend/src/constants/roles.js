export const ROLES = {
  USER: 'user',
  MANAGER: 'manager',
  ADMIN: 'admin'
};

export const ROLE_LABELS = {
  [ROLES.USER]: 'Khach hang',
  [ROLES.MANAGER]: 'Quan ly',
  [ROLES.ADMIN]: 'Quan tri vien'
};

export const DEFAULT_ROLE = ROLES.USER;

export const ROUTE_PERMISSIONS = {
  '/admin': [ROLES.ADMIN],
  '/manager': [ROLES.ADMIN, ROLES.MANAGER]
};

