import { Request, Response, NextFunction } from 'express';
import { AuthUser } from '../types';

/**
 * Mock Authentication Middleware
 *
 * In development/testing, reads the desired role from:
 *   1. X-Mock-Role header  (e.g. "admin" | "staff")
 *   2. MOCK_ROLE env var
 *   3. Defaults to "staff"
 *
 * Replace this with real JWT verification in production.
 */
export function mockAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const headerRole = req.headers['x-mock-role'] as string | undefined;
  const envRole    = process.env.MOCK_ROLE || 'staff';
  const rawRole    = (headerRole || envRole).toLowerCase();

  const role: 'admin' | 'staff' = rawRole === 'admin' ? 'admin' : 'staff';

  const user: AuthUser = {
    id:       role === 'admin' ? 'USR001' : 'USR002',
    username: role === 'admin' ? 'admin@mahidol.ac.th' : 'staff@mahidol.ac.th',
    role,
  };

  req.user = user;
  next();
}

/**
 * Role guard – restricts a route to admin only.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Forbidden: Admin access required.' });
    return;
  }
  next();
}
