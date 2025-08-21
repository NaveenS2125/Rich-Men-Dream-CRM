#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import io

class DocumentTester:
    def __init__(self, base_url="https://richmen-crm.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.tests_run = 0
        self.tests_passed = 0

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make HTTP request with error handling"""
        url = f"{self.api_url}/{endpoint}"
        headers = self.headers.copy()
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            
            success = response.status_code == expected_status
            return success, response
        except Exception as e:
            print(f"Request error: {str(e)}")
            return False, None

    def test_auth_login(self):
        """Test user authentication"""
        print("🔐 Testing Authentication...")
        
        success, response = self.make_request(
            'POST', 
            'auth/login', 
            {"email": "admin@demo.com", "password": "demo123"}
        )
        
        if success and response:
            try:
                data = response.json()
                if 'access_token' in data:
                    self.token = data['access_token']
                    self.headers['Authorization'] = f'Bearer {self.token}'
                    return self.log_test("Login", True, f"- Token received")
                else:
                    return self.log_test("Login", False, "- No token in response")
            except:
                return self.log_test("Login", False, "- Invalid JSON response")
        else:
            return self.log_test("Login", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_document_stats(self):
        """Test document statistics endpoint"""
        success, response = self.make_request('GET', 'documents/stats')
        
        if success and response:
            try:
                stats = response.json()
                required_fields = ['total_documents', 'categories', 'recent_documents', 'total_size_bytes', 'total_size_mb']
                missing_fields = [field for field in required_fields if field not in stats]
                
                if not missing_fields:
                    return self.log_test("Document Stats", True, 
                        f"- Total: {stats.get('total_documents', 0)} docs, "
                        f"Size: {stats.get('total_size_mb', 0):.2f} MB, "
                        f"Categories: {len(stats.get('categories', {}))}")
                else:
                    return self.log_test("Document Stats", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Document Stats", False, "- Invalid JSON response")
        else:
            return self.log_test("Document Stats", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_upload_document(self, file_content, filename, name=None, category=None, description=None, 
                           lead_id=None, property_id=None, deal_id=None, is_public=False):
        """Test document upload with multipart/form-data"""
        url = f"{self.api_url}/documents/upload"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        # Create file-like object
        file_obj = io.BytesIO(file_content.encode() if isinstance(file_content, str) else file_content)
        
        files = {'file': (filename, file_obj, 'application/pdf')}
        data = {}
        
        if name:
            data['name'] = name
        if category:
            data['category'] = category
        if description:
            data['description'] = description
        if lead_id:
            data['lead_id'] = lead_id
        if property_id:
            data['property_id'] = property_id
        if deal_id:
            data['deal_id'] = deal_id
        if is_public:
            data['is_public'] = str(is_public).lower()
        
        try:
            response = requests.post(url, headers=headers, files=files, data=data)
            success = response.status_code == 200
            
            if success and response:
                try:
                    document = response.json()
                    if 'id' in document:
                        return self.log_test(
                            f"Upload Document ({filename})", 
                            True, 
                            f"- ID: {document['id']}, Size: {document.get('file_size', 0)} bytes, Category: {document.get('category', 'N/A')}"
                        ), document
                    else:
                        return self.log_test("Upload Document", False, "- No ID in response"), None
                except:
                    return self.log_test("Upload Document", False, "- Invalid JSON response"), None
            else:
                return self.log_test("Upload Document", False, f"- Status: {response.status_code if response else 'No response'}"), None
        except Exception as e:
            return self.log_test("Upload Document", False, f"- Error: {str(e)}"), None

    def run_document_tests(self):
        """Run comprehensive document management tests"""
        print("📄 Testing Document Management APIs...")
        
        # Test document stats (initial state)
        self.test_document_stats()
        
        # Test uploading documents with all categories
        test_documents = [
            {
                'content': 'This is a sample contract document for property purchase agreement.',
                'filename': 'property_contract.pdf',
                'name': 'Property Purchase Contract',
                'category': 'contract',
                'description': 'Main purchase agreement for luxury Manhattan penthouse',
                'is_public': False
            },
            {
                'content': 'Property inspection report with detailed findings and recommendations.',
                'filename': 'inspection_report.pdf',
                'name': 'Property Inspection Report',
                'category': 'inspection_report',
                'description': 'Comprehensive inspection report covering all major systems',
                'is_public': True
            },
            {
                'content': 'Professional appraisal document with market value assessment.',
                'filename': 'appraisal_report.pdf',
                'name': 'Property Appraisal',
                'category': 'appraisal',
                'description': 'Independent appraisal conducted by certified appraiser',
                'is_public': False
            },
            {
                'content': 'Legal documents including title search and deed information.',
                'filename': 'legal_docs.pdf',
                'name': 'Legal Documentation',
                'category': 'legal_documents',
                'description': 'Title search, deed, and other legal documents',
                'is_public': False
            },
            {
                'content': 'Marketing brochure with property photos and descriptions.',
                'filename': 'marketing_brochure.pdf',
                'name': 'Marketing Materials',
                'category': 'marketing_materials',
                'description': 'Professional marketing brochure for property listing',
                'is_public': True
            },
            {
                'content': 'Property photos and floor plans for listing.',
                'filename': 'property_photos.pdf',
                'name': 'Property Photos',
                'category': 'property_photos',
                'description': 'High-resolution photos and floor plans',
                'is_public': True
            },
            {
                'content': 'Floor plans and architectural drawings.',
                'filename': 'floor_plans.pdf',
                'name': 'Floor Plans',
                'category': 'floor_plans',
                'description': 'Detailed floor plans and architectural drawings',
                'is_public': True
            },
            {
                'content': 'Client identification and financial documents.',
                'filename': 'client_docs.pdf',
                'name': 'Client Documents',
                'category': 'client_documents',
                'description': 'Client identification and financial verification',
                'is_public': False
            },
            {
                'content': 'Other miscellaneous documents.',
                'filename': 'misc_docs.pdf',
                'name': 'Miscellaneous Documents',
                'category': 'other',
                'description': 'Various other documents',
                'is_public': False
            }
        ]
        
        created_documents = []
        
        for doc_data in test_documents:
            success, created_doc = self.test_upload_document(
                doc_data['content'],
                doc_data['filename'],
                name=doc_data['name'],
                category=doc_data['category'],
                description=doc_data['description'],
                is_public=doc_data['is_public']
            )
            if success and created_doc:
                created_documents.append(created_doc)
        
        # Test document stats after uploads
        self.test_document_stats()
        
        print(f"\n📊 Document Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        return self.tests_passed == self.tests_run

def main():
    tester = DocumentTester()
    
    # Login first
    if not tester.test_auth_login():
        print("❌ Authentication failed - stopping tests")
        return 1
    
    # Run document tests
    success = tester.run_document_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())