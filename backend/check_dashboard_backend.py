import os
import sys
import django

# Add the current directory to the path 
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from api.models import StudentProfile
from django.db.models import Count

print("--- Database Status Check ---")
all_stats = StudentProfile.objects.values('status').annotate(count=Count('id'))
print("Counts by status:")
for stat in all_stats:
    print(f"  {stat['status']}: {stat['count']}")

approved_apps = StudentProfile.objects.filter(status='approved')
print(f"\nApproved Applications: {approved_apps.count()}")
for app in approved_apps:
    print(f"  ID: {app.id}, Student: {app.full_name}, Updated: {app.updated_at}")

print("\n--- Testing DashboardStatsView Logic ---")
total = StudentProfile.objects.exclude(status='draft').count()
pending = StudentProfile.objects.filter(status__in=['submitted', 'under_review', 'correction_submitted']).count()
approved = StudentProfile.objects.filter(status='approved').count()
rejected = StudentProfile.objects.filter(status='rejected').count()

print(f"Total: {total}")
print(f"Pending: {pending}")
print(f"Approved: {approved}")
print(f"Rejected: {rejected}")
