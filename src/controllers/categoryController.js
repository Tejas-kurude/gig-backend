import { Category } from '../models/Category.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json({
    success: true,
    categories: categories.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      icon: c.icon,
      count: c.jobCount,
      slug: c.slug,
    })),
  });
});
