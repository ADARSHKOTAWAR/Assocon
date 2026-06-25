import { Router } from 'express';
import { getApplications, getApplicationById, updateApplicationStatus } from '../controllers/platform.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { platformAdminGuard } from '../middlewares/role.middleware.js';

const router = Router();

// Protect all routes with authentication and role restrictions
router.use(authMiddleware as any);
router.use(platformAdminGuard as any);

router.get('/applications', getApplications);
router.get('/applications/:id', getApplicationById);
router.post('/applications/:id/status', updateApplicationStatus);

export default router;
