const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Create uploads folder
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// File Upload Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ============ SAMPLE DATA ============
let documents = [
  { id: 1, docId: 'DOC-001', customer: 'John Doe', type: 'Invoice', status: 'New', issue: 'Missing signature', priority: 'High', assignedTo: 'Admin', date: '2024-01-15' },
  { id: 2, docId: 'DOC-002', customer: 'Jane Smith', type: 'Contract', status: 'In Progress', issue: 'Clause mismatch', priority: 'Medium', assignedTo: 'QC Team', date: '2024-01-14' },
  { id: 3, docId: 'DOC-003', customer: 'Acme Corp', type: 'Report', status: 'New', issue: 'Data incomplete', priority: 'Low', assignedTo: 'Admin', date: '2024-01-13' },
  { id: 4, docId: 'DOC-004', customer: 'Global Inc', type: 'Agreement', status: 'Resolved', issue: 'Expired date', priority: 'Critical', assignedTo: 'Manager', date: '2024-01-12' },
  { id: 5, docId: 'DOC-005', customer: 'Tech Solutions', type: 'Proposal', status: 'In Progress', issue: 'Pricing error', priority: 'High', assignedTo: 'QC Team', date: '2024-01-11' }
];

let users = [
  { id: 1, name: 'Admin User', email: 'admin@qc.com', password: 'admin123', role: 'admin', status: 'active' },
  { id: 2, name: 'QC Manager', email: 'manager@qc.com', password: 'manager123', role: 'manager', status: 'active' },
  { id: 3, name: 'QC Staff', email: 'staff@qc.com', password: 'staff123', role: 'staff', status: 'inactive' }
];

// ============ API ROUTES ============

// Test route
app.get('/', (req, res) => {
  res.json({ 
    message: '🚀 QC Dashboard Backend is running!',
    version: '2.0',
    endpoints: ['/api/login', '/api/documents', '/api/stats', '/api/upload']
  });
});

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({
      token: 'jwt-token-' + user.id,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// Get all documents
app.get('/api/documents', (req, res) => {
  res.json(documents);
});

// Get stats
app.get('/api/stats', (req, res) => {
  const total = documents.length;
  const newCount = documents.filter(d => d.status === 'New').length;
  const inProgress = documents.filter(d => d.status === 'In Progress').length;
  const resolved = documents.filter(d => d.status === 'Resolved').length;
  
  res.json({
    total, new: newCount, inProgress, resolved,
    priority: {
      High: documents.filter(d => d.priority === 'High').length,
      Medium: documents.filter(d => d.priority === 'Medium').length,
      Low: documents.filter(d => d.priority === 'Low').length,
      Critical: documents.filter(d => d.priority === 'Critical').length
    }
  });
});

// Add document
app.post('/api/documents', (req, res) => {
  const newDoc = {
    id: documents.length + 1,
    docId: `DOC-${String(documents.length + 101).padStart(3, '0')}`,
    date: new Date().toISOString().split('T')[0],
    assignedTo: 'Unassigned',
    ...req.body
  };
  documents.unshift(newDoc);
  res.json(newDoc);
});

// Update document
app.put('/api/documents/:id', (req, res) => {
  const index = documents.findIndex(d => d.id == req.params.id);
  if (index !== -1) {
    documents[index] = { ...documents[index], ...req.body };
    res.json(documents[index]);
  } else {
    res.status(404).json({ error: 'Not found' });
  }
});

// Delete document
app.delete('/api/documents/:id', (req, res) => {
  documents = documents.filter(d => d.id != req.params.id);
  res.json({ success: true });
});

// Get users
app.get('/api/users', (req, res) => {
  res.json(users.map(u => ({ 
    id: u.id, 
    name: u.name, 
    email: u.email, 
    role: u.role, 
    status: u.status 
  })));
});

// File upload
app.post('/api/upload', upload.single('file'), (req, res) => {
  res.json({
    success: true,
    message: 'File uploaded successfully',
    file: {
      name: req.file.originalname,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Backend running: http://localhost:${PORT}`);
  console.log(`📁 Uploads folder: backend/uploads/`);
});