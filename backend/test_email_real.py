import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from django.core.mail import send_mail
from django.conf import settings

def send_test_email():
    print(f"Attempting to send email from: {settings.EMAIL_HOST_USER}")
    
    subject = 'Student Portal - Test Email'
    message = 'If you are reading this, your Student Portal email integration is working successfully! 🚀'
    from_email = settings.EMAIL_HOST_USER
    recipient_list = ['rashvi709@gmail.com'] # Send to self for testing

    try:
        send_mail(subject, message, from_email, recipient_list, fail_silently=False)
        print("✅ Email sent successfully!")
        print("Check your inbox (and spam folder) for 'Student Portal - Test Email'")
    except Exception as e:
        print(f"❌ Failed to send email: {e}")

if __name__ == '__main__':
    send_test_email()
