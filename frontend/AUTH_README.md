# Authentication System for UPI Fraud Detection

This project now includes a complete authentication system with attractive signin and signup pages.

## Features

- **Beautiful UI**: Modern, responsive design with gradient backgrounds and animations
- **Sign In Page**: Email/username and password authentication
- **Sign Up Page**: Full registration with password strength indicator
- **User Management**: Session-based authentication with local storage
- **Security**: Password hashing and session management
- **Responsive Design**: Works on desktop and mobile devices

## Files Added/Modified

### New Files:
- `signin.html` - Sign in page
- `signup.html` - Sign up page
- `auth.css` - Authentication styling
- `auth.js` - Authentication JavaScript
- `auth_api.py` - Backend authentication API

### Modified Files:
- `index.html` - Added user menu and authentication checks
- `styles.css` - Added user menu styling
- `script.js` - Added authentication logic
- `server.py` - Added routing for auth pages

## Demo Credentials

For testing purposes, use these credentials:

- **Email**: demo@example.com
- **Username**: demo
- **Password**: demo123

## How to Use

1. **Start the Frontend Server**:
   ```bash
   cd frontend
   python server.py
   ```

2. **Access the Application**:
   - Open http://localhost:3000 in your browser
   - You'll be redirected to the sign-in page if not authenticated

3. **Sign In**:
   - Use the demo credentials above
   - Or create a new account via the sign-up page

4. **Sign Up**:
   - Fill in all required fields
   - Password must be at least 8 characters
   - Password strength indicator shows security level

## Authentication Flow

1. **Not Authenticated**: Redirected to `signin.html`
2. **Sign In**: Validates credentials and creates session
3. **Dashboard**: Shows user info in header with logout option
4. **Sign Out**: Clears session and redirects to sign-in

## Security Features

- Password hashing with salt
- Session tokens with expiration
- Input validation and sanitization
- CSRF protection ready
- Secure password requirements

## Customization

### Styling
The authentication pages use CSS custom properties for easy theming:

```css
:root {
    --primary-color: #667eea;
    --secondary-color: #764ba2;
    --accent-color: #f093fb;
    --success-color: #4caf50;
    --error-color: #ff4757;
}
```

### Password Requirements
Modify the password validation in `auth.js` to change requirements:

```javascript
// Current requirements: 8+ chars, uppercase, lowercase, number, special char
if (password.length >= 8) strength++;
// Add your custom requirements here
```

## API Endpoints

The authentication system is ready to integrate with a real backend API. The current implementation uses mock data but includes the structure for:

- `POST /api/auth/signin` - User authentication
- `POST /api/auth/signup` - User registration
- `GET /api/auth/validate` - Session validation

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Mobile Responsive

The authentication pages are fully responsive and work well on:
- Desktop computers
- Tablets
- Mobile phones

## Future Enhancements

- Email verification for new accounts
- Password reset functionality
- Two-factor authentication
- Social login integration
- Account management pages