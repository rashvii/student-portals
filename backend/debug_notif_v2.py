import os
import django
import sys

# Add the project directory to sys.path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from api.models import Notification, StudentProfile
from django.contrib.auth.models import User

print("--- Users ---")
for u in User.objects.all():
    print(f"ID: {u.id}, Username: {u.username}, Email: {u.email}, Staff: {u.is_staff}")

print("\n--- Notifications ---")
notifs = Notification.objects.all()
if not notifs:
    print("No notifications found.")
else:
    for n in notifs:
        print(f"ID: {n.id}, User: {n.user}, Title: {n.title}, Read: {n.is_read}, Created: {n.created_at}")

print("\n--- Test Create Notification ---")
try:
    # Create for first student
    student = User.objects.filter(is_staff=False).first()
    if student:
        Notification.objects.create(
            user=student,
            title="Debug Student Notif",
            message="Test notification for student.",
            type="info"
        )
        print(f"Created for Student: {student.username}")

    # Create for Admin (Global)
    Notification.objects.create(
        user=None,
        title="Debug Admin Notif",
        message="Test global notification.",
        type="info"
    )
    print("Created Global Admin Notification")

except Exception as e:
    print(f"Error: {e}")
