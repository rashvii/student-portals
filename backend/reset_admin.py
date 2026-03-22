import os
import django
import sys

sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth.models import User

admin_user = User.objects.filter(is_staff=True).first()
if admin_user:
    print(f"Found admin user. Username: '{admin_user.username}', Email: '{admin_user.email}'")
    admin_user.set_password('admin123')
    admin_user.save()
    print("Password reset to 'admin123'")
else:
    print("No admin user found. Creating one...")
    admin_user = User.objects.create_superuser('admin', 'admin@example.com', 'admin123')
    print("Admin user created with username 'admin' and password 'admin123'")
