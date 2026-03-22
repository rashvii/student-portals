import os
import sys
import django

# Add backend to sys.path so we can import student_portal
sys.path.append(os.path.join(os.getcwd(), 'backend'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()
username = 'admin@example.com'
password = 'admin123'

try:
    user = User.objects.get(username=username)
    print(f"Found user: {user.username}")
    user.set_password(password)
    user.save()
    print(f"Password reset to '{password}'")
    
    # Reload and verify
    u = User.objects.get(username=username)
    print(f"Verification - Password correct: {u.check_password(password)}")
    
except User.DoesNotExist:
    print(f"User {username} not found! Creating it.")
    User.objects.create_superuser(username=username, email=username, password=password)
    print("User created.")
