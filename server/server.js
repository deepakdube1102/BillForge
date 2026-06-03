require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { clerkMiddleware } = require('@clerk/express');
const connectDB = require('./config/db');

// Import routes
const clientRoutes = require('./routes/clientRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const settingsRoutes = require('./routes/settingsRoutes');

// Import models for seeding
const Client = require('./models/Client');
const Invoice = require('./models/Invoice');
const Settings = require('./models/Settings');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB().then(() => {
  seedDatabase();
});

// Middleware
app.use(cors());
app.use(express.json());

// Check if Clerk keys are present in server environment variables
const hasClerkKeys = process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY;
if (hasClerkKeys) {
  app.use(clerkMiddleware());
} else {
  console.warn("WARNING: Clerk API keys are missing in server/.env. Authentication will return 401 configuration errors.");
  // Inject dummy auth context to prevent route crashes
  app.use((req, res, next) => {
    req.auth = { userId: null };
    next();
  });
}

// Routes
app.use('/api/clients', clientRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/settings', settingsRoutes);

// Base route
app.get('/', (req, res) => {
  res.send('BillForge Premium Invoicing API is running.');
});

// Listen
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Database Seeder
async function seedDatabase() {
  try {
    const clientsCount = await Client.countDocuments();
    if (clientsCount === 0) {
      console.log('Seeding database with premium default records...');

      // 1. Seed Settings
      await Settings.deleteMany({});
      const seedSettings = await Settings.create({
        businessName: "Vance & Partners",
        businessEmail: "vance@sterling.com",
        businessAddress: "Mayfair Chambers, Mayfair\nLondon, W1J 8AJ\nUnited Kingdom",
        currency: "$",
        taxRate: 10,
        discountRate: 0,
        logoType: "text",
        logoFile: "Logo.png",
        userId: "system-seed"
      });

      // 2. Seed Clients
      const clientSeeds = [
        {
          name: "Aurelia Wealth Advisory",
          contact: "Aurelia Vance",
          email: "aurelia@wealth.com",
          address: "12 St James's Place, London\nSW1A 1NP, United Kingdom",
          userId: "system-seed"
        },
        {
          name: "Vanguard Digital Group",
          contact: "Marcus Sterling",
          email: "marcus@vanguard.dg",
          address: "Building 4, Canary Wharf\nLondon, E14 5AB, United Kingdom",
          userId: "system-seed"
        },
        {
          name: "Regency Hotel Group",
          contact: "Charlotte Dupont",
          email: "c.dupont@regency.com",
          address: "88 Avenue des Champs-Élysées\n75008 Paris, France",
          userId: "system-seed"
        },
        {
          name: "Helios Capital Partners",
          contact: "Julian Drake",
          email: "jdrake@helios.cap",
          address: "Suite 400, 500 Park Avenue\nNew York, NY 10022, United States",
          userId: "system-seed"
        }
      ];
      
      const createdClients = await Client.create(clientSeeds);

      // 3. Seed Invoices
      const invoiceSeeds = [
        {
          number: "INV-2026-001",
          clientId: createdClients[0]._id,
          issueDate: "2026-05-10",
          dueDate: "2026-06-10",
          status: "Paid",
          items: [
            { description: "Bespoke Portfolio Strategy Consultation", qty: 2, price: 5000 },
            { description: "Asset Structure Analysis Report", qty: 1, price: 2500 }
          ],
          taxPct: 10,
          discountPct: 0,
          subtotal: 12500,
          taxAmount: 1250,
          discountAmount: 0,
          grandTotal: 13750,
          userId: "system-seed"
        },
        {
          number: "INV-2026-002",
          clientId: createdClients[1]._id,
          issueDate: "2026-05-18",
          dueDate: "2026-06-18",
          status: "Paid",
          items: [
            { description: "Luxury Branding Workshop & Identity System", qty: 1, price: 8000 },
            { description: "Stationery Print Production Management", qty: 1, price: 400 }
          ],
          taxPct: 5,
          discountPct: 0,
          subtotal: 8400,
          taxAmount: 420,
          discountAmount: 0,
          grandTotal: 8820,
          userId: "system-seed"
        },
        {
          number: "INV-2026-003",
          clientId: createdClients[2]._id,
          issueDate: "2026-05-28",
          dueDate: "2026-06-28",
          status: "Pending",
          items: [
            { description: "Hospitality Management Advisory (May Cycle)", qty: 1, price: 15000 }
          ],
          taxPct: 15,
          discountPct: 5,
          subtotal: 15000,
          taxAmount: 2250,
          discountAmount: 750,
          grandTotal: 16500,
          userId: "system-seed"
        },
        {
          number: "INV-2026-004",
          clientId: createdClients[3]._id,
          issueDate: "2026-06-01",
          dueDate: "2026-07-01",
          status: "Pending",
          items: [
            { description: "Corporate Restructuring Legal Consulting", qty: 25, price: 900 },
            { description: "Filing and Lodging Fees", qty: 1, price: 2000 }
          ],
          taxPct: 10,
          discountPct: 0,
          subtotal: 24500,
          taxAmount: 2450,
          discountAmount: 0,
          grandTotal: 26950,
          userId: "system-seed"
        },
        {
          number: "INV-2026-005",
          clientId: createdClients[0]._id,
          issueDate: "2026-06-02",
          dueDate: "2026-07-02",
          status: "Draft",
          items: [
            { description: "Quarterly Asset Advisory Retainer", qty: 1, price: 4800 }
          ],
          taxPct: 10,
          discountPct: 0,
          subtotal: 4800,
          taxAmount: 480,
          discountAmount: 0,
          grandTotal: 5280,
          userId: "system-seed"
        }
      ];

      await Invoice.create(invoiceSeeds);
      console.log('Database successfully seeded.');
    }
  } catch (error) {
    console.error('Seeding database error: ', error.message);
  }
}
