"""
Run this script to fix faculty profiles that were submitted but still have status='draft'.
Usage: python fix_faculty_status.py  (from the backend/ directory)
"""
import django
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from api.models import FacultyProfile

# Show all current profiles
print("\n=== All Faculty Profiles ===")
for p in FacultyProfile.objects.all():
    print(f"  ID={p.id} | Name={p.full_name} | Status={p.status} | is_submitted={p.is_submitted}")

# Fix: update any profile that is submitted but still has status='draft'
updated = FacultyProfile.objects.filter(is_submitted=True, status='draft').update(status='submitted')
print(f"\n✅ Fixed {updated} profile(s): changed status from 'draft' -> 'submitted'")

# Show updated state
print("\n=== After Fix ===")
for p in FacultyProfile.objects.all():
    print(f"  ID={p.id} | Name={p.full_name} | Status={p.status} | is_submitted={p.is_submitted}")
