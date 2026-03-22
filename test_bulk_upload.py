import requests
import json
import os

# Ensure we have requests
try:
    import requests
except ImportError:
    print("Please install requests: pip install requests")
    exit(1)

# Configuration
BASE_URL = 'http://localhost:8000'
LOGIN_URL = f'{BASE_URL}/login/'
BULK_URL = f'{BASE_URL}/invitations/bulk/'
CSV_FILE = 'test_bulk.csv'

# Check if CSV exists, if not create it
if not os.path.exists(CSV_FILE):
    with open(CSV_FILE, 'w') as f:
        f.write("email,name\nbulkstudent1@example.com,Bulk One\nbulkstudent2@example.com,Bulk Two")

# Login
session = requests.Session()
login_payload = {
    'username': 'admin@example.com', # Assuming username login works for email based on CustomAuthToken
    'password': 'admin123',
    'role': 'admin'
}

print(f"Logging in to {LOGIN_URL}...")
try:
    response = session.post(LOGIN_URL, json=login_payload)
    
    if response.status_code == 200:
        token = response.json().get('token')
        print(f"Login Successful. Token: {token[:10]}...")
        
        # Prepare headers with token
        headers = {'Authorization': f'Token {token}'}
        
        # Upload File
        print(f"Uploading {CSV_FILE} to {BULK_URL}...")
        with open(CSV_FILE, 'rb') as f:
            files = {'file': (CSV_FILE, f, 'text/csv')}
            upload_response = requests.post(BULK_URL, headers=headers, files=files)
            
            print(f"Status Code: {upload_response.status_code}")
            try:
                print("Response JSON:", json.dumps(upload_response.json(), indent=2))
            except:
                print("Response Text:", upload_response.text)
                
    else:
        print(f"Login Failed: {response.status_code}")
        print(response.text)

except Exception as e:
    print(f"An error occurred: {e}")
