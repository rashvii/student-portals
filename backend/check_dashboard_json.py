import os
import sys
import django
import json

# Add the current directory to the path 
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from api.models import StudentProfile
from django.db.models import Count

results = {
    "counts_by_status": list(StudentProfile.objects.values('status').annotate(count=Count('id'))),
    "approved_count": StudentProfile.objects.filter(status='approved').count(),
    "recent_approved": [
        {"id": app.id, "name": app.full_name, "updated": str(app.updated_at)}
        for app in StudentProfile.objects.filter(status='approved').order_by('-updated_at')[:5]
    ],
    "dashboard_logic": {
        "total_non_draft": StudentProfile.objects.exclude(status='draft').count(),
        "pending": StudentProfile.objects.filter(status__in=['submitted', 'under_review', 'correction_submitted']).count(),
        "approved": StudentProfile.objects.filter(status='approved').count(),
        "rejected": StudentProfile.objects.filter(status='rejected').count(),
    }
}

print(json.dumps(results, indent=2))
