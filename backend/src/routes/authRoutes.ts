import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as authService from '../services/authService';
import { loginSchema, signupSchema, updatePasswordSchema } from '../validators/schemas';

const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const payload = signupSchema.parse(req.body);
    const result = await authService.signupNormalUser(payload);
    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const payload = loginSchema.parse(req.body);
    const result = await authService.loginUser(payload);
    res.json({
      success: true,
      message: 'Logged in successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user!.userId);
    res.json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/password', authenticate, async (req, res, next) => {
  try {
    const payload = updatePasswordSchema.parse(req.body);
    await authService.updateUserPassword(
      req.user!.userId,
      payload.currentPassword,
      payload.newPassword
    );
    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, (_req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export default router;
