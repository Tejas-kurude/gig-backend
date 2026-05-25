import { Router } from 'express';
import { body } from 'express-validator';
import {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
  getMyJobs,
  saveJob,
  getSavedJobs,
  getLocations,
  getJobMapMarkers,
  getIndiaCities,
} from '../controllers/jobController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/locations', getLocations);
router.get('/map-markers', getJobMapMarkers);
router.get('/india-cities', getIndiaCities);
router.get('/saved', protect, getSavedJobs);
router.get('/my-jobs', protect, getMyJobs);
router.get('/', getJobs);
router.get('/:id', getJobById);

router.post(
  '/',
  protect,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('budget').isNumeric().withMessage('Budget must be a number'),
    body('duration').trim().notEmpty().withMessage('Duration is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
  ],
  validate,
  createJob
);

router.put('/:id', protect, updateJob);
router.delete('/:id', protect, deleteJob);
router.post('/:id/save', protect, saveJob);

export default router;
