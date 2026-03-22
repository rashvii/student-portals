import requests
import json
import os
import codecs

BASE_URL = "http://localhost:8000/api"
USERNAME = "admin"
PASSWORD = "admin123"

def test_bom_upload():
    print("Step 1: Logging in as admin...")
    try:
        login_resp = requests.post(f"{BASE_URL}/login/", json={"username": USERNAME, "password": PASSWORD, "role": "admin"})
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.status_code}")
            return
        token = login_resp.json().get('token')
        
        print("\nTest Case: CSV with BOM")
        csv_content = """email,name
test_bom_user@example.com,BOM Test User
"""
        csv_filename = "test_bom.csv"
        # Write with UTF-8-SIG to add BOM
        with open(csv_filename, "w", encoding="utf-8-sig") as f: 
            f.write(csv_content)
            
        headers = {'Authorization': f'Token {token}'}
        with open(csv_filename, "rb") as f:
            files = {'file': (csv_filename, f, 'text/csv')}
            response = requests.post(f"{BASE_URL}/invitations/bulk/", headers=headers, files=files)
            print(f"Status: {response.status_code}")
            print(f"Response: {response.text}")
        os.remove(csv_filename)
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_bom_upload()
