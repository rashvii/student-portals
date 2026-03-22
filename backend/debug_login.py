import os
import django
import sys

# Ensure backend directory is in path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth.models import User
from django.contrib.auth import authenticate

print("--- Listing Users ---")
users = User.objects.all()
if not users.exists():
    print("No users found in database.")
else:
    for u in users:
        print(f"Username: '{u.username}', Email: '{u.email}', Password set: {u.has_usable_password()}, Staff: {u.is_staff}, Active: {u.is_active}")

print("\n--- Testing Authentication ---")
target_user = 'rashvi.iet@srinivasuniversity.edu.in'
target_pass = 'rashvi001@'

user = authenticate(username=target_user, password=target_pass)
if user:
    print(f"SUCCESS: Authenticated as {user.username}")
else:
    print(f"FAILED: Could not authenticate {target_user}")
    # Try finding by email
    try:
        u = User.objects.get(email=target_user)
        print(f"User with email '{target_user}' exists but authentication failed. Username is '{u.username}'")
        # Try authenticating with actual username
        user2 = authenticate(username=u.username, password=target_pass)
        if user2:
            print(f"SUCCESS: Authenticated using username '{u.username}'")
        else:
            print(f"FAILED: Authentication still failed with username '{u.username}' and provided password.")
    except User.DoesNotExist:
        print(f"ERROR: User with email '{target_user}' does not exist.")
