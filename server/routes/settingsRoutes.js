const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');

// Handle requireAuth fallback if Clerk keys are not configured
const hasKeys = process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY;
const requireAuth = hasKeys 
  ? require('@clerk/express').requireAuth 
  : () => (req, res, next) => {
      res.status(401).json({ message: "Clerk authentication is not configured on the server. Please check server/.env" });
    };

// Secure all routes in this router
router.use(requireAuth());

// GET settings scoped to user
router.get('/', async (req, res) => {
  try {
    let settings = await Settings.findOne({ userId: req.auth.userId });
    if (!settings) {
      // Create default settings for this specific user
      settings = await Settings.create({ userId: req.auth.userId });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST save settings (upsert) scoped to user
router.post('/', async (req, res) => {
  try {
    let settings = await Settings.findOne({ userId: req.auth.userId });
    if (settings) {
      settings = await Settings.findOneAndUpdate(
        { userId: req.auth.userId },
        req.body,
        { new: true }
      );
    } else {
      settings = new Settings({ ...req.body, userId: req.auth.userId });
      await settings.save();
    }
    res.json(settings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
