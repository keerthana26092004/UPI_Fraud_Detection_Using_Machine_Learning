// Authentication JavaScript
document.addEventListener('DOMContentLoaded', function () {
    // Initialize forms
    const signinForm = document.getElementById('signinForm');
    const signupForm = document.getElementById('signupForm');

    if (signinForm) {
        signinForm.addEventListener('submit', handleSignin);
    }

    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);

        // Password strength checker
        const passwordInput = document.getElementById('password');
        if (passwordInput) {
            passwordInput.addEventListener('input', checkPasswordStrength);
        }

        // Confirm password validation
        const confirmPasswordInput = document.getElementById('confirmPassword');
        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', validatePasswordMatch);
        }
    }
});

// Password visibility toggle
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const toggleBtn = input.nextElementSibling;
    const icon = toggleBtn.querySelector('i');

    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

// Password strength checker
function checkPasswordStrength() {
    const password = document.getElementById('password').value;
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');

    let strength = 0;
    let feedback = [];

    if (password.length >= 8) strength++;
    else feedback.push('At least 8 characters');

    if (/[a-z]/.test(password)) strength++;
    else feedback.push('Lowercase letter');

    if (/[A-Z]/.test(password)) strength++;
    else feedback.push('Uppercase letter');

    if (/[0-9]/.test(password)) strength++;
    else feedback.push('Number');

    if (/[^A-Za-z0-9]/.test(password)) strength++;
    else feedback.push('Special character');

    const percentage = (strength / 5) * 100;
    strengthFill.style.width = percentage + '%';

    if (strength < 2) {
        strengthFill.style.background = '#ff4757';
        strengthText.textContent = 'Weak password';
        strengthText.style.color = '#ff4757';
    } else if (strength < 4) {
        strengthFill.style.background = '#ffa726';
        strengthText.textContent = 'Medium strength';
        strengthText.style.color = '#ffa726';
    } else {
        strengthFill.style.background = '#4caf50';
        strengthText.textContent = 'Strong password';
        strengthText.style.color = '#4caf50';
    }
}

// Validate password match
function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmInput = document.getElementById('confirmPassword');

    if (confirmPassword && password !== confirmPassword) {
        confirmInput.style.borderColor = '#ff4757';
        showAlert('Passwords do not match', 'error');
    } else {
        confirmInput.style.borderColor = '#4caf50';
        hideAlert();
    }
}

// Show alert message
function showAlert(message, type = 'error') {
    hideAlert(); // Remove existing alerts

    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'check-circle'}"></i>
        ${message}
    `;

    const form = document.querySelector('.auth-form');
    form.insertBefore(alertDiv, form.firstChild);

    // Auto-hide after 5 seconds
    setTimeout(() => {
        hideAlert();
    }, 5000);
}

// Hide alert message
function hideAlert() {
    const alert = document.querySelector('.alert');
    if (alert) {
        alert.remove();
    }
}

// Handle sign in
async function handleSignin(e) {
    e.preventDefault();

    const form = e.target;
    const submitBtn = form.querySelector('.auth-btn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');

    // Show loading state
    btnText.style.display = 'none';
    btnLoader.style.display = 'block';
    submitBtn.disabled = true;

    const formData = new FormData(form);
    const data = {
        email: formData.get('email'),
        password: formData.get('password'),
        remember: formData.get('remember') === 'on'
    };

    try {
        // Call real authentication API
        const response = await authAPI('/api/auth/signin', data);

        if (response.success) {
            showAlert('Sign in successful! Redirecting...', 'success');

            // Store auth token
            localStorage.setItem('authToken', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));

            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } else {
            showAlert(response.message || 'Sign in failed');
        }
    } catch (error) {
        showAlert('Network error. Please try again.');
        console.error('Sign in error:', error);
    } finally {
        // Hide loading state
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
    }
}

// Handle sign up
async function handleSignup(e) {
    e.preventDefault();

    const form = e.target;
    const submitBtn = form.querySelector('.auth-btn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');

    // Validate password match
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
        showAlert('Passwords do not match');
        return;
    }

    // Check password strength
    if (password.length < 8) {
        showAlert('Password must be at least 8 characters long');
        return;
    }

    // Show loading state
    btnText.style.display = 'none';
    btnLoader.style.display = 'block';
    submitBtn.disabled = true;

    const formData = new FormData(form);
    const data = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        username: formData.get('username'),
        password: formData.get('password'),
        role: formData.get('role'),
        terms: formData.get('terms') === 'on'
    };

    try {
        // Call real authentication API
        const response = await authAPI('/api/auth/signup', data);

        if (response.success) {
            showAlert('Account created successfully! Redirecting to sign in...', 'success');

            // Redirect to sign in page
            setTimeout(() => {
                window.location.href = 'signin.html';
            }, 2000);
        } else {
            showAlert(response.message || 'Sign up failed');
        }
    } catch (error) {
        showAlert('Network error. Please try again.');
        console.error('Sign up error:', error);
    } finally {
        // Hide loading state
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
    }
}

// Real authentication API
async function authAPI(endpoint, data) {
    try {
        const response = await fetch(`http://localhost:3000${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Authentication failed');
        }

        return result;
    } catch (error) {
        console.error('Auth API error:', error);
        throw error;
    }
}

// Check if user is already authenticated
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');

    if (token && user && window.location.pathname.includes('signin.html')) {
        // User is already signed in, redirect to dashboard
        window.location.href = 'index.html';
    }
}

// Initialize auth check
checkAuthStatus();