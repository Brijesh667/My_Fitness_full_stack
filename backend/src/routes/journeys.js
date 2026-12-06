import { Router } from 'express';
import {
  createHandler,
  currentHandler,
  finishHandler,
  generateHandler,
  listHandler
} from '../controllers/journeyController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { journeyInputSchema } from '../validators/journey.js';

const router = Router();

router.use(requireAuth);
router.get('/', listHandler);
router.get('/current', currentHandler);
router.post('/', validate(journeyInputSchema), createHandler);
router.post('/generate', generateHandler);
router.post('/:id/finish', finishHandler);

export default router;
