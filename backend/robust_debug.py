import os
import django
import sys

# Ensure backend directory is in path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth.models import User
from django.contrib.auth import authenticate

with open('user_debug_log.txt', 'w') as f:
    def log(msg):
        print(msg)
        f.write(msg + '\n')
        f.flush()

    log("--- Listing All Users ---")
    users = User.objects.all()
    if not users.exists():
        log("No users found in database.")
    else:
        for u in users:
            log(f"Username: '{u.username}', Email: '{u.email}', Password set: {u.has_usable_password()}, Staff: {u.is_staff}, Active: {u.is_active}")

    log("\n--- Testing Authentication ---")
    target_user = 'rashvi.iet@srinivasuniversity.edu.in'
    target_pass = 'rashvi001@'

    user = authenticate(username=target_user, password=target_pass)
    if user:
        log(f"SUCCESS: Authenticated as {user.username}")
    else:
        log(f"FAILED: Could not authenticate {target_user}")
        try:
            u = User.objects.get(email=target_user)
            log(f"User with email '{target_user}' exists but authentication failed. Username is '{u.username}'")
            user2 = authenticate(username=u.username, password=target_pass)
            if user2:
                log(f"SUCCESS: Authenticated using username '{u.username}'")
            else:
                log(f"FAILED: Authentication still failed with username '{u.username}' and password.")
        except User.DoesNotExist:
            log(f"ERROR: User with email '{target_user}' does not exist.")
            # Search for similar emails
            similar = User.objects.filter(email__icontains='rashvi')
            for s in similar:
                log(f"Found similar user: Username: '{s.username}', Email: '{s.email}'")

log("Done.")
