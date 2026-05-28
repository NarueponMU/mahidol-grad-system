import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { listLogs, getLog } from '../controllers/logController';

const router = Router();

router.get('/',    requireAdmin, listLogs);
router.get('/:id', requireAdmin, getLog);

export default router;
