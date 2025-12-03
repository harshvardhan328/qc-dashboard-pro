import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  // ============ STATES ============
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Dashboard states
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({});
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  
  // Upload states
  const [uploadFile, setUploadFile] = useState(null);
  
  // Users states
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'staff',
    status: 'active'
  });
  
  // Settings states
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    autoSave: true,
    language: 'English',
    itemsPerPage: '25',
    exportFormat: 'CSV',
    includeTimestamps: true
  });
  
  // Form states
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [docForm, setDocForm] = useState({
    customer: '',
    type: 'Invoice',
    issue: '',
    priority: 'Medium',
    status: 'New'
  });
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  // Comments & Audit states
  const [comments, setComments] = useState({
    '1': [
      { id: 1, user: 'Admin', text: 'Signature missing, needs customer approval', time: '2 hours ago' },
      { id: 2, user: 'Manager', text: 'Forwarded to legal team', time: '1 hour ago' }
    ],
    '2': [
      { id: 1, user: 'Staff', text: 'Clause 3.2 needs review', time: '3 hours ago' }
    ],
    '3': [
      { id: 1, user: 'Admin', text: 'Data incomplete, please contact customer', time: '4 hours ago' }
    ]
  });
  const [newComment, setNewComment] = useState('');
  
  const [auditLogs, setAuditLogs] = useState([
    { id: 1, user: 'Admin', action: 'created document', target: 'DOC-001', time: '2024-01-15 10:30' },
    { id: 2, user: 'Manager', action: 'updated status', target: 'DOC-001', from: 'New', to: 'In Progress', time: '2024-01-15 11:45' },
    { id: 3, user: 'Staff', action: 'edited priority', target: 'DOC-002', from: 'Medium', to: 'High', time: '2024-01-15 14:20' },
    { id: 4, user: 'Admin', action: 'resolved issue', target: 'DOC-004', time: '2024-01-14 09:15' },
    { id: 5, user: 'Manager', action: 'added comment', target: 'DOC-001', time: '2024-01-15 13:30' }
  ]);
  
  // ============ EFFECTS ============
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      setIsLoggedIn(true);
      setUser(JSON.parse(savedUser));
      fetchData();
    }
  }, []);
  
  useEffect(() => {
    if (isLoggedIn) {
      if (activeTab === 'dashboard') {
        fetchData();
      } else if (activeTab === 'users') {
        fetchUsers();
      }
    }
  }, [isLoggedIn, activeTab]);
  
  // ============ API FUNCTIONS ============
  const fetchData = async () => {
    try {
      const [docsRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/documents'),
        axios.get('http://localhost:5000/api/stats')
      ]);
      setDocuments(docsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };
  
  const fetchUsers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/users');
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      // Demo users
      setUsers([
        { id: 1, name: 'Admin User', email: 'admin@qc.com', role: 'admin', status: 'active' },
        { id: 2, name: 'QC Manager', email: 'manager@qc.com', role: 'manager', status: 'active' },
        { id: 3, name: 'QC Staff', email: 'staff@qc.com', role: 'staff', status: 'inactive' }
      ]);
    }
  };
  
  // ============ HANDLERS ============
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/login', loginForm);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      setIsLoggedIn(true);
      fetchData();
      // Add audit log
      addAuditLog('logged in', 'system', {});
    } catch (error) {
      alert('Login failed! Try: admin@qc.com / admin123');
    }
  };
  
  const handleLogout = () => {
    localStorage.clear();
    setIsLoggedIn(false);
    setUser(null);
    addAuditLog('logged out', 'system', {});
  };
  
  const handleAddDocument = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/documents', docForm);
      setDocuments([res.data, ...documents]);
      setShowAddModal(false);
      setDocForm({ customer: '', type: 'Invoice', issue: '', priority: 'Medium', status: 'New' });
      fetchData();
      // Add audit log
      addAuditLog('created document', res.data.docId, { details: docForm });
      alert('✅ Document added successfully!');
    } catch (error) {
      console.error('Error adding document:', error);
    }
  };
  
  const handleEditDocument = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:5000/api/documents/${selectedDoc.id}`, docForm);
      fetchData();
      setShowEditModal(false);
      setSelectedDoc(null);
      setDocForm({ customer: '', type: 'Invoice', issue: '', priority: 'Medium', status: 'New' });
      // Add audit log
      addAuditLog('edited document', selectedDoc.docId, { changes: docForm });
      alert('✅ Document updated successfully!');
    } catch (error) {
      console.error('Error editing document:', error);
    }
  };
  
  const handleDeleteDocument = async (id) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        const doc = documents.find(d => d.id === id);
        await axios.delete(`http://localhost:5000/api/documents/${id}`);
        fetchData();
        // Add audit log
        addAuditLog('deleted document', doc?.docId || id.toString(), {});
        alert('✅ Document deleted successfully!');
      } catch (error) {
        console.error('Error deleting document:', error);
      }
    }
  };
  
  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      alert('Please select a file first!');
      return;
    }
    
    const formData = new FormData();
    formData.append('file', uploadFile);
    
    try {
      const res = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Add audit log
      addAuditLog('uploaded file', uploadFile.name, { type: uploadFile.type, size: uploadFile.size });
      alert(`✅ ${res.data.message || 'File uploaded successfully!'}`);
      setUploadFile(null);
    } catch (error) {
      alert('❌ Upload failed!');
    }
  };
  
  const handleAddUser = (e) => {
    e.preventDefault();
    const newUser = {
      id: users.length + 1,
      ...userForm,
      email: userForm.email.toLowerCase()
    };
    setUsers([...users, newUser]);
    setShowUserModal(false);
    setUserForm({ name: '', email: '', role: 'staff', status: 'active' });
    // Add audit log
    addAuditLog('added user', userForm.email, { role: userForm.role });
    alert('✅ User added successfully!');
  };
  
  const handleEditUser = (userId) => {
    const userToEdit = users.find(u => u.id === userId);
    if (userToEdit) {
      setUserForm(userToEdit);
      setShowUserModal(true);
    }
  };
  
  const handleDeleteUser = (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      const userToDelete = users.find(u => u.id === userId);
      setUsers(users.filter(u => u.id !== userId));
      // Add audit log
      addAuditLog('deleted user', userToDelete?.email || userId.toString(), {});
      alert('✅ User deleted successfully!');
    }
  };
  
  const handleSaveSettings = () => {
    localStorage.setItem('qc-settings', JSON.stringify(settings));
    // Add audit log
    addAuditLog('saved settings', 'system', { settings });
    alert('✅ Settings saved successfully!');
  };
  
  const handleResetSettings = () => {
    if (window.confirm('Reset all settings to default?')) {
      setSettings({
        notifications: true,
        darkMode: false,
        autoSave: true,
        language: 'English',
        itemsPerPage: '25',
        exportFormat: 'CSV',
        includeTimestamps: true
      });
      // Add audit log
      addAuditLog('reset settings', 'system', {});
      alert('✅ Settings reset to default!');
    }
  };
  
  const handleExportData = (format) => {
    const dataStr = JSON.stringify(documents, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `qc-documents-${new Date().toISOString().split('T')[0]}.${format.toLowerCase()}`;
    
    let linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    // Add audit log
    addAuditLog('exported data', format, { count: documents.length });
    alert(`✅ Documents exported as ${format}!`);
  };
  
  // ============ COMMENTS & AUDIT HANDLERS ============
  const handleAddComment = (docId) => {
    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }
    
    const updatedComments = { ...comments };
    if (!updatedComments[docId]) {
      updatedComments[docId] = [];
    }
    
    const doc = documents.find(d => d.id === docId);
    
    updatedComments[docId].unshift({
      id: Date.now(),
      user: user?.name || 'User',
      text: newComment,
      time: 'Just now'
    });
    
    setComments(updatedComments);
    
    // Add audit log
    addAuditLog('added comment', doc?.docId || docId.toString(), { 
      commentLength: newComment.length 
    });
    
    setNewComment('');
    alert('✅ Comment added successfully!');
  };
  
  const addAuditLog = (action, target, details = {}) => {
    const newLog = {
      id: auditLogs.length + 1,
      user: user?.name || 'System',
      action,
      target,
      ...details,
      time: new Date().toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    
    setAuditLogs([newLog, ...auditLogs.slice(0, 49)]); // Keep only last 50 logs
  };
  
  const handleViewDetails = (doc) => {
    setSelectedDoc(doc);
    setShowDetailModal(true);
    // Add audit log
    addAuditLog('viewed details', doc.docId, {});
  };
  
  // ============ FILTER LOGIC ============
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = search === '' || 
      doc.customer.toLowerCase().includes(search.toLowerCase()) ||
      doc.docId.toLowerCase().includes(search.toLowerCase()) ||
      doc.issue.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || doc.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || doc.priority === filterPriority;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });
  
  // ============ RENDER LOGIN SCREEN ============
  if (!isLoggedIn) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <div style={styles.loginHeader}>
            <h1>🔐 QC Dashboard</h1>
            <p>Advanced Quality Control System</p>
          </div>
          
          <form onSubmit={handleLogin} style={styles.loginForm}>
            <div style={styles.inputGroup}>
              <label>Email Address</label>
              <input
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                placeholder="admin@qc.com"
                style={styles.input}
                required
              />
            </div>
            
            <div style={styles.inputGroup}>
              <label>Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                placeholder="••••••••"
                style={styles.input}
                required
              />
            </div>
            
            <button type="submit" style={styles.loginButton}>
              Sign In
            </button>
          </form>
          
          <div style={styles.demoAccounts}>
            <h4>Demo Accounts:</h4>
            <div style={styles.accountList}>
              <div>👨‍💼 Admin: admin@qc.com / admin123</div>
              <div>👩‍💼 Manager: manager@qc.com / manager123</div>
              <div>👨‍🔧 Staff: staff@qc.com / staff123</div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // ============ RENDER DASHBOARD ============
  return (
    <div style={styles.container}>
      {/* SIDEBAR */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2>📊 QC Workspace</h2>
          <div style={styles.userInfo}>
            <span style={styles.avatar}>
              {user?.name?.charAt(0) || '👤'}
            </span>
            <div>
              <strong>{user?.name}</strong>
              <div style={styles.userRole}>{user?.role}</div>
            </div>
          </div>
        </div>
        
        <nav style={styles.nav}>
          {/* Dashboard Tab */}
          <div 
            onClick={() => setActiveTab('dashboard')}
            style={activeTab === 'dashboard' ? styles.navItemActive : styles.navItem}
          >
            <span>📋 Dashboard</span>
          </div>
          
          {/* Documents Tab */}
          <div 
            onClick={() => setActiveTab('documents')}
            style={activeTab === 'documents' ? styles.navItemActive : styles.navItem}
          >
            <span>📄 Documents</span>
            <span style={styles.badge}>{documents.length}</span>
          </div>
          
          {/* Upload Tab */}
          <div 
            onClick={() => setActiveTab('upload')}
            style={activeTab === 'upload' ? styles.navItemActive : styles.navItem}
          >
            <span>📁 Upload</span>
          </div>
          
          {/* Users Tab */}
          <div 
            onClick={() => setActiveTab('users')}
            style={activeTab === 'users' ? styles.navItemActive : styles.navItem}
          >
            <span>👥 Users</span>
            <span style={styles.badge}>{users.length}</span>
          </div>
          
          {/* Settings Tab */}
          <div 
            onClick={() => setActiveTab('settings')}
            style={activeTab === 'settings' ? styles.navItemActive : styles.navItem}
          >
            <span>⚙️ Settings</span>
          </div>
          
          {/* Audit Trail Tab */}
          <div 
            onClick={() => setActiveTab('audit')}
            style={activeTab === 'audit' ? styles.navItemActive : styles.navItem}
          >
            <span>📝 Audit Trail</span>
            <span style={styles.badge}>{auditLogs.length}</span>
          </div>
        </nav>
        
        <div style={styles.sidebarFooter}>
          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={styles.mainContent}>
        
        {/* ============ DASHBOARD TAB ============ */}
        {activeTab === 'dashboard' && (
          <>
            {/* Header */}
            <div style={styles.header}>
              <div>
                <h1>Quality Control Dashboard</h1>
                <p style={styles.subtitle}>Monitor, manage, and track document quality</p>
              </div>
              
              <div style={styles.headerActions}>
                <div style={styles.searchBox}>
                  <input
                    type="text"
                    placeholder="Search documents..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={styles.searchInput}
                  />
                  <span style={styles.searchIcon}>🔍</span>
                </div>
                
                <button 
                  onClick={() => setShowAddModal(true)}
                  style={styles.primaryButton}
                >
                  + New Document
                </button>
              </div>
            </div>

            {/* Stats Cards */}
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>📊</div>
                <div>
                  <h3>Total Documents</h3>
                  <h2>{stats.total || 0}</h2>
                </div>
              </div>
              
              <div style={{...styles.statCard, borderLeft: '4px solid #1976d2'}}>
                <div style={{...styles.statIcon, background: '#e3f2fd'}}>🆕</div>
                <div>
                  <h3>New</h3>
                  <h2 style={{color: '#1976d2'}}>{stats.new || 0}</h2>
                </div>
              </div>
              
              <div style={{...styles.statCard, borderLeft: '4px solid #f57c00'}}>
                <div style={{...styles.statIcon, background: '#fff3e0'}}>⏳</div>
                <div>
                  <h3>In Progress</h3>
                  <h2 style={{color: '#f57c00'}}>{stats.inProgress || 0}</h2>
                </div>
              </div>
              
              <div style={{...styles.statCard, borderLeft: '4px solid #388e3c'}}>
                <div style={{...styles.statIcon, background: '#e8f5e9'}}>✅</div>
                <div>
                  <h3>Resolved</h3>
                  <h2 style={{color: '#388e3c'}}>{stats.resolved || 0}</h2>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div style={styles.filters}>
              <select 
                value={filterStatus} 
                onChange={(e) => setFilterStatus(e.target.value)}
                style={styles.filterSelect}
              >
                <option value="all">All Status</option>
                <option value="New">New</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
              
              <select 
                value={filterPriority} 
                onChange={(e) => setFilterPriority(e.target.value)}
                style={styles.filterSelect}
              >
                <option value="all">All Priority</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
                <option value="Critical">Critical</option>
              </select>
              
              <button 
                onClick={() => {
                  setFilterStatus('all');
                  setFilterPriority('all');
                  setSearch('');
                }}
                style={styles.clearButton}
              >
                Clear Filters
              </button>
            </div>

            {/* Documents Table */}
            <div style={styles.tableContainer}>
              <div style={styles.tableHeader}>
                <h3>📄 Documents ({filteredDocuments.length})</h3>
                <div>
                  <button 
                    onClick={() => setShowAddModal(true)}
                    style={styles.smallButton}
                  >
                    + Add New
                  </button>
                  <button 
                    onClick={() => handleExportData('JSON')}
                    style={{...styles.smallButton, marginLeft: '10px'}}
                  >
                    Export Data
                  </button>
                </div>
              </div>
              
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Issue</th>
                      <th>Priority</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocuments.map(doc => (
                      <tr key={doc.id}>
                        <td><strong>{doc.docId}</strong></td>
                        <td>{doc.customer}</td>
                        <td>{doc.type}</td>
                        <td>
                          <span style={{
                            ...styles.statusBadge,
                            background: doc.status === 'New' ? '#e3f2fd' :
                                      doc.status === 'In Progress' ? '#fff3e0' :
                                      '#e8f5e9',
                            color: doc.status === 'New' ? '#1976d2' :
                                  doc.status === 'In Progress' ? '#f57c00' :
                                  '#388e3c'
                          }}>
                            {doc.status}
                          </span>
                        </td>
                        <td>{doc.issue}</td>
                        <td>
                          <span style={{
                            ...styles.priorityBadge,
                            background: doc.priority === 'High' ? '#ffebee' :
                                      doc.priority === 'Critical' ? '#fce4ec' :
                                      doc.priority === 'Medium' ? '#fff8e1' :
                                      '#e8f5e9',
                            color: doc.priority === 'High' ? '#d32f2f' :
                                  doc.priority === 'Critical' ? '#c2185b' :
                                  doc.priority === 'Medium' ? '#f57c00' :
                                  '#388e3c'
                          }}>
                            {doc.priority}
                          </span>
                        </td>
                        <td>{doc.date}</td>
                        <td>
                          <button 
                            onClick={() => handleViewDetails(doc)}
                            style={styles.actionButton}
                          >
                            View
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedDoc(doc);
                              setDocForm(doc);
                              setShowEditModal(true);
                            }}
                            style={{...styles.actionButton, marginLeft: '5px'}}
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteDocument(doc.id)}
                            style={{...styles.actionButton, marginLeft: '5px', background: '#ffebee', color: '#d32f2f'}}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ============ DOCUMENTS TAB ============ */}
        {activeTab === 'documents' && (
          <div>
            <div style={styles.header}>
              <div>
                <h1>📄 All Documents</h1>
                <p style={styles.subtitle}>Manage and track all quality documents</p>
              </div>
              <div style={styles.headerActions}>
                <button 
                  onClick={() => setShowAddModal(true)}
                  style={styles.primaryButton}
                >
                  + Add Document
                </button>
              </div>
            </div>

            <div style={styles.tableContainer}>
              <div style={styles.tableHeader}>
                <h3>Total Documents: {documents.length}</h3>
                <div>
                  <button 
                    onClick={() => handleExportData('CSV')}
                    style={styles.smallButton}
                  >
                    Export CSV
                  </button>
                  <button 
                    onClick={() => handleExportData('PDF')}
                    style={{...styles.smallButton, marginLeft: '10px'}}
                  >
                    Export PDF
                  </button>
                </div>
              </div>
              
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Issue</th>
                      <th>Priority</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map(doc => (
                      <tr key={doc.id}>
                        <td><strong>{doc.docId}</strong></td>
                        <td>{doc.customer}</td>
                        <td>{doc.type}</td>
                        <td>
                          <span style={{
                            ...styles.statusBadge,
                            background: doc.status === 'New' ? '#e3f2fd' :
                                      doc.status === 'In Progress' ? '#fff3e0' :
                                      '#e8f5e9'
                          }}>
                            {doc.status}
                          </span>
                        </td>
                        <td>{doc.issue}</td>
                        <td>
                          <span style={{
                            ...styles.priorityBadge,
                            background: doc.priority === 'High' ? '#ffebee' :
                                      doc.priority === 'Medium' ? '#fff8e1' :
                                      '#e8f5e9'
                          }}>
                            {doc.priority}
                          </span>
                        </td>
                        <td>{doc.date}</td>
                        <td>
                          <button 
                            onClick={() => handleViewDetails(doc)}
                            style={styles.actionButton}
                          >
                            View
                          </button>
                          
                          <button 
                            onClick={() => {
                              setSelectedDoc(doc);
                              setDocForm(doc);
                              setShowEditModal(true);
                            }}
                            style={{...styles.actionButton, marginLeft: '5px'}}
                          >
                            Edit
                          </button>
                          
                          <button 
                            onClick={() => handleDeleteDocument(doc.id)}
                            style={{...styles.actionButton, marginLeft: '5px', background: '#ffebee', color: '#d32f2f'}}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============ UPLOAD TAB ============ */}
        {activeTab === 'upload' && (
          <div>
            <div style={styles.header}>
              <div>
                <h1>📁 Upload Files</h1>
                <p style={styles.subtitle}>Upload CSV, PDF, Excel, and Image files</p>
              </div>
            </div>

            <div style={styles.uploadContainer}>
              {/* CSV Upload */}
              <div style={styles.uploadSection}>
                <h3>📊 Upload CSV File</h3>
                <p>Upload CSV files to import multiple documents at once</p>
                <div style={styles.uploadBox}>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    style={styles.fileInput}
                  />
                  <p style={styles.uploadNote}>Format: ID, Customer, Type, Status, Issue, Priority</p>
                  <button 
                    onClick={handleFileUpload}
                    style={styles.uploadButton}
                  >
                    📤 Upload CSV
                  </button>
                </div>
              </div>

              {/* PDF Upload */}
              <div style={styles.uploadSection}>
                <h3>📄 Upload PDF Files</h3>
                <p>Upload PDF documents for quality review</p>
                <div style={styles.uploadBox}>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    style={styles.fileInput}
                  />
                  <button style={styles.uploadButton} onClick={handleFileUpload}>
                    📤 Upload PDF
                  </button>
                </div>
              </div>

              {/* Excel Upload */}
              <div style={styles.uploadSection}>
                <h3>📈 Upload Excel Files</h3>
                <p>Upload Excel (.xlsx, .xls) files</p>
                <div style={styles.uploadBox}>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    style={styles.fileInput}
                  />
                  <button style={styles.uploadButton} onClick={handleFileUpload}>
                    📤 Upload Excel
                  </button>
                </div>
              </div>

              {/* Image Upload */}
              <div style={styles.uploadSection}>
                <h3>🖼️ Upload Images</h3>
                <p>Upload images for document references</p>
                <div style={styles.uploadBox}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    style={styles.fileInput}
                  />
                  <button style={styles.uploadButton} onClick={handleFileUpload}>
                    📤 Upload Image
                  </button>
                </div>
              </div>
            </div>

            {/* Upload History */}
            <div style={styles.tableContainer}>
              <h3>📋 Upload History</h3>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>documents.csv</td>
                    <td>CSV</td>
                    <td>15 KB</td>
                    <td>2024-01-15</td>
                    <td><span style={{color: 'green', fontWeight: 'bold'}}>✓ Completed</span></td>
                  </tr>
                  <tr>
                    <td>report.pdf</td>
                    <td>PDF</td>
                    <td>2.5 MB</td>
                    <td>2024-01-14</td>
                    <td><span style={{color: 'green', fontWeight: 'bold'}}>✓ Completed</span></td>
                  </tr>
                  <tr>
                    <td>data.xlsx</td>
                    <td>Excel</td>
                    <td>1.8 MB</td>
                    <td>2024-01-13</td>
                    <td><span style={{color: 'green', fontWeight: 'bold'}}>✓ Completed</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============ USERS TAB ============ */}
        {activeTab === 'users' && (
          <div>
            <div style={styles.header}>
              <div>
                <h1>👥 User Management</h1>
                <p style={styles.subtitle}>Manage system users and permissions</p>
              </div>
              <button 
                onClick={() => {
                  setUserForm({ name: '', email: '', role: 'staff', status: 'active' });
                  setShowUserModal(true);
                }}
                style={styles.primaryButton}
              >
                + Add User
              </button>
            </div>

            <div style={styles.tableContainer}>
              <div style={styles.tableHeader}>
                <h3>System Users ({users.length})</h3>
                <button 
                  onClick={() => handleExportData('CSV')}
                  style={styles.smallButton}
                >
                  Export Users
                </button>
              </div>
              
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Last Active</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td>#{user.id}</td>
                        <td>
                          <div style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                            <div style={styles.userAvatar}>
                              {user.name.charAt(0)}
                            </div>
                            {user.name}
                          </div>
                        </td>
                        <td>{user.email}</td>
                        <td>
                          <span style={{
                            ...styles.badge,
                            background: user.role === 'admin' ? '#1976d2' :
                                      user.role === 'manager' ? '#f57c00' : '#388e3c'
                          }}>
                            {user.role}
                          </span>
                        </td>
                        <td>
                          <span style={{
                            color: user.status === 'active' ? 'green' : 'red',
                            fontWeight: 'bold'
                          }}>
                            {user.status === 'active' ? '● Active' : '○ Inactive'}
                          </span>
                        </td>
                        <td>Today</td>
                        <td>
                          <button 
                            onClick={() => handleEditUser(user.id)}
                            style={styles.actionButton}
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user.id)}
                            style={{...styles.actionButton, background: '#ffebee', color: '#d32f2f'}}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* User Stats */}
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <h3>Total Users</h3>
                <h2>{users.length}</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Active Users</h3>
                <h2>{users.filter(u => u.status === 'active').length}</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Admins</h3>
                <h2>{users.filter(u => u.role === 'admin').length}</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Managers</h3>
                <h2>{users.filter(u => u.role === 'manager').length}</h2>
              </div>
            </div>
          </div>
        )}

        {/* ============ SETTINGS TAB ============ */}
        {activeTab === 'settings' && (
          <div>
            <div style={styles.header}>
              <h1>⚙️ System Settings</h1>
              <p style={styles.subtitle}>Configure your QC Dashboard preferences</p>
            </div>

            <div style={styles.settingsContainer}>
              {/* General Settings */}
              <div style={styles.settingsSection}>
                <h3>🛠️ General Settings</h3>
                <div style={styles.settingItem}>
                  <div>
                    <h4>Notifications</h4>
                    <p>Receive email notifications for new documents</p>
                  </div>
                  <label style={styles.switch}>
                    <input 
                      type="checkbox" 
                      checked={settings.notifications}
                      onChange={() => setSettings({...settings, notifications: !settings.notifications})}
                    />
                    <span style={styles.slider}></span>
                  </label>
                </div>

                <div style={styles.settingItem}>
                  <div>
                    <h4>Dark Mode</h4>
                    <p>Enable dark theme for the dashboard</p>
                  </div>
                  <label style={styles.switch}>
                    <input 
                      type="checkbox" 
                      checked={settings.darkMode}
                      onChange={() => setSettings({...settings, darkMode: !settings.darkMode})}
                    />
                    <span style={styles.slider}></span>
                  </label>
                </div>

                <div style={styles.settingItem}>
                  <div>
                    <h4>Auto Save</h4>
                    <p>Automatically save document changes</p>
                  </div>
                  <label style={styles.switch}>
                    <input 
                      type="checkbox" 
                      checked={settings.autoSave}
                      onChange={() => setSettings({...settings, autoSave: !settings.autoSave})}
                    />
                    <span style={styles.slider}></span>
                  </label>
                </div>
              </div>

              {/* Display Settings */}
              <div style={styles.settingsSection}>
                <h3>👁️ Display Settings</h3>
                <div style={styles.settingItem}>
                  <div>
                    <h4>Language</h4>
                    <p>Select your preferred language</p>
                  </div>
                  <select 
                    value={settings.language}
                    onChange={(e) => setSettings({...settings, language: e.target.value})}
                    style={styles.selectInput}
                  >
                    <option>English</option>
                    <option>Hindi</option>
                    <option>Spanish</option>
                    <option>French</option>
                  </select>
                </div>

                <div style={styles.settingItem}>
                  <div>
                    <h4>Items Per Page</h4>
                    <p>Number of documents to show per page</p>
                  </div>
                  <select 
                    value={settings.itemsPerPage}
                    onChange={(e) => setSettings({...settings, itemsPerPage: e.target.value})}
                    style={styles.selectInput}
                  >
                    <option>10</option>
                    <option>25</option>
                    <option>50</option>
                    <option>100</option>
                  </select>
                </div>
              </div>

              {/* Export Settings */}
              <div style={styles.settingsSection}>
                <h3>📤 Export Settings</h3>
                <div style={styles.settingItem}>
                  <div>
                    <h4>Default Export Format</h4>
                    <p>Choose your preferred export format</p>
                  </div>
                  <select 
                    value={settings.exportFormat}
                    onChange={(e) => setSettings({...settings, exportFormat: e.target.value})}
                    style={styles.selectInput}
                  >
                    <option>CSV</option>
                    <option>PDF</option>
                    <option>Excel</option>
                  </select>
                </div>

                <div style={styles.settingItem}>
                  <div>
                    <h4>Include Timestamps</h4>
                    <p>Add timestamps to exported files</p>
                  </div>
                  <label style={styles.switch}>
                    <input 
                      type="checkbox" 
                      checked={settings.includeTimestamps}
                      onChange={() => setSettings({...settings, includeTimestamps: !settings.includeTimestamps})}
                    />
                    <span style={styles.slider}></span>
                  </label>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={styles.settingsActions}>
              <button 
                onClick={handleSaveSettings}
                style={styles.primaryButton}
              >
                Save Settings
              </button>
              <button 
                onClick={handleResetSettings}
                style={styles.secondaryButton}
              >
                Reset to Default
              </button>
              <button style={{...styles.secondaryButton, background: '#ffebee', color: '#d32f2f'}}>
                Clear All Data
              </button>
            </div>
          </div>
        )}

        {/* ============ AUDIT TRAIL TAB ============ */}
        {activeTab === 'audit' && (
          <div>
            <div style={styles.header}>
              <h1>📝 Audit Trail</h1>
              <p style={styles.subtitle}>Track all system activities and changes</p>
            </div>

            <div style={styles.tableContainer}>
              <div style={styles.tableHeader}>
                <h3>Activity Log ({auditLogs.length} entries)</h3>
                <button 
                  onClick={() => handleExportData('JSON')}
                  style={styles.smallButton}
                >
                  Export Logs
                </button>
              </div>
              
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>User</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>Details</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map(log => (
                      <tr key={log.id}>
                        <td>#{log.id}</td>
                        <td>
                          <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <div style={{
                              ...styles.userAvatar,
                              background: log.user === 'Admin' ? '#1976d2' : 
                                        log.user === 'Manager' ? '#f57c00' : '#388e3c',
                              width: '24px',
                              height: '24px',
                              fontSize: '12px'
                            }}>
                              {log.user.charAt(0)}
                            </div>
                            {log.user}
                          </div>
                        </td>
                        <td>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            background: log.action.includes('deleted') ? '#ffebee' :
                                      log.action.includes('edited') ? '#e3f2fd' :
                                      log.action.includes('added') ? '#e8f5e9' : '#f5f5f5',
                            color: log.action.includes('deleted') ? '#d32f2f' :
                                  log.action.includes('edited') ? '#1976d2' :
                                  log.action.includes('added') ? '#388e3c' : '#666',
                            fontSize: '12px'
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td><strong>{log.target}</strong></td>
                        <td>
                          {log.from && log.to ? (
                            <span style={{fontSize: '12px'}}>
                              Changed from <code>{log.from}</code> to <code>{log.to}</code>
                            </span>
                          ) : log.details ? (
                            <span style={{fontSize: '12px', color: '#666'}}>
                              {JSON.stringify(log.details).substring(0, 50)}...
                            </span>
                          ) : '-'}
                        </td>
                        <td style={{fontSize: '12px', color: '#666'}}>{log.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Audit Stats */}
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <h3>Total Activities</h3>
                <h2>{auditLogs.length}</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Today's Activities</h3>
                <h2>{auditLogs.filter(l => l.time.includes('2024-01-15')).length}</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Most Active User</h3>
                <h2>Admin</h2>
              </div>
              <div style={styles.statCard}>
                <h3>Most Common Action</h3>
                <h2>Edited</h2>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ============ MODALS ============ */}
      
      {/* Add Document Modal */}
      {showAddModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>➕ Add New Document</h3>
            <form onSubmit={handleAddDocument}>
              <input
                type="text"
                placeholder="Customer Name"
                value={docForm.customer}
                onChange={(e) => setDocForm({...docForm, customer: e.target.value})}
                style={styles.modalInput}
                required
              />
              
              <select
                value={docForm.type}
                onChange={(e) => setDocForm({...docForm, type: e.target.value})}
                style={styles.modalInput}
              >
                <option value="Invoice">Invoice</option>
                <option value="Contract">Contract</option>
                <option value="Report">Report</option>
                <option value="Agreement">Agreement</option>
                <option value="Proposal">Proposal</option>
              </select>
              
              <textarea
                placeholder="Issue Description"
                value={docForm.issue}
                onChange={(e) => setDocForm({...docForm, issue: e.target.value})}
                style={{...styles.modalInput, height: '80px'}}
                required
              />
              
              <select
                value={docForm.priority}
                onChange={(e) => setDocForm({...docForm, priority: e.target.value})}
                style={styles.modalInput}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
              
              <div style={styles.modalActions}>
                <button type="submit" style={styles.modalButton}>
                  Add Document
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  style={styles.modalButtonCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Document Modal */}
      {showEditModal && selectedDoc && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>✏️ Edit Document - {selectedDoc.docId}</h3>
            <form onSubmit={handleEditDocument}>
              <input
                type="text"
                value={docForm.customer}
                onChange={(e) => setDocForm({...docForm, customer: e.target.value})}
                style={styles.modalInput}
                required
              />
              
              <select
                value={docForm.type}
                onChange={(e) => setDocForm({...docForm, type: e.target.value})}
                style={styles.modalInput}
              >
                <option value="Invoice">Invoice</option>
                <option value="Contract">Contract</option>
                <option value="Report">Report</option>
                <option value="Agreement">Agreement</option>
              </select>
              
              <select
                value={docForm.status}
                onChange={(e) => setDocForm({...docForm, status: e.target.value})}
                style={styles.modalInput}
              >
                <option value="New">New</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
              
              <select
                value={docForm.priority}
                onChange={(e) => setDocForm({...docForm, priority: e.target.value})}
                style={styles.modalInput}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
              
              <textarea
                value={docForm.issue}
                onChange={(e) => setDocForm({...docForm, issue: e.target.value})}
                style={{...styles.modalInput, height: '80px'}}
                required
              />
              
              <div style={styles.modalActions}>
                <button type="submit" style={styles.modalButton}>
                  Save Changes
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedDoc(null);
                  }}
                  style={styles.modalButtonCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Detail Modal with Comments & Audit */}
      {showDetailModal && selectedDoc && (
        <div style={styles.modalOverlay}>
          <div style={styles.detailModal}>
            <div style={styles.detailHeader}>
              <div>
                <h2>📄 {selectedDoc.docId} - {selectedDoc.customer}</h2>
                <p style={styles.detailSubtitle}>Document Details & Activity</p>
              </div>
              <button 
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedDoc(null);
                }}
                style={styles.closeButton}
              >
                ×
              </button>
            </div>
            
            <div style={styles.detailGrid}>
              {/* Left Column - Document Info */}
              <div style={styles.detailSection}>
                <h3>📋 Document Information</h3>
                <div style={styles.detailInfo}>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Document ID:</span>
                    <span style={styles.infoValue}>{selectedDoc.docId}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Customer:</span>
                    <span style={styles.infoValue}>{selectedDoc.customer}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Type:</span>
                    <span style={styles.infoValue}>{selectedDoc.type}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Status:</span>
                    <span style={{
                      ...styles.statusBadge,
                      background: selectedDoc.status === 'New' ? '#e3f2fd' :
                                selectedDoc.status === 'In Progress' ? '#fff3e0' :
                                '#e8f5e9',
                      color: selectedDoc.status === 'New' ? '#1976d2' :
                            selectedDoc.status === 'In Progress' ? '#f57c00' :
                            '#388e3c'
                    }}>
                      {selectedDoc.status}
                    </span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Priority:</span>
                    <span style={{
                      ...styles.priorityBadge,
                      background: selectedDoc.priority === 'High' ? '#ffebee' :
                                selectedDoc.priority === 'Critical' ? '#fce4ec' :
                                selectedDoc.priority === 'Medium' ? '#fff8e1' :
                                '#e8f5e9',
                      color: selectedDoc.priority === 'High' ? '#d32f2f' :
                            selectedDoc.priority === 'Critical' ? '#c2185b' :
                            selectedDoc.priority === 'Medium' ? '#f57c00' :
                            '#388e3c'
                    }}>
                      {selectedDoc.priority}
                    </span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Assigned To:</span>
                    <span style={styles.infoValue}>{selectedDoc.assignedTo}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Date:</span>
                    <span style={styles.infoValue}>{selectedDoc.date}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Issue:</span>
                    <span style={styles.infoValue}>{selectedDoc.issue}</span>
                  </div>
                </div>
                
                <div style={styles.detailActions}>
                  <button 
                    onClick={() => {
                      setShowDetailModal(false);
                      setDocForm(selectedDoc);
                      setShowEditModal(true);
                    }}
                    style={styles.detailActionButton}
                  >
                    ✏️ Edit Document
                  </button>
                  <button 
                    onClick={() => {
                      if (window.confirm('Delete this document?')) {
                        handleDeleteDocument(selectedDoc.id);
                        setShowDetailModal(false);
                      }
                    }}
                    style={{...styles.detailActionButton, background: '#ffebee', color: '#d32f2f'}}
                  >
                    🗑️ Delete Document
                  </button>
                </div>
              </div>
              
              {/* Right Column - Comments & Audit */}
              <div style={styles.detailSection}>
                {/* Comments Section */}
                <div style={styles.commentsSection}>
                  <h3>💬 Comments ({comments[selectedDoc.id]?.length || 0})</h3>
                  <div style={styles.commentsList}>
                    {(comments[selectedDoc.id] || []).length > 0 ? (
                      (comments[selectedDoc.id] || []).map(comment => (
                        <div key={comment.id} style={styles.commentItem}>
                          <div style={styles.commentHeader}>
                            <strong>{comment.user}</strong>
                            <span style={styles.commentTime}>{comment.time}</span>
                          </div>
                          <p style={styles.commentText}>{comment.text}</p>
                        </div>
                      ))
                    ) : (
                      <p style={styles.noComments}>No comments yet. Be the first to comment!</p>
                    )}
                  </div>
                  
                  <div style={styles.commentInput}>
                    <textarea
                      placeholder="Add a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      style={styles.commentTextarea}
                      rows="3"
                    />
                    <button 
                      onClick={() => handleAddComment(selectedDoc.id)}
                      style={styles.commentButton}
                    >
                      Add Comment
                    </button>
                  </div>
                </div>
                
                {/* Audit Trail Section */}
                <div style={styles.auditSection}>
                  <h3>📝 Audit Trail</h3>
                  <div style={styles.auditList}>
                    {auditLogs
                      .filter(log => log.target === selectedDoc.docId)
                      .map(log => (
                        <div key={log.id} style={styles.auditItem}>
                          <div style={styles.auditHeader}>
                            <span style={styles.auditUser}>{log.user}</span>
                            <span style={styles.auditTime}>{log.time}</span>
                          </div>
                          <div style={styles.auditAction}>
                            <strong>{log.action}</strong>
                            {log.from && log.to && (
                              <span>: from <code>{log.from}</code> to <code>{log.to}</code></span>
                            )}
                          </div>
                        </div>
                      ))}
                    {auditLogs.filter(log => log.target === selectedDoc.docId).length === 0 && (
                      <p style={styles.noAudit}>No audit records found for this document.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit User Modal */}
      {showUserModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>{userForm.id ? '✏️ Edit User' : '➕ Add New User'}</h3>
            <form onSubmit={handleAddUser}>
              <input
                type="text"
                placeholder="Full Name"
                value={userForm.name}
                onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                style={styles.modalInput}
                required
              />
              
              <input
                type="email"
                placeholder="Email Address"
                value={userForm.email}
                onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                style={styles.modalInput}
                required
              />
              
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                style={styles.modalInput}
              >
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="staff">Staff</option>
              </select>
              
              <select
                value={userForm.status}
                onChange={(e) => setUserForm({...userForm, status: e.target.value})}
                style={styles.modalInput}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              
              <div style={styles.modalActions}>
                <button type="submit" style={styles.modalButton}>
                  {userForm.id ? 'Update User' : 'Add User'}
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowUserModal(false)}
                  style={styles.modalButtonCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =================== STYLES ===================
const styles = {
  // Login Styles
  loginContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  },
  loginCard: {
    background: 'white',
    padding: '40px',
    borderRadius: '15px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
    width: '400px',
    maxWidth: '90%'
  },
  loginHeader: {
    textAlign: 'center',
    marginBottom: '30px'
  },
  loginForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  input: {
    padding: '14px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px',
    transition: 'all 0.3s'
  },
  loginButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '16px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: '10px'
  },
  demoAccounts: {
    marginTop: '30px',
    padding: '15px',
    background: '#f8f9fa',
    borderRadius: '8px'
  },
  accountList: {
    marginTop: '10px',
    fontSize: '14px',
    color: '#666'
  },
  
  // Main Container
  container: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f8f9fa'
  },
  
  // Sidebar
  sidebar: {
    width: '250px',
    background: 'white',
    boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column'
  },
  sidebarHeader: {
    padding: '25px 20px',
    borderBottom: '1px solid #eee'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginTop: '20px'
  },
  avatar: {
    fontSize: '24px',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f0f7ff',
    borderRadius: '50%'
  },
  userRole: {
    fontSize: '12px',
    color: '#666',
    marginTop: '2px'
  },
  nav: {
    padding: '20px 0',
    flex: 1
  },
  navItem: {
    padding: '15px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    transition: 'all 0.3s'
  },
  navItemActive: {
    padding: '15px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    transition: 'all 0.3s',
    background: '#f0f7ff',
    borderLeft: '4px solid #1976d2',
    color: '#1976d2'
  },
  badge: {
    background: '#1976d2',
    color: 'white',
    fontSize: '12px',
    padding: '2px 8px',
    borderRadius: '10px'
  },
  sidebarFooter: {
    padding: '20px',
    borderTop: '1px solid #eee'
  },
  logoutButton: {
    width: '100%',
    padding: '12px',
    background: '#ffebee',
    color: '#d32f2f',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  
  // Main Content
  mainContent: {
    flex: 1,
    padding: '30px',
    overflowY: 'auto'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '30px',
    flexWrap: 'wrap',
    gap: '20px'
  },
  subtitle: {
    color: '#666',
    marginTop: '5px'
  },
  headerActions: {
    display: 'flex',
    gap: '15px',
    alignItems: 'center'
  },
  searchBox: {
    position: 'relative',
    width: '300px'
  },
  searchInput: {
    width: '100%',
    padding: '12px 40px 12px 15px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px'
  },
  searchIcon: {
    position: 'absolute',
    right: '15px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#666'
  },
  primaryButton: {
    background: '#1976d2',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  
  // Stats
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    borderLeft: '4px solid #757575'
  },
  statIcon: {
    width: '60px',
    height: '60px',
    background: '#f5f5f5',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '24px'
  },
  
  // Filters
  filters: {
    display: 'flex',
    gap: '15px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  },
  filterSelect: {
    padding: '10px 15px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    background: 'white',
    minWidth: '150px'
  },
  clearButton: {
    padding: '10px 20px',
    background: '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: '8px',
    cursor: 'pointer'
  },
  
  // Table
  tableContainer: {
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    marginBottom: '30px',
    overflow: 'hidden'
  },
  tableHeader: {
    padding: '20px',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  tableWrapper: {
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  statusBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
    display: 'inline-block'
  },
  priorityBadge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
    display: 'inline-block'
  },
  actionButton: {
    padding: '6px 12px',
    background: '#e3f2fd',
    color: '#1976d2',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginRight: '5px',
    fontSize: '12px'
  },
  smallButton: {
    padding: '8px 16px',
    background: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  
  // Upload Section
  uploadContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  uploadSection: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
  },
  uploadBox: {
    marginTop: '15px',
    padding: '20px',
    background: '#f8f9fa',
    borderRadius: '8px',
    border: '2px dashed #ddd'
  },
  fileInput: {
    width: '100%',
    padding: '10px',
    marginBottom: '15px',
    border: '1px solid #ddd',
    borderRadius: '8px'
  },
  uploadNote: {
    fontSize: '12px',
    color: '#666',
    margin: '10px 0'
  },
  uploadButton: {
    background: '#4caf50',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    width: '100%'
  },
  
  // User Avatar
  userAvatar: {
    width: '30px',
    height: '30px',
    background: '#1976d2',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold'
  },
  
  // Settings
  settingsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
    gap: '30px',
    marginBottom: '30px'
  },
  settingsSection: {
    background: 'white',
    padding: '25px',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
  },
  settingItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 0',
    borderBottom: '1px solid #eee'
  },
  switch: {
    position: 'relative',
    display: 'inline-block',
    width: '60px',
    height: '34px'
  },
  slider: {
    position: 'absolute',
    cursor: 'pointer',
    top: '0',
    left: '0',
    right: '0',
    bottom: '0',
    background: '#ccc',
    transition: '.4s',
    borderRadius: '34px'
  },
  selectInput: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    minWidth: '150px'
  },
  settingsActions: {
    display: 'flex',
    gap: '15px',
    marginTop: '30px'
  },
  secondaryButton: {
    background: '#f5f5f5',
    color: '#333',
    border: '1px solid #ddd',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer'
  },
  
  // Modals
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    padding: '30px',
    borderRadius: '12px',
    width: '500px',
    maxWidth: '90%',
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  modalInput: {
    width: '100%',
    padding: '12px',
    marginBottom: '15px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px'
  },
  modalActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px'
  },
  modalButton: {
    flex: 1,
    padding: '14px',
    background: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  modalButtonCancel: {
    flex: 1,
    padding: '14px',
    background: '#f5f5f5',
    color: '#333',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer'
  },
  
  // Document Detail Modal
  detailModal: {
    background: 'white',
    padding: '30px',
    borderRadius: '12px',
    width: '1000px',
    maxWidth: '95%',
    maxHeight: '90vh',
    overflowY: 'auto'
  },
  detailHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '30px',
    borderBottom: '2px solid #1976d2',
    paddingBottom: '20px'
  },
  detailSubtitle: {
    color: '#666',
    marginTop: '5px'
  },
  closeButton: {
    background: 'transparent',
    border: 'none',
    fontSize: '28px',
    color: '#666',
    cursor: 'pointer',
    padding: '0 10px'
  },
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '30px'
  },
  detailSection: {
    background: '#f8f9fa',
    padding: '25px',
    borderRadius: '10px'
  },
  detailInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '10px',
    borderBottom: '1px solid #eee'
  },
  infoLabel: {
    fontWeight: 'bold',
    color: '#555',
    minWidth: '120px'
  },
  infoValue: {
    color: '#333',
    textAlign: 'right'
  },
  detailActions: {
    marginTop: '30px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  detailActionButton: {
    padding: '12px',
    background: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  
  // Comments Section
  commentsSection: {
    marginBottom: '30px'
  },
  commentsList: {
    maxHeight: '200px',
    overflowY: 'auto',
    marginBottom: '15px',
    padding: '10px',
    background: 'white',
    borderRadius: '8px',
    border: '1px solid #eee'
  },
  commentItem: {
    padding: '12px',
    marginBottom: '10px',
    background: '#f8f9fa',
    borderRadius: '8px',
    borderLeft: '4px solid #1976d2'
  },
  commentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '5px'
  },
  commentTime: {
    fontSize: '11px',
    color: '#888'
  },
  commentText: {
    margin: '0',
    fontSize: '14px',
    color: '#333',
    lineHeight: '1.5'
  },
  noComments: {
    textAlign: 'center',
    color: '#888',
    fontStyle: 'italic',
    padding: '20px'
  },
  commentInput: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  commentTextarea: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    resize: 'vertical',
    minHeight: '80px'
  },
  commentButton: {
    alignSelf: 'flex-end',
    padding: '10px 20px',
    background: '#4caf50',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  
  // Audit Trail
  auditSection: {
    
  },
  auditList: {
    maxHeight: '200px',
    overflowY: 'auto',
    padding: '10px',
    background: 'white',
    borderRadius: '8px',
    border: '1px solid #eee'
  },
  auditItem: {
    padding: '10px',
    marginBottom: '8px',
    background: '#f8f9fa',
    borderRadius: '6px',
    borderLeft: '3px solid #f57c00'
  },
  auditHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px'
  },
  auditUser: {
    fontWeight: 'bold',
    color: '#1976d2',
    fontSize: '13px'
  },
  auditTime: {
    fontSize: '11px',
    color: '#888'
  },
  auditAction: {
    fontSize: '13px',
    color: '#555'
  },
  noAudit: {
    textAlign: 'center',
    color: '#888',
    fontStyle: 'italic',
    padding: '20px'
  }
};

export default App;