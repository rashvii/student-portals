from api.models import Notification
from django.contrib.auth.models import User

count = Notification.objects.count()
print(f"Total Notifications: {count}")

print("Latest 5 Notifications:")
for n in Notification.objects.all().order_by('-created_at')[:5]:
    user_str = f"{n.user.email} (ID: {n.user.id})" if n.user else "Global (Admin)"
    print(f"ID: {n.id} | To: {user_str} | Title: {n.title} | Read: {n.is_read}")

# Create a test notification for the first student found if none exist
if count == 0:
    student = User.objects.filter(is_staff=False).first()
    if student:
        Notification.objects.create(
            user=student,
            title="Manual Test Notification",
            message="This is a test notification created manually.",
            type="info"
        )
        print(f"Created manual notification for student: {student.email}")
    
    # Create a global admin notification
    Notification.objects.create(
        user=None,
        title="Manual Admin Notification",
        message="This is a global test notification.",
        type="info"
    )
    print("Created manual global admin notification")
