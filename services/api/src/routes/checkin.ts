import { Router } from 'express';
import { CheckInController } from '../controllers/CheckInController';
import { authenticate } from '../middleware/auth';

const router = Router();
const ctrl = new CheckInController();

router.post('/scan', authenticate, ctrl.scan);
router.get('/event/:eventId/history', authenticate, ctrl.getHistory);
router.get('/event/:eventId/stats', authenticate, ctrl.getStats);

export default router;
