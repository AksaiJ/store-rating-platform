import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as ownerService from '../services/ownerService';
import { SortOrder } from '../types';

const router = Router();

router.use(authenticate, requireRole('STORE_OWNER'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const storeId =
      typeof req.query.storeId === 'string' && req.query.storeId.trim()
        ? Number(req.query.storeId)
        : undefined;

    const sortOrder: SortOrder | undefined =
      req.query.sortOrder === 'asc'
        ? 'asc'
        : req.query.sortOrder === 'desc'
          ? 'desc'
          : undefined;

    const dashboard = await ownerService.getStoreOwnerDashboard(
      req.user!.userId,
      typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortOrder,
      storeId
    );
    res.json({
      success: true,
      data: dashboard,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
