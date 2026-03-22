from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.authtoken.models import Token
from .models import StudentProfile, FacultyProfile, User, StoredFile, Invitation, Notification, CorrectionRequest, CorrectionAuditLog
from .serializers import StudentProfileSerializer, FacultyProfileSerializer, UserSerializer, InvitationSerializer, CorrectionRequestSerializer, CorrectionAuditLogSerializer
from django.shortcuts import get_object_or_404
from django.http import HttpResponse, Http404
import uuid
import base64
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
import random
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes

class RequestOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'error': 'User with this email does not exist'}, status=status.HTTP_404_NOT_FOUND)
            
        otp = str(random.randint(100000, 999999))
        
        request.session['otp'] = otp
        request.session['otp_email'] = email
        request.session['otp_expiry'] = (timezone.now() + timedelta(minutes=5)).isoformat()
        
        try:
            send_mail(
                'Your Login OTP',
                f'Your OTP is {otp}. It is valid for 5 minutes.',
                settings.EMAIL_HOST_USER,
                [email],
                fail_silently=False,
            )
            return Response({'message': 'OTP sent successfully'})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        
        session_otp = request.session.get('otp')
        session_email = request.session.get('otp_email')
        expiry = request.session.get('otp_expiry')
        
        if not otp or not session_otp:
            return Response({'error': 'Invalid or expired OTP'}, status=status.HTTP_400_BAD_REQUEST)
            
        if email != session_email:
             return Response({'error': 'Email mismatch or expried'}, status=status.HTTP_400_BAD_REQUEST)

        if timezone.now().isoformat() > expiry:
            return Response({'error': 'OTP has expired'}, status=status.HTTP_400_BAD_REQUEST)
            
        if otp != session_otp:
            return Response({'error': 'Invalid OTP'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Determine user from session target
        try:
            user = User.objects.get(email=email)
            token, _ = Token.objects.get_or_create(user=user)
            
            # Clear session
            del request.session['otp']
            del request.session['otp_email']
            del request.session['otp_expiry']
            
            # If the user is trying to login as faculty, ensure they have a profile
            requested_role = request.data.get('role', 'student')
            if requested_role == 'faculty' and not user.is_staff:
                FacultyProfile.objects.get_or_create(
                    user=user,
                    defaults={
                        'full_name': user.email.split('@')[0] if user.email else user.username,
                        'email': user.email,
                    }
                )
            
            role = 'admin' if user.is_staff else ('faculty' if hasattr(user, 'faculty_profile') else 'student')
            return Response({
                'token': token.key,
                'user_id': user.pk,
                'email': user.email,
                'role': role
            })
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

class RequestSignupOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user already exists
        if User.objects.filter(email=email).exists():
             return Response({'error': 'User with this email already exists'}, status=status.HTTP_400_BAD_REQUEST)

        otp = str(random.randint(100000, 999999))
        request.session['signup_otp'] = otp
        request.session['signup_email'] = email
        request.session['signup_expiry'] = (timezone.now() + timedelta(minutes=5)).isoformat()
        
        try:
            send_mail(
                'Your Signup OTP',
                f'Your OTP for account creation is {otp}. It is valid for 5 minutes.',
                settings.EMAIL_HOST_USER,
                [email],
                fail_silently=False,
            )
            return Response({'message': 'OTP sent successfully'})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class VerifySignupView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        password = request.data.get('password')

        if not email or not otp or not password:
            return Response({'error': 'Email, OTP, and Password are required'}, status=status.HTTP_400_BAD_REQUEST)

        # Retrieve from session
        session_otp = request.session.get('signup_otp')
        session_email = request.session.get('signup_email')
        otp_expiry = request.session.get('signup_expiry')

        if not session_otp or not session_email or not otp_expiry:
             return Response({'error': 'OTP expired or invalid'}, status=status.HTTP_400_BAD_REQUEST)

        if email != session_email:
             return Response({'error': 'Invalid email'}, status=status.HTTP_400_BAD_REQUEST)
        
        if otp != session_otp:
             return Response({'error': 'Invalid OTP'}, status=status.HTTP_400_BAD_REQUEST)

        role = request.data.get('role', 'student')
        admin_code = request.data.get('admin_code', '')

        # Check expiry
        expiry_time = timezone.datetime.fromisoformat(otp_expiry)
        if timezone.now() > expiry_time:
             return Response({'error': 'OTP expired'}, status=status.HTTP_400_BAD_REQUEST)

        # Create User
        try:
            is_staff = False
            if role == 'admin':
                if admin_code == "ADMIN2024": # Simple hardcoded secret for now
                    is_staff = True
                else:
                    return Response({'error': 'Invalid Admin Code'}, status=status.HTTP_403_FORBIDDEN)

            user = User.objects.create_user(username=email, email=email, password=password, is_staff=is_staff)
            token, created = Token.objects.get_or_create(user=user)
            
            # Auto-create FacultyProfile if role is faculty
            if role == 'faculty':
                FacultyProfile.objects.get_or_create(
                    user=user,
                    defaults={
                        'full_name': email.split('@')[0],
                        'email': email,
                    }
                )
            
            # Clear session
            del request.session['signup_otp']
            del request.session['signup_email']
            del request.session['signup_expiry']

            role_label = role
            return Response({
                'token': token.key,
                'user_id': user.pk,
                'email': user.email,
                'role': role_label 
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
             return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class RequestPhoneSignupOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        phone = request.data.get('phone')
        email = request.data.get('email') # Require email for OTP delivery
        
        if not phone or not email:
            return Response({'error': 'Phone number and Email are required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Simple/Basic phone validation
        if not phone.isdigit() or len(phone) < 10:
             return Response({'error': 'Invalid phone number format'}, status=status.HTTP_400_BAD_REQUEST)

        # Check if user already exists (using phone as username)
        if User.objects.filter(username=phone).exists():
             return Response({'error': 'User with this phone number already exists'}, status=status.HTTP_400_BAD_REQUEST)

        otp = str(random.randint(100000, 999999))
        request.session['phone_signup_otp'] = otp
        request.session['phone_signup_number'] = phone
        request.session['phone_signup_email'] = email
        request.session['phone_signup_expiry'] = (timezone.now() + timedelta(minutes=10)).isoformat()
        
        try:
            print(f"DEBUG: Session ID before save: {request.session.session_key}")
            # Send OTP via SMTP to the provided email
            send_mail(
                'Your Phone Signup OTP',
                f'Your OTP for phone registration ({phone}) is {otp}. It is valid for 10 minutes.',
                settings.EMAIL_HOST_USER,
                [email],
                fail_silently=False,
            )
            print(f"DEBUG: OTP sent. Session data: {request.session.items()}")
            return Response({'message': 'OTP sent to your email successfully'})
        except Exception as e:
            print(f"DEBUG: Email send failed: {e}")
            return Response({'error': f"Failed to send email: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class VerifyPhoneSignupView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        phone = request.data.get('phone')
        otp = request.data.get('otp')
        password = request.data.get('password')

        if not phone or not otp or not password:
            return Response({'error': 'Phone, OTP, and Password are required'}, status=status.HTTP_400_BAD_REQUEST)

        # Retrieve from session
        print(f"DEBUG: Verify Session ID: {request.session.session_key}")
        print(f"DEBUG: Verify Session Items: {request.session.items()}")
        
        session_otp = request.session.get('phone_signup_otp')
        session_phone = request.session.get('phone_signup_number')
        session_email = request.session.get('phone_signup_email')
        otp_expiry = request.session.get('phone_signup_expiry')

        if not session_otp or not session_phone or not otp_expiry:
             print("DEBUG: Missing session data")
             return Response({'error': 'OTP expired or invalid'}, status=status.HTTP_400_BAD_REQUEST)

        if phone != session_phone:
             return Response({'error': 'Invalid phone number'}, status=status.HTTP_400_BAD_REQUEST)
        
        if otp != session_otp:
             return Response({'error': 'Invalid OTP'}, status=status.HTTP_400_BAD_REQUEST)

        # Check expiry
        expiry_time = timezone.datetime.fromisoformat(otp_expiry)
        if timezone.now() > expiry_time:
             return Response({'error': 'OTP expired'}, status=status.HTTP_400_BAD_REQUEST)

        # Create User
        try:
            # Use phone as username, but save the real email
            user = User.objects.create_user(username=phone, email=session_email, password=password)
            token, created = Token.objects.get_or_create(user=user)
            
            # Clear session
            del request.session['phone_signup_otp']
            del request.session['phone_signup_number']
            del request.session['phone_signup_email']
            del request.session['phone_signup_expiry']

            return Response({
                'token': token.key,
                'user_id': user.pk,
                'username': user.username,
                'email': user.email,
                'role': 'student' 
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
             return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CustomAuthToken(ObtainAuthToken):
    def post(self, request, *args, **kwargs):
        # Support login with email or username
        data = request.data.copy()
        username = data.get('username')
        
        if username and '@' in username:
            try:
                user = User.objects.get(email=username)
                data['username'] = user.username
            except User.DoesNotExist:
                # If email not found, let the serializer fail usually
                pass
                
        serializer = self.serializer_class(data=data,
                                           context={'request': request})
        try:
            serializer.is_valid(raise_exception=True)
            user = serializer.validated_data['user']
            token, created = Token.objects.get_or_create(user=user)
            
            # Determine role
            is_admin = user.is_staff or user.is_superuser
            is_faculty = hasattr(user, 'faculty_profile')
            actual_role = 'admin' if is_admin else ('faculty' if is_faculty else 'student')

            # Role Restriction Check
            requested_role = data.get('role')
            if not requested_role:
                 return Response({'error': 'Login role is required'}, status=status.HTTP_400_BAD_REQUEST)

            if requested_role == 'admin':
                if not is_admin:
                    return Response({'error': 'Access Denied: You are not an Admin'}, status=status.HTTP_403_FORBIDDEN)
            elif requested_role == 'faculty':
                # If requested faculty, auto-create profile if missing, so they can access the portal
                if not is_faculty and not is_admin:
                    FacultyProfile.objects.get_or_create(
                        user=user,
                        defaults={
                            'full_name': user.email.split('@')[0] if user.email else user.username,
                            'email': user.email,
                        }
                    )
                    actual_role = 'faculty'
            elif requested_role == 'student':
                if is_admin or is_faculty:
                    return Response({'error': f'Access Denied: {actual_role.title()}s must login via their respective Portal'}, status=status.HTTP_403_FORBIDDEN)
            else:
                 return Response({'error': 'Invalid role'}, status=status.HTTP_400_BAD_REQUEST)
            
            response_data = {
                'token': token.key,
                'user_id': user.pk,
                'email': user.email,
                'role': actual_role
            }
            return Response(response_data)
        except Exception as e:
             return Response({'error': 'Invalid Credentials'}, status=status.HTTP_400_BAD_REQUEST)

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny] 

class StudentProfileViewSet(viewsets.ModelViewSet):
    serializer_class = StudentProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = StudentProfile.objects.all()

        if user.is_staff:
            # Admins can filter by mentor if provided
            mentor_id = self.request.query_params.get('mentor')
            if mentor_id:
                queryset = queryset.filter(mentor_id=mentor_id)
            return queryset
        
        # Faculty see their assigned students
        if hasattr(user, 'faculty_profile'):
            return queryset.filter(mentor=user.faculty_profile)
            
        # Students see only themselves
        return queryset.filter(user=user)

    def perform_create(self, serializer):
        # We don't need to pass other args here because create() in serializer handles it
        # But we must save the user. The serializer create() uses self.context['request'].user
        instance = serializer.save(user=self.request.user)
        
        # Create Notification for Admins ONLY if not draft
        if instance.status != 'draft':
            try:
                Notification.objects.create(
                    title="New Application Started",
                    message=f"Student {instance.full_name} ({instance.user.email}) has started their application.",
                    type="info"
                )
            except Exception as e:
                print(f"Failed to create notification: {e}")

    def perform_update(self, serializer):
        old_instance = self.get_object()
        old_status = old_instance.status

        instance = serializer.save()
        user = self.request.user

        # ── Admin updated student application ──────────────────────────────
        if user.is_staff and not instance.user.is_staff:
            new_status = instance.status

            # In-app notification (always)
            try:
                status_labels = {
                    'approved': 'Approved ✅',
                    'rejected': 'Correction Needed ⚠️',
                    'declined': 'Application Declined ❌',
                    'under_review': 'Under Review 🔍',
                    'correction_submitted': 'Correction Submitted',
                }
                label = status_labels.get(new_status, new_status.replace('_', ' ').title())
                Notification.objects.create(
                    user=instance.user,
                    title="Application Status Updated",
                    message=f"Your application status has been updated to: {label}",
                    type="info"
                )
            except Exception as e:
                print(f"Failed to create notification: {e}")

            # ── Email notification on key status changes ────────────────────
            if new_status != old_status and new_status in ('approved', 'rejected', 'declined'):
                student_email = instance.email or instance.user.email
                student_name  = instance.full_name or instance.user.get_full_name() or "Student"

                frontend_url = getattr(settings, 'FRONTEND_URL', f"http://{self.request.get_host().split(':')[0]}:5176")

                try:
                    if new_status == 'approved':
                        subject = "🎉 Congratulations! Your Application Has Been Approved"
                        html = f"""
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border-radius:12px;overflow:hidden;border:1px solid #d1fae5">
  <div style="background:linear-gradient(135deg,#10b981,#059669);padding:36px 32px;text-align:center">
    <div style="width:64px;height:64px;background:white;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
      <span style="font-size:32px">🎉</span>
    </div>
    <h1 style="color:white;margin:0;font-size:24px">Application Approved!</h1>
  </div>
  <div style="padding:32px;background:#f0fdf4">
    <p style="color:#065f46;font-size:16px">Dear <strong>{student_name}</strong>,</p>
    <p style="color:#065f46">We are delighted to inform you that your application has been <strong>approved</strong> by our admissions team.</p>
    <div style="background:white;border-radius:12px;padding:20px;margin:20px 0;border:1px solid #a7f3d0">
      <p style="margin:0;color:#065f46;font-size:14px">✅ &nbsp;Your information has been verified</p>
      <p style="margin:8px 0 0;color:#065f46;font-size:14px">📧 &nbsp;You will receive further instructions from admissions</p>
      <p style="margin:8px 0 0;color:#065f46;font-size:14px">📄 &nbsp;You can download your application PDF from the portal</p>
    </div>
    <div style="text-align:center;margin-top:24px">
      <a href="{frontend_url}/my-application" style="background:#10b981;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:15px">View Application Status</a>
    </div>
    <p style="color:#6b7280;font-size:13px;margin-top:32px;text-align:center">Congratulations and welcome aboard! 🎓</p>
  </div>
</div>"""

                    elif new_status == 'rejected':
                        # Collect rejected fields with remarks
                        ver = instance.verification_status or {}
                        field_rows = ""
                        field_labels = {{
                            'full_name':'Full Name','gender':'Gender','dob':'Date of Birth',
                            'blood_group':'Blood Group','mobile':'Mobile','email':'Email',
                            'address':'Address','parent_name':'Parent Name','parent_contact':'Parent Contact',
                            'photo_url':'Photo','birth_certificate_url':'Birth Certificate','aadhaar_url':'Aadhaar',
                            'academic_year':'Academic Year','course':'Course','branch':'Branch',
                            'usn':'USN','admission_type':'Admission Type','fee_structure':'Fee Structure',
                            'scholarship':'Scholarship','entrance_exam':'Entrance Exam',
                            'school_10':'School (10th)','board_10':'Board (10th)','year_10':'Year (10th)',
                            'percentage_10':'Percentage (10th)','college_12':'College (12th)',
                            'stream_12':'Stream (12th)','year_12':'Year (12th)','percentage_12':'Percentage (12th)',
                        }}
                        for section, fields in ver.items():
                            for field, data in fields.items():
                                if data.get('status') == 'rejected':
                                    label = field_labels.get(field, field.replace('_',' ').title())
                                    remark = data.get('remark','') or 'Please review and update this field.'
                                    field_rows += f"""
<tr>
  <td style="padding:10px 12px;border-bottom:1px solid #fee2e2;font-weight:600;color:#991b1b;font-size:14px">{label}</td>
  <td style="padding:10px 12px;border-bottom:1px solid #fee2e2;color:#6b7280;font-size:14px">{remark}</td>
</tr>"""

                        subject = "⚠️ Action Required: Correction Needed on Your Application"
                        html = f"""
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border-radius:12px;overflow:hidden;border:1px solid #fca5a5">
  <div style="background:linear-gradient(135deg,#ef4444,#dc2626);padding:36px 32px;text-align:center">
    <div style="width:64px;height:64px;background:white;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
      <span style="font-size:32px">⚠️</span>
    </div>
    <h1 style="color:white;margin:0;font-size:24px">Correction Required</h1>
  </div>
  <div style="padding:32px;background:#fff7f7">
    <p style="color:#7f1d1d;font-size:16px">Dear <strong>{student_name}</strong>,</p>
    <p style="color:#7f1d1d">Our admissions team has reviewed your application and found some fields that need to be corrected before we can proceed.</p>
    <h3 style="color:#991b1b;margin-bottom:8px">Fields requiring attention:</h3>
    <table style="width:100%;border-collapse:collapse;background:white;border-radius:10px;overflow:hidden;border:1px solid #fca5a5;margin-bottom:20px">
      <tr style="background:#fef2f2">
        <th style="padding:10px 12px;text-align:left;color:#991b1b;font-size:13px">Field</th>
        <th style="padding:10px 12px;text-align:left;color:#991b1b;font-size:13px">Admin Note</th>
      </tr>
      {field_rows}
    </table>
    <div style="text-align:center;margin-top:24px">
      <a href="{frontend_url}/my-application" style="background:#ef4444;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:15px">Fix &amp; Resubmit Now</a>
    </div>
    <p style="color:#6b7280;font-size:13px;margin-top:24px;text-align:center">Please log in to your portal, update the listed fields, and resubmit your application.</p>
  </div>
</div>"""

                    elif new_status == 'declined':
                        subject = "Application Decision — Student Portal"
                        html = f"""
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:linear-gradient(135deg,#374151,#111827);padding:36px 32px;text-align:center">
    <div style="width:64px;height:64px;background:white;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
      <span style="font-size:32px">📋</span>
    </div>
    <h1 style="color:white;margin:0;font-size:24px">Application Update</h1>
  </div>
  <div style="padding:32px;background:#f9fafb">
    <p style="color:#374151;font-size:16px">Dear <strong>{student_name}</strong>,</p>
    <p style="color:#374151">Thank you for applying. After careful review, we regret to inform you that your application has not been successful at this time.</p>
    <div style="background:white;border-radius:12px;padding:20px;margin:20px 0;border:1px solid #e5e7eb">
      <p style="margin:0;color:#6b7280;font-size:14px">If you have any questions about this decision, please contact our admissions office.</p>
      <p style="margin:8px 0 0;color:#6b7280;font-size:14px">📧 &nbsp;support@university.edu</p>
    </div>
    <div style="text-align:center;margin-top:24px">
      <a href="{frontend_url}/my-application" style="background:#374151;color:white;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:15px">View Application</a>
    </div>
    <p style="color:#9ca3af;font-size:13px;margin-top:32px;text-align:center">We wish you all the best in your future endeavours.</p>
  </div>
</div>"""

                    send_mail(
                        subject=subject,
                        message="",           # plain text fallback
                        from_email=settings.EMAIL_HOST_USER,
                        recipient_list=[student_email],
                        html_message=html,
                        fail_silently=False,
                    )
                    print(f"✅ Status email sent to {student_email} for status: {new_status}")
                except Exception as e:
                    print(f"❌ Failed to send status email: {e}")

        # ── Student updated application → notify admins ─────────────────────
        elif not user.is_staff:
            if instance.status == 'draft':
                return
            try:
                Notification.objects.create(
                    user=None,
                    title="Application Updated",
                    message=f"Student {instance.full_name} has updated their application.",
                    type="info"
                )
            except Exception as e:
                print(f"Failed to create admin notification: {e}")

def _get_field_value_for_audit(profile, field_name):
    """Helper to extract current value of a field for audit logging"""
    if not field_name: return ''
    
    # 1. Handle List/Nested Fields (e.g. academics_0_degree)
    if '_' in field_name and any(k in field_name for k in ['academics', 'employment', 'publications', 'research', 'referees']):
        parts = field_name.split('_')
        root_key = parts[0]
        if hasattr(profile, root_key):
            try:
                index = int(parts[1])
                sub_key = "_".join(parts[2:])
                current_list = getattr(profile, root_key) or []
                if index < len(current_list):
                    val = current_list[index].get(sub_key, '')
                    return str(val) if val is not None else ''
            except (IndexError, ValueError):
                pass
                
    # 2. Direct model field Check
    if hasattr(profile, field_name) and field_name not in ['form_data', 'verification_status', 'admin_note', 'applicant_remark', 'status', 'is_submitted']:
        val = getattr(profile, field_name, '')
        return str(val) if val is not None else ''

    # 3. Otherwise assume it's in form_data
    if profile.form_data:
        val = profile.form_data.get(field_name, '')
        return str(val) if val is not None else ''

    return ''

class FacultyProfileViewSet(viewsets.ModelViewSet):
    serializer_class = FacultyProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return FacultyProfile.objects.all()
        return FacultyProfile.objects.filter(user=user)

    @action(detail=False, methods=['get'])
    def me(self, request):
        # Ensure profile exists for faculty users if they somehow don't have one
        profile, created = FacultyProfile.objects.get_or_create(
            user=request.user,
            defaults={
                'full_name': request.user.username.split('@')[0],
                'email': request.user.email or request.user.username,
            }
        )
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def corrections(self, request, pk=None):
        profile = self.get_object()
        corrections = CorrectionRequest.objects.filter(faculty_profile=profile, is_resolved=False)
        serializer = CorrectionRequestSerializer(corrections, many=True)
        return Response({
            'corrections': serializer.data,
            'status': profile.status
        })

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAdminUser])
    def approve(self, request, pk=None):
        profile = self.get_object()
        profile.status = 'approved'
        profile.save()
        create_notification(profile.user, 'status_update', 'Your application has been approved.')
        return Response({'status': 'approved'})

    @action(detail=True, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def pdf(self, request, pk=None):
        try:
            app = self.get_object()
            
            html = f"""
            <div style="font-family:system-ui;color:#111827;max-width:800px;padding:20px;">
                <h2 style="border-bottom:2px solid #e5e7eb;padding-bottom:8px;">Faculty Application {app.id or ''}</h2>
                <div style="margin-bottom:8px;"><strong>Name:</strong> {app.full_name or '—'}</div>
                <div style="margin-bottom:8px;"><strong>Email:</strong> {app.email or '—'}</div>
                <div style="margin-bottom:8px;"><strong>Mobile:</strong> {app.mobile or '—'}</div>
                <div style="margin-bottom:8px;"><strong>Status:</strong> {app.status or '—'}</div>
            </div>
            """
            
            buffer = BytesIO()
            pisa_status = pisa.CreatePDF(html, dest=buffer)

            if pisa_status.err:
               return Response({'error': 'PDF generation failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            pdf_bytes = buffer.getvalue()
            buffer.close()
            
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            safe_name = app.full_name.replace(' ', '_') if app.full_name else 'Unknown'
            response['Content-Disposition'] = f'attachment; filename="Faculty_Application_{safe_name}_{app.id}.pdf"'
            return response
            
        except Exception as e:
            import traceback
            err_trace = traceback.format_exc()
            print(f"Faculty PDF Gen Error: {err_trace}")
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    @action(detail=True, methods=['post'])
    def resubmit(self, request, pk=None):
        profile = self.get_object()
        correction_data = request.data.get('correction_data', {})
        
        if not correction_data:
            return Response({'error': 'No corrections provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        pending_corrections = CorrectionRequest.objects.filter(
            faculty_profile=profile,
            is_resolved=False
        )
        
        updated_count = 0
        logged_fields = set()

        for correction in pending_corrections:
            field_name = correction.field_name
            
            if field_name in correction_data:
                new_value = correction_data[field_name]
                old_value = _get_field_value_for_audit(profile, field_name)

                # 1. Handle List/Nested Fields
                if '_' in field_name and any(k in field_name for k in ['academics', 'employment', 'publications', 'research', 'referees']):
                    parts = field_name.split('_')
                    root_key = parts[0]
                    try:
                        index = int(parts[1])
                        sub_key = "_".join(parts[2:])
                        current_list = getattr(profile, root_key) or []
                        while len(current_list) <= index:
                            current_list.append({})
                        current_list[index][sub_key] = new_value
                        setattr(profile, root_key, current_list)
                    except (IndexError, ValueError):
                        profile.form_data[field_name] = new_value
                
                # 2. Direct model field
                elif hasattr(profile, field_name) and field_name not in ['form_data', 'verification_status', 'admin_note', 'applicant_remark', 'status', 'is_submitted']:
                    setattr(profile, field_name, new_value)
                
                # 3. form_data
                else:
                    if not profile.form_data:
                        profile.form_data = {}
                    profile.form_data[field_name] = new_value
                
                # Mark as resolved
                correction.is_resolved = True
                correction.resolved_at = timezone.now()
                correction.save()

                # Audit log
                if field_name not in logged_fields:
                    CorrectionAuditLog.objects.create(
                        faculty_profile=profile,
                        action_type='field_corrected',
                        section_name=correction.section_name,
                        field_name=field_name,
                        old_value=old_value,
                        new_value=str(new_value),
                        performed_by=request.user,
                        remarks='Field corrected by faculty'
                    )
                    logged_fields.add(field_name)
                    updated_count += 1

        # Update status
        profile.status = 'resubmitted' # Update so that it explicitly shows as RESUBMITTED
        profile.is_submitted = True
        profile.save()

        # Notify Admin
        Notification.objects.create(
            title="Faculty Application Resubmitted",
            message=f"Faculty {profile.full_name} has resubmitted their application after corrections.",
            type="success"
        )

        return Response({'success': True, 'updated_fields': updated_count})

    @action(detail=False, methods=['get', 'put', 'patch'], url_path='my_profile')
    def my_profile(self, request):
        """GET or PUT the current faculty user's own profile."""
        profile, created = FacultyProfile.objects.get_or_create(
            user=request.user,
            defaults={
                'full_name': request.user.get_full_name() or request.user.username.split('@')[0],
                'email': request.user.email or request.user.username,
                'mobile': '',
            }
        )

        if request.method == 'GET':
            serializer = self.get_serializer(profile)
            return Response(serializer.data)

        # PUT / PATCH
        serializer = self.get_serializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            instance = serializer.save()
            if instance.is_submitted:
                Notification.objects.create(
                    title="New Faculty Application",
                    message=f"Faculty {instance.full_name} ({request.user.email}) has submitted their application.",
                    type="info"
                )
            return Response(self.get_serializer(instance).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], url_path='upload-doc')
    def upload_doc(self, request):
        """
        Upload a document (image/pdf) and store it in PostgreSQL as binary.
        Returns a URL that can be used to retrieve the file later.
        Request body: multipart form with 'document' file field.
        """
        if 'document' not in request.FILES:
            return Response({'error': 'No document provided. Use field name "document".'}, status=status.HTTP_400_BAD_REQUEST)

        file = request.FILES['document']

        # Validate size (10 MB max)
        if file.size > 10 * 1024 * 1024:
            return Response({'error': 'File too large. Maximum size is 10 MB.'}, status=status.HTTP_400_BAD_REQUEST)

        # Store in PostgreSQL binary field
        stored_file = StoredFile.objects.create(
            name=file.name,
            mime_type=file.content_type or 'application/octet-stream',
            data=file.read(),
            size=file.size,
        )

        # Build URL
        # Detect host dynamically so it works on any machine
        host = request.build_absolute_uri('/').rstrip('/')
        file_url = f"{host}/api/files/{stored_file.id}/"

        return Response({'location': file_url, 'url': file_url, 'id': str(stored_file.id)}, status=status.HTTP_200_OK)

    def perform_create(self, serializer):
        instance = serializer.save(user=self.request.user)
        if instance.is_submitted:
            Notification.objects.create(
                title="New Faculty Application",
                message=f"Faculty {instance.full_name} ({instance.user.email}) has submitted their application.",
                type="info"
            )

    def perform_update(self, serializer):
        instance = serializer.save()
        if self.request.user.is_staff:
            # Notify faculty member
            Notification.objects.create(
                user=instance.user,
                title="Faculty Application Status Updated",
                message=f"Your faculty application status has been updated to: {instance.status}",
                type="info"
            )

class FileUploadView(APIView):
    permission_classes = [permissions.AllowAny] 

    def post(self, request, format=None):
        if 'file' not in request.FILES:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        file = request.FILES['file']
        
        # Save file to PostgreSQL StoredFile model
        stored_file = StoredFile.objects.create(
            name=file.name,
            mime_type=file.content_type,
            data=file.read(),
            size=file.size
        )
        
        # Construct dynamic URL based on hostname
        file_url = f"{request.scheme}://{request.get_host()}/api/files/{stored_file.id}/"
        
        return Response({'url': file_url, 'id': str(stored_file.id)}, status=status.HTTP_201_CREATED)

class FileServeView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, file_id):
        try:
            stored_file = StoredFile.objects.get(id=file_id)
            response = HttpResponse(stored_file.data, content_type=stored_file.mime_type)
            # Optional: Add Content-Disposition if we want to force download or set filename
            # response['Content-Disposition'] = f'inline; filename="{stored_file.name}"'
            return response
        except StoredFile.DoesNotExist:
            raise Http404("File not found")

class SendInvitationView(APIView):
    """API endpoint to create student account and send credentials"""
    permission_classes = [permissions.IsAdminUser]
    
    def post(self, request):
        email = request.data.get('email')
        student_name = request.data.get('name', '').strip()
        
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user already exists
        if User.objects.filter(email=email).exists():
            return Response({'error': 'A user with this email already exists'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Create User
        try:
            role = request.data.get('role', 'student').lower()
            if role not in ['student', 'faculty']:
                 role = 'student'

            first_name = student_name.split(' ')[0] if student_name else role.capitalize()
            base_name = first_name.capitalize()
            base_name = ''.join(e for e in base_name if e.isalnum())
            
            if not base_name:
                base_name = role.capitalize()

            random_digits = str(random.randint(1000, 9999))
            password = f"{base_name}{random_digits}@"
            
            # Create User
            user = User.objects.create_user(
                username=email, 
                email=email, 
                password=password,
                first_name=student_name
            )
            
            # Create Profile based on role
            if role == 'faculty':
                FacultyProfile.objects.create(
                    user=user,
                    email=email,
                    full_name=student_name,
                    status='draft'
                )
            else:
                StudentProfile.objects.create(
                    user=user,
                    email=email,
                    full_name=student_name,
                    status='draft'
                )
            
            # Send Email with Credentials
            subject = f"Your {role.capitalize()} Portal Login Credentials"
            
            # Use provided frontend_url or fallback to settings/default
            frontend_url = request.data.get('frontend_url', 'http://localhost:5173')
            # Remove trailing slash if present
            if frontend_url.endswith('/'):
                frontend_url = frontend_url[:-1]
                
            login_url = f"{frontend_url}/login"
            
            message = f"""Hi {student_name or 'Student'},

Your account for the {role.capitalize()} Portal has been created.

Here are your login details:
--------------------------------------------------
Login URL: {login_url}
Email: {email}
Password: {password}
Role: {role.capitalize()}
--------------------------------------------------

Please log in and update your profile. You can change your password after logging in if you wish (feature coming soon).

Best regards,
University Admin Team
"""
            
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [email],
                fail_silently=False,
            )
            
            # Log the invitation/creation (Optional, reusing Invitation model for tracking if desired, 
            # but since User exists now, Invitation model is less critical for auth)
            # We can skip Invitation model or create a record for "history".
            # Let's create it for tracking who invited whom
            Invitation.objects.create(
                email=email,
                student_name=student_name,
                role=role,
                created_by=request.user,
                used=True, # Generated account is effectively "used"
                used_at=timezone.now(),
                used_by=user
            )

            return Response({
                'message': 'Account created and credentials sent!',
                'email': email,
                # 'password': password # Don't return password in response for specific security reasons unless requested debugging
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            # If email fails, we might want to rollback user creation?
            # For now, let's just return error. Admin can try again (will fail on "User exists")
            # Ideally transaction.atomic()
            return Response({
                'error': 'Failed to process invitation',
                'details': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class BulkInviteView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        if 'file' not in request.FILES:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)
        
        file = request.FILES['file']
        
        if not file.name.endswith('.csv'):
            return Response({'error': 'File must be a CSV'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Read CSV file
            file_data = file.read()
            
            # Try decoding with utf-8-sig to handle potential BOM from Excel
            try:
                decoded_file = file_data.decode('utf-8-sig').splitlines()
            except UnicodeDecodeError:
                # Fallback to latin-1 if utf-8 fails
                decoded_file = file_data.decode('latin-1').splitlines()

            import csv
            reader = csv.DictReader(decoded_file)
            
            # Normalize headers (strip BOM if still present, lowercase, strip spaces)
            reader.fieldnames = [name.strip().lower().replace('\ufeff', '') for name in reader.fieldnames]

            # Validate headers
            if 'email' not in reader.fieldnames:
                 return Response({'error': 'CSV must contain "email" column'}, status=status.HTTP_400_BAD_REQUEST)
            
            results = {
                'success': 0,
                'failed': 0,
                'errors': []
            }

            for row in reader:
                # Normalize row keys
                row = {k.strip().lower().replace('\ufeff', ''): v for k, v in row.items() if k}
                
                email = row.get('email', '').strip()
                name = row.get('name', '').strip()
                
                if not email:
                    continue

                # Check if user exists
                if User.objects.filter(email=email).exists():
                    results['failed'] += 1
                    results['errors'].append(f"{email}: User already exists")
                    continue
                
                try:
                    role = row.get('role', 'student').lower().strip()
                    if role not in ['student', 'faculty']:
                         role = 'student'

                    # Generate Password
                    first_name = name.split(' ')[0] if name else role.capitalize()
                    base_name = first_name.capitalize()
                    base_name = ''.join(e for e in base_name if e.isalnum())
                    if not base_name: base_name = role.capitalize()
                    random_digits = str(random.randint(1000, 9999))
                    password = f"{base_name}{random_digits}@"
                    
                    # Create User
                    user = User.objects.create_user(
                        username=email, 
                        email=email, 
                        password=password,
                        first_name=name
                    )
                    
                    # Create Profile based on role
                    if role == 'faculty':
                        FacultyProfile.objects.create(
                            user=user,
                            email=email,
                            full_name=name,
                            status='draft'
                        )
                    else:
                        StudentProfile.objects.create(
                            user=user,
                            email=email,
                            full_name=name,
                            status='draft'
                        )
                    
                    # Send Email (Mock/Console for now, or real if configured)
                    # We reuse logic from SendInvitationView theoretically, but keep it inline for bulk speed/simplicity
                    # In production, use Celery for bulk emails
                    
                    subject = f"Your {role.capitalize()} Portal Login Credentials"
                    
                    # Use provided frontend_url or fallback to settings/default
                    # Note: request.data in APIView with FileUpload might be in request.POST if using MultiPartParser
                    frontend_url = request.POST.get('frontend_url', request.data.get('frontend_url', 'http://localhost:5173'))
                    if frontend_url.endswith('/'):
                        frontend_url = frontend_url[:-1]

                    login_url = f"{frontend_url}/login" 
                    message = f"""Hi {name or role.capitalize()},

Your account for the {role.capitalize()} Portal has been created via bulk import.

Here are your login details:
--------------------------------------------------
Login URL: {login_url}
Email: {email}
Password: {password}
Role: {role.capitalize()}
--------------------------------------------------

Please log in and update your profile.

Best regards,
University Admin Team
"""
                    send_mail(
                        subject,
                        message,
                        settings.DEFAULT_FROM_EMAIL,
                        [email],
                        fail_silently=True, # Fail silently for bulk to avoid crashing entire batch
                    )
                    
                    results['success'] += 1
                    
                except Exception as e:
                    results['failed'] += 1
                    results['errors'].append(f"{email}: {str(e)}")

            return Response(results, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({'error': f"Failed to process CSV: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

from django.template.loader import get_template
from xhtml2pdf import pisa
from django.http import HttpResponse

from io import BytesIO

class DownloadApplicationPDF(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            # Fetch application
            if request.user.is_staff:
                app = StudentProfile.objects.get(pk=pk)
            else:
                app = StudentProfile.objects.get(pk=pk, user=request.user)

            # Serialize data
            serializer = StudentProfileSerializer(app)
            data = serializer.data
            
            # Helper to handle status with verification
            if data.get('status') == 'pending':
                verification = data.get('verification_status', {})
                # Check recursively for any rejected fields
                has_rejections = False
                for section in verification.values():
                    for field in section.values():
                        if field.get('status') == 'rejected':
                            has_rejections = True
                            break
                    if has_rejections: break
                
                if has_rejections:
                    data['status'] = 'action_required'

            # Add extra context for the PDF if needed
            # For example, ensure dates are formatted if serializer returns ISO string
            # The template filter |date:"d-m-Y" might work if it's a date object, 
            # but serializer returns strings. 
            # Let's rely on the template for now, or just pass the raw data.
            # We can add a "generated_date" here if we want to freeze it.
            
            # Render template
            template_path = 'application_pdf.html'
            template = get_template(template_path)
            # Pass the model instance directly so template can access fields like app.full_name
            html = template.render({'app': app})

            # Create PDF in memory buffer
            buffer = BytesIO()
            pisa_status = pisa.CreatePDF(html, dest=buffer)

            if pisa_status.err:
               return Response({'error': 'PDF generation failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            # Return response
            pdf = buffer.getvalue()
            buffer.close()
            
            response = HttpResponse(pdf, content_type='application/pdf')
            # Changed filename format to be cleaner
            response['Content-Disposition'] = f'attachment; filename="Application_{app.full_name.replace(" ", "_")}_{app.id}.pdf"'
            return response
            
        except StudentProfile.DoesNotExist:
            return Response({'error': 'Application not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import traceback
            err_trace = traceback.format_exc()
class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        from django.utils import timezone as tz
        import datetime

        today = tz.now().date()
        
        # Status counts (exclude drafts from main totals)
        total_applications = StudentProfile.objects.exclude(status='draft').count()
        submitted = StudentProfile.objects.filter(status='submitted').count()
        under_review = StudentProfile.objects.filter(status='under_review').count()
        approved = StudentProfile.objects.filter(status='approved').count()
        rejected = StudentProfile.objects.filter(status='rejected').count()
        correction_submitted = StudentProfile.objects.filter(status='correction_submitted').count()
        declined = StudentProfile.objects.filter(status='declined').count()
        drafts = StudentProfile.objects.filter(status='draft').count()

        # Pending = needs admin attention (submitted + under_review + correction_submitted)
        effective_pending = submitted + under_review + correction_submitted

        # New applications today
        new_today = StudentProfile.objects.filter(
            created_at__date=today
        ).exclude(status='draft').count()
        faculty_new_today = FacultyProfile.objects.filter(
            created_at__date=today
        ).exclude(status='draft').count()

        # Recent Student activity (last 5, excluding drafts, ordered by update time)
        recent_students = StudentProfile.objects.exclude(status='draft').order_by('-updated_at')[:5]
        recent_students_data = []
        for app in recent_students:
            recent_students_data.append({
                'id': app.id,
                'full_name': app.full_name,
                'course': app.course,
                'branch': app.branch,
                'status': app.status,
                'created_at': app.created_at.isoformat(),
                'updated_at': app.updated_at.isoformat(),
            })

        # Recent Faculty activity (last 5, excluding drafts, ordered by update time)
        recent_faculty = FacultyProfile.objects.exclude(status='draft').order_by('-updated_at')[:5]
        recent_faculty_data = []
        for fac in recent_faculty:
            recent_faculty_data.append({
                'id': fac.id,
                'application_no': fac.application_no,
                'full_name': fac.full_name,
                'email': fac.email,
                'mobile': fac.mobile,
                'status': fac.status,
                'created_at': fac.created_at.isoformat(),
                'updated_at': fac.updated_at.isoformat(),
            })

        # Course-wise breakdown (top 5 courses)
        from django.db.models import Count
        course_breakdown = (
            StudentProfile.objects
            .exclude(status='draft')
            .values('course')
            .annotate(count=Count('id'))
            .order_by('-count')[:6]
        )

        # Faculty counts
        total_faculty = FacultyProfile.objects.exclude(status='draft').count()
        faculty_pending = FacultyProfile.objects.filter(status__in=['submitted', 'under_review', 'need_correction', 'resubmitted']).count()
        faculty_approved = FacultyProfile.objects.filter(status='approved').count()
        faculty_submitted = FacultyProfile.objects.filter(status='submitted').count()
        faculty_under_review = FacultyProfile.objects.filter(status='under_review').count()
        faculty_rejected = FacultyProfile.objects.filter(status='need_correction').count()
        faculty_resubmitted = FacultyProfile.objects.filter(status='resubmitted').count()

        return Response({
            'total_applications': total_applications,
            'pending': effective_pending,
            'submitted': submitted,
            'under_review': under_review,
            'approved': approved,
            'rejected': rejected,
            'correction_submitted': correction_submitted,
            'declined': declined,
            'drafts': drafts,
            'new_today': new_today,
            'course_breakdown': list(course_breakdown),
            'recent_students': recent_students_data,
            'recent_faculty': recent_faculty_data,
            'student_count': total_applications,
            'student_pending': effective_pending,
            # Active counts (Approved)
            'active_students': StudentProfile.objects.filter(status='approved').count(),
            'active_faculty': FacultyProfile.objects.filter(status='approved').count(),
            # Faculty stats
            'faculty': {
                'total': total_faculty,
                'pending': faculty_pending,
                'approved': faculty_approved,
                'submitted': faculty_submitted,
                'under_review': faculty_under_review,
                'rejected': faculty_rejected,
                'resubmitted': faculty_resubmitted,
                'new_today': faculty_new_today,
            },
            'faculty_count': total_faculty,
            'faculty_pending': faculty_pending,
        })

from .serializers import NotificationSerializer
from .models import Notification

class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            # Admins see global notifications (user=None) and maybe their own?
            # For now, let's show them global ones. 
            # Or if we want them to see "Student Updated" which are global, we query user__isnull=True
            return Notification.objects.filter(user__isnull=True).order_by('-created_at')[:50]
        else:
            # Students see only their own notifications
            return Notification.objects.filter(user=user).order_by('-created_at')[:50]

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        user = request.user
        if user.is_staff:
            # Mark global notifications as read? This is tricky with shared notifications.
            # For now, we will just return success to clear the badge locally in UI
            pass
        else:
             # Mark student's notifications as read
             Notification.objects.filter(user=user, is_read=False).update(is_read=True)
        
        return Response({'status': 'marked read'})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # For security, don't reveal if user exists or not, but for debugging/usability we might want to for now.
            # Production best practice: return success even if email not found to prevent enumeration.
            # But specific user request implies "it shows email enter option then create new password in mail".
            return Response({'message': 'If an account exists with this email, a reset link has been sent.'})
            
        # Generate token and uid
        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        
        # Use frontend_url sent by client, or detect from request headers, fallback to default
        frontend_url = request.data.get('frontend_url') or request.headers.get('Origin') or 'http://localhost:5173'
        reset_link = f"{frontend_url}/reset-password?uid={uid}&token={token}"
        
        try:
            send_mail(
                'Password Reset Request',
                f'Click the link below to reset your password:\n\n{reset_link}\n\nIf you did not request this, please ignore this email.',
                settings.EMAIL_HOST_USER,
                [email],
                fail_silently=False,
            )
            return Response({'message': 'If an account exists with this email, a reset link has been sent.'})
        except Exception as e:
            return Response({'error': 'Failed to send email'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        uidb64 = request.data.get('uid')
        token = request.data.get('token')
        password = request.data.get('password')
        
        if not uidb64 or not token or not password:
            return Response({'error': 'Missing requirements'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            uid = urlsafe_base64_decode(uidb64).decode()
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response({'error': 'Invalid link'}, status=status.HTTP_400_BAD_REQUEST)
            
        if default_token_generator.check_token(user, token):
            user.set_password(password)
            user.save()
            return Response({'message': 'Password reset successfully'})
        else:
            return Response({'error': 'Invalid or expired token'}, status=status.HTTP_400_BAD_REQUEST)
