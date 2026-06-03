const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');

// Handle requireAuth fallback if Clerk keys are not configured
const hasKeys = process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY;
const requireAuth = hasKeys 
  ? require('@clerk/express').requireAuth 
  : () => (req, res, next) => {
      res.status(401).json({ message: "Clerk authentication is not configured on the server. Please check server/.env" });
    };

// Secure all routes in this router
router.use(requireAuth());

// GET all invoices scoped to user
router.get('/', async (req, res) => {
  try {
    const invoices = await Invoice.find({ userId: req.auth.userId }).populate('clientId');
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST save a new invoice scoped to user
router.post('/', async (req, res) => {
  try {
    const invoice = new Invoice({ ...req.body, userId: req.auth.userId });
    const saved = await invoice.save();
    const populated = await saved.populate('clientId');
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT update an invoice scoped to user
router.put('/:id', async (req, res) => {
  try {
    const updated = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId: req.auth.userId },
      req.body,
      { new: true, runValidators: true }
    ).populate('clientId');
    if (!updated) return res.status(404).json({ message: 'Invoice ledger not found or unauthorized' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE invoice scoped to user
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Invoice.findOneAndDelete({ _id: req.params.id, userId: req.auth.userId });
    if (!deleted) return res.status(404).json({ message: 'Invoice ledger not found or unauthorized' });
    res.json({ message: 'Invoice ledger deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
