import requests
import json

url = 'http://localhost:8000/api/login/'
payload = {
    'username': 'admin@example.com',
    'password': 'admin123',
    'role': 'admin'
}
headers = {'Content-Type': 'application/json'}

print("Testing direct POST to /api/login/...")
response = requests.post(url, json=payload, headers=headers)
print(f"Status Code: {response.status_code}")
try:
    print(f"Response: {response.json()}")
except ValueError:
    print(f"Raw Response: {response.text}")

payload['username'] = 'admin'
print("Testing with username 'admin' directly...")
response = requests.post(url, json=payload, headers=headers)
print(f"Status Code: {response.status_code}")
try:
    print(f"Response: {response.json()}")
except ValueError:
    print(f"Raw Response: {response.text}")
