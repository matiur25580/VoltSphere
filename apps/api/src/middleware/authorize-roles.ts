import type { NextFunction, Request, Response } from 'express';
export const ORGANIZATION_ROLE_PERMISSIONS = {
  owner: ['organization:read','organization:write','members:read','members:write','energy:read','energy:write'],
  admin: ['organization:read','organization:write','members:read','members:write','energy:read','energy:write'],
  energy_manager: ['organization:read','members:read','energy:read','energy:write'],
  analyst: ['organization:read','members:read','energy:read'],
  viewer: ['organization:read','members:read','energy:read']
} as const;
export function hasPermission(role: string, permission: string): boolean {
  return role in ORGANIZATION_ROLE_PERMISSIONS && (ORGANIZATION_ROLE_PERMISSIONS as Record<string, readonly string[]>)[role]?.includes(permission) === true;
}
export function authorizeRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.tenant || !roles.includes(req.tenant.role)) { res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Your organization role cannot perform this action.' } }); return; }
    next();
  };
}
