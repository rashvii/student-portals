from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import uuid
from datetime import timedelta

class Invitation(models.Model):
    """Track student invitation emails sent by admins"""
    email = models.EmailField()
    code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    student_name = models.CharField(max_length=255, blank=True, null=True)
    role = models.CharField(max_length=20, choices=[('student', 'Student'), ('faculty', 'Faculty')], default='student')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_invitations')
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used = models.BooleanField(default=False)
    used_at = models.DateTimeField(null=True, blank=True)
    used_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='used_invitation')
    
    def save(self, *args, **kwargs):
        # Set expiry date to 30 days from creation if not set
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(days=30)
        super().save(*args, **kwargs)
    
    def is_valid(self):
        """Check if invitation is still valid"""
        return not self.used and timezone.now() < self.expires_at
    
    def __str__(self):
        return f"Invitation for {self.email} - {'Used' if self.used else 'Pending'}"
    
    class Meta:
        ordering = ['-created_at']

class StudentProfile(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('under_review', 'Under Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('correction_submitted', 'Correction Submitted'),
        ('declined', 'Declined'),
    ]

    # Link to User (OneToOne as requested)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # --- Personal Details ---
    full_name = models.CharField(max_length=255)
    gender = models.CharField(max_length=50)
    dob = models.DateField(null=True, blank=True)
    blood_group = models.CharField(max_length=10, blank=True, null=True)
    mobile = models.CharField(max_length=15)
    email = models.EmailField() # This might be redundant with User.email, but kept for form data consistency
    address = models.TextField()
    parent_name = models.CharField(max_length=255)
    parent_contact = models.CharField(max_length=15)
    photo_url = models.URLField(max_length=500, blank=True, null=True)
    birth_certificate_url = models.URLField(max_length=500, blank=True, null=True)
    aadhaar_url = models.URLField(max_length=500, blank=True, null=True)

    # --- Admission Details ---
    academic_year = models.CharField(max_length=10)
    course = models.CharField(max_length=100)
    other_course = models.CharField(max_length=100, blank=True, null=True)
    branch = models.CharField(max_length=100)
    usn = models.CharField(max_length=50, blank=True, null=True) # University Seat Number
    admission_type = models.CharField(max_length=50)
    other_admission_type = models.CharField(max_length=50, blank=True, null=True)
    entrance_exam = models.CharField(max_length=100, blank=True, null=True)
    entrance_rank = models.CharField(max_length=50, blank=True, null=True)
    admission_date = models.DateField(null=True, blank=True)
    fee_structure = models.CharField(max_length=100, blank=True, null=True)
    scholarship = models.CharField(max_length=10, default='No')

    # --- Education History ---
    # 10th Standard
    school_10 = models.CharField(max_length=255)
    board_10 = models.CharField(max_length=100)
    year_10 = models.CharField(max_length=10)
    percentage_10 = models.CharField(max_length=10)
    
    # 12th/Diploma
    college_12 = models.CharField(max_length=255)
    stream_12 = models.CharField(max_length=100)
    year_12 = models.CharField(max_length=10)
    percentage_12 = models.CharField(max_length=10)

    # --- Activities & Growth ---
    certifications = models.TextField(blank=True, null=True)
    workshops = models.TextField(blank=True, null=True)
    internships = models.TextField(blank=True, null=True)
    projects = models.TextField(blank=True, null=True)
    sports = models.TextField(blank=True, null=True)
    
    # Store document URLs as categorized JSON lists
    certification_files = models.JSONField(default=list, blank=True)
    workshop_files = models.JSONField(default=list, blank=True)
    internship_files = models.JSONField(default=list, blank=True)
    project_files = models.JSONField(default=list, blank=True)
    sport_files = models.JSONField(default=list, blank=True)
    
    # Keep legacy field for backward compatibility
    activity_document_urls = models.JSONField(default=list, blank=True)

    # Verification status for each field (Admin use)
    verification_status = models.JSONField(default=dict, blank=True)

    # --- Mentor & Academic Records ---
    mentor = models.ForeignKey('FacultyProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_students')
    academic_records = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - {self.full_name}"

class Notification(models.Model):
    """Notifications for Admins"""
    # If user is null, it's a broadcast to all admins (or we just filter by is_staff in view)
    # For this simple requirements, we can just store the message and reading status per admin might be complex.
    # tailored: Let's make it simple. One notification entry. 
    # If we want "read" status per admin, we need a ManyToMany or separate ReadStatus model.
    # Given the timeline, let's just make it a global list of recent activities for now. 
    # Or, simpler: User is NULL = All Admins. 
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='notifications') 
    title = models.CharField(max_length=255)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    type = models.CharField(max_length=50, default='info') # info, success, warning, error

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.created_at}"

