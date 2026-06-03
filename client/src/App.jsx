import React, { useState, useEffect, useRef } from 'react';
import { useAuth, UserButton, SignInButton, SignedIn, SignedOut, useUser } from '@clerk/clerk-react';

const API_BASE = 'http://localhost:5050/api';

export default function App({ missingClerkKey }) {
  if (missingClerkKey) {
    return (
      <div className="app-view" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1320', color: '#F8F6F0', padding: '40px' }}>
        <div className="luxury-card" style={{ maxWidth: '600px', width: '100%', textAlign: 'center', border: '1px solid var(--accent-gold)' }}>
          <h1 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-gold)', fontSize: '32px', marginBottom: '24px' }}>Clerk Configuration Required</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '32px', fontSize: '15px', lineHeight: '1.7' }}>
            Welcome to <strong>BillForge</strong>. To secure your luxury invoicing dashboard, you need to configure your Clerk environment keys.
          </p>
          
          <div style={{ textAlign: 'left', backgroundColor: 'rgba(200, 164, 93, 0.05)', border: '1px solid rgba(200, 164, 93, 0.2)', padding: '24px', borderRadius: '4px', marginBottom: '32px' }}>
            <h4 style={{ color: 'var(--accent-gold)', marginBottom: '12px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Setup Instructions</h4>
            <ol style={{ paddingLeft: '20px', color: 'var(--text-light)', fontSize: '14px', lineHeight: '1.8' }}>
              <li>Register for a free account at <a href="https://clerk.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-gold)', textDecoration: 'underline' }}>clerk.com</a>.</li>
              <li>Create a new application named <strong>BillForge</strong>.</li>
              <li>Navigate to API Keys and copy the keys.</li>
              <li>Create a <code style={{ color: 'var(--accent-gold)' }}>.env</code> file in <code style={{ color: 'var(--accent-gold)' }}>client/</code> and define:<br />
                <code style={{ color: 'var(--soft-gold)', fontSize: '12px' }}>VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</code>
              </li>
              <li>Create a <code style={{ color: 'var(--accent-gold)' }}>.env</code> file in <code style={{ color: 'var(--accent-gold)' }}>server/</code> and define:<br />
                <code style={{ color: 'var(--soft-gold)', fontSize: '12px' }}>CLERK_SECRET_KEY=sk_test_...</code>
              </li>
            </ol>
          </div>
          
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Once you have set the environment variables, restart the development server.
          </p>
        </div>
      </div>
    );
  }

  return <AppInner />;
}

function AppInner() {
  const { isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  const [currentView, setCurrentView] = useState('landing'); // 'landing' or 'app'
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard', 'clients', 'invoices', 'create-invoice', 'invoice-preview', 'analytics', 'settings'
  
  // Database States
  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [settings, setSettings] = useState({
    businessName: 'Vance & Partners',
    businessEmail: 'vance@sterling.com',
    businessAddress: 'Mayfair Chambers, London',
    currency: '$',
    taxRate: 10,
    discountRate: 0,
    logoType: 'text',
    logoFile: 'Logo.png'
  });

  // Client Details Drawer & Modal
  const [selectedClient, setSelectedClient] = useState(null);
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ name: '', contact: '', email: '', address: '' });
  const [showEditClientModal, setShowEditClientModal] = useState(false);
  const [editClientForm, setEditClientForm] = useState({ _id: '', name: '', contact: '', email: '', address: '' });

  // Invoices Management
  const [invoiceFilter, setInvoiceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Invoice Builder Form Local State
  const [builderInvoice, setBuilderInvoice] = useState({
    id: null, // null for new invoice
    number: '',
    clientId: '',
    issueDate: '',
    dueDate: '',
    status: 'Pending',
    items: [{ description: '', qty: 1, price: 0 }],
    taxPct: 10,
    discountPct: 0
  });

  // Local Tooltip State for SVG Line Chart
  const [chartTooltip, setChartTooltip] = useState({ visible: false, x: 0, y: 0, content: '' });

  // Settings Forms Local State
  const [profileForm, setProfileForm] = useState({ businessName: '', businessEmail: '', businessAddress: '' });
  const [billingForm, setBillingForm] = useState({ currency: '$', taxRate: 10, discountRate: 0 });
  const [brandingForm, setBrandingForm] = useState({ logoType: 'text', logoFile: 'Logo.png' });

  // Load Database from backend APIs
  const fetchAllData = async () => {
    if (!isSignedIn) return;
    try {
      const token = await getToken();
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      // 1. Fetch settings
      const settingsRes = await fetch(`${API_BASE}/settings`, { headers });
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
        setProfileForm({
          businessName: settingsData.businessName,
          businessEmail: settingsData.businessEmail,
          businessAddress: settingsData.businessAddress
        });
        setBillingForm({
          currency: settingsData.currency,
          taxRate: settingsData.taxRate,
          discountRate: settingsData.discountRate
        });
        setBrandingForm({
          logoType: settingsData.logoType,
          logoFile: settingsData.logoFile
        });
      }

      // 2. Fetch clients
      const clientsRes = await fetch(`${API_BASE}/clients`, { headers });
      if (clientsRes.ok) {
        const clientsData = await clientsRes.json();
        setClients(clientsData);
      }

      // 3. Fetch invoices
      const invoicesRes = await fetch(`${API_BASE}/invoices`, { headers });
      if (invoicesRes.ok) {
        const invoicesData = await invoicesRes.json();
        setInvoices(invoicesData);
      }
    } catch (error) {
      console.error("Error loading data from MERN APIs:", error);
    }
  };

  useEffect(() => {
    if (isSignedIn) {
      fetchAllData();
    }
  }, [isSignedIn]);

  // Sync builder forms when settings are loaded/updated
  useEffect(() => {
    setProfileForm({
      businessName: settings.businessName,
      businessEmail: settings.businessEmail,
      businessAddress: settings.businessAddress
    });
    setBillingForm({
      currency: settings.currency,
      taxRate: settings.taxRate,
      discountRate: settings.discountRate
    });
    setBrandingForm({
      logoType: settings.logoType,
      logoFile: settings.logoFile
    });
  }, [settings]);

  // View switches
  const enterApp = (isDemoMode) => {
    setCurrentView('app');
    setCurrentTab('dashboard');
    fetchAllData();
  };

  const exitApp = () => {
    setCurrentView('landing');
  };

  const switchTab = (tabId) => {
    setCurrentTab(tabId);
    fetchAllData(); // Refresh records on tab switches
  };

  const formatCurrency = (amount) => {
    const symbol = settings.currency || '$';
    return symbol + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Helper date formatter
  const formatLongDate = (dateStr) => {
    if (!dateStr) return '';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('en-US', options);
  };

  // Get client details from list
  const getClientName = (clientId) => {
    const client = clients.find(c => c._id === clientId || c.id === clientId);
    return client ? client.name : 'Unknown Account';
  };

  // ==========================================================================
  // API MUTATIONS
  // ==========================================================================
  const handleSettingsSubmit = async (section, data) => {
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        const updated = await res.json();
        setSettings(updated);
        alert(`${section} updated successfully.`);
      }
    } catch (err) {
      console.error(err);
      alert('Error updating settings.');
    }
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}/clients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newClientForm)
      });
      if (res.ok) {
        setShowAddClientModal(false);
        setNewClientForm({ name: '', contact: '', email: '', address: '' });
        fetchAllData();
      }
    } catch (err) {
      console.error(err);
      alert('Error saving client.');
    }
  };

  const triggerEditClient = (client) => {
    setEditClientForm({
      _id: client._id,
      name: client.name,
      contact: client.contact,
      email: client.email,
      address: client.address
    });
    setShowEditClientModal(true);
  };

  const handleUpdateClient = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}/clients/${editClientForm._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editClientForm.name,
          contact: editClientForm.contact,
          email: editClientForm.email,
          address: editClientForm.address
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setClients(prev => prev.map(c => c._id === updated._id ? updated : c));
        if (selectedClient && selectedClient._id === updated._id) {
          setSelectedClient(updated);
        }
        setShowEditClientModal(false);
        fetchAllData();
      } else {
        const err = await res.json();
        alert(`Error: ${err.message}`);
      }
    } catch (err) {
      console.error(err);
      alert('Error updating client.');
    }
  };

  const handleDeleteClient = async (clientId) => {
    const associated = invoices.filter(inv => inv.clientId?._id === clientId || inv.clientId === clientId);
    if (associated.length > 0) {
      alert("Cannot delete this client. There are active invoices mapped to this profile.");
      return;
    }

    if (window.confirm("Are you sure you want to delete this client account?")) {
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE}/clients/${clientId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          setSelectedClient(null);
          fetchAllData();
        } else {
          const err = await res.json();
          alert(`Error: ${err.message}`);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteInvoice = async (invoiceId, e) => {
    if (e) e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this invoice ledger?")) {
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE}/invoices/${invoiceId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          fetchAllData();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // ==========================================================================
  // INVOICE BUILDER FUNCTIONS
  // ==========================================================================
  const startNewInvoice = () => {
    const today = new Date().toISOString().split('T')[0];
    const duedate = new Date();
    duedate.setDate(duedate.getDate() + 30);
    const count = invoices.length + 1;
    
    setBuilderInvoice({
      id: null,
      number: `INV-${new Date().getFullYear()}-${count.toString().padStart(3, '0')}`,
      clientId: '',
      issueDate: today,
      dueDate: duedate.toISOString().split('T')[0],
      status: 'Pending',
      items: [{ description: '', qty: 1, price: 0 }],
      taxPct: settings.taxRate,
      discountPct: settings.discountRate
    });
    setCurrentTab('create-invoice');
  };

  const startEditInvoice = (inv, e) => {
    if (e) e.stopPropagation();
    setBuilderInvoice({
      id: inv._id,
      number: inv.number,
      clientId: inv.clientId?._id || inv.clientId,
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      status: inv.status,
      items: inv.items.map(item => ({ description: item.description, qty: item.qty, price: item.price })),
      taxPct: inv.taxPct,
      discountPct: inv.discountPct
    });
    setCurrentTab('create-invoice');
  };

  const handleBuilderChange = (field, val) => {
    setBuilderInvoice(prev => ({ ...prev, [field]: val }));
  };

  const handleBuilderItemChange = (index, field, val) => {
    setBuilderInvoice(prev => {
      const list = [...prev.items];
      list[index][field] = val;
      return { ...prev, items: list };
    });
  };

  const addBuilderItemRow = () => {
    setBuilderInvoice(prev => ({
      ...prev,
      items: [...prev.items, { description: '', qty: 1, price: 0 }]
    }));
  };

  const removeBuilderItemRow = (index) => {
    if (builderInvoice.items.length > 1) {
      setBuilderInvoice(prev => ({
        ...prev,
        items: prev.items.filter((_, idx) => idx !== index)
      }));
    } else {
      alert("At least one invoice item row is required.");
    }
  };

  // Compile calculations reactive to builder state
  const getBuilderTotals = () => {
    let subtotal = 0;
    builderInvoice.items.forEach(item => {
      const q = parseFloat(item.qty) || 0;
      const p = parseFloat(item.price) || 0;
      subtotal += q * p;
    });
    const taxPct = parseFloat(builderInvoice.taxPct) || 0;
    const discountPct = parseFloat(builderInvoice.discountPct) || 0;

    const taxAmount = subtotal * (taxPct / 100);
    const discountAmount = subtotal * (discountPct / 100);
    const grandTotal = subtotal + taxAmount - discountAmount;

    return { subtotal, taxAmount, discountAmount, grandTotal };
  };

  const handleSaveInvoice = async () => {
    // Validations
    if (!builderInvoice.number || !builderInvoice.clientId || !builderInvoice.issueDate || !builderInvoice.dueDate) {
      alert("Please ensure Invoice Number, Client, Date Issued, and Due Date fields are complete.");
      return;
    }

    const itemValidation = builderInvoice.items.every(item => item.description.trim() !== '');
    if (!itemValidation || builderInvoice.items.length === 0) {
      alert("Please ensure all items have valid descriptions.");
      return;
    }

    const { subtotal, taxAmount, discountAmount, grandTotal } = getBuilderTotals();

    const invoicePayload = {
      number: builderInvoice.number,
      clientId: builderInvoice.clientId,
      issueDate: builderInvoice.issueDate,
      dueDate: builderInvoice.dueDate,
      status: builderInvoice.status,
      items: builderInvoice.items,
      taxPct: builderInvoice.taxPct,
      discountPct: builderInvoice.discountPct,
      subtotal,
      taxAmount,
      discountAmount,
      grandTotal
    };

    try {
      const token = await getToken();
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };
      let res;
      if (builderInvoice.id) {
        // Edit mode (PUT)
        res = await fetch(`${API_BASE}/invoices/${builderInvoice.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(invoicePayload)
        });
      } else {
        // Create mode (POST)
        res = await fetch(`${API_BASE}/invoices`, {
          method: 'POST',
          headers,
          body: JSON.stringify(invoicePayload)
        });
      }

      if (res.ok) {
        setCurrentTab('invoices');
        fetchAllData();
      } else {
        const error = await res.json();
        alert(`Error: ${error.message}`);
      }
    } catch (err) {
      console.error(err);
      alert("Error sending invoice to server.");
    }
  };

  const triggerPreviewInvoice = (inv) => {
    setSelectedInvoice(inv);
    setCurrentTab('invoice-preview');
  };

  // ==========================================================================
  // RENDER DYNAMIC SVG LINE CHART (REVENUE TREND)
  // ==========================================================================
  const renderLineChart = () => {
    const width = 700;
    const height = 280;
    const padding = { top: 30, right: 30, bottom: 30, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const labels = [];
    const monthlyTotals = [];
    
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(months[d.getMonth()]);
      
      let monthTotal = 0;
      invoices.forEach(inv => {
        if (inv.status === 'Paid') {
          const invDate = new Date(inv.issueDate);
          if (invDate.getMonth() === d.getMonth() && invDate.getFullYear() === d.getFullYear()) {
            monthTotal += inv.grandTotal;
          }
        }
      });
      monthlyTotals.push(monthTotal);
    }

    const maxVal = Math.max(...monthlyTotals, 5000) * 1.15;

    // Draw horizontal grid lines
    const gridLines = [];
    const gridLinesCount = 4;
    for (let i = 0; i <= gridLinesCount; i++) {
      const y = padding.top + (chartHeight / gridLinesCount) * i;
      const val = maxVal - (maxVal / gridLinesCount) * i;
      gridLines.push(
        <g key={`grid-${i}`}>
          <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} className="chart-gridline" />
          <text x={padding.left - 10} y={y + 4} fill="var(--text-muted)" fontSize="10px" textAnchor="end">
            {Math.round(val / 1000)}k
          </text>
        </g>
      );
    }

    // Map coordinates
    const points = [];
    const stepX = chartWidth / (monthlyTotals.length - 1);
    monthlyTotals.forEach((total, i) => {
      const x = padding.left + i * stepX;
      const y = padding.top + chartHeight - (total / maxVal) * chartHeight;
      points.push({ x, y, value: total, month: labels[i] });
    });

    // Construct curve path
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 3;
      const cpY1 = p0.y;
      const cpX2 = p0.x + 2 * (p1.x - p0.x) / 3;
      const cpY2 = p1.y;
      pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }

    const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

    return (
      <div className="chart-container" style={{ position: 'relative' }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" style={{ width: '100%', height: '100%' }}>
          <defs>
            <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-gold)" stopOpacity="0.15"></stop>
              <stop offset="100%" stopColor="var(--accent-gold)" stopOpacity="0.00"></stop>
            </linearGradient>
          </defs>
          
          {/* Grid lines */}
          {gridLines}
          
          {/* Graph paths */}
          <path d={areaD} className="chart-area" />
          <path d={pathD} className="chart-line" />

          {/* X Labels */}
          {points.map((pt, i) => (
            <text key={`label-x-${i}`} x={pt.x} y={padding.top + chartHeight + 20} fill="var(--text-muted)" fontSize="10px" textAnchor="middle">
              {pt.month}
            </text>
          ))}

          {/* Dots */}
          {points.map((pt, i) => (
            <circle
              key={`dot-${i}`}
              cx={pt.x}
              cy={pt.y}
              r={4}
              fill="var(--bg-secondary)"
              stroke="var(--accent-gold)"
              strokeWidth="2"
              style={{ cursor: 'pointer', transition: 'r 0.2s' }}
              onMouseOver={(e) => {
                e.target.setAttribute('r', '6');
                e.target.setAttribute('fill', 'var(--accent-gold)');
                setChartTooltip({
                  visible: true,
                  x: pt.x - 60,
                  y: pt.y - 45,
                  content: `${pt.month}: ${formatCurrency(pt.value)}`
                });
              }}
              onMouseOut={(e) => {
                e.target.setAttribute('r', '4');
                e.target.setAttribute('fill', 'var(--bg-secondary)');
                setChartTooltip(prev => ({ ...prev, visible: false }));
              }}
            />
          ))}
        </svg>
        {chartTooltip.visible && (
          <div className="chart-tooltip" style={{ opacity: 1, left: `${chartTooltip.x}px`, top: `${chartTooltip.y}px` }}>
            {chartTooltip.content}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // RENDER DYNAMIC SVG BAR CHART (ANALYTICS MONTHLY REVENUE)
  // ==========================================================================
  const renderBarChart = () => {
    const width = 700;
    const height = 320;
    const padding = { top: 30, right: 30, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const monthlyLabels = [];
    const monthlyRevenue = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthlyLabels.push(months[d.getMonth()]);

      let total = 0;
      invoices.forEach(inv => {
        if (inv.status === 'Paid') {
          const invDate = new Date(inv.issueDate);
          if (invDate.getMonth() === d.getMonth() && invDate.getFullYear() === d.getFullYear()) {
            total += inv.grandTotal;
          }
        }
      });
      monthlyRevenue.push(total);
    }

    const maxVal = Math.max(...monthlyRevenue, 5000) * 1.15;

    // Draw horizontal grid lines
    const gridLines = [];
    const gridLinesCount = 4;
    for (let i = 0; i <= gridLinesCount; i++) {
      const y = padding.top + (chartHeight / gridLinesCount) * i;
      const val = maxVal - (maxVal / gridLinesCount) * i;
      gridLines.push(
        <g key={`grid-bar-${i}`}>
          <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="rgba(200, 164, 93, 0.05)" strokeWidth="1" />
          <text x={padding.left - 10} y={y + 4} fill="var(--text-muted)" fontSize="10px" textAnchor="end">
            {Math.round(val / 1000)}k
          </text>
        </g>
      );
    }

    const gap = 16;
    const barWidth = (chartWidth - gap * 5) / 6;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" style={{ width: '100%', height: '100%' }}>
        {gridLines}
        
        {monthlyRevenue.map((val, i) => {
          const barHeight = (val / maxVal) * chartHeight;
          const x = padding.left + i * (barWidth + gap);
          const y = padding.top + chartHeight - barHeight;
          return (
            <g key={`bar-group-${i}`}>
              {/* Bar */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 2)}
                fill="var(--accent-gold)"
                rx="2"
                style={{ cursor: 'pointer', transition: 'fill 0.2s' }}
                onMouseOver={(e) => e.target.setAttribute('fill', 'var(--soft-gold)')}
                onMouseOut={(e) => e.target.setAttribute('fill', 'var(--accent-gold)')}
              />
              
              {/* Value Label */}
              <text x={x + barWidth / 2} y={y - 6} fill="var(--accent-gold)" fontSize="9px" textAnchor="middle" fontWeight="600">
                {formatCurrency(val)}
              </text>

              {/* X Label */}
              <text x={x + barWidth / 2} y={padding.top + chartHeight + 20} fill="var(--text-muted)" fontSize="11px" textAnchor="middle">
                {monthlyLabels[i]}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  // ==========================================================================
  // RENDER DYNAMIC SVG DONUT CHART (ANALYTICS PAYMENT STATUS)
  // ==========================================================================
  const renderDonutChart = () => {
    let paid = 0, pending = 0, draft = 0;
    invoices.forEach(inv => {
      if (inv.status === 'Paid') paid++;
      else if (inv.status === 'Pending') pending++;
      else if (inv.status === 'Draft') draft++;
    });

    const total = paid + pending + draft;
    if (total === 0) {
      return (
        <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <circle cx="18" cy="18" r="15.915" fill="none" stroke="var(--border-gold)" strokeWidth="4" />
        </svg>
      );
    }

    const paidShare = (paid / total) * 100;
    const pendingShare = (pending / total) * 100;
    const draftShare = (draft / total) * 100;

    let accumulatedDash = 0;
    const segments = [];

    if (paid > 0) {
      segments.push(
        <circle
          key="donut-paid"
          cx="18" cy="18" r="15.915" fill="none"
          stroke="#10b981" strokeWidth="4"
          strokeDasharray={`${paidShare} ${100 - paidShare}`}
          strokeDashoffset={-accumulatedDash}
        />
      );
      accumulatedDash += paidShare;
    }
    if (pending > 0) {
      segments.push(
        <circle
          key="donut-pending"
          cx="18" cy="18" r="15.915" fill="none"
          stroke="#f59e0b" strokeWidth="4"
          strokeDasharray={`${pendingShare} ${100 - pendingShare}`}
          strokeDashoffset={-accumulatedDash}
        />
      );
      accumulatedDash += pendingShare;
    }
    if (draft > 0) {
      segments.push(
        <circle
          key="donut-draft"
          cx="18" cy="18" r="15.915" fill="none"
          stroke="#9ca3af" strokeWidth="4"
          strokeDasharray={`${draftShare} ${100 - draftShare}`}
          strokeDashoffset={-accumulatedDash}
        />
      );
      accumulatedDash += draftShare;
    }

    return (
      <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        {segments}
      </svg>
    );
  };

  // ==========================================================================
  // RENDER DYNAMIC DASHBOARD METRICS
  // ==========================================================================
  let dashRevenue = 0;
  let dashPending = 0;
  invoices.forEach(inv => {
    if (inv.status === 'Paid') dashRevenue += inv.grandTotal;
    else if (inv.status === 'Pending') dashPending += inv.grandTotal;
  });

  // Filters search list
  const getFilteredInvoices = () => {
    let list = [...invoices].sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate));
    if (invoiceFilter !== 'all') {
      list = list.filter(inv => inv.status.toLowerCase() === invoiceFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(inv => {
        const clientName = getClientName(inv.clientId?._id || inv.clientId).toLowerCase();
        return inv.number.toLowerCase().includes(q) || clientName.includes(q);
      });
    }
    return list;
  };

  const getFilteredClients = () => {
    let list = [...clients].sort((a, b) => a.name.localeCompare(b.name));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.contact.toLowerCase().includes(q));
    }
    return list;
  };

  // Recent 5 Invoices sorted
  const recentInvoices = [...invoices]
    .sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate))
    .slice(0, 5);

  return (
    <div className="app-view">
      {/* ==========================================================================
           LANDING VIEW
           ========================================================================== */}
      {currentView === 'landing' && (
        <div id="view-landing" className="app-view active">
          <header className="landing-header">
            <a href="#" className="logo-wordmark">BillForge</a>
            <nav className="landing-nav">
              <a href="#features">Features</a>
              <a href="#testimonials">Testimonials</a>
              <a href="#pricing">Pricing</a>
            </nav>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <SignedOut>
                <SignInButton mode="modal">
                  <button className="btn btn-primary btn-sm">Sign In / Register</button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <button className="btn btn-secondary btn-sm" onClick={() => enterApp(false)}>Dashboard</button>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
            </div>
          </header>

          <section className="hero-section">
            <div className="hero-content">
              <h1>Premium Invoicing for Modern Businesses</h1>
              <p>Create elegant invoices, manage clients effortlessly, and maintain complete control over your billing workflow. Built for freelancers, agencies, and advisors who value sophistication.</p>
              <div className="hero-buttons">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button className="btn btn-primary">Start Creating</button>
                  </SignInButton>
                </SignedOut>
                <SignedIn>
                  <button className="btn btn-primary" onClick={() => enterApp(false)}>Go to Dashboard</button>
                </SignedIn>
              </div>
            </div>
            <div className="hero-visual">
              <div className="mockup-container">
                <div className="mockup-header">
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <span className="mockup-circle"></span>
                    <span className="mockup-circle"></span>
                    <span className="mockup-circle"></span>
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>billforge.com/dashboard</div>
                  <div style={{ width: '20px' }}></div>
                </div>
                <div className="mockup-grid">
                  <div>
                    <div className="mockup-bar" style={{ width: '40%', height: '16px', backgroundColor: 'var(--border-gold)' }}></div>
                    <div className="mockup-bar" style={{ width: '100%', height: '80px', backgroundColor: 'rgba(200,164,93,0.05)', border: '1px solid var(--border-gold)' }}></div>
                    <div className="mockup-bar" style={{ width: '100%', height: '100px', backgroundColor: 'rgba(200,164,93,0.05)', border: '1px solid var(--border-gold)' }}></div>
                  </div>
                  <div>
                    <div className="mockup-bar" style={{ width: '80%', height: '60px', backgroundColor: 'rgba(200,164,93,0.05)', border: '1px solid var(--border-gold)' }}></div>
                    <div className="mockup-bar" style={{ width: '100%', height: '120px', backgroundColor: 'rgba(200,164,93,0.05)', border: '1px solid var(--border-gold)' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="features" className="features-section">
            <div className="features-container">
              <div className="section-header">
                <h2>Bespoke Billing Features</h2>
                <p>Meticulously crafted features that combine premium visual aesthetics with MERN Stack data persistence.</p>
              </div>
              <div className="features-grid">
                <div className="feature-card">
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  <h3>Professional Invoice Creation</h3>
                  <p>Draft and issue stunning invoices featuring clean lines, golden borders, and custom formatting parameters.</p>
                </div>
                <div className="feature-card">
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                  <h3>Client Management</h3>
                  <p>Maintain detailed profiles of your premium accounts. Track correspondence addresses, default currencies, and ledger histories.</p>
                </div>
                <div className="feature-card">
                  <svg className="feature-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  <h3>PDF Export</h3>
                  <p>Compile print-perfect PDF documents optimized for A4/Letter sizing. Seamlessly print or send copies directly to your accounts.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="testimonials-section">
            <div className="testimonial-card">
              <p className="testimonial-quote">"BillForge has completely elevated how we interact financially with our premium clients. The invoice presentation matches our reputation as an elite consulting partner."</p>
              <p className="testimonial-author">Vance Sterling — Managing Director at Vance & Partners</p>
            </div>
          </section>

          <section id="pricing" className="pricing-section">
            <div className="pricing-container">
              <div className="section-header">
                <h2>Bespoke Pricing Tiers</h2>
                <p>Transparent pricing models tailored for individual advisors, boutique agencies, and established firms.</p>
              </div>
              <div className="pricing-grid">
                <div className="pricing-card">
                  <div className="pricing-tier">Freelance / Consultant</div>
                  <div className="pricing-price">$29<span>/mo</span></div>
                  <ul className="pricing-features">
                    <li>Up to 25 Client Profiles</li>
                    <li>Unlimited Draft & Paid Invoices</li>
                    <li>Standard PDF Exports</li>
                    <li>Email Support</li>
                  </ul>
                  <SignedOut>
                    <SignInButton mode="modal">
                      <button className="btn btn-secondary">Get Started</button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <button className="btn btn-secondary" onClick={() => enterApp(false)}>Go to Dashboard</button>
                  </SignedIn>
                </div>

                <div className="pricing-card premium-tier">
                  <div className="pricing-tier">Boutique Agency</div>
                  <div className="pricing-price">$79<span>/mo</span></div>
                  <ul className="pricing-features">
                    <li>Unlimited Client Profiles</li>
                    <li>Unlimited Invoicing Ledger</li>
                    <li>Custom Branding & Crest Logos</li>
                    <li>Real-time Income Analytics</li>
                    <li>Priority Premium Support</li>
                  </ul>
                  <SignedOut>
                    <SignInButton mode="modal">
                      <button className="btn btn-primary">Get Started</button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <button className="btn btn-primary" onClick={() => enterApp(false)}>Go to Dashboard</button>
                  </SignedIn>
                </div>

                <div className="pricing-card">
                  <div className="pricing-tier">Enterprise Chambers</div>
                  <div className="pricing-price">$149<span>/mo</span></div>
                  <ul className="pricing-features">
                    <li>Multiple Business Profiles</li>
                    <li>API Access & Integrations</li>
                    <li>Dedicated Account Manager</li>
                    <li>Bespoke Invoice Templates</li>
                  </ul>
                  <SignedOut>
                    <SignInButton mode="modal">
                      <button className="btn btn-secondary">Get Started</button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <button className="btn btn-secondary" onClick={() => enterApp(false)}>Go to Dashboard</button>
                  </SignedIn>
                </div>
              </div>
            </div>
          </section>

          <footer className="landing-footer">
            <a href="#" className="logo-wordmark footer-logo">BillForge</a>
            <p className="footer-copyright">&copy; 2026 BillForge. All rights reserved. Powered by MongoDB & React.</p>
          </footer>
        </div>
      )}

      {/* ==========================================================================
           APP SHELL VIEW
           ========================================================================== */}
      {currentView === 'app' && (
        <div className="view-app-layout">
          {/* Sidebar Nav */}
          <aside className="app-sidebar">
            <div>
              <a href="#" className="logo-wordmark sidebar-logo" onClick={exitApp}>B<span>ill</span>F<span>orge</span></a>
              <ul className="sidebar-menu">
                <li className={`sidebar-item ${currentTab === 'dashboard' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); switchTab('dashboard'); }}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                    </svg>
                    <span>Dashboard</span>
                  </a>
                </li>
                <li className={`sidebar-item ${currentTab === 'clients' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); switchTab('clients'); }}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                    </svg>
                    <span>Clients</span>
                  </a>
                </li>
                <li className={`sidebar-item ${currentTab === 'invoices' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); switchTab('invoices'); }}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                    <span>Invoices</span>
                  </a>
                </li>
                <li className={`sidebar-item ${currentTab === 'analytics' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); switchTab('analytics'); }}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v5.625c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 013 18.75v-5.625zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v10.125c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v14.625c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
                    </svg>
                    <span>Analytics</span>
                  </a>
                </li>
                <li className={`sidebar-item ${currentTab === 'settings' ? 'active' : ''}`}>
                  <a href="#" onClick={(e) => { e.preventDefault(); switchTab('settings'); }}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.43l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.991l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.869l.214-1.28z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Settings</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="sidebar-user" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <UserButton afterSignOutUrl="/" appearance={{
                elements: {
                  avatarBox: {
                    border: '1px solid var(--accent-gold)',
                    width: '36px',
                    height: '36px'
                  }
                }
              }} />
              <div className="user-info" style={{ flexGrow: 1, minWidth: 0 }}>
                <h4 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.fullName || settings.businessName}</h4>
                <p style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.primaryEmailAddress?.emailAddress || settings.businessEmail}</p>
              </div>
            </div>
          </aside>

          {/* Main Area */}
          <main className="app-main">
            <header className="app-header">
              <h1 className="page-title">{currentTab.charAt(0).toUpperCase() + currentTab.slice(1).replace('-', ' ')}</h1>
              <div className="header-actions">
                <div className="search-bar-container">
                  <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search ledgers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button className="btn btn-primary btn-sm" onClick={startNewInvoice}>+ New Invoice</button>
              </div>
            </header>

            {/* ==========================================================================
                 SUBVIEW: DASHBOARD
                 ========================================================================== */}
            {currentTab === 'dashboard' && (
              <div className="subview">
                <div className="stats-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">Total Revenue</div>
                    <div className="kpi-val">{formatCurrency(dashRevenue)}</div>
                    <div className="kpi-change">Billed Ledger</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Total Invoices</div>
                    <div className="kpi-val">{invoices.length}</div>
                    <div className="kpi-change">Active Ledgers</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Premium Clients</div>
                    <div className="kpi-val">{clients.length}</div>
                    <div className="kpi-change">Vetted Accounts</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Pending Payments</div>
                    <div className="kpi-val">{formatCurrency(dashPending)}</div>
                    <div className="kpi-change">Settlement Queue</div>
                  </div>
                </div>

                <div className="dashboard-grid">
                  <div className="luxury-card">
                    <div className="panel-title">
                      <span>Revenue Trend</span>
                      <span style={{ fontSize: '12px', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Real-Time</span>
                    </div>
                    {renderLineChart()}
                  </div>

                  <div className="luxury-card">
                    <div className="panel-title">
                      <span>Recent Invoices</span>
                      <button className="btn btn-text btn-sm" onClick={() => switchTab('invoices')}>View All</button>
                    </div>
                    <div className="luxury-table-container">
                      <table className="luxury-table">
                        <thead>
                          <tr>
                            <th>Invoice</th>
                            <th>Client</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentInvoices.length === 0 ? (
                            <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No active ledgers</td></tr>
                          ) : (
                            recentInvoices.map((inv, idx) => (
                              <tr key={idx} style={{ cursor: 'pointer' }} onClick={() => triggerPreviewInvoice(inv)}>
                                <td><strong>{inv.number}</strong></td>
                                <td>{inv.clientId?.name || getClientName(inv.clientId)}</td>
                                <td>{formatCurrency(inv.grandTotal)}</td>
                                <td><span className={`status-badge ${inv.status.toLowerCase()}`}>{inv.status}</span></td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: INVOICES
                 ========================================================================== */}
            {currentTab === 'invoices' && (
              <div className="subview">
                <div className="view-actions-bar">
                  <div style={{ display: 'flex', gap: '16px' }}>
                    {['all', 'paid', 'pending', 'draft'].map(filterType => (
                      <button
                        key={filterType}
                        className={`btn btn-secondary btn-sm ${invoiceFilter === filterType ? 'active' : ''}`}
                        onClick={() => setInvoiceFilter(filterType)}
                      >
                        {filterType}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-primary" onClick={startNewInvoice}>Create Invoice</button>
                </div>

                <div className="luxury-card">
                  <div className="luxury-table-container">
                    <table className="luxury-table">
                      <thead>
                        <tr>
                          <th>Number</th>
                          <th>Client</th>
                          <th>Issue Date</th>
                          <th>Due Date</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getFilteredInvoices().length === 0 ? (
                          <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No matching invoices found.</td></tr>
                        ) : (
                          getFilteredInvoices().map((inv, idx) => (
                            <tr key={idx}>
                              <td><strong>{inv.number}</strong></td>
                              <td>{inv.clientId?.name || getClientName(inv.clientId)}</td>
                              <td>{inv.issueDate}</td>
                              <td>{inv.dueDate}</td>
                              <td>{formatCurrency(inv.grandTotal)}</td>
                              <td><span className={`status-badge ${inv.status.toLowerCase()}`}>{inv.status}</span></td>
                              <td style={{ textAlign: 'right' }}>
                                <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '10px' }} onClick={() => triggerPreviewInvoice(inv)}>View</button>
                                <button className="btn btn-secondary btn-sm" style={{ padding: '4px 10px', fontSize: '10px', marginLeft: '6px' }} onClick={(e) => startEditInvoice(inv, e)}>Edit</button>
                                <button className="btn btn-danger btn-sm" style={{ padding: '4px 10px', fontSize: '10px', marginLeft: '6px' }} onClick={(e) => handleDeleteInvoice(inv._id, e)}>Delete</button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: CLIENTS
                 ========================================================================== */}
            {currentTab === 'clients' && (
              <div className="subview">
                <div className="view-actions-bar">
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', color: 'var(--ivory)' }}>Registered Accounts</h2>
                  <button className="btn btn-primary" onClick={() => setShowAddClientModal(true)}>+ Add Client</button>
                </div>

                <div className="clients-grid">
                  {getFilteredClients().length === 0 ? (
                    <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No clients found.</div>
                  ) : (
                    getFilteredClients().map((c, idx) => {
                      const clientInvs = invoices.filter(inv => inv.clientId?._id === c._id || inv.clientId === c._id);
                      const clientBilled = clientInvs.filter(inv => inv.status === 'Paid').reduce((sum, inv) => sum + inv.grandTotal, 0);
                      return (
                        <div key={idx} className="luxury-card client-card" onClick={() => setSelectedClient(c)}>
                          <h3 className="client-card-name">{c.name}</h3>
                          <p className="client-card-meta">{c.contact} &bull; {c.email}</p>
                          <div className="client-card-stats">
                            <div>
                              <div className="client-card-stat-lbl">Settled Ledger</div>
                              <div className="client-card-stat-val">{formatCurrency(clientBilled)}</div>
                            </div>
                            <div>
                              <div className="client-card-stat-lbl">Invoices</div>
                              <div className="client-card-stat-val">{clientInvs.length}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: CREATE INVOICE (FORM BUILDER)
                 ========================================================================== */}
            {currentTab === 'create-invoice' && (
              <div className="subview">
                <div className="invoice-builder-layout">
                  <div className="view-actions-bar" style={{ marginBottom: 0 }}>
                    <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', color: 'var(--ivory)' }}>Bespoke Invoice Builder</h2>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn btn-secondary" onClick={() => switchTab('invoices')}>Cancel</button>
                      <button className="btn btn-primary" onClick={handleSaveInvoice}>Save Invoice</button>
                    </div>
                  </div>

                  <div className="gold-divider" style={{ margin: '16px 0' }}></div>

                  <form onSubmit={(e) => e.preventDefault()}>
                    <div className="builder-row">
                      {/* Business details */}
                      <div className="luxury-card">
                        <div className="drawer-section-title">Business Information</div>
                        <div className="form-group">
                          <label>Business Name</label>
                          <input type="text" className="form-control" disabled value={settings.businessName} />
                        </div>
                        <div className="form-group">
                          <label>Business Email</label>
                          <input type="email" className="form-control" disabled value={settings.businessEmail} />
                        </div>
                        <div className="form-group">
                          <label>Address</label>
                          <textarea className="form-control" style={{ height: '80px' }} disabled value={settings.businessAddress} />
                        </div>
                      </div>

                      {/* Client details */}
                      <div className="luxury-card">
                        <div className="drawer-section-title">Client Information</div>
                        <div className="form-group">
                          <label>Client Profile</label>
                          <select
                            className="form-control"
                            required
                            value={builderInvoice.clientId}
                            onChange={(e) => handleBuilderChange('clientId', e.target.value)}
                          >
                            <option value="">-- Choose Client --</option>
                            {clients.map((c, i) => (
                              <option key={i} value={c._id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        {(() => {
                          const client = clients.find(c => c._id === builderInvoice.clientId);
                          return (
                            <>
                              <div className="form-group">
                                <label>Contact Person</label>
                                <input type="text" className="form-control" readOnly placeholder="Choose client profile" value={client ? client.contact : ''} />
                              </div>
                              <div className="form-group">
                                <label>Contact Email</label>
                                <input type="email" className="form-control" readOnly placeholder="Choose client profile" value={client ? client.email : ''} />
                              </div>
                              <div className="form-group">
                                <label>Billing Address</label>
                                <textarea className="form-control" style={{ height: '60px' }} readOnly placeholder="Choose client profile" value={client ? client.address : ''} />
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      {/* Invoice Details */}
                      <div className="luxury-card">
                        <div className="drawer-section-title">Invoice Details</div>
                        <div className="form-group">
                          <label>Invoice Number</label>
                          <input
                            type="text"
                            className="form-control"
                            required
                            value={builderInvoice.number}
                            onChange={(e) => handleBuilderChange('number', e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label>Date Issued</label>
                          <input
                            type="date"
                            className="form-control"
                            required
                            value={builderInvoice.issueDate}
                            onChange={(e) => handleBuilderChange('issueDate', e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label>Due Date</label>
                          <input
                            type="date"
                            className="form-control"
                            required
                            value={builderInvoice.dueDate}
                            onChange={(e) => handleBuilderChange('dueDate', e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label>Status</label>
                          <select
                            className="form-control"
                            required
                            value={builderInvoice.status}
                            onChange={(e) => handleBuilderChange('status', e.target.value)}
                          >
                            <option value="Draft">Draft</option>
                            <option value="Pending">Pending</option>
                            <option value="Paid">Paid</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Items table */}
                    <div className="luxury-card" style={{ marginTop: '24px' }}>
                      <div className="drawer-section-title">Invoice Items</div>
                      <div className="luxury-table-container">
                        <table className="items-editor-table">
                          <thead>
                            <tr>
                              <th style={{ width: '50%' }}>Service / Item Description</th>
                              <th style={{ width: '15%' }}>Quantity</th>
                              <th style={{ width: '15%' }}>Unit Price</th>
                              <th style={{ width: '15%' }}>Line Total</th>
                              <th style={{ width: '5%', textAlign: 'right' }}></th>
                            </tr>
                          </thead>
                          <tbody>
                            {builderInvoice.items.map((item, idx) => (
                              <tr key={idx} className="builder-item-row">
                                <td>
                                  <input
                                    type="text"
                                    className="form-control"
                                    required
                                    placeholder="Service description..."
                                    value={item.description}
                                    onChange={(e) => handleBuilderItemChange(idx, 'description', e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    className="form-control"
                                    required
                                    min="1"
                                    value={item.qty}
                                    onChange={(e) => handleBuilderItemChange(idx, 'qty', parseInt(e.target.value) || 0)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    className="form-control"
                                    required
                                    min="0"
                                    step="0.01"
                                    value={item.price}
                                    onChange={(e) => handleBuilderItemChange(idx, 'price', parseFloat(e.target.value) || 0)}
                                  />
                                </td>
                                <td style={{ fontWeight: 600, paddingLeft: '16px' }}>
                                  {formatCurrency(item.qty * item.price)}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" className="btn btn-text" style={{ color: '#ef4444' }} onClick={() => removeBuilderItemRow(idx)}>&times;</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: '16px' }} onClick={addBuilderItemRow}>+ Add Item</button>
                    </div>

                    {/* Calculations summary */}
                    {(() => {
                      const { subtotal, taxAmount, discountAmount, grandTotal } = getBuilderTotals();
                      return (
                        <div className="invoice-summary-calc">
                          <div className="summary-box">
                            <div className="summary-line">
                              <span>Subtotal</span>
                              <span>{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="summary-line">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span>Tax (%)</span>
                                <input
                                  type="number"
                                  className="form-control"
                                  style={{ width: '60px', padding: '4px 8px', fontSize: '12px', marginLeft: '8px' }}
                                  value={builderInvoice.taxPct}
                                  onChange={(e) => handleBuilderChange('taxPct', parseFloat(e.target.value) || 0)}
                                />
                              </div>
                              <span>{formatCurrency(taxAmount)}</span>
                            </div>
                            <div className="summary-line">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span>Discount (%)</span>
                                <input
                                  type="number"
                                  className="form-control"
                                  style={{ width: '60px', padding: '4px 8px', fontSize: '12px', marginLeft: '8px' }}
                                  value={builderInvoice.discountPct}
                                  onChange={(e) => handleBuilderChange('discountPct', parseFloat(e.target.value) || 0)}
                                />
                              </div>
                              <span>({formatCurrency(discountAmount)})</span>
                            </div>
                            <div className="summary-line grand-total">
                              <span>Grand Total</span>
                              <span>{formatCurrency(grandTotal)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </form>
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: INVOICE PREVIEW / PRINT SHEET
                 ========================================================================== */}
            {currentTab === 'invoice-preview' && selectedInvoice && (
              <div className="subview">
                <div className="invoice-preview-container">
                  <div className="preview-controls">
                    <button className="btn btn-secondary" onClick={() => switchTab('invoices')}>Back to Invoices</button>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn btn-secondary" onClick={(e) => startEditInvoice(selectedInvoice, e)}>Edit Draft</button>
                      <button className="btn btn-primary" onClick={() => window.print()}>Print / Save PDF</button>
                    </div>
                  </div>

                  {/* Printable sheet */}
                  <div className="preview-paper" id="invoice-printable-paper">
                    <div className="paper-header">
                      <div className="paper-brand">
                        {settings.logoType === 'custom' ? (
                          <img src={`/${settings.logoFile}`} alt={settings.businessName} style={{ height: '48px', maxWidth: '240px', objectFit: 'contain', marginBottom: '8px', display: 'block' }} />
                        ) : (
                          <div className="logo-wordmark">{settings.businessName || 'BillForge'}</div>
                        )}
                        <p>Private Wealth & Consulting Ledger</p>
                      </div>
                      <div className="paper-title">
                        <h2>Invoice</h2>
                        <p>#{selectedInvoice.number}</p>
                      </div>
                    </div>

                    <div className="paper-meta-row">
                      <div className="paper-meta-col">
                        <h4>Issued From</h4>
                        <p><strong>{settings.businessName}</strong></p>
                        <p>{settings.businessEmail}</p>
                        <p style={{ whiteSpace: 'pre-line' }}>{settings.businessAddress}</p>
                      </div>
                      <div className="paper-meta-col">
                        <h4>Prepared For</h4>
                        <p><strong>{selectedInvoice.clientId?.name || getClientName(selectedInvoice.clientId)}</strong></p>
                        <p>Contact: {selectedInvoice.clientId?.contact || 'N/A'}</p>
                        <p>{selectedInvoice.clientId?.email || ''}</p>
                        <p style={{ whiteSpace: 'pre-line' }}>{selectedInvoice.clientId?.address || ''}</p>
                      </div>
                    </div>

                    <div className="paper-meta-row" style={{ marginBottom: '32px' }}>
                      <div className="paper-meta-col">
                        <h4>Dates</h4>
                        <p>Date Issued: <strong>{formatLongDate(selectedInvoice.issueDate)}</strong></p>
                        <p>Settlement Due: <strong>{formatLongDate(selectedInvoice.dueDate)}</strong></p>
                      </div>
                      <div className="paper-meta-col">
                        <h4>Payment Status</h4>
                        <p><span className={`status-badge ${selectedInvoice.status.toLowerCase()}`}>{selectedInvoice.status}</span></p>
                      </div>
                    </div>

                    <table className="paper-table">
                      <thead>
                        <tr>
                          <th style={{ width: '55%' }}>Service / Engagement</th>
                          <th style={{ width: '15%', textAlign: 'center' }}>Quantity</th>
                          <th style={{ width: '15%', textAlign: 'right' }}>Price</th>
                          <th style={{ width: '15%', textAlign: 'right' }}>Line Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoice.items.map((item, idx) => (
                          <tr key={idx}>
                            <td><strong>{item.description}</strong></td>
                            <td style={{ textAlign: 'center' }}>{item.qty}</td>
                            <td style={{ textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                            <td style={{ textAlign: 'right' }}>{formatCurrency(item.qty * item.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="paper-totals">
                      <div className="paper-totals-box">
                        <div className="paper-totals-line">
                          <span>Subtotal</span>
                          <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                        </div>
                        <div className="paper-totals-line">
                          <span>Tax ({selectedInvoice.taxPct}%)</span>
                          <span>{formatCurrency(selectedInvoice.taxAmount)}</span>
                        </div>
                        <div className="paper-totals-line">
                          <span>Discount ({selectedInvoice.discountPct}%)</span>
                          <span>-{formatCurrency(selectedInvoice.discountAmount)}</span>
                        </div>
                        <div className="paper-totals-line grand">
                          <span>Grand Total</span>
                          <span>{formatCurrency(selectedInvoice.grandTotal)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="paper-footer">
                      <div className="paper-note">
                        <h5>Terms & Disclosures</h5>
                        <p>Please settle the outstanding amount within the terms described in our engagement agreement. For bank transfers, quote the invoice number on the ledger reference fields.</p>
                      </div>
                      <div className="paper-signature">
                        <div className="signature-line"></div>
                        <p>Authorized Ledger Signature</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: ANALYTICS
                 ========================================================================== */}
            {currentTab === 'analytics' && (
              <div className="subview">
                <div className="analytics-grid">
                  <div className="luxury-card chart-panel-large">
                    <div className="panel-title">Monthly Income Curves</div>
                    <div className="chart-container" style={{ height: '320px' }}>
                      {renderBarChart()}
                    </div>
                  </div>

                  <div className="luxury-card">
                    <div className="panel-title">Ledger Status Ratios</div>
                    <div className="pie-chart-wrapper">
                      <div style={{ width: '200px', height: '200px', position: 'relative' }}>
                        {renderDonutChart()}
                      </div>
                      {(() => {
                        let paid = 0, pending = 0, draft = 0;
                        invoices.forEach(inv => {
                          if (inv.status === 'Paid') paid++;
                          else if (inv.status === 'Pending') pending++;
                          else if (inv.status === 'Draft') draft++;
                        });
                        const total = paid + pending + draft;
                        const paidPct = total > 0 ? Math.round((paid / total) * 100) : 0;
                        const pendingPct = total > 0 ? Math.round((pending / total) * 100) : 0;
                        const draftPct = total > 0 ? Math.round((draft / total) * 100) : 0;
                        return (
                          <ul className="pie-legend">
                            <li className="pie-legend-item"><span className="legend-dot" style={{ backgroundColor: '#10b981' }}></span> Paid ({paidPct}%)</li>
                            <li className="pie-legend-item"><span className="legend-dot" style={{ backgroundColor: '#f59e0b' }}></span> Pending ({pendingPct}%)</li>
                            <li className="pie-legend-item"><span className="legend-dot" style={{ backgroundColor: '#9ca3af' }}></span> Draft ({draftPct}%)</li>
                          </ul>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="luxury-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div className="panel-title">Key Performance Indicators</div>
                    {(() => {
                      const pendingCount = invoices.filter(inv => inv.status === 'Pending').length;
                      const averageVal = invoices.length > 0 ? (invoices.reduce((sum, inv) => sum + inv.grandTotal, 0) / invoices.length) : 0;
                      return (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', flexGrow: 1, alignContent: 'center' }}>
                          <div style={{ borderRight: '1px solid var(--border-gold)', paddingRight: '20px' }}>
                            <div className="kpi-label">Outstanding Invoices</div>
                            <div className="kpi-val" style={{ fontSize: '26px' }}>{pendingCount}</div>
                            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>Requiring action</p>
                          </div>
                          <div style={{ paddingLeft: '10px' }}>
                            <div className="kpi-label">Average Invoice Value</div>
                            <div className="kpi-val" style={{ fontSize: '26px' }}>{formatCurrency(averageVal)}</div>
                            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>Per billing cycle</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================================================
                 SUBVIEW: SETTINGS
                 ========================================================================== */}
            {currentTab === 'settings' && (
              <div className="subview">
                <div className="builder-row">
                  {/* Profile Settings */}
                  <div className="luxury-card">
                    <div className="drawer-section-title">Business Profile</div>
                    <div className="form-group">
                      <label>Default Business Name</label>
                      <input
                        type="text" className="form-control"
                        value={profileForm.businessName}
                        onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Default Business Email</label>
                      <input
                        type="email" className="form-control"
                        value={profileForm.businessEmail}
                        onChange={(e) => setProfileForm({ ...profileForm, businessEmail: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Default Business Address</label>
                      <textarea
                        className="form-control" style={{ height: '100px' }}
                        value={profileForm.businessAddress}
                        onChange={(e) => setProfileForm({ ...profileForm, businessAddress: e.target.value })}
                      />
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSettingsSubmit('Profile settings', profileForm)}>Update Profile</button>
                  </div>

                  {/* Billing Preferences */}
                  <div className="luxury-card">
                    <div className="drawer-section-title">Billing Preferences</div>
                    <div className="form-group">
                      <label>Currency Settings</label>
                      <select
                        className="form-control"
                        value={billingForm.currency}
                        onChange={(e) => setBillingForm({ ...billingForm, currency: e.target.value })}
                      >
                        <option value="$">US Dollar ($)</option>
                        <option value="&pound;">British Pound Sterling (&pound;)</option>
                        <option value="&euro;">Euro (&euro;)</option>
                        <option value="&yen;">Japanese Yen (&yen;)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Default Tax Rate (%)</label>
                      <input
                        type="number" className="form-control"
                        value={billingForm.taxRate}
                        onChange={(e) => setBillingForm({ ...billingForm, taxRate: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Default Discount Rate (%)</label>
                      <input
                        type="number" className="form-control"
                        value={billingForm.discountRate}
                        onChange={(e) => setBillingForm({ ...billingForm, discountRate: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSettingsSubmit('Billing preferences', billingForm)}>Save Preferences</button>
                  </div>

                  {/* Branding */}
                  <div className="luxury-card">
                    <div className="drawer-section-title">Logo & Typography Theme</div>
                    <div className="form-group">
                      <label>Logo Type</label>
                      <select
                        className="form-control"
                        value={brandingForm.logoType}
                        onChange={(e) => setBrandingForm({ ...brandingForm, logoType: e.target.value })}
                      >
                        <option value="text">Cormorant Garamond Cursive Wordmark</option>
                        <option value="custom">Brandkit Digital Logo (Image)</option>
                      </select>
                    </div>
                    {brandingForm.logoType === 'custom' && (
                      <div className="form-group">
                        <label>Select Logo File</label>
                        <select
                          className="form-control"
                          value={brandingForm.logoFile}
                          onChange={(e) => setBrandingForm({ ...brandingForm, logoFile: e.target.value })}
                        >
                          <option value="Logo.png">Logo.png (Gold Signature)</option>
                          <option value="logo2.png">logo2.png (Gold Shield crest)</option>
                          <option value="Brandkit.png">Brandkit.png (Complete kit)</option>
                        </select>
                      </div>
                    )}
                    <div className="form-group">
                      <label>Color Customization</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                        <span style={{ display: 'inline-block', width: '20px', height: '20px', backgroundColor: '#C8A45D', borderRadius: '50%', border: '1px solid #fff' }}></span>
                        <span>Accent Gold (#C8A45D)</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                        <span style={{ display: 'inline-block', width: '20px', height: '20px', backgroundColor: '#0B1320', borderRadius: '50%', border: '1px solid #fff' }}></span>
                        <span>Midnight Navy (#0B1320)</span>
                      </div>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSettingsSubmit('Branding settings', brandingForm)}>Apply Branding</button>
                  </div>
                </div>
              </div>
            )}
          </main>

          {/* ==========================================================================
               DRAWER BACKDROP & CLIENT PROFILE DRAWER
               ========================================================================== */}
          <div className={`drawer-backdrop ${selectedClient ? 'active' : ''}`} onClick={() => setSelectedClient(null)}>
            {selectedClient && (
              <div className={`profile-drawer ${selectedClient ? 'active' : ''}`} onClick={(e) => e.stopPropagation()}>
                <button className="drawer-close" onClick={() => setSelectedClient(null)}>
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="drawer-header">
                  <h3>{selectedClient.name}</h3>
                  <p>{selectedClient.contact}</p>
                </div>

                <div className="gold-divider" style={{ margin: '8px 0' }}></div>

                <div>
                  <div className="drawer-section-title">Account Details</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
                    <div>
                      <label style={{ fontSize: '10px', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Billing Address</label>
                      <span style={{ whiteSpace: 'pre-line', color: 'var(--text-light)' }}>{selectedClient.address}</span>
                    </div>
                    <div>
                      <label style={{ fontSize: '10px', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Direct Email</label>
                      <span style={{ color: 'var(--text-light)' }}>{selectedClient.email}</span>
                    </div>
                  </div>
                </div>

                {(() => {
                  const clientInvs = invoices.filter(inv => inv.clientId?._id === selectedClient._id || inv.clientId === selectedClient._id);
                  const clientBilled = clientInvs.filter(inv => inv.status === 'Paid').reduce((sum, inv) => sum + inv.grandTotal, 0);
                  return (
                    <>
                      <div>
                        <div className="drawer-section-title">Ledger Balance Summary</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                          <div className="luxury-card" style={{ padding: '16px', backgroundColor: 'var(--bg-primary)' }}>
                            <div className="kpi-label" style={{ fontSize: '9px' }}>Total Billed</div>
                            <div className="kpi-val" style={{ fontSize: '22px' }}>{formatCurrency(clientBilled)}</div>
                          </div>
                          <div className="luxury-card" style={{ padding: '16px', backgroundColor: 'var(--bg-primary)' }}>
                            <div className="kpi-label" style={{ fontSize: '9px' }}>Ledgers Count</div>
                            <div className="kpi-val" style={{ fontSize: '22px' }}>{clientInvs.length}</div>
                          </div>
                        </div>
                      </div>

                      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                        <div className="drawer-section-title">Invoicing Ledger History</div>
                        <div className="luxury-table-container" style={{ flexGrow: 1, overflowY: 'auto', maxHeight: '280px' }}>
                          <table className="luxury-table" style={{ fontSize: '12px' }}>
                            <thead>
                              <tr>
                                <th>Invoice</th>
                                <th>Due Date</th>
                                <th>Amount</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {clientInvs.length === 0 ? (
                                <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No invoicing history</td></tr>
                              ) : (
                                clientInvs.map((inv, idx) => (
                                  <tr key={idx} style={{ cursor: 'pointer' }} onClick={() => { setSelectedClient(null); triggerPreviewInvoice(inv); }}>
                                    <td><strong>{inv.number}</strong></td>
                                    <td>{inv.dueDate}</td>
                                    <td>{formatCurrency(inv.grandTotal)}</td>
                                    <td><span className={`status-badge ${inv.status.toLowerCase()}`}>{inv.status}</span></td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  );
                })()}

                <div className="modal-actions" style={{ marginTop: 'auto' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => triggerEditClient(selectedClient)}>Edit Profile</button>
                  <button className="btn btn-danger btn-sm" style={{ marginRight: 'auto', marginLeft: '8px' }} onClick={() => handleDeleteClient(selectedClient._id)}>Remove Account</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setSelectedClient(null)}>Close</button>
                </div>
              </div>
            )}
          </div>

          {/* ==========================================================================
               ADD CLIENT MODAL
               ========================================================================== */}
          <div className={`modal-backdrop ${showAddClientModal ? 'active' : ''}`} onClick={() => setShowAddClientModal(false)}>
            <div className="luxury-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-title">Register Premium Client</div>
              <form onSubmit={handleCreateClient}>
                <div className="form-group">
                  <label>Company Name</label>
                  <input
                    type="text" className="form-control" required placeholder="Aurelia Wealth Advisers"
                    value={newClientForm.name}
                    onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Primary Contact Person</label>
                  <input
                    type="text" className="form-control" required placeholder="Aurelia Vance"
                    value={newClientForm.contact}
                    onChange={(e) => setNewClientForm({ ...newClientForm, contact: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Contact Email</label>
                  <input
                    type="email" className="form-control" required placeholder="contact@aurelia.com"
                    value={newClientForm.email}
                    onChange={(e) => setNewClientForm({ ...newClientForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Billing Address</label>
                  <textarea
                    className="form-control" style={{ height: '80px' }} required placeholder="12 St James's Place, London, SW1A 1NP"
                    value={newClientForm.address}
                    onChange={(e) => setNewClientForm({ ...newClientForm, address: e.target.value })}
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddClientModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Register Account</button>
                </div>
              </form>
            </div>
          </div>

          {/* ==========================================================================
               EDIT CLIENT MODAL
               ========================================================================== */}
          <div className={`modal-backdrop ${showEditClientModal ? 'active' : ''}`} onClick={() => setShowEditClientModal(false)}>
            <div className="luxury-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-title">Edit Client Profile</div>
              <form onSubmit={handleUpdateClient}>
                <div className="form-group">
                  <label>Company Name</label>
                  <input
                    type="text" className="form-control" required
                    value={editClientForm.name}
                    onChange={(e) => setEditClientForm({ ...editClientForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Primary Contact Person</label>
                  <input
                    type="text" className="form-control" required
                    value={editClientForm.contact}
                    onChange={(e) => setEditClientForm({ ...editClientForm, contact: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Contact Email</label>
                  <input
                    type="email" className="form-control" required
                    value={editClientForm.email}
                    onChange={(e) => setEditClientForm({ ...editClientForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Billing Address</label>
                  <textarea
                    className="form-control" style={{ height: '80px' }} required
                    value={editClientForm.address}
                    onChange={(e) => setEditClientForm({ ...editClientForm, address: e.target.value })}
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditClientModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
