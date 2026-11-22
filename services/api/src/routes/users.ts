import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { authenticate } from '../middleware/auth';

const router = Router();
const userController = new UserController();

router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/social-login', userController.socialLogin);
router.post('/refresh-token', authenticate, userController.refreshToken);
router.post('/promote-to-admin', authenticate, userController.promoteToAdmin);
router.get('/profile', authenticate, userController.getProfile);

export default router;