class StoredFile(models.Model):
    """Store files directly in PostgreSQL as binary data"""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    mime_type = models.CharField(max_length=100)
    data = models.BinaryField()
    size = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class FacultyProfile(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('under_review', 'Under Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('need_correction', 'Need Correction'),
        ('resubmitted', 'Resubmitted'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='faculty_profile')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    mobile = models.CharField(max_length=20)

    # JSON fields for complex data
    form_data = models.JSONField(default=dict, blank=True)
    academics = models.JSONField(default=list, blank=True)
    publications = models.JSONField(default=list, blank=True)
    employment = models.JSONField(default=list, blank=True)
    referees = models.JSONField(default=list, blank=True)
    research = models.JSONField(default=list, blank=True)

    # Admin/Review fields
    verification_status = models.JSONField(default=dict, blank=True) # Renamed from 'verification' for consistency with StudentProfile
    admin_note = models.TextField(blank=True, null=True)
    applicant_remark = models.TextField(blank=True, null=True)

    is_submitted = models.BooleanField(default=False)
    application_no = models.CharField(max_length=50, unique=True, null=True, blank=True)
    correction_requested_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.application_no and self.id:
            import datetime
            year = datetime.date.today().year
            self.application_no = f"FAC-{year}-{self.id:04d}"
            FacultyProfile.objects.filter(id=self.id).update(application_no=self.application_no)

    def __str__(self):
        return f"{self.full_name} ({self.email}) - Faculty"

class CorrectionRequest(models.Model):
    """Tracks individual field-level correction requests from admin to faculty"""
    faculty_profile = models.ForeignKey(
        FacultyProfile,
        on_delete=models.CASCADE,
        related_name='correction_requests'
    )
    field_name = models.CharField(max_length=100, help_text="Name of the field requiring correction")
    section_name = models.CharField(max_length=100, default="General", help_text="Section where this field belongs")
    admin_remark = models.TextField(help_text="Admin's feedback/instruction for this field")
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_corrections'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_resolved = models.BooleanField(default=False, help_text="Whether faculty has corrected this field")
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.faculty_profile.full_name} - {self.field_name}"

class CorrectionAuditLog(models.Model):
    """Complete audit trail of all correction-related actions"""
    ACTION_CHOICES = [
        ('correction_requested', 'Correction Requested'),
        ('field_corrected', 'Field Corrected'),
        ('resubmitted', 'Application Resubmitted'),
        ('approved_after_correction', 'Approved After Correction'),
    ]
    
    faculty_profile = models.ForeignKey(
        FacultyProfile,
        on_delete=models.CASCADE,
        related_name='correction_audit_logs'
    )
    action_type = models.CharField(max_length=50, choices=ACTION_CHOICES)
    section_name = models.CharField(max_length=100, null=True, blank=True)
    field_name = models.CharField(max_length=100, null=True, blank=True)
    old_value = models.TextField(null=True, blank=True)
    new_value = models.TextField(null=True, blank=True)
    performed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True
    )
    timestamp = models.DateTimeField(auto_now_add=True)
    remarks = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.faculty_profile.full_name} - {self.action_type} at {self.timestamp}"
