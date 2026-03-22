import os
import django
import sys
from django.utils import timezone
from datetime import date, timedelta
import random

# Add the project directory to the sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import StudentProfile, FacultyProfile

def seed_data():
    # 1. Create Admin
    if not User.objects.filter(username='admin').exists():
        print("Creating admin user...")
        admin = User.objects.create_superuser('admin', 'admin@example.com', 'admin123')
        admin.first_name = "Admin"
        admin.last_name = "Administrator"
        admin.save()
    
    # 2. Create Students
    student_data = [
        ('student@example.com', 'Student User', 'BTech', 'cs'),
        ('rashvi@example.com', 'Rashvi', 'BTech', 'cs'),
        ('ranjita@example.com', 'Ranjita', 'BE', 'cs'),
        ('akash@example.com', 'Akash', 'BTech', 'is'),
        ('megha@example.com', 'Megha', 'BE', 'ec'),
    ]

    for email, name, course, branch in student_data:
        username = email.split('@')[0]
        if not User.objects.filter(username=username).exists():
            print(f"Creating student: {name} ({email})...")
            user = User.objects.create_user(username, email, 'password123')
            user.first_name = name.split()[0]
            if len(name.split()) > 1:
                user.last_name = name.split()[1]
            user.save()

            StudentProfile.objects.create(
                user=user,
                full_name=name,
                email=email,
                status='approved' if random.random() > 0.3 else 'submitted',
                gender='female' if name in ['Rashvi', 'Ranjita', 'Megha'] else 'male',
                dob=date(2004, 1, 1) + timedelta(days=random.randint(0, 365)),
                mobile='9876543210',
                address='Dummy Address',
                parent_name='Parent Name',
                parent_contact='9000000000',
                academic_year='2024',
                course=course,
                branch=branch,
                school_10='School X',
                board_10='State',
                year_10='2020',
                percentage_10='85',
                college_12='College Y',
                stream_12='Science',
                year_12='2022',
                percentage_12='88'
            )

    # 3. Create Faculty
    faculty_data = [
        ('faculty@example.com', 'Prof. Smith', 'FAC-2026-0001'),
        ('nelson@example.com', 'Dr. Nelson', 'FAC-2026-0002'),
        ('joseph@example.com', 'Prof. Joseph', 'FAC-2026-0003'),
    ]

    for email, name, app_no in faculty_data:
        username = email.split('@')[0]
        if not User.objects.filter(username=username).exists():
            print(f"Creating faculty: {name} ({email})...")
            user = User.objects.create_user(username, email, 'password123')
            user.is_staff = True # Faculty usually have some staff privileges in this app
            user.first_name = name.split()[0]
            if len(name.split()) > 1:
                user.last_name = name.split()[1]
            user.save()

            FacultyProfile.objects.create(
                user=user,
                full_name=name,
                email=email,
                mobile='9999999999',
                status='approved' if random.random() > 0.2 else 'submitted',
                application_no=app_no,
                is_submitted=True
            )

    print("\n✓ Seeding complete!")

if __name__ == '__main__':
    seed_data()
