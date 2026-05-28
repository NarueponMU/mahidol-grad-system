import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth';
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  getRefs,
  uploadStudents,
} from '../controllers/studentController';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Reference data (no auth restriction)
router.get('/refs', getRefs);

// Excel upload – Admin only
router.post('/upload', requireAdmin, upload.single('file'), uploadStudents);

// CRUD
router.get('/',    listStudents);
router.get('/:id', getStudent);
router.post('/',   createStudent);
router.put('/:id', updateStudent);

export default router;
