#!/usr/bin/env python
"""
Script to fix old presigned S3 URLs in the database.
Converts URLs with expiration parameters to permanent public URLs.
"""
import os
import django
import re
from urllib.parse import urlparse, urlunparse

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'student_portal.settings')
django.setup()

from api.models import StudentProfile

def convert_to_public_url(url):
    """Convert a presigned S3 URL to a public URL."""
    if not url:
        return url
    
    # Parse the URL
    parsed = urlparse(url)
    
    # Remove query parameters (which contain the signature and expiration)
    # Keep only the scheme, netloc, and path
    public_url = urlunparse((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        '',  # params
        '',  # query (remove this to eliminate expiration)
        ''   # fragment
    ))
    
    return public_url

def fix_student_urls():
    """Fix all S3 URLs in StudentProfile records."""
    profiles = StudentProfile.objects.all()
    updated_count = 0
    
    for profile in profiles:
        updated = False
        
        # Fix photo URL
        if profile.photo_url and '?' in profile.photo_url:
            old_url = profile.photo_url
            profile.photo_url = convert_to_public_url(old_url)
            print(f"Updated photo URL for {profile.full_name}")
            updated = True
        
        # Fix birth certificate URL
        if profile.birth_certificate_url and '?' in profile.birth_certificate_url:
            old_url = profile.birth_certificate_url
            profile.birth_certificate_url = convert_to_public_url(old_url)
            print(f"Updated birth certificate URL for {profile.full_name}")
            updated = True
        
        # Fix Aadhaar URL
        if profile.aadhaar_url and '?' in profile.aadhaar_url:
            old_url = profile.aadhaar_url
            profile.aadhaar_url = convert_to_public_url(old_url)
            print(f"Updated Aadhaar URL for {profile.full_name}")
            updated = True
        
        # Fix activity document URLs (if it's a list of URL strings)
        if profile.activity_document_urls:
            new_urls = []
            urls_updated = False
            for url in profile.activity_document_urls:
                if isinstance(url, str) and '?' in url:
                    new_urls.append(convert_to_public_url(url))
                    urls_updated = True
                elif isinstance(url, dict) and url.get('url') and '?' in url.get('url', ''):
                    # Handle object format {url: "...", name: "..."}
                    new_url = convert_to_public_url(url['url'])
                    new_urls.append({**url, 'url': new_url})
                    urls_updated = True
                else:
                    new_urls.append(url)
            
            if urls_updated:
                profile.activity_document_urls = new_urls
                print(f"Updated activity document URLs for {profile.full_name}")
                updated = True
        
        # Fix categorized document files
        for field_name in ['certification_files', 'workshop_files', 'internship_files', 
                          'project_files', 'sport_files']:
            field_value = getattr(profile, field_name, None)
            if field_value:
                new_files = []
                files_updated = False
                for doc in field_value:
                    if isinstance(doc, dict) and doc.get('url') and '?' in doc.get('url', ''):
                        new_url = convert_to_public_url(doc['url'])
                        new_files.append({**doc, 'url': new_url})
                        files_updated = True
                    else:
                        new_files.append(doc)
                
                if files_updated:
                    setattr(profile, field_name, new_files)
                    print(f"Updated {field_name} for {profile.full_name}")
                    updated = True
        
        if updated:
            profile.save()
            updated_count += 1
    
    return updated_count

if __name__ == '__main__':
    print("Starting S3 URL fix...")
    print("=" * 50)
    
    count = fix_student_urls()
    
    print("=" * 50)
    print(f"✅ Fixed URLs for {count} student profile(s)")
    print("All presigned URLs have been converted to permanent public URLs!")
