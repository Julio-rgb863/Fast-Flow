import { Router } from 'express';
import { TicketBatchController } from '../controllers/TicketBatchController';
import { authenticate } from '../middleware/auth';

const router = Router();
const ctrl = new TicketBatchController();

router.post('/', authenticate, ctrl.create);
router.get('/event/:eventId', ctrl.getByEvent);
router.get('/event/:eventId/active', ctrl.getActiveBatch);
router.put('/:id', authenticate, ctrl.update);
router.delete('/:id', authenticate, ctrl.delete);

export default router;
