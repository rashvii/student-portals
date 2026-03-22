import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

emails_to_check = [
    'rashvi.iet@srinivasuniversity.edu.in',
    'admin@example.com',
    'student@example.com'
]

passwords_to_check = {
    'rashvi.iet@srinivasuniversity.edu.in': 'rashvi001@',
    'admin@example.com': 'admin123',
    'student@example.com': 'password123'
}

print(f"{'Email':<40} | {'Exists':<8} | {'Password OK':<12} | {'Role'}")
print("-" * 80)

for email in emails_to_check:
    try:
        u = User.objects.get(username=email)
        exists = "Yes"
        pwd_ok = "Yes" if u.check_password(passwords_to_check.get(email, "")) else "No"
        role = "Superuser/Staff" if u.is_staff else "Student"
        print(f"{email:<40} | {exists:<8} | {pwd_ok:<12} | {role}")
    except User.DoesNotExist:
        # Check if email is in email field but username is different
        u_by_email = User.objects.filter(email=email).first()
        if u_by_email:
            exists = f"Partial (Username: {u_by_email.username})"
            pwd_ok = "Yes" if u_by_email.check_password(passwords_to_check.get(email, "")) else "No"
            role = "Superuser/Staff" if u_by_email.is_staff else "Student"
            print(f"{email:<40} | {exists:<30} | {pwd_ok:<12} | {role}")
        else:
            print(f"{email:<40} | {'No':<8} | {'N/A':<12} | {'N/A'}")

print("\nListing all users in database:")
for u in User.objects.all():
    print(f"Username: {u.username}, Email: {u.email}, Staff: {u.is_staff}")
