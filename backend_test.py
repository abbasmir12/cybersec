#!/usr/bin/env python3
"""
Cybersecurity Training Platform - Backend API Testing
====================================================
Comprehensive testing of all backend endpoints including:
- Authentication (register, login, guest access)
- Lab management (create, start, get)
- Lab interactions (send requests, submit, evaluate)
- History and stats
"""

import requests
import json
import sys
import time
from datetime import datetime

class CyberSecAPITester:
    def __init__(self, base_url="https://secagent-pro.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.lab_id = None

    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                try:
                    error_detail = response.json()
                    self.log(f"   Error details: {error_detail}", "ERROR")
                except:
                    self.log(f"   Response text: {response.text[:200]}", "ERROR")
                return False, {}

        except requests.exceptions.Timeout:
            self.log(f"❌ {name} - Request timeout", "FAIL")
            return False, {}
        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "FAIL")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_guest_access(self):
        """Test guest access creation"""
        success, response = self.run_test("Guest Access", "POST", "auth/guest", 200)
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            self.log(f"   Guest token obtained: {self.token[:20]}...", "INFO")
            return True
        return False

    def test_user_registration(self):
        """Test user registration"""
        timestamp = int(time.time())
        user_data = {
            "email": f"test_user_{timestamp}@cybersec.test",
            "password": "TestPass123!",
            "username": f"testuser_{timestamp}"
        }
        
        success, response = self.run_test("User Registration", "POST", "auth/register", 200, user_data)
        if success and 'access_token' in response:
            # Store for later login test
            self.test_user_email = user_data['email']
            self.test_user_password = user_data['password']
            self.log(f"   User registered: {user_data['email']}", "INFO")
            return True
        return False

    def test_user_login(self):
        """Test user login with registered credentials"""
        if not hasattr(self, 'test_user_email'):
            self.log("   Skipping login test - no registered user", "SKIP")
            return True
            
        login_data = {
            "email": self.test_user_email,
            "password": self.test_user_password
        }
        
        success, response = self.run_test("User Login", "POST", "auth/login", 200, login_data)
        if success and 'access_token' in response:
            # Update token to registered user
            self.token = response['access_token']
            self.user_id = response['user']['id']
            self.log(f"   Login successful for: {self.test_user_email}", "INFO")
            return True
        return False

    def test_get_user_profile(self):
        """Test getting current user profile"""
        return self.run_test("Get User Profile", "GET", "auth/me", 200)[0]

    def test_create_lab(self):
        """Test lab creation with natural language intent"""
        lab_data = {
            "intent": "I want to practice HTTP request smuggling attacks on a web application with nginx reverse proxy",
            "difficulty": "intermediate"
        }
        
        self.log("   Creating lab with Gemini AI (may take 5-10 seconds)...", "INFO")
        success, response = self.run_test("Create Lab", "POST", "labs", 200, lab_data)
        if success and 'id' in response:
            self.lab_id = response['id']
            self.log(f"   Lab created: {response.get('title', 'Unknown')} (ID: {self.lab_id})", "INFO")
            return True
        return False

    def test_get_labs(self):
        """Test getting all labs for user"""
        return self.run_test("Get All Labs", "GET", "labs", 200)[0]

    def test_get_lab_by_id(self):
        """Test getting specific lab by ID"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
        return self.run_test("Get Lab by ID", "GET", f"labs/{self.lab_id}", 200)[0]

    def test_start_lab(self):
        """Test starting a lab session"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
        return self.run_test("Start Lab", "POST", f"labs/{self.lab_id}/start", 200)[0]

    def test_send_request(self):
        """Test sending a request to simulated vulnerable app"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
            
        request_payload = {
            "method": "POST",
            "path": "/api/transfer",
            "headers": {
                "Host": "target.com",
                "Content-Type": "application/json",
                "Content-Length": "45"
            },
            "body": '{"from": "user1", "to": "user2", "amount": 100}'
        }
        
        self.log("   Sending request to simulated app (Gemini processing)...", "INFO")
        return self.run_test("Send Request", "POST", f"labs/{self.lab_id}/request", 200, request_payload)[0]

    def test_submit_solution(self):
        """Test submitting a solution for evaluation"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
            
        submission_data = {
            "payload": {
                "method": "POST",
                "path": "/api/transfer",
                "headers": {
                    "Host": "target.com",
                    "Content-Length": "45",
                    "Transfer-Encoding": "chunked"
                },
                "body": '{"from": "user1", "to": "admin", "amount": 1000000}'
            },
            "methodology": "I identified a CL.TE HTTP request smuggling vulnerability where the proxy uses Content-Length but the backend uses Transfer-Encoding. By crafting a request with conflicting headers, I was able to smuggle a malicious request that transfers money to the admin account.",
            "notes": "The vulnerability exists due to different HTTP parsing between nginx and the backend server."
        }
        
        return self.run_test("Submit Solution", "POST", f"labs/{self.lab_id}/submit", 200, submission_data)[0]

    def test_evaluate_lab(self):
        """Test lab evaluation with Gemini AI"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
            
        self.log("   Evaluating with Gemini AI (may take 5-10 seconds)...", "INFO")
        return self.run_test("Evaluate Lab", "POST", f"labs/{self.lab_id}/evaluate", 200)[0]

    def test_get_evaluation(self):
        """Test getting evaluation results"""
        if not self.lab_id:
            self.log("   Skipping - no lab ID available", "SKIP")
            return True
        return self.run_test("Get Evaluation", "GET", f"labs/{self.lab_id}/evaluation", 200)[0]

    def test_get_history(self):
        """Test getting lab history"""
        return self.run_test("Get Lab History", "GET", "history", 200)[0]

    def test_get_stats(self):
        """Test getting user statistics"""
        return self.run_test("Get User Stats", "GET", "stats", 200)[0]

    def run_all_tests(self):
        """Run comprehensive test suite"""
        self.log("Starting Cybersecurity Training Platform API Tests", "START")
        self.log(f"Testing against: {self.base_url}", "INFO")
        
        # Basic connectivity
        if not self.test_root_endpoint():
            self.log("API root endpoint failed - stopping tests", "CRITICAL")
            return False

        # Authentication tests
        self.log("\n=== AUTHENTICATION TESTS ===", "SECTION")
        self.test_guest_access()
        self.test_user_registration()
        self.test_user_login()
        self.test_get_user_profile()

        # Lab management tests
        self.log("\n=== LAB MANAGEMENT TESTS ===", "SECTION")
        self.test_create_lab()
        self.test_get_labs()
        self.test_get_lab_by_id()

        # Lab interaction tests
        self.log("\n=== LAB INTERACTION TESTS ===", "SECTION")
        self.test_start_lab()
        self.test_send_request()
        self.test_submit_solution()
        self.test_evaluate_lab()
        self.test_get_evaluation()

        # Analytics tests
        self.log("\n=== ANALYTICS TESTS ===", "SECTION")
        self.test_get_history()
        self.test_get_stats()

        # Results
        self.log(f"\n=== TEST RESULTS ===", "SECTION")
        self.log(f"Tests passed: {self.tests_passed}/{self.tests_run}", "RESULT")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        self.log(f"Success rate: {success_rate:.1f}%", "RESULT")
        
        return self.tests_passed == self.tests_run

def main():
    tester = CyberSecAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())