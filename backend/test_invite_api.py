import requests
import json

# Admin credentials (assuming admin:admin or similar exists, or I need to create one/use existing token)
# Since I don't have a token handy, I might need to login first or use a known token.
# Let's try to login as admin first.

BASE_URL = "http://192.168.1.8:8000/api"

def test_invite():
    print("Logging in as admin...")
    try:
        # Assuming there is an admin user 'admin' with password 'admin' (common in dev)
        # If not, I'll need to create one or use the one the user has.
        # I'll try a common one, if it fails, I'll ask user or create a superuser.
        # Actually, best to create a superuser via shell if unsure, but let's try login.
        login_resp = requests.post(f"{BASE_URL}/login/", json={"username": "admin", "password": "admin", "role": "admin"})
        
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.status_code} {login_resp.text}")
            return

        token = login_resp.json().get('token')
        print(f"Logged in. Token: {token[:10]}...")

        headers = {"Authorization": f"Token {token}"}
        
        # Test Data
        test_email = "autogen_test@example.com"
        test_name = "Auto Gen User"
        
        print(f"Sending invitation to {test_email}...")
        invite_resp = requests.post(
            f"{BASE_URL}/send-invitation/", 
            json={"email": test_email, "name": test_name},
            headers=headers
        )
        
        print(f"Status: {invite_resp.status_code}")
        print(f"Response: {invite_resp.text}")
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_invite()
