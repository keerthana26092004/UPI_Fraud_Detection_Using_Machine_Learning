#!/usr/bin/env python3
"""
Authentication API Server for UPI Fraud Detection System
"""

import json
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Dict, Optional
from pathlib import Path
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import uvicorn

# Initialize FastAPI app
app = FastAPI(
    title="UPI Fraud Detection Auth API",
    description="Authentication API for the UPI Fraud Detection System",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Pydantic models
class UserSignup(BaseModel):
    firstName: str
    lastName: str
    email: str
    username: str
    password: str
    terms: bool = True

class UserSignin(BaseModel):
    email: str
    password: str
    remember: bool = False

class AuthResponse(BaseModel):
    success: bool
    message: str = ""
    token: Optional[str] = None
    user: Optional[Dict] = None

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    username: str
    role: str

# Auth Manager Class
class AuthManager:
    def __init__(self):
        self.users_file = Path(__file__).parent / 'users.json'
        self.sessions_file = Path(__file__).parent / 'sessions.json'
        self.users = self.load_users()
        self.sessions = self.load_sessions()

    def load_users(self) -> Dict:
        """Load users from file"""
        if self.users_file.exists():
            try:
                with open(self.users_file, 'r') as f:
                    return json.load(f)
            except:
                pass
        return {}

    def save_users(self):
        """Save users to file"""
        with open(self.users_file, 'w') as f:
            json.dump(self.users, f, indent=2)

    def load_sessions(self) -> Dict:
        """Load sessions from file"""
        if self.sessions_file.exists():
            try:
                with open(self.sessions_file, 'r') as f:
                    return json.load(f)
            except:
                pass
        return {}

    def save_sessions(self):
        """Save sessions to file"""
        with open(self.sessions_file, 'w') as f:
            json.dump(self.sessions, f, indent=2)

    def hash_password(self, password: str) -> str:
        """Hash password with salt"""
        salt = secrets.token_hex(16)
        hashed = hashlib.sha256(f"{password}{salt}".encode()).hexdigest()
        return f"{salt}:{hashed}"

    def verify_password(self, password: str, hashed_password: str) -> bool:
        """Verify password against hash"""
        try:
            salt, hashed = hashed_password.split(':')
            return hashlib.sha256(f"{password}{salt}".encode()).hexdigest() == hashed
        except:
            return False

    def create_user(self, first_name: str, last_name: str, email: str, username: str, password: str) -> Dict:
        """Create a new user"""
        if email in self.users or username in [u['username'] for u in self.users.values()]:
            raise ValueError("User already exists")

        user_id = str(len(self.users) + 1)
        user = {
            'id': user_id,
            'first_name': first_name,
            'last_name': last_name,
            'email': email,
            'username': username,
            'password_hash': self.hash_password(password),
            'created_at': datetime.now().isoformat(),
            'role': 'user'
        }

        self.users[email] = user
        self.save_users()
        return user

    def authenticate_user(self, email_or_username: str, password: str) -> Optional[Dict]:
        """Authenticate user"""
        # Find user by email or username
        user = None
        for email, user_data in self.users.items():
            if email == email_or_username or user_data['username'] == email_or_username:
                user = user_data
                break

        if not user or not self.verify_password(password, user['password_hash']):
            return None

        # Create session
        session_token = secrets.token_urlsafe(32)
        session = {
            'user_id': user['id'],
            'token': session_token,
            'created_at': datetime.now().isoformat(),
            'expires_at': (datetime.now() + timedelta(hours=24)).isoformat()
        }

        self.sessions[session_token] = session
        self.save_sessions()

        return {
            'token': session_token,
            'user': {
                'id': user['id'],
                'name': f"{user['first_name']} {user['last_name']}",
                'email': user['email'],
                'username': user['username'],
                'role': user['role']
            }
        }

    def validate_session(self, token: str) -> Optional[Dict]:
        """Validate session token"""
        session = self.sessions.get(token)
        if not session:
            return None

        # Check if session expired
        if datetime.fromisoformat(session['expires_at']) < datetime.now():
            del self.sessions[token]
            self.save_sessions()
            return None

        # Return user data
        user = None
        for user_data in self.users.values():
            if user_data['id'] == session['user_id']:
                user = user_data
                break

        if not user:
            return None

        return {
            'id': user['id'],
            'name': f"{user['first_name']} {user['last_name']}",
            'email': user['email'],
            'username': user['username'],
            'role': user['role']
        }

# Global auth manager instance
auth_manager = AuthManager()

# Routes
@app.post("/api/auth/signup", response_model=AuthResponse)
async def signup(user_data: UserSignup):
    """User registration endpoint"""
    try:
        # Validate input
        if not user_data.firstName or not user_data.lastName:
            raise HTTPException(status_code=400, detail="First name and last name are required")

        if not user_data.email or not user_data.username:
            raise HTTPException(status_code=400, detail="Email and username are required")

        if not user_data.password or len(user_data.password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

        if not user_data.terms:
            raise HTTPException(status_code=400, detail="You must accept the terms and conditions")

        # Create user
        user = auth_manager.create_user(
            user_data.firstName,
            user_data.lastName,
            user_data.email,
            user_data.username,
            user_data.password
        )

        return AuthResponse(
            success=True,
            message="Account created successfully"
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/api/auth/signin", response_model=AuthResponse)
async def signin(credentials: UserSignin):
    """User authentication endpoint"""
    try:
        result = auth_manager.authenticate_user(credentials.email, credentials.password)

        if not result:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        return AuthResponse(
            success=True,
            message="Sign in successful",
            token=result['token'],
            user=result['user']
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/api/auth/validate")
async def validate_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Validate authentication token"""
    try:
        token = credentials.credentials
        user = auth_manager.validate_session(token)

        if not user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")

        return {"valid": True, "user": user}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error")

@app.get("/api/auth/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Logout endpoint"""
    try:
        token = credentials.credentials
        if token in auth_manager.sessions:
            del auth_manager.sessions[token]
            auth_manager.save_sessions()

        return {"success": True, "message": "Logged out successfully"}

    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error")

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

# Create demo user on startup
def create_demo_user():
    """Create a demo user if none exists"""
    try:
        auth_manager.create_user(
            first_name="Demo",
            last_name="User",
            email="demo@example.com",
            username="demo",
            password="demo123"
        )
        print("Demo user created: demo@example.com / demo123")
    except ValueError:
        pass  # User already exists

if __name__ == "__main__":
    create_demo_user()
    print("Starting Authentication API Server on port 8001...")
    uvicorn.run(app, host="0.0.0.0", port=8001)