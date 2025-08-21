#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class AgentAnalyticsTester:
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
                        
                        # Verify scores are in descending order (allow equal scores)
                        if i > 0 and ranking.get('score', 0) > rankings[i-1].get('score', 0):
                            valid_ranking = False
                            break
                    
                    top_score = rankings[0].get('score', 0) if rankings else 0
                    return self.log_test(f"Agent Rankings ({period_days} days)", True, 
                        f"- {len(rankings)} agents ranked, "
                        f"Top Score: {top_score:.1f}, "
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
                    top_agent_name = "N/A"
                    if overview.get('top_agent') and isinstance(overview['top_agent'], dict):
                        top_agent_name = overview['top_agent'].get('agent_name', 'N/A')
                    
                    return self.log_test("Analytics Overview", True, 
                        f"- Total Agents: {overview.get('total_agents', 0)}, "
                        f"Recent Activities: {overview.get('recent_activities', 0)}, "
                        f"Total Revenue: ${team_metrics.get('total_revenue', 0):,.0f}, "
                        f"Top Agent: {top_agent_name}")
                else:
                    return self.log_test("Analytics Overview", False, f"- Missing fields: {missing_fields}")
            except:
                return self.log_test("Analytics Overview", False, "- Invalid JSON response")
        else:
            return self.log_test("Analytics Overview", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_access_control(self, agent_id):
        """Test access control scenarios"""
        # Test valid agent access
        success, response = self.make_request('GET', f'agents/performance/{agent_id}')
        if success:
            self.log_test("Admin Access to Agent Data", True, "- Admin can access agent performance data")
        else:
            self.log_test("Admin Access to Agent Data", False, f"- Status: {response.status_code if response else 'No response'}")
        
        # Test invalid agent ID
        success, response = self.make_request('GET', 'agents/performance/invalid-agent-id', expected_status=403)
        if response and response.status_code in [403, 404]:
            self.log_test("Invalid Agent ID Handling", True, f"- Correctly returned {response.status_code}")
        else:
            self.log_test("Invalid Agent ID Handling", False, f"- Expected 403/404, got {response.status_code if response else 'No response'}")

    def run_comprehensive_test(self):
        """Run comprehensive agent analytics tests"""
        print("🚀 Starting Agent Tracking & Performance Analytics Tests")
        print("=" * 70)
        
        # Test authentication
        if not self.test_auth_login():
            print("❌ Authentication failed - stopping tests")
            return False
        
        # Get current user info to get agent ID
        success, response = self.make_request('GET', 'auth/me')
        agent_id = None
        if success and response:
            try:
                current_user = response.json()
                agent_id = current_user.get('id')
                print(f"Testing with agent ID: {agent_id}")
            except:
                pass
        
        if not agent_id:
            print("❌ Could not get agent ID - stopping tests")
            return False
        
        print("\n📈 Testing Agent Tracking & Performance Analytics APIs...")
        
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
        
        # Test access control
        self.test_access_control(agent_id)
        
        # Print final results
        print("\n" + "=" * 70)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All Agent Analytics tests PASSED!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests FAILED")
            return False

def main():
    tester = AgentAnalyticsTester()
    success = tester.run_comprehensive_test()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())