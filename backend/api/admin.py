from django.contrib import admin
from .models import StudentProfile, Invitation

@admin.register(Invitation)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ('email', 'student_name', 'created_by', 'created_at', 'expires_at', 'used', 'used_at')
    list_filter = ('used', 'created_at', 'expires_at')
    search_fields = ('email', 'student_name', 'created_by__username')
    readonly_fields = ('code', 'created_at', 'used_at', 'used_by')
    
    def has_add_permission(self, request):
        # Invitations should be created via API, not directly in admin
        return False

@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'course', 'status', 'created_at')
    list_filter = ('status', 'course', 'branch', 'academic_year')
    search_fields = ('full_name', 'email', 'user__username', 'usn')
    readonly_fields = ('created_at', 'updated_at')
    
    actions = ['approve_profiles', 'reject_profiles']

    @admin.action(description='Approve selected profiles')
    def approve_profiles(self, request, queryset):
        queryset.update(status='approved')

    @admin.action(description='Reject selected profiles')
    def reject_profiles(self, request, queryset):
        queryset.update(status='rejected')
