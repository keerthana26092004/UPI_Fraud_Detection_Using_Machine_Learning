// UPI Fraud Detection Frontend JavaScript
class FraudDetectionApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:8000';
        this.autoRefreshInterval = null;
        this.isAutoRefresh = false;
        this.chart = null;
        this.checkAuth();
        this.init();
    }

    checkAuth() {
        const token = localStorage.getItem('authToken');
        const user = localStorage.getItem('user');

        if (!token || !user) {
            // Not authenticated, redirect to sign in
            window.location.href = 'signin.html';
            return;
        }

        // Set user info in header
        try {
            const userData = JSON.parse(user);
            const userNameElement = document.getElementById('userName');
            if (userNameElement) {
                userNameElement.textContent = userData.name || userData.email || 'User';
            }

            // Handle role-based access control
            const adminOnlyElements = document.querySelectorAll('.admin-only');
            const userOnlyElements = document.querySelectorAll('.user-only');
            if (userData.role === 'admin') {
                adminOnlyElements.forEach(el => el.style.display = 'flex');
                userOnlyElements.forEach(el => el.style.display = 'none');

                // Restrict access to user routes
                const currentSection = window.location.hash.replace('#', '') || 'dashboard';
                const restrictedSections = ['dashboard', 'transactions', 'analytics', 'models', 'alerts', 'settings'];
                if (restrictedSections.includes(currentSection) || currentSection === '') {
                    setTimeout(() => { this.showSection('users'); }, 10);
                }
            } else {
                adminOnlyElements.forEach(el => el.style.display = 'none');
                userOnlyElements.forEach(el => el.style.display = 'flex');

                // Restrict access to admin routes
                const currentSection = window.location.hash.replace('#', '') || 'dashboard';
                if (currentSection === 'users') {
                    setTimeout(() => { this.showSection('dashboard'); }, 10);
                }
            }
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }

    init() {
        this.setupEventListeners();

        try {
            const user = JSON.parse(localStorage.getItem('user'));
            if (user && user.role === 'admin') {
                return; // Admin only uses User Management page, handled in checkAuth
            }
        } catch (e) { }

        this.loadDashboard();
        this.startRealTimeUpdates();
        this.initializeChart();
        this.loadAlerts();
    }

    setupEventListeners() {
        // User form handler
        const userForm = document.getElementById('userForm');
        if (userForm) {
            userForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveUser();
            });
        }

        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.showSection(section);
                this.updateActiveNav(item);
            });
        });

        // Threshold sliders
        document.getElementById('highRiskThreshold')?.addEventListener('input', (e) => {
            document.querySelector('.threshold-value').textContent = e.target.value;
        });

        document.getElementById('mediumRiskThreshold')?.addEventListener('input', (e) => {
            document.querySelectorAll('.threshold-value')[1].textContent = e.target.value;
        });

        // Check for Fraud button
        document.getElementById('checkForFraudBtn')?.addEventListener('click', () => {
            this.submitTransaction();
        });

        // Analyze Transaction button
        document.getElementById('analyzeTransactionBtn')?.addEventListener('click', () => {
            this.analyzeCurrentTransaction();
        });
    }

    showSection(sectionId) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show selected section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
            targetSection.classList.add('fade-in');

            // Load section-specific data
            switch (sectionId) {
                case 'dashboard':
                    this.loadDashboard();
                    break;
                case 'transactions':
                    this.loadTransactions();
                    break;
                case 'analytics':
                    this.loadAnalytics();
                    break;
                case 'models':
                    this.loadModels();
                    break;
                case 'alerts':
                    this.loadAlerts();
                    break;
                case 'users':
                    this.loadUsers();
                    break;
            }
        }
    }

    async loadUsers() {
        const usersList = document.getElementById('usersList');
        if (!usersList) return;
        usersList.innerHTML = '<div style="padding: 1rem; text-align: center; color: #718096;"><i class="fas fa-spinner fa-spin"></i> Loading users...</div>';
        try {
            const response = await fetch('/api/admin/users');
            if (response.ok) {
                const data = await response.json();
                if (data.users && data.users.length) {
                    this.renderUsersList(data.users);
                    return;
                }
            }
        } catch (e) { console.error('Failed to load users:', e); }
        usersList.innerHTML = '<div style="padding: 1rem; text-align: center; color: #718096;">No users found or backend unavailable.</div>';
    }

    renderUsersList(users) {
        document.getElementById('usersList').innerHTML = users.map(u => `
            <div class="transaction-item" style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid #e1e5e9;">
                <div>
                    <div style="font-weight: 500">${u.name} (<span style="color: #a0aec0">@${u.username}</span>)</div>
                    <div style="color: #667eea; font-size: 0.9rem">${u.email}</div>
                </div>
                <div style="display: flex; gap: 1rem; align-items: center;">
                    <span style="padding: 0.25rem 0.75rem; background: ${u.role === 'admin' ? '#ebf4ff' : '#f7fafc'}; color: ${u.role === 'admin' ? '#4c51bf' : '#4a5568'}; border-radius: 9999px; font-size: 0.875rem; font-weight: 500;">
                        ${u.role.toUpperCase()}
                    </span>
                    <button onclick="window.fraudApp.openCreateUserModal('${u.id}', '${u.name.replace(/'/g, "\\'")}', '${u.email}', '${u.username}', '${u.role}')" class="btn btn-sm" style="background: none; border: 1px solid #e2e8f0; color: #4a5568;"><i class="fas fa-edit"></i></button>
                    <button onclick="window.fraudApp.deleteUser('${u.id}')" class="btn btn-sm" style="background: none; border: 1px solid #e2e8f0; color: #e53e3e;"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');
    }

    openCreateUserModal(id = null, name = '', email = '', username = '', role = 'user') {
        document.getElementById('userModal').style.display = 'flex';
        const isEdit = !!id;
        document.getElementById('userModalTitle').textContent = isEdit ? 'Edit User' : 'Add User';

        if (isEdit) {
            document.getElementById('modalUserId').value = id;
            document.getElementById('modalFirstName').value = name.split(' ')[0] || '';
            document.getElementById('modalLastName').value = name.split(' ').slice(1).join(' ') || '';
            document.getElementById('modalEmail').value = email;
            document.getElementById('modalUsername').value = username;
            document.getElementById('modalRole').value = role;
            document.getElementById('modalPassword').required = false;
        } else {
            document.getElementById('userForm').reset();
            document.getElementById('modalUserId').value = '';
            document.getElementById('modalPassword').required = true;
        }
    }

    closeUserModal() {
        document.getElementById('userModal').style.display = 'none';
        document.getElementById('userForm').reset();
    }

    async saveUser() {
        const id = document.getElementById('modalUserId').value;
        const data = {
            firstName: document.getElementById('modalFirstName').value,
            lastName: document.getElementById('modalLastName').value,
            role: document.getElementById('modalRole').value
        };

        if (!id) {
            data.email = document.getElementById('modalEmail').value;
            data.username = document.getElementById('modalUsername').value;
            data.password = document.getElementById('modalPassword').value;
            try {
                const response = await fetch('/api/auth/signup', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
                });
                if (response.ok) {
                    this.showToast('User created successfully!', 'success');
                    this.loadUsers();
                    this.closeUserModal();
                } else this.showToast('Failed to create user', 'error');
            } catch (e) { }
            return;
        }

        try {
            data.userId = id;
            const response = await fetch('/api/admin/users/edit', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
            });
            if (response.ok) {
                this.showToast('User updated successfully!', 'success');
                this.loadUsers();
                this.closeUserModal();
            } else this.showToast('Failed to update user', 'error');
        } catch (e) { }
    }

    async deleteUser(id) {
        if (!confirm('Are you sure you want to delete this user?')) return;
        try {
            const response = await fetch('/api/admin/users/delete', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: id })
            });
            if (response.ok) {
                this.showToast('User deleted successfully!', 'success');
                this.loadUsers();
            } else this.showToast('Failed to delete user', 'error');
        } catch (e) { }
    }

    updateActiveNav(activeItem) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        activeItem.classList.add('active');
    }

    async loadDashboard() {
        try {
            this.showLoading();

            // Simulate API calls for dashboard data
            const dashboardData = await this.fetchDashboardData();
            this.updateDashboardMetrics(dashboardData);
            this.updateTransactionsList(dashboardData.transactions);

        } catch (error) {
            this.showToast('Error loading dashboard data', 'error');
            console.error('Dashboard load error:', error);
        } finally {
            this.hideLoading();
        }
    }

    async fetchDashboardData() {
        try {
            // Try to fetch from backend API
            const response = await fetch(`${this.apiBaseUrl}/api/dashboard/metrics`);
            if (response.ok) {
                const metrics = await response.json();
                const transactionsResponse = await fetch(`${this.apiBaseUrl}/api/transactions?limit=10`);
                const transactions = transactionsResponse.ok ? await transactionsResponse.json() : this.generateMockTransactions(10);

                return {
                    transactionVolume: metrics.transaction_volume,
                    fraudRate: metrics.fraud_rate,
                    modelAccuracy: metrics.model_accuracy,
                    responseTime: metrics.response_time,
                    activeTransactions: metrics.active_transactions,
                    fraudDetected: metrics.fraud_detected,
                    transactions: transactions
                };
            }
        } catch (error) {
            console.log('Backend not available, using mock data');
        }

        // Fallback to mock data
        return {
            transactionVolume: Math.floor(Math.random() * 10000) + 5000,
            fraudRate: (Math.random() * 0.1).toFixed(3) + '%',
            modelAccuracy: (95 + Math.random() * 4).toFixed(1) + '%',
            responseTime: Math.floor(Math.random() * 50) + 30 + 'ms',
            activeTransactions: Math.floor(Math.random() * 100) + 50,
            fraudDetected: Math.floor(Math.random() * 10),
            transactions: this.generateMockTransactions(10)
        };
    }

    updateDashboardMetrics(data) {
        document.getElementById('transactionVolume').textContent = data.transactionVolume.toLocaleString();
        document.getElementById('fraudRate').textContent = data.fraudRate;
        document.getElementById('modelAccuracy').textContent = data.modelAccuracy;
        document.getElementById('responseTime').textContent = data.responseTime;
        document.getElementById('activeTransactions').textContent = data.activeTransactions;
        document.getElementById('fraudDetected').textContent = data.fraudDetected;
    }

    generateMockTransactions(count) {
        const transactions = [];
        const merchants = ['Amazon', 'Flipkart', 'Swiggy', 'Zomato', 'Uber', 'Ola', 'Paytm', 'PhonePe'];
        const locations = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Ahmedabad'];
        const statuses = ['safe', 'risky', 'fraud'];

        for (let i = 0; i < count; i++) {
            const amount = Math.floor(Math.random() * 50000) + 100;
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const merchant = merchants[Math.floor(Math.random() * merchants.length)];
            const location = locations[Math.floor(Math.random() * locations.length)];

            transactions.push({
                id: 'TXN' + (1000000 + i),
                amount: amount,
                merchant: merchant,
                location: location,
                status: status,
                timestamp: new Date(Date.now() - Math.random() * 3600000).toLocaleTimeString()
            });
        }

        return transactions;
    }

    updateTransactionsList(transactions) {
        const container = document.getElementById('transactionsList');
        if (!container) return;

        container.innerHTML = transactions.map(txn => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-id">${txn.id}</div>
                    <div class="transaction-details">
                        ${txn.merchant} • ${txn.location} • ${txn.timestamp}
                    </div>
                </div>
                <div class="transaction-amount">₹${txn.amount.toLocaleString()}</div>
                <div class="transaction-status ${txn.status}">${txn.status}</div>
            </div>
        `).join('');
    }

    async submitTransaction() {
        const transactionId = document.getElementById('transactionId').value;
        const amount = document.getElementById('amount').value;
        const merchant = document.getElementById('merchant').value;
        const location = document.getElementById('location').value;

        if (!transactionId || !amount || !merchant || !location) {
            this.showToast('Please fill in all fields', 'warning');
            return;
        }

        try {
            this.showLoading();

            const transactionData = {
                transaction_id: transactionId,
                amount: parseFloat(amount),
                merchant: merchant,
                location: location,
                timestamp: new Date().toISOString()
            };

            console.log('Transaction data:', transactionData);

            const result = await this.analyzeTransaction(transactionData);
            console.log('Analysis result:', result);
            this.displayAnalysisResult(result);

        } catch (error) {
            this.showToast('Error analyzing transaction', 'error');
            console.error('Transaction analysis error:', error);
        } finally {
            this.hideLoading();
        }
    }

    async analyzeTransaction(transactionData) {
        try {
            // Format data according to backend API requirements
            const apiData = {
                transaction_id: transactionData.transaction_id,
                upi_id: "user@upi", // Default value
                merchant_id: transactionData.merchant,
                amount: parseFloat(transactionData.amount),
                hour: new Date().getHours(),
                device_risk_score: 0.3, // Default value
                location_risk_score: 0.2, // Default value
                user_behavior_score: 0.5 // Default value
            };

            console.log('Sending data to API:', apiData);

            // Call backend API using the correct endpoint
            const response = await fetch(`${this.apiBaseUrl}/predict`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(apiData)
            });

            console.log('Response status:', response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('API response:', result);
                return result;
            } else {
                // Log error details for debugging
                const errorText = await response.text();
                console.error('API error:', response.status, errorText);

                // Use fallback mock analysis instead of throwing an error
                console.log('Using fallback mock analysis');
                return this.generateMockAnalysis(transactionData);
            }
        } catch (error) {
            console.error('Transaction analysis error:', error);
            this.showToast('Error connecting to backend API', 'error');

            // Fallback to mock analysis
            return this.generateMockAnalysis(transactionData);
        }
    }

    generateMockAnalysis(transactionData) {
        return new Promise((resolve) => {
            setTimeout(() => {
                const riskScore = Math.random();
                const riskLevel = riskScore > 0.7 ? 'high' : riskScore > 0.4 ? 'medium' : 'low';

                resolve({
                    transaction_id: transactionData.transaction_id,
                    risk_score: riskScore,
                    risk_level: riskLevel,
                    factors: this.generateRiskFactors(riskLevel),
                    recommendation: this.getRecommendation(riskLevel),
                    model_confidence: (85 + Math.random() * 15).toFixed(1) + '%',
                    explanation: '',
                    decision: riskLevel === 'high' ? 'BLOCK' : riskLevel === 'medium' ? 'CHALLENGE' : 'ALLOW',
                    processing_time: 15
                });
            }, 1500);
        });
    }

    generateRiskFactors(riskLevel) {
        const factors = {
            low: [
                { name: 'Amount', score: 0.2, status: 'safe' },
                { name: 'Location', score: 0.1, status: 'safe' },
                { name: 'Merchant', score: 0.3, status: 'safe' }
            ],
            medium: [
                { name: 'Amount', score: 0.6, status: 'medium' },
                { name: 'Location', score: 0.4, status: 'medium' },
                { name: 'Merchant', score: 0.5, status: 'medium' }
            ],
            high: [
                { name: 'Amount', score: 0.9, status: 'high' },
                { name: 'Location', score: 0.8, status: 'high' },
                { name: 'Merchant', score: 0.7, status: 'high' }
            ]
        };

        return factors[riskLevel] || factors.low;
    }

    getRecommendation(riskLevel) {
        const recommendations = {
            low: 'Transaction appears safe. Proceed with normal processing.',
            medium: 'Transaction shows some risk indicators. Consider additional verification.',
            high: 'High risk transaction detected. Recommend blocking or manual review.'
        };

        return recommendations[riskLevel] || recommendations.low;
    }

    displayAnalysisResult(result) {
        const container = document.getElementById('analysisResult');
        if (!container) return;

        // Clear any previous error messages
        document.querySelectorAll('.error-message').forEach(el => el.remove());

        // Map backend response to frontend format
        // Handle both formats: direct risk_score or risk_score inside risk_factors
        const riskScore = result.risk_score || (result.risk_factors ? result.risk_factors.overall_score : 0);
        const riskLevel = result.risk_level || this.getRiskLevelFromScore(riskScore);
        const decision = result.decision || (riskLevel === 'high' ? 'BLOCK' : riskLevel === 'medium' ? 'CHALLENGE' : 'ALLOW');

        // Create result HTML
        container.innerHTML = `
            <div class="result-header ${riskLevel}">
                <h3>Transaction Analysis Result</h3>
                <div class="risk-badge ${riskLevel}">${riskLevel.toUpperCase()} RISK</div>
            </div>
            <div class="result-content">
                <div class="result-summary">
                    <div class="result-item">
                        <span class="label">Risk Score:</span>
                        <span class="value">${(riskScore * 100).toFixed(1)}%</span>
                    </div>
                    <div class="result-item">
                        <span class="label">Decision:</span>
                        <span class="value decision ${decision.toLowerCase()}">${decision}</span>
                    </div>
                    <div class="result-item">
                        <span class="label">Confidence:</span>
                        <span class="value">${result.model_confidence || '90%'}</span>
                    </div>
                    <div class="result-item">
                        <span class="label">Processing Time:</span>
                        <span class="value">${result.processing_time || 15}ms</span>
                    </div>
                </div>
                <div class="risk-factors">
                    <h4>Risk Factors</h4>
                    <div class="factors-list">
                        ${this.renderRiskFactors(result.factors || [])}
                    </div>
                </div>
                <div class="recommendation">
                    <h4>Recommendation</h4>
                    <p>${result.recommendation || 'No recommendation available'}</p>
                </div>
                ${result.explanation ? `<div class="explanation"><p><em>${result.explanation}</em></p></div>` : ''}
            </div>
        `;

        // Show the result container
        container.style.display = 'block';
        container.scrollIntoView({ behavior: 'smooth' });
    }

    renderRiskFactors(factors) {
        if (!factors || factors.length === 0) {
            return '<p>No risk factors available</p>';
        }

        return factors.map(factor => `
            <div class="factor-item ${factor.status}">
                <div class="factor-name">${factor.name}</div>
                <div class="factor-score">${(factor.score * 100).toFixed(1)}%</div>
            </div>
        `).join('');
    }

    getRiskLevelFromScore(score) {
        if (score >= 0.7) return 'high';
        if (score >= 0.4) return 'medium';
        return 'low';
    }

    // New method to handle the Analyze Transaction button click
    analyzeCurrentTransaction() {
        const transactionId = document.getElementById('transactionId').value;
        const amount = document.getElementById('amount').value;
        const merchant = document.getElementById('merchant').value;
        const location = document.getElementById('location').value;

        if (!transactionId || !amount || !merchant || !location) {
            this.showToast('Please fill in all fields', 'warning');
            return;
        }

        this.submitTransaction();
    }

    initializeChart() {
        const canvas = document.getElementById('fraudChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        // Simple chart implementation
        this.drawSimpleChart(ctx, canvas.width, canvas.height);
    }

    drawSimpleChart(ctx, width, height) {
        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Draw axes
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;

        // Y-axis
        ctx.beginPath();
        ctx.moveTo(40, 20);
        ctx.lineTo(40, height - 40);
        ctx.stroke();

        // X-axis
        ctx.beginPath();
        ctx.moveTo(40, height - 40);
        ctx.lineTo(width - 20, height - 40);
        ctx.stroke();

        // Draw sample data
        const data = [20, 35, 25, 45, 30, 55, 40, 60, 35, 50];
        const maxValue = Math.max(...data);

        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.beginPath();

        data.forEach((value, index) => {
            const x = 40 + (index * (width - 60) / (data.length - 1));
            const y = height - 40 - (value / maxValue) * (height - 60);

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });

        ctx.stroke();

        // Draw data points
        ctx.fillStyle = '#667eea';
        data.forEach((value, index) => {
            const x = 40 + (index * (width - 60) / (data.length - 1));
            const y = height - 40 - (value / maxValue) * (height - 60);

            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();
        });
    }

    loadAlerts() {
        const alerts = [
            {
                id: 1,
                title: 'High Risk Transaction Detected',
                description: 'Transaction TXN1234567 flagged as high risk due to unusual amount and location.',
                level: 'high',
                timestamp: '2 minutes ago'
            },
            {
                id: 2,
                title: 'Model Performance Degradation',
                description: 'XGBoost model accuracy dropped below 95% threshold.',
                level: 'medium',
                timestamp: '15 minutes ago'
            },
            {
                id: 3,
                title: 'New Threat Intelligence Update',
                description: 'Updated threat intelligence feed with 23 new high-risk IP addresses.',
                level: 'low',
                timestamp: '1 hour ago'
            }
        ];

        const container = document.getElementById('alertsList');
        if (!container) return;

        container.innerHTML = alerts.map(alert => `
            <div class="alert-item ${alert.level}">
                <div class="alert-header">
                    <div class="alert-title">${alert.title}</div>
                    <div class="alert-time">${alert.timestamp}</div>
                </div>
                <div class="alert-description">${alert.description}</div>
                <div class="alert-actions">
                    <button class="btn btn-sm">View Details</button>
                    <button class="btn btn-sm">Dismiss</button>
                </div>
            </div>
        `).join('');
    }

    startRealTimeUpdates() {
        // Update header stats every 5 seconds
        setInterval(() => {
            this.updateHeaderStats();
        }, 5000);

        // Update transaction list every 10 seconds
        setInterval(() => {
            if (this.isAutoRefresh) {
                this.loadDashboard();
            }
        }, 10000);
    }

    updateHeaderStats() {
        const activeTransactions = Math.floor(Math.random() * 100) + 50;
        const fraudDetected = Math.floor(Math.random() * 10);

        document.getElementById('activeTransactions').textContent = activeTransactions;
        document.getElementById('fraudDetected').textContent = fraudDetected;
    }

    toggleAutoRefresh() {
        this.isAutoRefresh = !this.isAutoRefresh;
        const icon = document.getElementById('autoRefreshIcon');
        const text = document.getElementById('autoRefreshText');

        if (this.isAutoRefresh) {
            icon.className = 'fas fa-pause';
            text.textContent = 'Auto Refresh';
            this.showToast('Auto refresh enabled', 'info');
        } else {
            icon.className = 'fas fa-play';
            text.textContent = 'Auto Refresh';
            this.showToast('Auto refresh disabled', 'info');
        }
    }

    refreshDashboard() {
        this.loadDashboard();
        this.showToast('Dashboard refreshed', 'success');
    }

    navigateToTransactionSection() {
        this.showSection('transactions');
    }

    loadTransactions() {
        // Load transaction-specific data
        console.log('Loading transactions...');
    }

    loadAnalytics() {
        // Load analytics-specific data
        console.log('Loading analytics...');
    }

    async loadModels() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/api/models/status`);
            if (response.ok) {
                const data = await response.json();
                const models = data.models || [];
                if (models.length > 0) {
                    this.renderModelPerformance(models);
                    this.renderModelCards(models);
                    return;
                }
            }
        } catch (error) {
            console.warn('Model status API not available, using static model cards', error);
        }

        console.log('Using existing static model view');
    }

    renderModelPerformance(models) {
        const container = document.querySelector('.model-stats');
        if (!container) return;

        const performanceModels = models.slice(0, 5);
        container.innerHTML = performanceModels.map(model => `
            <div class="model-stat">
                <span class="model-name">${model.name}</span>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.round(model.accuracy)}%"></div>
                </div>
                <span class="model-score">${model.accuracy.toFixed(1)}%</span>
            </div>
        `).join('');
    }

    renderModelCards(models) {
        const container = document.querySelector('.models-grid');
        if (!container) return;

        const cardsHtml = models.map(model => `
            <div class="model-card">
                <div class="model-header">
                    <h3>${model.name}</h3>
                    <span class="model-status ${model.status === 'active' ? 'active' : 'training'}">${model.status}</span>
                </div>
                <div class="model-metrics">
                    <div class="metric">
                        <span class="metric-label">Accuracy</span>
                        <span class="metric-value">${model.accuracy.toFixed(1)}%</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Precision</span>
                        <span class="metric-value">${model.precision.toFixed(1)}%</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Recall</span>
                        <span class="metric-value">${model.recall.toFixed(1)}%</span>
                    </div>
                </div>
                <div class="model-actions">
                    <button class="btn btn-sm">Monitor</button>
                    <button class="btn btn-sm">Retrain</button>
                </div>
            </div>
        `).join('');

        container.innerHTML = cardsHtml;
    }

    showLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.add('active');
        }
    }

    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.classList.remove('active');
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; color: inherit; cursor: pointer; font-size: 1.2rem;">&times;</button>
            </div>
        `;

        container.appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// Utility functions
