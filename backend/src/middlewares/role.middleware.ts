import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware.js';

export const platformAdminGuard = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.platformRole !== 'PlatformAdmin') {
    res.status(403).json({ status: 'fail', error: 'Forbidden. Platform Admin access required.' });
    return;
  }
  next();
};
