import { Router } from 'express';
import { OrganizerController } from '../controllers/OrganizerController';
import { authenticate } from '../middleware/auth';

const router = Router();
const ctrl = new OrganizerController();

router.get('/:eventId/dashboard', authenticate, ctrl.getDashboard);
router.get('/:eventId/sales-chart', authenticate, ctrl.getSalesChart);
router.get('/:eventId/ai-insights', authenticate, ctrl.getAiInsights);

export default router;
