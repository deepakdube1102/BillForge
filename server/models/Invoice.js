const mongoose = require('mongoose');

const InvoiceItemSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true,
    trim: true
  },
  qty: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  }
});

const InvoiceSchema = new mongoose.Schema({
  number: {
    type: String,
    required: [true, 'Invoice number is required'],
    trim: true
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: [true, 'Client association is required']
  },
  userId: {
    type: String,
    required: [true, 'User ID is required'],
    index: true
  },
  issueDate: {
    type: String,
    required: [true, 'Issue date is required']
  },
  dueDate: {
    type: String,
    required: [true, 'Due date is required']
  },
  status: {
    type: String,
    enum: ['Draft', 'Pending', 'Paid'],
    default: 'Pending'
  },
  items: [InvoiceItemSchema],
  taxPct: {
    type: Number,
    default: 10
  },
  discountPct: {
    type: Number,
    default: 0
  },
  subtotal: {
    type: Number,
    required: true
  },
  taxAmount: {
    type: Number,
    required: true
  },
  discountAmount: {
    type: Number,
    required: true
  },
  grandTotal: {
    type: Number,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to ensure invoice numbers are unique per user
InvoiceSchema.index({ userId: 1, number: 1 }, { unique: true });

module.exports = mongoose.model('Invoice', InvoiceSchema);
