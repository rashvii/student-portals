import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from api.models import StudentProfile

print("All Student Profiles:")
profiles = StudentProfile.objects.all()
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
