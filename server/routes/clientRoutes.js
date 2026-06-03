const express = require('express');
const router = express.Router();
const Client = require('../models/Client');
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

// GET all clients scoped to logged-in user
router.get('/', async (req, res) => {
  try {
    const clients = await Client.find({ userId: req.auth.userId });
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST register new client scoped to user
router.post('/', async (req, res) => {
  const { name, contact, email, address } = req.body;
  try {
    const client = new Client({ name, contact, email, address, userId: req.auth.userId });
    const saved = await client.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT update client scoped to user
router.put('/:id', async (req, res) => {
  try {
    const updated = await Client.findOneAndUpdate(
      { _id: req.params.id, userId: req.auth.userId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Client not found or unauthorized' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE client scoped to user
router.delete('/:id', async (req, res) => {
  try {
    const associatedInvoices = await Invoice.countDocuments({ clientId: req.params.id, userId: req.auth.userId });
    if (associatedInvoices > 0) {
      return res.status(400).json({ message: 'Cannot delete client. There are active invoices mapped to this profile.' });
    }
    const deleted = await Client.findOneAndDelete({ _id: req.params.id, userId: req.auth.userId });
    if (!deleted) return res.status(404).json({ message: 'Client not found or unauthorized' });
    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
