import { Router } from 'express';
import { rangeHandler, stepsHandler, weightHandler } from '../controllers/statsController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { statsRangeSchema, stepsSchema, weightSchema } from '../validators/stats.js';

const router = Router();

router.use(requireAuth);
router.get('/', validate(statsRangeSchema, 'query'), rangeHandler);
router.put('/steps', validate(stepsSchema), stepsHandler);
router.put('/weight', validate(weightSchema), weightHandler);

export default router;
