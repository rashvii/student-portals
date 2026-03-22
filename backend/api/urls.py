from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StudentProfileViewSet, FacultyProfileViewSet, UserViewSet, CustomAuthToken, FileUploadView, FileServeView, RequestOTPView, VerifyOTPView, RequestSignupOTPView, VerifySignupView, RequestPhoneSignupOTPView, VerifyPhoneSignupView, SendInvitationView, BulkInviteView, DownloadApplicationPDF, DashboardStatsView, NotificationViewSet, PasswordResetRequestView, PasswordResetConfirmView
router = DefaultRouter()
router.register(r'applications', StudentProfileViewSet, basename='studentprofile')
router.register(r'faculty-profiles', FacultyProfileViewSet, basename='facultyprofile')
router.register(r'users', UserViewSet, basename='user')
router.register(r'notifications', NotificationViewSet, basename='notification')

urlpatterns = [
    path('', include(router.urls)),
    path('login/', CustomAuthToken.as_view()),
    path('login/otp-request/', RequestOTPView.as_view()),
    path('login/otp-verify/', VerifyOTPView.as_view()),
    path('signup/otp-request/', RequestSignupOTPView.as_view()),
    path('signup/verify/', VerifySignupView.as_view()),
    path('signup/phone-otp-request/', RequestPhoneSignupOTPView.as_view()),
    path('signup/phone-verify/', VerifyPhoneSignupView.as_view()),
    path('upload/', FileUploadView.as_view()),
    path('files/<uuid:file_id>/', FileServeView.as_view(), name='file-serve'),
    path('invitations/send/', SendInvitationView.as_view()),
    path('invitations/bulk/', BulkInviteView.as_view()),
    path('dashboard-stats/', DashboardStatsView.as_view()),
    path('applications/<int:pk>/pdf/', DownloadApplicationPDF.as_view(), name='application-pdf'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='password-reset'),
    path('password-reset-confirm/', PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
]
