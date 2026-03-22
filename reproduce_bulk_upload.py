import requests
import json
import os

BASE_URL = "http://localhost:8000/api"
USERNAME = "admin"
PASSWORD = "admin123"

def test_bulk_upload():
    print("Step 1: Logging in as admin...")
    try:
        login_resp = requests.post(
            f"{BASE_URL}/login/", 
            json={"username": USERNAME, "password": PASSWORD, "role": "admin"}
        )
        
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.status_code} {login_resp.text}")
            return

        token = login_resp.json().get('token')
        print(f"Logged in successfully. Token: {token[:10]}...")
        
        # Create a test CSV file
        csv_filename = "test_bulk_upload.csv"
        csv_content = """email,name
test_bulk_user_1@example.com,Test User One
test_bulk_user_2@example.com,Test User Two
"""
        with open(csv_filename, "w") as f:
            f.write(csv_content)
            
        print(f"Created {csv_filename}")

        # Send Bulk Upload Request
        print("Step 2: Sending Bulk Upload Request...")
        headers = {'Authorization': f'Token {token}'}
        
        with open(csv_filename, "rb") as f:
             # Important: In requests, files dictionary key must match the backend expectation ('file')
             # Also usually we don't set Content-Type header manually for multipart/form-data
            files = {'file': (csv_filename, f, 'text/csv')}
            response = requests.post(
                f"{BASE_URL}/invitations/bulk/",
                headers=headers,
                files=files
            )
            
            print(f"Status Code: {response.status_code}")
            try:
                print(f"Response JSON: {json.dumps(response.json(), indent=2)}")
            except:
                print(f"Response Text: {response.text}")
                
        # Clean up
        os.remove(csv_filename)
        
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    test_bulk_upload()
