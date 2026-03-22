import os
import sys
import django

# Add backend to sys.path so we can import student_portal
sys.path.append(os.path.join(os.getcwd(), 'backend'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth import authenticate, get_user_model
from rest_framework.authtoken.serializers import AuthTokenSerializer
from django.http import HttpRequest

User = get_user_model()
username = 'admin@example.com'
password = 'admin123'

print(f"--- Debugging Auth for {username} ---")

# 1. Check User Existence
try:
    user = User.objects.get(username=username)
    print(f"User found: {user.username} (email: {user.email})")
    print(f"Password correct: {user.check_password(password)}")
    print(f"Is active: {user.is_active}")
except User.DoesNotExist:
    print("User NOT FOUND with that username.")
    if User.objects.filter(username='admin').exists():
        print("User 'admin' exists though.")

# 2. Test authenticate()
user_auth = authenticate(username=username, password=password)
print(f"authenticate() result: {user_auth}")

# 3. Test Serializer (mimic view)
data = {'username': username, 'password': password}
request = HttpRequest()
serializer = AuthTokenSerializer(data=data, context={'request': request})
if serializer.is_valid():
    print("Serializer is valid.")
    print(f"Validated user: {serializer.validated_data['user']}")
else:
    print("Serializer invalid!")
    print(serializer.errors)
