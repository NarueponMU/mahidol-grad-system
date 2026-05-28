import { Router } from 'express';
import {
  listTheses,
  getThesis,
  createThesis,
  updateThesis,
  getExam,
  createExam,
  updateExam,
} from '../controllers/thesisController';

const router = Router();

// Thesis list & detail
router.get('/',                   listTheses);
router.get('/:studentId',         getThesis);
router.post('/',                  createThesis);
router.put('/:studentId',         updateThesis);

// Exam sub-resource
router.get('/:studentId/exam',    getExam);
router.post('/:studentId/exam',   createExam);
router.put('/:studentId/exam',    updateExam);

export default router;
