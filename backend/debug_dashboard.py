import os
import sys
import django

# Add the current directory to the path 
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from api.models import StudentProfile

print("All Student Profiles (including counts):")
profiles = StudentProfile.objects.all()
print(f"Total Profiles: {profiles.count()}")

for p in profiles:
    print(f"ID: {p.id}, Name: {p.full_name}, Status: {p.status}, Course: '{p.course}'")

from django.db.models import Count
course_breakdown = (
    StudentProfile.objects
    .exclude(status='draft')
    .values('course')
    .annotate(count=Count('id'))
    .order_by('-count')[:6]
)
print("\nCourse Breakdown (excluding drafts):")
print(list(course_breakdown))

# Check for empty courses in non-drafts
empty_courses = StudentProfile.objects.exclude(status='draft').filter(course='')
print(f"\nNon-draft profiles with empty course string: {empty_courses.count()}")

null_courses = StudentProfile.objects.exclude(status='draft').filter(course__isnull=True)
print(f"Non-draft profiles with null course: {null_courses.count()}")
