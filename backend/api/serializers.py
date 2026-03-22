from rest_framework import serializers
from django.contrib.auth.models import User
from .models import StudentProfile, FacultyProfile, Notification, Invitation, CorrectionRequest, CorrectionAuditLog

class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'first_name', 'last_name']
    
    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['email'], # Use email as username
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
        return user

class CorrectionRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = CorrectionRequest
        fields = ['id', 'field_name', 'section_name', 'admin_remark', 'created_at', 'is_resolved', 'resolved_at']

class CorrectionAuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = CorrectionAuditLog
        fields = ['id', 'action_type', 'section_name', 'field_name', 'old_value', 'new_value', 'timestamp', 'remarks']

class StudentProfileSerializer(serializers.ModelSerializer):
    # Field to accept/return nested JSON structures
    studentDetails = serializers.JSONField(write_only=True, required=False)
    admission = serializers.JSONField(write_only=True, required=False)
    education = serializers.JSONField(write_only=True, required=False)
    activities = serializers.JSONField(write_only=True, required=False)
    
    # Read-only fields for frontend display
    email = serializers.EmailField(read_only=True)
    # Status is writable but validated to be Admin-only
    status = serializers.CharField(required=False)

    class Meta:
        model = StudentProfile
        fields = ['id', 'user', 'status', 'email', 'studentDetails', 'admission', 'education', 'activities', 'verification_status', 'mentor', 'academic_records', 'created_at', 'updated_at']
        read_only_fields = ['user', 'created_at', 'updated_at', 'email']

    def validate_status(self, value):
        request = self.context.get('request')
        if request and not request.user.is_staff:
             # Students can only set status to 'draft' or 'submitted'
             # They cannot set to 'approved', 'rejected', 'under_review'
             if value not in ['draft', 'submitted', 'correction_submitted']:
                  raise serializers.ValidationError("You do not have permission to change the status to " + value)
        return value

    def to_representation(self, instance):
        """Convert flat model fields back to nested JSON structure for frontend."""
        data = super().to_representation(instance)
        
        # reconstruct studentDetails
        data['studentDetails'] = {
            'fullName': instance.full_name,
            'gender': instance.gender,
            'dob': instance.dob,
            'bloodGroup': instance.blood_group,
            'mobile': instance.mobile,
            'email': instance.email,
            'address': instance.address,
            'parentName': instance.parent_name,
            'parentContact': instance.parent_contact,
            'photoUrl': instance.photo_url,
            'birthCertificateUrl': instance.birth_certificate_url,
            'aadhaarUrl': instance.aadhaar_url,
        }

        # reconstruct admission
        data['admission'] = {
            'academicYear': instance.academic_year,
            'course': instance.course,
            'otherCourse': instance.other_course,
            'branch': instance.branch,
            'usn': instance.usn,
            'admissionType': instance.admission_type,
            'otherAdmissionType': instance.other_admission_type,
            'entranceExam': instance.entrance_exam,
            'entranceRank': instance.entrance_rank,
            'admissionDate': instance.admission_date,
            'feeStructure': instance.fee_structure,
            'scholarship': instance.scholarship,
        }

        # reconstruct education
        data['education'] = {
            'school10': instance.school_10,
            'board10': instance.board_10,
            'year10': instance.year_10,
            'percentage10': instance.percentage_10,
            'college12': instance.college_12,
            'stream12': instance.stream_12,
            'year12': instance.year_12,
            'percentage12': instance.percentage_12,
        }

        # reconstruct activities with backward compatibility
        data['activities'] = {
            'certifications': instance.certifications or '',
            'workshops': instance.workshops or '',
            'internships': instance.internships or '',
            'projects': instance.projects or '',
            'sports': instance.sports or '',
            'certificationFiles': instance.certification_files if instance.certification_files else [],
            'workshopFiles': instance.workshop_files if instance.workshop_files else [],
            'internshipFiles': instance.internship_files if instance.internship_files else [],
            'projectFiles': instance.project_files if instance.project_files else [],
            'sportFiles': instance.sport_files if instance.sport_files else [],
            'documentUrls': instance.activity_document_urls if instance.activity_document_urls else [],
        }
        
        # mentor & academic records
        if instance.mentor:
            data['mentor'] = {
                'id': instance.mentor.id,
                'full_name': instance.mentor.full_name,
                'email': instance.mentor.email
            }
        
        data['academic_records'] = instance.academic_records if instance.academic_records else {}
        
        return data

    def create(self, validated_data):
        # Extract nested data
        student_details = validated_data.pop('studentDetails', {})
        admission = validated_data.pop('admission', {})
        education = validated_data.pop('education', {})
        activities = validated_data.pop('activities', {})
        
        # Map to flat fields
        profile_data = {
            'user': self.context['request'].user,
            'email': self.context['request'].user.email, # Force email linkage
            # Personal
            'full_name': student_details.get('fullName', ''),
            'gender': student_details.get('gender', ''),
            'dob': student_details.get('dob') or None,
            'blood_group': student_details.get('bloodGroup', ''),
            'mobile': student_details.get('mobile', ''),
            'address': student_details.get('address', ''),
            'parent_name': student_details.get('parentName', ''),
            'parent_contact': student_details.get('parentContact', ''),
            'photo_url': student_details.get('photoUrl', ''),
            'birth_certificate_url': student_details.get('birthCertificateUrl', ''),
            'aadhaar_url': student_details.get('aadhaarUrl', ''),
            
            # Admission
            'academic_year': admission.get('academicYear', ''),
            'course': admission.get('course', ''),
            'other_course': admission.get('otherCourse', ''),
            'branch': admission.get('branch', ''),
            'usn': admission.get('usn', ''),
            'admission_type': admission.get('admissionType', ''),
            'other_admission_type': admission.get('otherAdmissionType', ''),
            'entrance_exam': admission.get('entranceExam', ''),
            'entrance_rank': admission.get('entranceRank', ''),
            'admission_date': admission.get('admissionDate') or None,
            'fee_structure': admission.get('feeStructure', ''),
            'scholarship': admission.get('scholarship', 'No'),

            # Education
            'school_10': education.get('school10', ''),
            'board_10': education.get('board10', ''),
            'year_10': education.get('year10', ''),
            'percentage_10': education.get('percentage10', ''),
            'college_12': education.get('college12', ''),
            'stream_12': education.get('stream12', ''),
            'year_12': education.get('year12', ''),
            'percentage_12': education.get('percentage12', ''),

            # Activities
            'certifications': activities.get('certifications', ''),
            'workshops': activities.get('workshops', ''),
            'internships': activities.get('internships', ''),
            'projects': activities.get('projects', ''),
            'sports': activities.get('sports', ''),
            'certification_files': activities.get('certificationFiles', []),
            'workshop_files': activities.get('workshopFiles', []),
            'internship_files': activities.get('internshipFiles', []),
            'project_files': activities.get('projectFiles', []),
            'sport_files': activities.get('sportFiles', []),
            'activity_document_urls': activities.get('documentUrls', []),
        }
        
        # Create instance
        instance = StudentProfile.objects.create(**profile_data)
        return instance

    def update(self, instance, validated_data):
        # Extract nested data
        student_details = validated_data.pop('studentDetails', {})
        admission = validated_data.pop('admission', {})
        education = validated_data.pop('education', {})
        activities = validated_data.pop('activities', {})
        
        # Helper to update if key exists
        def update_if_present(target_dict, source_dict, mapping):
            for model_field, json_field in mapping.items():
                if json_field in source_dict:
                    val = source_dict[json_field]
                    # Handle empty strings for DateFields
                    if model_field in ['dob', 'admission_date'] and not val:
                        val = None
                    setattr(instance, model_field, val)

        # Personal Map
        personal_map = {
            'full_name': 'fullName', 'gender': 'gender', 'dob': 'dob',
            'blood_group': 'bloodGroup', 'mobile': 'mobile', 'address': 'address',
            'parent_name': 'parentName', 'parent_contact': 'parentContact',
            'photo_url': 'photoUrl', 'birth_certificate_url': 'birthCertificateUrl',
            'aadhaar_url': 'aadhaarUrl'
        }
        update_if_present(instance, student_details, personal_map)

        # Admission Map
        admission_map = {
            'academic_year': 'academicYear', 'course': 'course', 'other_course': 'otherCourse',
            'branch': 'branch', 'usn': 'usn', 'admission_type': 'admissionType',
            'other_admission_type': 'otherAdmissionType', 'entrance_exam': 'entranceExam',
            'entrance_rank': 'entranceRank', 'admission_date': 'admissionDate',
            'fee_structure': 'feeStructure', 'scholarship': 'scholarship'
        }
        update_if_present(instance, admission, admission_map)
        
        # Education Map
        education_map = {
            'school_10': 'school10', 'board_10': 'board10', 'year_10': 'year10',
            'percentage_10': 'percentage10', 'college_12': 'college12',
            'stream_12': 'stream12', 'year_12': 'year12', 'percentage_12': 'percentage12'
        }
        update_if_present(instance, education, education_map)

        # Activities Map
        activities_map = {
            'certifications': 'certifications',
            'workshops': 'workshops', 'internships': 'internships',
            'projects': 'projects', 'sports': 'sports',
            'certification_files': 'certificationFiles',
            'workshop_files': 'workshopFiles',
            'internship_files': 'internshipFiles',
            'project_files': 'projectFiles',
            'sport_files': 'sportFiles',
            'activity_document_urls': 'documentUrls'
        }
        update_if_present(instance, activities, activities_map)

        # Update verification_status if provided
        if 'verification_status' in validated_data:
            instance.verification_status = validated_data['verification_status']

        # Update status and rejection_reason if provided (Critical for Admin actions)
        if 'status' in validated_data:
            instance.status = validated_data['status']
        if 'rejection_reason' in validated_data:
            instance.rejection_reason = validated_data['rejection_reason']
        
        # Mentor assignment (Admin only usually, but we keep it open for now)
        if 'mentor' in validated_data:
            instance.mentor = validated_data['mentor']
        
        # Academic records (Faculty/Admin update)
        if 'academic_records' in validated_data:
            # Merge or replace? Let's replace for simplicity, or we can deep merge later.
            instance.academic_records = validated_data['academic_records']

        instance.save()
        return instance

class FacultyProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(read_only=True)
    status = serializers.CharField(required=False)
    correction_requests = CorrectionRequestSerializer(many=True, read_only=True)
    correction_audit_logs = CorrectionAuditLogSerializer(many=True, read_only=True)

    class Meta:
        model = FacultyProfile
        fields = [
            'id', 'user', 'status', 'full_name', 'email', 'mobile',
            'form_data', 'academics', 'publications', 'employment',
            'referees', 'research', 'verification_status', 'admin_note',
            'applicant_remark', 'is_submitted', 'application_no',
            'correction_requested_at', 'correction_requests', 'correction_audit_logs',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user', 'created_at', 'updated_at', 'email', 'application_no', 'correction_requested_at']

    def validate_status(self, value):
        request = self.context.get('request')
        # Faculty can freely save as 'draft' or 'submitted' or 'pending'
        # Only status changes like 'approved', 'rejected', 'need_correction' are admin-only
        if request and not request.user.is_staff:
            allowed = ['draft', 'submitted', 'pending']
            if value not in allowed:
                raise serializers.ValidationError("You do not have permission to change the status to " + value)
        return value

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        # Backend guarantee: if the profile is marked as submitted, status must NOT be 'draft'
        if instance.is_submitted and instance.status in ('draft', '', None):
            instance.status = 'submitted'
        instance.save()
        return instance

class InvitationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invitation
        fields = ['id', 'email', 'code', 'student_name', 'role', 'created_by', 'created_at', 'expires_at', 'used', 'used_at', 'used_by']
        read_only_fields = ['code', 'created_by', 'created_at', 'expires_at', 'used', 'used_at', 'used_by']

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'title', 'message', 'is_read', 'created_at', 'type']

