from django.contrib.auth import get_user_model
User = get_user_model()
email = 'admin@example.com'
try:
    u = User.objects.get(username=email)
    print(f"User found: {u.username}")
    print(f"Email: {u.email}")
    print(f"Password valid (admin123): {u.check_password('admin123')}")
    print(f"Is Superuser: {u.is_superuser}")
    print(f"Is Staff: {u.is_staff}")
except User.DoesNotExist:
    print(f"User with username '{email}' not found.")
    # check if 'admin' exists
    if User.objects.filter(username='admin').exists():
        print("User 'admin' exists (but not as email username).")
