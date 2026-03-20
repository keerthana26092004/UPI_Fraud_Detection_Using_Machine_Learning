#!/usr/bin/env python3
"""
Simple HTTP server to serve the UPI Fraud Detection Frontend with Authentication
"""

import http.server
import socketserver
import webbrowser
import os
import sys
import json
import hashlib
import secrets
from pathlib import Path
from datetime import datetime, timedelta
from urllib.parse import urlparse, parse_qs

# Import auth manager
from auth_api import AuthManager

# Global auth manager
auth_manager = AuthManager()

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers for API integration
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_GET(self):
        # Handle authentication pages
        if self.path == '/' or self.path == '/index.html':
            self.path = '/index.html'
        elif self.path == '/signin' or self.path == '/signin.html':
            self.path = '/signin.html'
        elif self.path == '/signup' or self.path == '/signup.html':
            self.path = '/signup.html'
        elif self.path == '/api/users':
            self.handle_get_users()
            return

        return super().do_GET()

    def do_POST(self):
        # Handle authentication API endpoints
        if self.path == '/api/auth/signup':
            self.handle_signup()
        elif self.path == '/api/auth/signin':
            self.handle_signin()
        elif self.path == '/api/users':
            self.handle_create_user()
        else:
            self.send_error(404, "Endpoint not found")

    def do_PUT(self):
        # Handle user updates
        if self.path.startswith('/api/users/'):
            user_id = self.path.split('/')[-1]
            self.handle_update_user(user_id)
        else:
            self.send_error(404, "Endpoint not found")

    def do_DELETE(self):
        # Handle user deletion
        if self.path.startswith('/api/users/'):
            user_id = self.path.split('/')[-1]
            self.handle_delete_user(user_id)
        else:
            self.send_error(404, "Endpoint not found")

    def do_OPTIONS(self):
        # Handle preflight requests
        self.send_response(200)
        self.end_headers()

    def handle_signup(self):
        """Handle user registration"""
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))

            # Validate required fields
            required_fields = ['firstName', 'lastName', 'email', 'username', 'password']
            for field in required_fields:
                if not data.get(field):
                    self.send_json_response(400, {"success": False, "message": f"{field} is required"})
                    return

            if len(data['password']) < 8:
                self.send_json_response(400, {"success": False, "message": "Password must be at least 8 characters"})
                return

            # Create user
            role = data.get('role', 'user')
            user = auth_manager.create_user(
                data['firstName'],
                data['lastName'],
                data['email'],
                data['username'],
                data['password'],
                role
            )

            self.send_json_response(200, {
                "success": True,
                "message": "Account created successfully"
            })

        except ValueError as e:
            self.send_json_response(400, {"success": False, "message": str(e)})
        except Exception as e:
            print(f"Signup error: {e}")
            self.send_json_response(500, {"success": False, "message": "Internal server error"})

    def handle_signin(self):
        """Handle user authentication"""
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))

            # Validate required fields
            if not data.get('email') or not data.get('password'):
                self.send_json_response(400, {"success": False, "message": "Email and password are required"})
                return

            # Authenticate user
            result = auth_manager.authenticate_user(data['email'], data['password'])

            if not result:
                self.send_json_response(401, {"success": False, "message": "Invalid credentials"})
                return

            self.send_json_response(200, {
                "success": True,
                "message": "Sign in successful",
                "token": result['token'],
                "user": result['user']
            })

        except Exception as e:
            print(f"Signin error: {e}")
            self.send_json_response(500, {"success": False, "message": "Internal server error"})

    def send_json_response(self, status_code, data):
        """Send JSON response"""
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

    def handle_get_users(self):
        """Handle request to get all users"""
        try:
            users = auth_manager.get_all_users()
            self.send_json_response(200, {"success": True, "users": users})
        except Exception as e:
            self.send_json_response(500, {"success": False, "message": str(e)})

    def handle_delete_user(self, user_id):
        """Handle request to delete a user"""
        try:
            success = auth_manager.delete_user(user_id)
            if success:
                self.send_json_response(200, {"success": True, "message": "User deleted"})
            else:
                self.send_json_response(404, {"success": False, "message": "User not found"})
        except Exception as e:
            self.send_json_response(500, {"success": False, "message": str(e)})

    def handle_create_user(self):
        """Handle request to create a user"""
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))

            role = data.get('role', 'user')
            user = auth_manager.create_user(
                data['firstName'],
                data['lastName'],
                data['email'],
                data['username'],
                data['password'],
                role
            )
            self.send_json_response(200, {"success": True, "message": "User created successfully"})
        except ValueError as e:
            self.send_json_response(400, {"success": False, "message": str(e)})
        except Exception as e:
            self.send_json_response(500, {"success": False, "message": "Internal server error"})

    def handle_update_user(self, user_id):
        """Handle request to update a user"""
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))
            
            success = auth_manager.update_user(user_id, data)
            if success:
                self.send_json_response(200, {"success": True, "message": "User updated"})
            else:
                self.send_json_response(404, {"success": False, "message": "User not found"})
        except Exception as e:
            self.send_json_response(500, {"success": False, "message": str(e)})

def start_frontend_server(port=3000):
    """Start the frontend server"""
    try:
        # Change to frontend directory
        frontend_dir = Path(__file__).parent
        os.chdir(frontend_dir)

        # Create demo user if it doesn't exist
        try:
            auth_manager.create_user(
                first_name="Demo",
                last_name="User",
                email="demo@example.com",
                username="demo",
                password="demo123"
            )
            print("✅ Demo user created: demo@example.com / demo123")
        except ValueError:
            print("ℹ️  Demo user already exists")

        # Create server
        with socketserver.TCPServer(("", port), CustomHTTPRequestHandler) as httpd:
            print(f"🚀 Frontend server starting on http://localhost:{port}")
            print(f"📁 Serving files from: {frontend_dir}")
            print("🌐 Opening browser...")
            
            # Open browser
            webbrowser.open(f'http://localhost:{port}')
            
            print("\n" + "="*60)
            print("🎯 UPI FRAUD DETECTION FRONTEND")
            print("="*60)
            print("✅ Frontend server is running!")
            print("📊 Dashboard: http://localhost:3000")
            print("🔧 Features:")
            print("   • Real-time transaction monitoring")
            print("   • Interactive fraud analysis")
            print("   • Advanced ML model visualization")
            print("   • Responsive design")
            print("   • Live alerts and notifications")
            print("\n💡 To stop the server, press Ctrl+C")
            print("="*60)
            
            # Start serving
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n\n🛑 Server stopped by user")
        sys.exit(0)
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"❌ Port {port} is already in use. Trying port {port + 1}...")
            start_frontend_server(port + 1)
        else:
            print(f"❌ Error starting server: {e}")
            sys.exit(1)
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    start_frontend_server()
