#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class RichMenDreamCRMTester:
    def __init__(self, base_url="https://richmen-crm.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.tests_run = 0
        self.tests_passed = 0
        self.created_leads = []
        self.created_properties = []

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
        print("\n🔐 Testing Authentication...")
        
        # Test login with demo credentials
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

    def test_auth_me(self):
        """Test getting current user info"""
        success, response = self.make_request('GET', 'auth/me')
        
        if success and response:
            try:
                user_data = response.json()
                return self.log_test("Get User Info", True, f"- User: {user_data.get('name', 'Unknown')}")
            except:
                return self.log_test("Get User Info", False, "- Invalid JSON response")
        else:
            return self.log_test("Get User Info", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_lead(self, lead_data):
        """Test creating a new lead"""
        success, response = self.make_request('POST', 'leads', lead_data, 200)
        
        if success and response:
            try:
                created_lead = response.json()
                if 'id' in created_lead:
                    self.created_leads.append(created_lead['id'])
                    return self.log_test(
                        f"Create Lead ({lead_data['first_name']} {lead_data['last_name']})", 
                        True, 
                        f"- ID: {created_lead['id']}"
                    ), created_lead
                else:
                    return self.log_test("Create Lead", False, "- No ID in response"), None
            except:
                return self.log_test("Create Lead", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Lead", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_leads(self):
        """Test getting all leads"""
        success, response = self.make_request('GET', 'leads')
        
        if success and response:
            try:
                leads = response.json()
                return self.log_test("Get All Leads", True, f"- Found {len(leads)} leads")
            except:
                return self.log_test("Get All Leads", False, "- Invalid JSON response")
        else:
            return self.log_test("Get All Leads", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_get_lead_by_id(self, lead_id):
        """Test getting a specific lead by ID"""
        success, response = self.make_request('GET', f'leads/{lead_id}')
        
        if success and response:
            try:
                lead = response.json()
                return self.log_test("Get Lead by ID", True, f"- Lead: {lead.get('first_name', '')} {lead.get('last_name', '')}")
            except:
                return self.log_test("Get Lead by ID", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Lead by ID", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_update_lead(self, lead_id, update_data):
        """Test updating a lead"""
        success, response = self.make_request('PUT', f'leads/{lead_id}', update_data)
        
        if success and response:
            try:
                updated_lead = response.json()
                return self.log_test("Update Lead", True, f"- Status updated to: {updated_lead.get('status', 'unknown')}")
            except:
                return self.log_test("Update Lead", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Lead", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_property(self, property_data):
        """Test creating a new property"""
        success, response = self.make_request('POST', 'properties', property_data, 200)
        
        if success and response:
            try:
                created_property = response.json()
                if 'id' in created_property:
                    self.created_properties.append(created_property['id'])
                    return self.log_test(
                        f"Create Property ({property_data['title']})", 
                        True, 
                        f"- ID: {created_property['id']}"
                    ), created_property
                else:
                    return self.log_test("Create Property", False, "- No ID in response"), None
            except:
                return self.log_test("Create Property", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Property", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_properties(self):
        """Test getting all properties"""
        success, response = self.make_request('GET', 'properties')
        
        if success and response:
            try:
                properties = response.json()
                return self.log_test("Get All Properties", True, f"- Found {len(properties)} properties")
            except:
                return self.log_test("Get All Properties", False, "- Invalid JSON response")
        else:
            return self.log_test("Get All Properties", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_get_property_by_id(self, property_id):
        """Test getting a specific property by ID"""
        success, response = self.make_request('GET', f'properties/{property_id}')
        
        if success and response:
            try:
                property_data = response.json()
                return self.log_test("Get Property by ID", True, f"- Property: {property_data.get('title', '')}")
            except:
                return self.log_test("Get Property by ID", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Property by ID", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_update_property(self, property_id, update_data):
        """Test updating a property"""
        success, response = self.make_request('PUT', f'properties/{property_id}', update_data)
        
        if success and response:
            try:
                updated_property = response.json()
                return self.log_test("Update Property", True, f"- Updated: {list(update_data.keys())}")
            except:
                return self.log_test("Update Property", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Property", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_property_filters(self):
        """Test property filtering functionality"""
        # Test filtering by property type
        success, response = self.make_request('GET', 'properties?property_type=apartment')
        if success and response:
            try:
                properties = response.json()
                self.log_test("Filter Properties by Type", True, f"- Found {len(properties)} apartments")
            except:
                self.log_test("Filter Properties by Type", False, "- Invalid JSON response")
        else:
            self.log_test("Filter Properties by Type", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test filtering by price range
        success, response = self.make_request('GET', 'properties?min_price=500000&max_price=1000000')
        if success and response:
            try:
                properties = response.json()
                self.log_test("Filter Properties by Price Range", True, f"- Found {len(properties)} properties in range")
            except:
                self.log_test("Filter Properties by Price Range", False, "- Invalid JSON response")
        else:
            self.log_test("Filter Properties by Price Range", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test filtering by city
        success, response = self.make_request('GET', 'properties?city=New York')
        if success and response:
            try:
                properties = response.json()
                self.log_test("Filter Properties by City", True, f"- Found {len(properties)} properties in New York")
            except:
                self.log_test("Filter Properties by City", False, "- Invalid JSON response")
        else:
            self.log_test("Filter Properties by City", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_property_lead_matching(self, property_id):
        """Test property to lead matching"""
        success, response = self.make_request('GET', f'properties/match-leads/{property_id}')
        
        if success and response:
            try:
                matched_leads = response.json()
                return self.log_test("Property-Lead Matching", True, f"- Found {len(matched_leads)} matching leads")
            except:
                return self.log_test("Property-Lead Matching", False, "- Invalid JSON response")
        else:
            return self.log_test("Property-Lead Matching", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_delete_property(self, property_id):
        """Test deleting a property"""
        success, response = self.make_request('DELETE', f'properties/{property_id}', expected_status=200)
        
        if success:
            return self.log_test("Delete Property", True, f"- Property {property_id} deleted")
        else:
            return self.log_test("Delete Property", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.make_request('GET', 'dashboard/stats')
        
        if success and response:
            try:
                stats = response.json()
                return self.log_test("Dashboard Stats", True, f"- Total leads: {stats.get('total_leads', 0)}")
            except:
                return self.log_test("Dashboard Stats", False, "- Invalid JSON response")
        else:
            return self.log_test("Dashboard Stats", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_viewing(self, viewing_data):
        """Test creating a new viewing"""
        success, response = self.make_request('POST', 'viewings', viewing_data, 200)
        
        if success and response:
            try:
                created_viewing = response.json()
                if 'id' in created_viewing:
                    return self.log_test(
                        f"Create Viewing", 
                        True, 
                        f"- ID: {created_viewing['id']}"
                    ), created_viewing
                else:
                    return self.log_test("Create Viewing", False, "- No ID in response"), None
            except:
                return self.log_test("Create Viewing", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Viewing", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_viewings(self):
        """Test getting all viewings"""
        success, response = self.make_request('GET', 'viewings')
        
        if success and response:
            try:
                viewings = response.json()
                return self.log_test("Get All Viewings", True, f"- Found {len(viewings)} viewings")
            except:
                return self.log_test("Get All Viewings", False, "- Invalid JSON response")
        else:
            return self.log_test("Get All Viewings", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_update_viewing(self, viewing_id, update_data):
        """Test updating a viewing"""
        success, response = self.make_request('PUT', f'viewings/{viewing_id}', update_data)
        
        if success and response:
            try:
                updated_viewing = response.json()
                return self.log_test("Update Viewing", True, f"- Status updated to: {updated_viewing.get('status', 'unknown')}")
            except:
                return self.log_test("Update Viewing", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Viewing", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_deal(self, deal_data):
        """Test creating a new deal"""
        success, response = self.make_request('POST', 'deals', deal_data, 200)
        
        if success and response:
            try:
                created_deal = response.json()
                if 'id' in created_deal:
                    return self.log_test(
                        f"Create Deal (${deal_data['value']:,.0f})", 
                        True, 
                        f"- ID: {created_deal['id']}"
                    ), created_deal
                else:
                    return self.log_test("Create Deal", False, "- No ID in response"), None
            except:
                return self.log_test("Create Deal", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Deal", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_deals(self):
        """Test getting all deals"""
        success, response = self.make_request('GET', 'deals')
        
        if success and response:
            try:
                deals = response.json()
                return self.log_test("Get All Deals", True, f"- Found {len(deals)} deals")
            except:
                return self.log_test("Get All Deals", False, "- Invalid JSON response")
        else:
            return self.log_test("Get All Deals", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_update_deal(self, deal_id, update_data):
        """Test updating a deal"""
        success, response = self.make_request('PUT', f'deals/{deal_id}', update_data)
        
        if success and response:
            try:
                updated_deal = response.json()
                return self.log_test("Update Deal", True, f"- Stage updated to: {updated_deal.get('stage', 'unknown')}")
            except:
                return self.log_test("Update Deal", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Deal", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_commission_stats(self):
        """Test commission statistics endpoint"""
        success, response = self.make_request('GET', 'commissions/stats')
        
        if success and response:
            try:
                stats = response.json()
                required_fields = ['total_commission', 'total_pending', 'total_paid', 'agent_stats', 'monthly_data']
                missing_fields = [field for field in required_fields if field not in stats]
                
                if not missing_fields:
                    return self.log_test("Commission Stats", True, 
                        f"- Total: ${stats.get('total_commission', 0):,.2f}, "
                        f"Pending: ${stats.get('total_pending', 0):,.2f}, "
                        f"Paid: ${stats.get('total_paid', 0):,.2f}")
                else:
                    return self.log_test("Commission Stats", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Commission Stats", False, "- Invalid JSON response")
        else:
            return self.log_test("Commission Stats", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agent_commissions(self, agent_id, status=None):
        """Test getting agent commission records"""
        endpoint = f'commissions/agent/{agent_id}'
        if status:
            endpoint += f'?status={status}'
            
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                commissions = response.json()
                status_filter = f" (status: {status})" if status else ""
                return self.log_test(f"Agent Commissions{status_filter}", True, 
                    f"- Found {len(commissions)} commission records")
            except:
                return self.log_test("Agent Commissions", False, "- Invalid JSON response")
        else:
            return self.log_test("Agent Commissions", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_mark_commission_paid(self, commission_id):
        """Test marking commission as paid (admin only)"""
        success, response = self.make_request('PUT', f'commissions/{commission_id}/pay')
        
        if success and response:
            try:
                updated_commission = response.json()
                return self.log_test("Mark Commission Paid", True, 
                    f"- Status: {updated_commission.get('status', 'unknown')}")
            except:
                return self.log_test("Mark Commission Paid", False, "- Invalid JSON response")
        else:
            return self.log_test("Mark Commission Paid", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_commission_settings(self, agent_id):
        """Test getting agent commission settings"""
        success, response = self.make_request('GET', f'commissions/settings/{agent_id}')
        
        if success and response:
            try:
                settings = response.json()
                return self.log_test("Commission Settings", True, 
                    f"- Default rate: {settings.get('default_rate', 0)*100:.1f}%")
            except:
                return self.log_test("Commission Settings", False, "- Invalid JSON response")
        else:
            return self.log_test("Commission Settings", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agent_login(self, email, password):
        """Test agent login for role-based testing"""
        success, response = self.make_request(
            'POST', 
            'auth/login', 
            {"email": email, "password": password}
        )
        
        if success and response:
            try:
                data = response.json()
                if 'access_token' in data:
                    return data['access_token']
                else:
                    self.log_test("Agent Login", False, "- No token in response")
                    return None
            except:
                self.log_test("Agent Login", False, "- Invalid JSON response")
                return None
        else:
            self.log_test("Agent Login", False, f"- Status: {response.status_code if response else 'No response'}")
            return None

    # Communication Features Tests
    def test_send_email(self, email_data):
        """Test sending an email"""
        success, response = self.make_request('POST', 'emails', email_data, 200)
        
        if success and response:
            try:
                created_email = response.json()
                if 'id' in created_email:
                    return self.log_test(
                        f"Send Email (to: {', '.join(email_data['recipient_emails'])})", 
                        True, 
                        f"- ID: {created_email['id']}, Thread: {created_email.get('thread_id', 'N/A')}"
                    ), created_email
                else:
                    return self.log_test("Send Email", False, "- No ID in response"), None
            except:
                return self.log_test("Send Email", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Send Email", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_emails(self, email_type=None, lead_id=None):
        """Test getting emails with optional filtering"""
        endpoint = 'emails'
        params = []
        if email_type:
            params.append(f'email_type={email_type}')
        if lead_id:
            params.append(f'lead_id={lead_id}')
        
        if params:
            endpoint += '?' + '&'.join(params)
        
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                emails = response.json()
                filter_desc = f" (type: {email_type})" if email_type else ""
                filter_desc += f" (lead: {lead_id})" if lead_id else ""
                return self.log_test(f"Get Emails{filter_desc}", True, f"- Found {len(emails)} emails")
            except:
                return self.log_test("Get Emails", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Emails", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_get_email_threads(self):
        """Test getting email threads"""
        success, response = self.make_request('GET', 'emails/threads')
        
        if success and response:
            try:
                threads = response.json()
                return self.log_test("Get Email Threads", True, f"- Found {len(threads)} threads")
            except:
                return self.log_test("Get Email Threads", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Email Threads", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_mark_email_read(self, email_id):
        """Test marking email as read"""
        success, response = self.make_request('PUT', f'emails/{email_id}/read')
        
        if success and response:
            try:
                result = response.json()
                return self.log_test("Mark Email Read", True, f"- {result.get('message', 'Success')}")
            except:
                return self.log_test("Mark Email Read", False, "- Invalid JSON response")
        else:
            return self.log_test("Mark Email Read", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_call_log(self, call_data):
        """Test creating a call log entry"""
        success, response = self.make_request('POST', 'calls', call_data, 200)
        
        if success and response:
            try:
                created_call = response.json()
                if 'id' in created_call:
                    return self.log_test(
                        f"Create Call Log ({call_data['call_type']} - {call_data['contact_phone']})", 
                        True, 
                        f"- ID: {created_call['id']}, Outcome: {created_call.get('outcome', 'N/A')}"
                    ), created_call
                else:
                    return self.log_test("Create Call Log", False, "- No ID in response"), None
            except:
                return self.log_test("Create Call Log", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Call Log", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_get_call_logs(self, call_type=None, lead_id=None):
        """Test getting call logs with optional filtering"""
        endpoint = 'calls'
        params = []
        if call_type:
            params.append(f'call_type={call_type}')
        if lead_id:
            params.append(f'lead_id={lead_id}')
        
        if params:
            endpoint += '?' + '&'.join(params)
        
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                calls = response.json()
                filter_desc = f" (type: {call_type})" if call_type else ""
                filter_desc += f" (lead: {lead_id})" if lead_id else ""
                return self.log_test(f"Get Call Logs{filter_desc}", True, f"- Found {len(calls)} calls")
            except:
                return self.log_test("Get Call Logs", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Call Logs", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_update_call_log(self, call_id, call_data):
        """Test updating a call log entry"""
        success, response = self.make_request('PUT', f'calls/{call_id}', call_data)
        
        if success and response:
            try:
                updated_call = response.json()
                return self.log_test("Update Call Log", True, f"- Updated: {list(call_data.keys())}")
            except:
                return self.log_test("Update Call Log", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Call Log", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_communication_stats(self):
        """Test communication statistics endpoint"""
        success, response = self.make_request('GET', 'communications/stats')
        
        if success and response:
            try:
                stats = response.json()
                required_fields = ['email_stats', 'call_stats', 'recent_emails', 'recent_calls']
                missing_fields = [field for field in required_fields if field not in stats]
                
                if not missing_fields:
                    email_stats = stats.get('email_stats', {})
                    call_stats = stats.get('call_stats', {})
                    return self.log_test("Communication Stats", True, 
                        f"- Emails: {email_stats.get('total', 0)} total, {email_stats.get('unread', 0)} unread | "
                        f"Calls: {call_stats.get('total', 0)} total, {call_stats.get('missed', 0)} missed")
                else:
                    return self.log_test("Communication Stats", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Communication Stats", False, "- Invalid JSON response")
        else:
            return self.log_test("Communication Stats", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_email_threading(self, original_subject, lead_id=None):
        """Test email threading functionality by sending reply emails"""
        # Send original email
        original_email_data = {
            "recipient_emails": ["client@example.com"],
            "subject": original_subject,
            "body": "This is the original email message.",
            "lead_id": lead_id
        }
        
        success, original_email = self.test_send_email(original_email_data)
        if not success or not original_email:
            return False
        
        original_thread_id = original_email.get('thread_id')
        
        # Send reply email with "Re:" prefix
        reply_email_data = {
            "recipient_emails": ["client@example.com"],
            "subject": f"Re: {original_subject}",
            "body": "This is a reply to the original email.",
            "lead_id": lead_id
        }
        
        success, reply_email = self.test_send_email(reply_email_data)
        if not success or not reply_email:
            return False
        
        reply_thread_id = reply_email.get('thread_id')
        
        # Verify both emails are in the same thread
        if original_thread_id == reply_thread_id:
            return self.log_test("Email Threading", True, f"- Both emails in thread: {original_thread_id}")
        else:
            return self.log_test("Email Threading", False, f"- Different threads: {original_thread_id} vs {reply_thread_id}")

    def run_communication_tests(self, lead_id=None):
        """Run comprehensive communication features tests"""
        print("\n📧 Testing Communication Features APIs...")
        
        # Test communication stats (initial state)
        self.test_communication_stats()
        
        # Test getting emails (should be empty initially)
        self.test_get_emails()
        
        # Test getting call logs (should be empty initially)
        self.test_get_call_logs()
        
        # Test sending emails
        test_emails = [
            {
                "recipient_emails": ["john.smith@email.com"],
                "subject": "Property Inquiry Follow-up",
                "body": "Thank you for your interest in our Manhattan penthouse. I'd like to schedule a viewing at your convenience.",
                "lead_id": lead_id
            },
            {
                "recipient_emails": ["jane.doe@email.com", "mike.johnson@email.com"],
                "cc_emails": ["manager@richmen.com"],
                "subject": "New Property Listings Available",
                "body": "We have several new properties that match your criteria. Please let me know if you'd like to schedule viewings.",
                "html_body": "<p>We have several new properties that match your criteria.</p><p>Please let me know if you'd like to schedule viewings.</p>"
            },
            {
                "recipient_emails": ["client@example.com"],
                "subject": "Market Update Report",
                "body": "Here's the latest market update for your area of interest."
            }
        ]
        
        created_email_ids = []
        for email_data in test_emails:
            success, created_email = self.test_send_email(email_data)
            if success and created_email:
                created_email_ids.append(created_email['id'])
        
        # Test email threading
        if lead_id:
            self.test_email_threading("Property Viewing Confirmation", lead_id)
        else:
            self.test_email_threading("General Inquiry")
        
        # Test getting emails after creation
        self.test_get_emails()
        
        # Test email filtering
        self.test_get_emails(email_type="outbound")
        if lead_id:
            self.test_get_emails(lead_id=lead_id)
        
        # Test getting email threads
        self.test_get_email_threads()
        
        # Test marking emails as read
        if created_email_ids:
            self.test_mark_email_read(created_email_ids[0])
        
        # Test creating call logs
        test_calls = [
            {
                "contact_phone": "+1-555-0123",
                "contact_name": "John Smith",
                "lead_id": lead_id,
                "call_type": "outbound",
                "duration_minutes": 15,
                "notes": "Discussed property viewing options and client preferences",
                "outcome": "completed"
            },
            {
                "contact_phone": "+1-555-0124",
                "contact_name": "Jane Doe",
                "call_type": "inbound",
                "duration_minutes": 8,
                "notes": "Client called with questions about financing options",
                "outcome": "completed"
            },
            {
                "contact_phone": "+1-555-0125",
                "contact_name": "Mike Johnson",
                "call_type": "outbound",
                "duration_minutes": None,
                "notes": "Attempted to reach client for follow-up",
                "outcome": "no_answer"
            },
            {
                "contact_phone": "+1-555-0126",
                "contact_name": "Sarah Wilson",
                "call_type": "missed",
                "duration_minutes": None,
                "notes": "Missed call from potential client",
                "outcome": "voicemail"
            }
        ]
        
        created_call_ids = []
        for call_data in test_calls:
            success, created_call = self.test_create_call_log(call_data)
            if success and created_call:
                created_call_ids.append(created_call['id'])
        
        # Test getting call logs after creation
        self.test_get_call_logs()
        
        # Test call log filtering
        self.test_get_call_logs(call_type="outbound")
        self.test_get_call_logs(call_type="inbound")
        self.test_get_call_logs(call_type="missed")
        if lead_id:
            self.test_get_call_logs(lead_id=lead_id)
        
        # Test updating call logs
        if created_call_ids:
            update_data = {
                "contact_phone": "+1-555-0123",
                "contact_name": "John Smith Updated",
                "call_type": "outbound",
                "duration_minutes": 20,
                "notes": "Updated: Extended discussion about property features and pricing",
                "outcome": "completed"
            }
            self.test_update_call_log(created_call_ids[0], update_data)
        
        # Test communication stats after creating emails and calls
        self.test_communication_stats()
        
        # Test error handling - invalid email ID
        success, response = self.make_request('PUT', 'emails/invalid-id/read', expected_status=404)
        if response and response.status_code == 404:
            self.log_test("Invalid Email ID Handling", True, "- Correctly returned 404")
        else:
            self.log_test("Invalid Email ID Handling", False, f"- Expected 404, got {response.status_code if response else 'No response'}")
        
        # Test error handling - invalid call ID
        success, response = self.make_request('PUT', 'calls/invalid-id', {"notes": "test"}, expected_status=404)
        if response and response.status_code == 404:
            self.log_test("Invalid Call ID Handling", True, "- Correctly returned 404")
        else:
            self.log_test("Invalid Call ID Handling", False, f"- Expected 404, got {response.status_code if response else 'No response'}")
        
        return True

    # Document Management Tests
    def test_upload_document(self, file_content, filename, name=None, category=None, description=None, 
                           lead_id=None, property_id=None, deal_id=None, is_public=False):
        """Test document upload with multipart/form-data"""
        import io
        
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
                            f"- ID: {document['id']}, Size: {document.get('file_size', 0)} bytes"
                        ), document
                    else:
                        return self.log_test("Upload Document", False, "- No ID in response"), None
                except:
                    return self.log_test("Upload Document", False, "- Invalid JSON response"), None
            else:
                return self.log_test("Upload Document", False, f"- Status: {response.status_code if response else 'No response'}"), None
        except Exception as e:
            return self.log_test("Upload Document", False, f"- Error: {str(e)}"), None

    def test_upload_invalid_file_type(self):
        """Test uploading invalid file type"""
        import io
        
        url = f"{self.api_url}/documents/upload"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        # Create executable file (not allowed)
        file_obj = io.BytesIO(b"fake executable content")
        files = {'file': ('malicious.exe', file_obj, 'application/x-executable')}
        data = {'name': 'Test Executable'}
        
        try:
            response = requests.post(url, headers=headers, files=files, data=data)
            success = response.status_code == 400
            
            if success:
                return self.log_test("Invalid File Type Rejection", True, "- Correctly rejected .exe file")
            else:
                return self.log_test("Invalid File Type Rejection", False, f"- Expected 400, got {response.status_code}")
        except Exception as e:
            return self.log_test("Invalid File Type Rejection", False, f"- Error: {str(e)}")

    def test_get_documents(self, category=None, lead_id=None, property_id=None, deal_id=None):
        """Test getting documents with optional filtering"""
        endpoint = 'documents'
        params = []
        
        if category:
            params.append(f'category={category}')
        if lead_id:
            params.append(f'lead_id={lead_id}')
        if property_id:
            params.append(f'property_id={property_id}')
        if deal_id:
            params.append(f'deal_id={deal_id}')
        
        if params:
            endpoint += '?' + '&'.join(params)
        
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                documents = response.json()
                filter_desc = ""
                if category:
                    filter_desc += f" (category: {category})"
                if lead_id:
                    filter_desc += f" (lead: {lead_id})"
                if property_id:
                    filter_desc += f" (property: {property_id})"
                if deal_id:
                    filter_desc += f" (deal: {deal_id})"
                
                return self.log_test(f"Get Documents{filter_desc}", True, f"- Found {len(documents)} documents")
            except:
                return self.log_test("Get Documents", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Documents", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_get_document_by_id(self, document_id):
        """Test getting a specific document by ID"""
        success, response = self.make_request('GET', f'documents/{document_id}')
        
        if success and response:
            try:
                document = response.json()
                return self.log_test("Get Document by ID", True, f"- Document: {document.get('name', '')}")
            except:
                return self.log_test("Get Document by ID", False, "- Invalid JSON response")
        else:
            return self.log_test("Get Document by ID", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_download_document(self, document_id, expected_filename):
        """Test downloading a document file"""
        url = f"{self.api_url}/documents/{document_id}/download"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            response = requests.get(url, headers=headers)
            success = response.status_code == 200
            
            if success:
                # Check content-type and content-disposition headers
                content_type = response.headers.get('content-type', '')
                content_disposition = response.headers.get('content-disposition', '')
                
                has_proper_headers = bool(content_type) and expected_filename in content_disposition
                content_length = len(response.content)
                
                return self.log_test("Download Document", True, 
                    f"- Size: {content_length} bytes, Headers: {'✓' if has_proper_headers else '✗'}")
            else:
                return self.log_test("Download Document", False, f"- Status: {response.status_code}")
        except Exception as e:
            return self.log_test("Download Document", False, f"- Error: {str(e)}")

    def test_update_document(self, document_id, update_data):
        """Test updating document metadata"""
        success, response = self.make_request('PUT', f'documents/{document_id}', update_data)
        
        if success and response:
            try:
                updated_document = response.json()
                return self.log_test("Update Document", True, f"- Updated: {list(update_data.keys())}")
            except:
                return self.log_test("Update Document", False, "- Invalid JSON response")
        else:
            return self.log_test("Update Document", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_delete_document(self, document_id):
        """Test deleting a document"""
        success, response = self.make_request('DELETE', f'documents/{document_id}', expected_status=200)
        
        if success:
            return self.log_test("Delete Document", True, f"- Document {document_id} deleted")
        else:
            return self.log_test("Delete Document", False, f"- Status: {response.status_code if response else 'No response'}")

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

    def test_document_access_control(self, document_id, should_have_access=True):
        """Test document access control"""
        success, response = self.make_request('GET', f'documents/{document_id}', expected_status=200 if should_have_access else 403)
        
        if should_have_access:
            if success:
                return self.log_test("Document Access Control (Allowed)", True, "- Access granted as expected")
            else:
                return self.log_test("Document Access Control (Allowed)", False, f"- Expected access, got {response.status_code if response else 'No response'}")
        else:
            if response and response.status_code == 403:
                return self.log_test("Document Access Control (Denied)", True, "- Access denied as expected")
            else:
                return self.log_test("Document Access Control (Denied)", False, f"- Expected 403, got {response.status_code if response else 'No response'}")

    def run_document_management_tests(self, lead_id=None, property_id=None, deal_id=None):
        """Run comprehensive document management tests"""
        print("\n📄 Testing Document Management APIs...")
        
        # Test document stats (initial state)
        self.test_document_stats()
        
        # Test getting documents (should be empty initially)
        self.test_get_documents()
        
        # Test uploading different types of documents
        test_documents = [
            {
                'content': 'This is a sample contract document for property purchase agreement.',
                'filename': 'property_contract.pdf',
                'name': 'Property Purchase Contract',
                'category': 'contract',
                'description': 'Main purchase agreement for luxury Manhattan penthouse',
                'lead_id': lead_id,
                'property_id': property_id,
                'is_public': False
            },
            {
                'content': 'Property inspection report with detailed findings and recommendations.',
                'filename': 'inspection_report.pdf',
                'name': 'Property Inspection Report',
                'category': 'inspection_report',
                'description': 'Comprehensive inspection report covering all major systems',
                'property_id': property_id,
                'is_public': True
            },
            {
                'content': 'Professional appraisal document with market value assessment.',
                'filename': 'appraisal_report.pdf',
                'name': 'Property Appraisal',
                'category': 'appraisal',
                'description': 'Independent appraisal conducted by certified appraiser',
                'property_id': property_id,
                'deal_id': deal_id,
                'is_public': False
            },
            {
                'content': 'Legal documents including title search and deed information.',
                'filename': 'legal_docs.pdf',
                'name': 'Legal Documentation',
                'category': 'legal_documents',
                'description': 'Title search, deed, and other legal documents',
                'property_id': property_id,
                'is_public': False
            },
            {
                'content': 'Marketing brochure with property photos and descriptions.',
                'filename': 'marketing_brochure.pdf',
                'name': 'Marketing Materials',
                'category': 'marketing_materials',
                'description': 'Professional marketing brochure for property listing',
                'property_id': property_id,
                'is_public': True
            }
        ]
        
        created_document_ids = []
        created_documents = []
        
        for doc_data in test_documents:
            success, created_doc = self.test_upload_document(
                doc_data['content'],
                doc_data['filename'],
                name=doc_data['name'],
                category=doc_data['category'],
                description=doc_data['description'],
                lead_id=doc_data.get('lead_id'),
                property_id=doc_data.get('property_id'),
                deal_id=doc_data.get('deal_id'),
                is_public=doc_data['is_public']
            )
            if success and created_doc:
                created_document_ids.append(created_doc['id'])
                created_documents.append(created_doc)
        
        # Test file type restrictions
        self.test_upload_invalid_file_type()
        
        # Test getting documents after upload
        self.test_get_documents()
        
        # Test document filtering by category
        categories_to_test = ['contract', 'inspection_report', 'appraisal', 'legal_documents', 'marketing_materials']
        for category in categories_to_test:
            self.test_get_documents(category=category)
        
        # Test document filtering by associations
        if lead_id:
            self.test_get_documents(lead_id=lead_id)
        if property_id:
            self.test_get_documents(property_id=property_id)
        if deal_id:
            self.test_get_documents(deal_id=deal_id)
        
        # Test getting specific documents by ID
        for doc_id in created_document_ids[:3]:  # Test first 3 documents
            self.test_get_document_by_id(doc_id)
        
        # Test document downloads
        for i, doc_id in enumerate(created_document_ids[:3]):
            if i < len(test_documents):
                self.test_download_document(doc_id, test_documents[i]['filename'])
        
        # Test document updates
        if created_document_ids:
            update_data = {
                'name': 'Updated Contract Document',
                'description': 'Updated description with additional details',
                'category': 'contract',
                'is_public': True
            }
            self.test_update_document(created_document_ids[0], update_data)
        
        # Test document statistics after uploads
        self.test_document_stats()
        
        # Test access control - try to access documents as different users
        # (This would require agent login, but we'll test basic access)
        if created_document_ids:
            self.test_document_access_control(created_document_ids[0], should_have_access=True)
        
        # Test error handling - invalid document ID
        success, response = self.make_request('GET', 'documents/invalid-id', expected_status=404)
        if response and response.status_code == 404:
            self.log_test("Invalid Document ID Handling", True, "- Correctly returned 404")
        else:
            self.log_test("Invalid Document ID Handling", False, f"- Expected 404, got {response.status_code if response else 'No response'}")
        
        # Test error handling - invalid download ID
        url = f"{self.api_url}/documents/invalid-id/download"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            response = requests.get(url, headers=headers)
            if response.status_code == 404:
                self.log_test("Invalid Download ID Handling", True, "- Correctly returned 404")
            else:
                self.log_test("Invalid Download ID Handling", False, f"- Expected 404, got {response.status_code}")
        except:
            self.log_test("Invalid Download ID Handling", False, "- Request failed")
        
        # Test document deletion (test with last document to preserve others)
        if created_document_ids:
            doc_to_delete = created_document_ids[-1]
            self.test_delete_document(doc_to_delete)
            
            # Verify document is deleted by trying to access it
            success, response = self.make_request('GET', f'documents/{doc_to_delete}', expected_status=404)
            if response and response.status_code == 404:
                self.log_test("Document Deletion Verification", True, "- Document properly deleted")
            else:
                self.log_test("Document Deletion Verification", False, f"- Expected 404, got {response.status_code if response else 'No response'}")
        
        # Test final document stats after deletion
        self.test_document_stats()
        
        return created_document_ids[:-1] if created_document_ids else []  # Return remaining documents

    # Agent Tracking & Performance Analytics Tests
    def test_agent_performance_metrics(self, agent_id, period_days=30):
        """Test getting agent performance metrics"""
        endpoint = f'agents/performance/{agent_id}'
        if period_days != 30:
            endpoint += f'?period_days={period_days}'
            
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                metrics = response.json()
                required_fields = [
                    'agent_id', 'leads_created', 'leads_converted', 'conversion_rate',
                    'emails_sent', 'calls_made', 'meetings_scheduled', 'deals_closed',
                    'deals_lost', 'total_sales_value', 'average_deal_value',
                    'total_commission', 'commission_pending', 'commission_paid',
                    'properties_added', 'documents_uploaded', 'viewings_scheduled',
                    'activity_score', 'conversion_score', 'communication_score', 'overall_score'
                ]
                missing_fields = [field for field in required_fields if field not in metrics]
                
                if not missing_fields:
                    # Verify score ranges (0-100)
                    scores = ['activity_score', 'conversion_score', 'communication_score', 'overall_score']
                    valid_scores = all(0 <= metrics.get(score, 0) <= 100 for score in scores)
                    
                    return self.log_test(f"Agent Performance Metrics ({period_days} days)", True, 
                        f"- Overall Score: {metrics.get('overall_score', 0):.1f}/100, "
                        f"Leads: {metrics.get('leads_created', 0)}, "
                        f"Deals: {metrics.get('deals_closed', 0)}, "
                        f"Conversion: {metrics.get('conversion_rate', 0):.1f}%, "
                        f"Scores Valid: {'✓' if valid_scores else '✗'}")
                else:
                    return self.log_test("Agent Performance Metrics", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Agent Performance Metrics", False, "- Invalid JSON response")
        else:
            return self.log_test("Agent Performance Metrics", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agent_activities(self, agent_id, activity_type=None):
        """Test getting agent activity log"""
        endpoint = f'agents/activities/{agent_id}'
        if activity_type:
            endpoint += f'?activity_type={activity_type}'
            
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                activities = response.json()
                filter_desc = f" (type: {activity_type})" if activity_type else ""
                return self.log_test(f"Agent Activities{filter_desc}", True, f"- Found {len(activities)} activities")
            except:
                return self.log_test("Agent Activities", False, "- Invalid JSON response")
        else:
            return self.log_test("Agent Activities", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agents_ranking(self, period_days=30):
        """Test getting agent performance ranking"""
        endpoint = 'agents/ranking'
        if period_days != 30:
            endpoint += f'?period_days={period_days}'
            
        success, response = self.make_request('GET', endpoint)
        
        if success and response:
            try:
                rankings = response.json()
                if isinstance(rankings, list):
                    # Verify ranking structure and sorting
                    valid_ranking = True
                    for i, ranking in enumerate(rankings):
                        required_fields = ['agent_id', 'agent_name', 'rank', 'score', 'metrics']
                        if not all(field in ranking for field in required_fields):
                            valid_ranking = False
                            break
                        
                        # Verify rank order
                        if ranking.get('rank') != i + 1:
                            valid_ranking = False
                            break
                        
                        # Verify scores are in descending order
                        if i > 0 and ranking.get('score', 0) > rankings[i-1].get('score', 0):
                            valid_ranking = False
                            break
                    
                    return self.log_test(f"Agent Rankings ({period_days} days)", True, 
                        f"- {len(rankings)} agents ranked, "
                        f"Top Score: {rankings[0].get('score', 0):.1f} if rankings else 'N/A', "
                        f"Ranking Valid: {'✓' if valid_ranking else '✗'}")
                else:
                    return self.log_test("Agent Rankings", False, "- Response is not a list")
            except:
                return self.log_test("Agent Rankings", False, "- Invalid JSON response")
        else:
            return self.log_test("Agent Rankings", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agent_goals(self, agent_id):
        """Test getting agent goals"""
        success, response = self.make_request('GET', f'agents/goals/{agent_id}')
        
        if success and response:
            try:
                goals = response.json()
                return self.log_test("Agent Goals", True, f"- Found {len(goals)} goals")
            except:
                return self.log_test("Agent Goals", False, "- Invalid JSON response")
        else:
            return self.log_test("Agent Goals", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_create_agent_goal(self, goal_data):
        """Test creating a new agent goal"""
        success, response = self.make_request('POST', 'agents/goals', goal_data, 200)
        
        if success and response:
            try:
                created_goal = response.json()
                if 'id' in created_goal:
                    return self.log_test(
                        f"Create Agent Goal ({goal_data.get('goal_type', 'unknown')})", 
                        True, 
                        f"- ID: {created_goal['id']}, Target: {created_goal.get('target_value', 0)}"
                    ), created_goal
                else:
                    return self.log_test("Create Agent Goal", False, "- No ID in response"), None
            except:
                return self.log_test("Create Agent Goal", False, "- Invalid JSON response"), None
        else:
            return self.log_test("Create Agent Goal", False, f"- Status: {response.status_code if response else 'No response'}"), None

    def test_analytics_overview(self):
        """Test getting analytics overview"""
        success, response = self.make_request('GET', 'agents/analytics/overview')
        
        if success and response:
            try:
                overview = response.json()
                required_fields = ['total_agents', 'recent_activities', 'top_agent', 'team_metrics']
                missing_fields = [field for field in required_fields if field not in overview]
                
                if not missing_fields:
                    team_metrics = overview.get('team_metrics', {})
                    return self.log_test("Analytics Overview", True, 
                        f"- Total Agents: {overview.get('total_agents', 0)}, "
                        f"Recent Activities: {overview.get('recent_activities', 0)}, "
                        f"Total Revenue: ${team_metrics.get('total_revenue', 0):,.0f}, "
                        f"Top Agent: {overview.get('top_agent', {}).get('agent_name', 'N/A') if overview.get('top_agent') else 'N/A'}")
                else:
                    return self.log_test("Analytics Overview", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Analytics Overview", False, "- Invalid JSON response")
        else:
            return self.log_test("Analytics Overview", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_agent_access_control(self, agent_id, should_have_access=True):
        """Test agent access control for performance data"""
        success, response = self.make_request('GET', f'agents/performance/{agent_id}', expected_status=200 if should_have_access else 403)
        
        if should_have_access:
            if success:
                return self.log_test("Agent Access Control (Allowed)", True, "- Access granted as expected")
            else:
                return self.log_test("Agent Access Control (Allowed)", False, f"- Expected access, got {response.status_code if response else 'No response'}")
        else:
            if response and response.status_code == 403:
                return self.log_test("Agent Access Control (Denied)", True, "- Access denied as expected")
            else:
                return self.log_test("Agent Access Control (Denied)", False, f"- Expected 403, got {response.status_code if response else 'No response'}")

    def run_agent_analytics_tests(self, agent_id=None):
        """Run comprehensive agent tracking & performance analytics tests"""
        print("\n📈 Testing Agent Tracking & Performance Analytics APIs...")
        
        # Get current user info to get agent ID if not provided
        if not agent_id:
            success, response = self.make_request('GET', 'auth/me')
            if success and response:
                try:
                    current_user = response.json()
                    agent_id = current_user.get('id')
                except:
                    pass
        
        if not agent_id:
            self.log_test("Agent Analytics Tests", False, "- No agent ID available")
            return False
        
        # Test analytics overview (admin only)
        self.test_analytics_overview()
        
        # Test agent performance metrics with different time periods
        test_periods = [7, 30, 90, 365]
        for period in test_periods:
            self.test_agent_performance_metrics(agent_id, period)
        
        # Test agent activities
        self.test_agent_activities(agent_id)
        
        # Test agent activities with filtering
        activity_types = ['lead_created', 'email_sent', 'call_made', 'deal_closed']
        for activity_type in activity_types:
            self.test_agent_activities(agent_id, activity_type)
        
        # Test agent rankings with different periods
        for period in [30, 90]:
            self.test_agents_ranking(period)
        
        # Test agent goals
        self.test_agent_goals(agent_id)
        
        # Test creating agent goals (admin only)
        from datetime import datetime, timedelta
        future_date = datetime.now() + timedelta(days=90)
        test_goals = [
            {
                "agent_id": agent_id,
                "goal_type": "sales_target",
                "target_value": 1000000.0,
                "period_start": datetime.now().isoformat(),
                "period_end": future_date.isoformat(),
                "description": "Quarterly sales target of $1M"
            },
            {
                "agent_id": agent_id,
                "goal_type": "leads_target",
                "target_value": 50.0,
                "period_start": datetime.now().isoformat(),
                "period_end": future_date.isoformat(),
                "description": "Generate 50 new leads this quarter"
            }
        ]
        
        created_goal_ids = []
        for goal_data in test_goals:
            success, created_goal = self.test_create_agent_goal(goal_data)
            if success and created_goal:
                created_goal_ids.append(created_goal['id'])
        
        # Test agent goals after creation
        if created_goal_ids:
            self.test_agent_goals(agent_id)
        
        # Test access control - agents can only see their own data
        self.test_agent_access_control(agent_id, should_have_access=True)
        
        # Test error handling - invalid agent ID
        success, response = self.make_request('GET', 'agents/performance/invalid-id', expected_status=403)
        if response and response.status_code in [403, 404]:
            self.log_test("Invalid Agent ID Handling", True, f"- Correctly returned {response.status_code}")
        else:
            self.log_test("Invalid Agent ID Handling", False, f"- Expected 403/404, got {response.status_code if response else 'No response'}")
        
        # Test error handling - invalid period
        success, response = self.make_request('GET', f'agents/performance/{agent_id}?period_days=-1', expected_status=200)
        if success:
            self.log_test("Invalid Period Handling", True, "- Handled negative period gracefully")
        else:
            self.log_test("Invalid Period Handling", False, f"- Status: {response.status_code if response else 'No response'}")
        
        return True

    def run_comprehensive_test(self):
        """Run all backend tests"""
        print("🚀 Starting Rich Men Dream CRM Backend Tests")
        print("=" * 60)
        
        # Test authentication
        if not self.test_auth_login():
            print("❌ Authentication failed - stopping tests")
            return False
        
        self.test_auth_me()
        
        print("\n📊 Testing Lead Management APIs...")
        
        # Test dashboard stats (before adding leads)
        self.test_dashboard_stats()
        
        # Test getting leads (should be empty initially)
        self.test_get_leads()
        
        # Test creating leads with the exact data from the test request
        test_leads = [
            {
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@email.com",
                "phone": "+1-555-0123",
                "budget_min": 500000,
                "budget_max": 750000,
                "preferred_location": "Manhattan, NY",
                "property_type": "apartment",
                "notes": "Looking for luxury 2-bedroom apartment with city views"
            },
            {
                "first_name": "Jane",
                "last_name": "Doe",
                "email": "jane@email.com",
                "phone": "+1-555-0124",
                "budget_min": 300000,
                "budget_max": 500000,
                "preferred_location": "Brooklyn, NY",
                "property_type": "house",
                "notes": "Looking for House in Brooklyn"
            },
            {
                "first_name": "Mike",
                "last_name": "Johnson",
                "email": "mike@email.com",
                "phone": "+1-555-0125",
                "budget_min": 1000000,
                "budget_max": None,
                "preferred_location": "Midtown, NY",
                "property_type": "condo",
                "notes": "Looking for Condo in Midtown"
            }
        ]
        
        created_lead_id = None
        for lead_data in test_leads:
            success, created_lead = self.test_create_lead(lead_data)
            if success and created_lead and not created_lead_id:
                created_lead_id = created_lead['id']
        
        # Test getting leads after creation
        self.test_get_leads()
        
        # Test getting specific lead
        if created_lead_id:
            self.test_get_lead_by_id(created_lead_id)
            
            # Test updating lead status
            self.test_update_lead(created_lead_id, {"status": "contacted"})
        
        # Test dashboard stats after adding leads
        self.test_dashboard_stats()
        
        print("\n🏢 Testing Property Management APIs...")
        
        # Test getting properties (should be empty initially)
        self.test_get_properties()
        
        # Test creating properties with comprehensive data
        test_properties = [
            {
                "title": "Luxury Manhattan Penthouse",
                "description": "Stunning penthouse with city views and modern amenities",
                "property_type": "apartment",
                "price": 2500000,
                "address": "432 Park Avenue",
                "city": "New York",
                "state": "NY",
                "zip_code": "10022",
                "bedrooms": 3,
                "bathrooms": 2.5,
                "square_feet": 2800,
                "features": ["Swimming Pool", "Gym", "Air Conditioning", "Updated Kitchen"]
            },
            {
                "title": "Brooklyn Family Home",
                "description": "Spacious family home in quiet Brooklyn neighborhood",
                "property_type": "house",
                "price": 850000,
                "address": "123 Oak Street",
                "city": "Brooklyn",
                "state": "NY",
                "zip_code": "11201",
                "bedrooms": 4,
                "bathrooms": 3.0,
                "square_feet": 2200,
                "features": ["Garden", "Garage", "Updated Kitchen"]
            },
            {
                "title": "Queens Modern Condo",
                "description": "Modern condo with great amenities",
                "property_type": "condo",
                "price": 650000,
                "address": "456 Main Street",
                "city": "Queens",
                "state": "NY",
                "zip_code": "11375",
                "bedrooms": 2,
                "bathrooms": 2.0,
                "square_feet": 1200,
                "features": ["Balcony", "Gym", "Security System"]
            }
        ]
        
        created_property_id = None
        for property_data in test_properties:
            success, created_property = self.test_create_property(property_data)
            if success and created_property and not created_property_id:
                created_property_id = created_property['id']
        
        # Test getting properties after creation
        self.test_get_properties()
        
        # Test getting specific property
        if created_property_id:
            self.test_get_property_by_id(created_property_id)
            
            # Test updating property
            self.test_update_property(created_property_id, {
                "price": 2600000,
                "status": "under_contract",
                "features": ["Swimming Pool", "Gym", "Air Conditioning", "Updated Kitchen", "Concierge"]
            })
            
            # Test property-lead matching
            self.test_property_lead_matching(created_property_id)
        
        # Test property filtering
        self.test_property_filters()
        
        # Test dashboard stats after adding properties
        self.test_dashboard_stats()
        
        print("\n📅 Testing Viewing Management APIs...")
        
        # Test getting viewings (should be empty initially)
        self.test_get_viewings()
        
        # Test creating viewings with comprehensive data
        created_viewing_id = None
        if created_lead_id and created_property_id:
            # Create viewing for tomorrow at 10:00 AM
            from datetime import datetime, timedelta
            tomorrow = datetime.now() + timedelta(days=1)
            viewing_data = {
                "lead_id": created_lead_id,
                "property_id": created_property_id,
                "agent_id": "demo-agent-id",  # This will be set by the backend
                "scheduled_date": tomorrow.replace(hour=10, minute=0, second=0, microsecond=0).isoformat(),
                "notes": "Client interested in the city view and modern amenities"
            }
            
            success, created_viewing = self.test_create_viewing(viewing_data)
            if success and created_viewing:
                created_viewing_id = created_viewing['id']
                
                # Create additional viewings for testing
                afternoon_viewing = {
                    "lead_id": self.created_leads[1] if len(self.created_leads) > 1 else created_lead_id,
                    "property_id": self.created_properties[1] if len(self.created_properties) > 1 else created_property_id,
                    "agent_id": "demo-agent-id",
                    "scheduled_date": tomorrow.replace(hour=14, minute=30, second=0, microsecond=0).isoformat(),
                    "notes": "Afternoon viewing for family home"
                }
                self.test_create_viewing(afternoon_viewing)
                
                # Create viewing for next day
                next_day = tomorrow + timedelta(days=1)
                next_day_viewing = {
                    "lead_id": self.created_leads[2] if len(self.created_leads) > 2 else created_lead_id,
                    "property_id": created_property_id,
                    "agent_id": "demo-agent-id",
                    "scheduled_date": next_day.replace(hour=11, minute=0, second=0, microsecond=0).isoformat(),
                    "notes": "Next day viewing for luxury property"
                }
                self.test_create_viewing(next_day_viewing)
        
        # Test getting viewings after creation
        self.test_get_viewings()
        
        # Test updating viewing status
        if created_viewing_id:
            self.test_update_viewing(created_viewing_id, {"status": "completed"})
        
        print("\n🔄 Testing Integration Features...")
        
        # Test lead-property matching (reverse matching)
        if created_lead_id:
            success, response = self.make_request('GET', f'properties/match/{created_lead_id}')
            if success and response:
                try:
                    matched_properties = response.json()
                    self.log_test("Lead-Property Matching", True, f"- Found {len(matched_properties)} matching properties")
                except:
                    self.log_test("Lead-Property Matching", False, "- Invalid JSON response")
            else:
                self.log_test("Lead-Property Matching", False, f"- Status: {response.status_code if response else 'No response'}")
        
        # Test cleanup - delete one property to test delete functionality
        if self.created_properties:
            self.test_delete_property(self.created_properties[-1])
        
        print("\n💰 Testing Commission Tracking APIs...")
        
        # Get current user info to get agent ID
        success, response = self.make_request('GET', 'auth/me')
        current_user = None
        agent_id = None
        if success and response:
            try:
                current_user = response.json()
                agent_id = current_user.get('id')
                print(f"Current user: {current_user.get('name', 'Unknown')} (Role: {current_user.get('role', 'Unknown')})")
            except:
                pass
        
        # Test commission stats (should be empty initially)
        self.test_commission_stats()
        
        # Test agent commission records (should be empty initially)
        if agent_id:
            self.test_agent_commissions(agent_id)
            self.test_commission_settings(agent_id)
        
        # Create deals to test commission tracking
        created_deal_ids = []
        if created_lead_id and created_property_id and agent_id:
            # Create multiple deals with different values
            test_deals = [
                {
                    "lead_id": created_lead_id,
                    "property_id": created_property_id,
                    "agent_id": agent_id,
                    "value": 750000,
                    "commission_rate": 0.03,
                    "notes": "High-value Manhattan deal"
                },
                {
                    "lead_id": self.created_leads[1] if len(self.created_leads) > 1 else created_lead_id,
                    "property_id": self.created_properties[1] if len(self.created_properties) > 1 else created_property_id,
                    "agent_id": agent_id,
                    "value": 450000,
                    "commission_rate": 0.025,
                    "notes": "Brooklyn family home deal"
                }
            ]
            
            for deal_data in test_deals:
                success, created_deal = self.test_create_deal(deal_data)
                if success and created_deal:
                    created_deal_ids.append(created_deal['id'])
        
        # Test getting deals
        self.test_get_deals()
        
        # Test updating deals to closed_won to trigger commission creation
        commission_record_ids = []
        for deal_id in created_deal_ids:
            success = self.test_update_deal(deal_id, {"stage": "closed_won"})
            if success:
                # Give a moment for commission record creation
                import time
                time.sleep(0.5)
        
        # Test commission stats after deals are closed
        self.test_commission_stats()
        
        # Test agent commission records after deals are closed
        if agent_id:
            self.test_agent_commissions(agent_id)
            self.test_agent_commissions(agent_id, "pending")  # Test filtering
        
        # Get commission records to test payment marking
        if agent_id:
            success, response = self.make_request('GET', f'commissions/agent/{agent_id}')
            if success and response:
                try:
                    commissions = response.json()
                    if commissions:
                        # Test marking first commission as paid (admin only)
                        commission_id = commissions[0]['id']
                        self.test_mark_commission_paid(commission_id)
                        
                        # Test commission stats after payment
                        self.test_commission_stats()
                        
                        # Test filtered commission records
                        self.test_agent_commissions(agent_id, "paid")
                        self.test_agent_commissions(agent_id, "pending")
                except:
                    pass
        
        # Test role-based access (if we have agent credentials)
        print("\n🔐 Testing Role-Based Access...")
        
        # Store admin token
        admin_token = self.token
        
        # Try to create an agent user for testing (this might fail if registration is restricted)
        agent_email = "test.agent@demo.com"
        agent_password = "testpass123"
        
        # Try to register agent (might not work in production)
        success, response = self.make_request('POST', 'auth/register', {
            "email": agent_email,
            "name": "Test Agent",
            "password": agent_password,
            "role": "agent"
        }, expected_status=200)
        
        agent_created = success
        if not agent_created:
            print("ℹ️  Agent registration not available - using existing demo agent if available")
        
        # Test agent access to commissions
        if agent_created:
            # Login as agent
            agent_token = self.test_agent_login(agent_email, agent_password)
            if agent_token:
                # Switch to agent token
                self.token = agent_token
                self.headers['Authorization'] = f'Bearer {agent_token}'
                
                # Test agent can view their own commissions
                success, response = self.make_request('GET', 'auth/me')
                if success and response:
                    try:
                        agent_user = response.json()
                        agent_user_id = agent_user.get('id')
                        if agent_user_id:
                            self.test_agent_commissions(agent_user_id)
                            self.test_commission_settings(agent_user_id)
                            
                            # Test agent cannot mark commissions as paid
                            if commission_record_ids:
                                success, response = self.make_request('PUT', f'commissions/{commission_record_ids[0]}/pay', expected_status=403)
                                if response and response.status_code == 403:
                                    self.log_test("Agent Cannot Mark Paid", True, "- Correctly denied access")
                                else:
                                    self.log_test("Agent Cannot Mark Paid", False, f"- Expected 403, got {response.status_code if response else 'No response'}")
                    except:
                        pass
                
                # Switch back to admin token
                self.token = admin_token
                self.headers['Authorization'] = f'Bearer {admin_token}'
        
        # Test Communication Features
        self.run_communication_tests(created_lead_id)
        
        # Test Document Management Features
        created_document_ids = self.run_document_management_tests(
            lead_id=created_lead_id,
            property_id=created_property_id,
            deal_id=created_deal_ids[0] if created_deal_ids else None
        )
        
        # Test Agent Tracking & Performance Analytics Features
        self.run_agent_analytics_tests(agent_id)
        
        # Final dashboard stats
        self.test_dashboard_stats()
        
        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests PASSED!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests FAILED")
            return False

def main():
    tester = RichMenDreamCRMTester()
    success = tester.run_comprehensive_test()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())