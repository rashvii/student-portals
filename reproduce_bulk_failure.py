import requests
import json
import os

BASE_URL = "http://localhost:8000/api"
USERNAME = "admin"
PASSWORD = "admin123"

def test_bulk_upload_failure():
    print("Step 1: Logging in as admin...")
    try:
        login_resp = requests.post(f"{BASE_URL}/login/", json={"username": USERNAME, "password": PASSWORD, "role": "admin"})
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.status_code}")
            return
        token = login_resp.json().get('token')
        
        # Test Case 1: user already exists (using the ones we just added)
        print("\nTest Case 1: Duplicate Users")
        csv_content = """email,name
test_bulk_user_1@example.com,Test User One
"""
        csv_filename = "test_duplicate.csv"
        with open(csv_filename, "w") as f: f.write(csv_content)
        
        headers = {'Authorization': f'Token {token}'}
        with open(csv_filename, "rb") as f:
            files = {'file': (csv_filename, f, 'text/csv')}
            response = requests.post(f"{BASE_URL}/invitations/bulk/", headers=headers, files=files)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.text}")
        os.remove(csv_filename)

        # Test Case 2: Missing Column
        print("\nTest Case 2: Missing Column")
        csv_content = """name
Test User No Email
"""
        csv_filename = "test_invalid.csv"
        with open(csv_filename, "w") as f: f.write(csv_content)
        
        with open(csv_filename, "rb") as f:
            files = {'file': (csv_filename, f, 'text/csv')}
            response = requests.post(f"{BASE_URL}/invitations/bulk/", headers=headers, files=files)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.text}")
        os.remove(csv_filename)
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_bulk_upload_failure()
