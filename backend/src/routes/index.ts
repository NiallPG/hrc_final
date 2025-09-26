import { Router } from "express";

const router = Router();

// Example route
router.get("/", (req, res) => {
  res.json({
    message: "Welcome to Dialogix API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Import and use other route modules here
// Example:
// import userRoutes from './userRoutes';
// router.use('/users', userRoutes);

export default router;
