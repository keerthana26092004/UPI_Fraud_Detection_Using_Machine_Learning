#!/usr/bin/env python3
import requests
import json

# Test signup
signup_data = {
    'firstName': 'Test',
    'lastName': 'User',
    'email': 'test@example.com',
    'username': 'testuser',
    'password': 'testpass123'
}

print("Testing signup...")
try:
    response = requests.post('http://localhost:3000/api/auth/signup', json=signup_data, timeout=5)
    print(f'Signup Response: {response.status_code}')
    print(f'Response: {response.json()}')
except Exception as e:
    print(f'Signup error: {e}')

# Test signin
signin_data = {
    'email': 'test@example.com',
    'password': 'testpass123'
}

print("\nTesting signin...")
try:
    response = requests.post('http://localhost:3000/api/auth/signin', json=signin_data, timeout=5)
    print(f'Signin Response: {response.status_code}')
    print(f'Response: {response.json()}')
except Exception as e:
    print(f'Signin error: {e}')

print("\nTest completed!")