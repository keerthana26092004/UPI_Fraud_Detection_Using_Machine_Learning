#!/usr/bin/env python3
"""
Simple Authentication API for UPI Fraud Detection System
"""

import json
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Dict, Optional
import os
from pathlib import Path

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

    def create_user(self, first_name: str, last_name: str, email: str, username: str, password: str, role: str = 'user') -> Dict:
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
            'role': role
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

    def get_all_users(self) -> list:
        """Return a list of all users without sensitive info"""
        safe_users = []
        for user_data in self.users.values():
            safe_users.append({
                'id': user_data['id'],
                'name': f"{user_data['first_name']} {user_data['last_name']}",
                'email': user_data['email'],
                'username': user_data['username'],
                'role': user_data['role'],
                'created_at': user_data['created_at']
            })
        return safe_users

    def delete_user(self, user_id: str) -> bool:
        """Delete a user by ID"""
        for email, user_data in list(self.users.items()):
            if user_data['id'] == user_id:
                del self.users[email]
                self.save_users()
                return True
        return False

    def update_user(self, user_id: str, data: dict) -> bool:
        """Update user details"""
        for email, user_data in self.users.items():
            if user_data['id'] == user_id:
                if 'firstName' in data: user_data['first_name'] = data['firstName']
                if 'lastName' in data: user_data['last_name'] = data['lastName']
                if 'role' in data: user_data['role'] = data['role']
                self.save_users()
                return True
        return False

# Global auth manager instance
auth_manager = AuthManager()

# Demo user creation (for testing)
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
    print("Auth manager initialized")