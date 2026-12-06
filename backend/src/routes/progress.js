import { Router } from 'express';
import { suggestionsHandler, weekHandler } from '../controllers/progressController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { progressQuerySchema, progressSuggestionsSchema } from '../validators/progress.js';

const router = Router();

router.use(requireAuth);
router.get('/week', validate(progressQuerySchema, 'query'), weekHandler);
router.post('/suggestions', validate(progressSuggestionsSchema), suggestionsHandler);

export default router;
