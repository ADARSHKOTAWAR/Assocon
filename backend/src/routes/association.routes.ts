import { Router } from 'express';
import { applyAssociation, checkSlugAvailability } from '../controllers/association.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = Router();

// Protected onboarding routes
router.post('/apply', authMiddleware as any, applyAssociation);
router.get('/check-slug/:slug', authMiddleware as any, checkSlugAvailability);

export default router;
