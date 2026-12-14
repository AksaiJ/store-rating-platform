import express, { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as storeService from '../services/storeService';
import { SortOrder } from '../types';
import { AppError } from '../utils/errors';
import { submitRatingSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, requireRole('NORMAL_USER'));

router.get('/', async (req, res, next) => {
  try {
    const stores = await storeService.listStoresForNormalUser(
      req.user!.userId,
      {
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        address: typeof req.query.address === 'string' ? req.query.address : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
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

async function handleRateStore(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      throw new AppError('Invalid store ID.', 400);
    }
    const { rating } = submitRatingSchema.parse(req.body);
    const result = await storeService.upsertUserRating(req.user!.userId, storeId, rating);
    res.json({
      success: true,
      message: 'Rating saved successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

router.post('/:storeId/rating', handleRateStore);
router.put('/:storeId/rating', handleRateStore);

export default router;
