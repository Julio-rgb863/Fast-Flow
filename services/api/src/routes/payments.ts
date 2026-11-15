import { Router } from 'express';
import { PaymentController } from '../controllers/PaymentController';
import { authenticate } from '../middleware/auth';

const router = Router();
const paymentController = new PaymentController();

router.post('/pix', authenticate, paymentController.createPixPayment);
router.post('/preference', authenticate, paymentController.createPreference);
router.get('/status/:paymentId', authenticate, paymentController.checkPaymentStatus);
router.post('/webhook', paymentController.webhook);

export default router;