function refreshDashboard() {
    if (window.fraudApp) {
        window.fraudApp.refreshDashboard();
    }
}

function toggleAutoRefresh() {
    if (window.fraudApp) {
        window.fraudApp.toggleAutoRefresh();
    }
}

function navigateToTransactions() {
    if (window.fraudApp) {
        window.fraudApp.showSection('transactions');
    }
}

function submitTransaction() {
    if (window.fraudApp) {
        window.fraudApp.submitTransaction();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.fraudApp = new FraudDetectionApp();

    // Add some initial animations
    document.querySelectorAll('.metric-card').forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('fade-in');
    });
});

// Handle window resize for responsive chart
window.addEventListener('resize', () => {
    if (window.fraudApp && window.fraudApp.chart) {
        // Redraw chart on resize
        setTimeout(() => {
            window.fraudApp.initializeChart();
        }, 100);
    }
});

// Initialize the app
const app = new FraudDetectionApp();

// Make app available globally for HTML onclick handlers if needed
window.app = app;

// Authentication functions
function toggleUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

function logout() {
    // Clear authentication data
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');

    // Redirect to sign in page
    window.location.href = 'signin.html';
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    const userMenu = document.querySelector('.user-menu');
    const dropdown = document.getElementById('userDropdown');

    if (userMenu && dropdown && !userMenu.contains(e.target)) {
        dropdown.classList.remove('show');
    }
});

// For module exports compatibility
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FraudDetectionApp;
}
