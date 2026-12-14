import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as adminService from '../services/adminService';
import { SortOrder } from '../types';
import { AppError } from '../utils/errors';
import { createStoreSchema, createUserSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, requireRole('SYSTEM_ADMIN'));

router.get('/dashboard', async (_req, res, next) => {
  try {
    const stats = await adminService.getAdminDashboardStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await adminService.listUsersForAdmin(
      {
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        email: typeof req.query.email === 'string' ? req.query.email : undefined,
        address: typeof req.query.address === 'string' ? req.query.address : undefined,
        role: typeof req.query.role === 'string' ? req.query.role : undefined,
      },
      typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      req.query.sortOrder === 'desc' ? 'desc' : ('asc' as SortOrder)
    );
    res.json({
      success: true,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const payload = createUserSchema.parse(req.body);
    const user = await adminService.createUserByAdmin(payload);
    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user ID.', 400);
    }
    const user = await adminService.getUserDetailForAdmin(userId);
    res.json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/stores', async (req, res, next) => {
  try {
    const stores = await adminService.listStoresForAdmin(
      {
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        email: typeof req.query.email === 'string' ? req.query.email : undefined,
        address: typeof req.query.address === 'string' ? req.query.address : undefined,
      },
      typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      req.query.sortOrder === 'desc' ? 'desc' : ('asc' as SortOrder)
    );
    res.json({
      success: true,
      data: { stores },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/stores', async (req, res, next) => {
  try {
    const payload = createStoreSchema.parse(req.body);
    const store = await adminService.createStoreByAdmin(payload);
    res.status(201).json({
      success: true,
      message: 'Store created successfully.',
      data: { store },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
