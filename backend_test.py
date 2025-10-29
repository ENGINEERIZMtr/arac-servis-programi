#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Turkish Vehicle Maintenance Service
Tests all endpoints including auth, vehicles, maintenance, QR codes, and public views
"""

import requests
import sys
import json
from datetime import datetime
import time

class VehicleMaintenanceAPITester:
    def __init__(self, base_url="https://carmaint-reminder.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_email = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data
        self.test_timestamp = datetime.now().strftime('%H%M%S')
        self.test_email = f"test_user_{self.test_timestamp}@test.com"
        self.test_password = "TestPass123!"
        self.vehicle_id = None
        self.maintenance_id = None
        self.qr_token = None

    def log_test(self, name, success, details="", error=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {error}")
        
        self.test_results.append({
            "test_name": name,
            "success": success,
            "details": details,
            "error": error
        })

    def make_request(self, method, endpoint, data=None, expected_status=200, auth_required=True):
        """Make HTTP request with proper headers"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            return success, response_data, response.status_code

        except Exception as e:
            return False, {"error": str(e)}, 0

    # ==================== Authentication Tests ====================
    
    def test_user_registration(self):
        """Test user registration"""
        success, response, status = self.make_request(
            'POST', 'auth/register',
            data={"email": self.test_email, "password": self.test_password},
            expected_status=200,
            auth_required=False
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_email = response['email']
            self.log_test("User Registration", True, f"Registered user: {self.user_email}")
        else:
            self.log_test("User Registration", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_user_login(self):
        """Test user login with existing credentials"""
        success, response, status = self.make_request(
            'POST', 'auth/login',
            data={"email": self.test_email, "password": self.test_password},
            expected_status=200,
            auth_required=False
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.log_test("User Login", True, f"Login successful for: {response['email']}")
        else:
            self.log_test("User Login", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_forgot_password(self):
        """Test forgot password functionality"""
        success, response, status = self.make_request(
            'POST', 'auth/forgot-password',
            data={"email": self.test_email},
            expected_status=200,
            auth_required=False
        )
        
        if success and 'reset_code' in response:
            self.reset_code = response['reset_code']
            self.log_test("Forgot Password", True, f"Reset code generated: {self.reset_code}")
        else:
            self.log_test("Forgot Password", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_reset_password(self):
        """Test password reset functionality"""
        if not hasattr(self, 'reset_code'):
            self.log_test("Reset Password", False, error="No reset code available")
            return False
            
        new_password = "NewTestPass123!"
        success, response, status = self.make_request(
            'POST', 'auth/reset-password',
            data={
                "email": self.test_email,
                "reset_code": self.reset_code,
                "new_password": new_password
            },
            expected_status=200,
            auth_required=False
        )
        
        if success:
            # Test login with new password
            login_success, login_response, _ = self.make_request(
                'POST', 'auth/login',
                data={"email": self.test_email, "password": new_password},
                expected_status=200,
                auth_required=False
            )
            
            if login_success and 'token' in login_response:
                self.token = login_response['token']
                self.log_test("Reset Password", True, "Password reset and login successful")
            else:
                self.log_test("Reset Password", False, error="Password reset but login failed")
        else:
            self.log_test("Reset Password", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Vehicle Tests ====================
    
    def test_get_brands(self):
        """Test getting vehicle brands"""
        success, response, status = self.make_request(
            'GET', 'vehicles/brands',
            expected_status=200
        )
        
        if success and 'brands' in response and len(response['brands']) > 0:
            self.log_test("Get Vehicle Brands", True, f"Found {len(response['brands'])} brands")
        else:
            self.log_test("Get Vehicle Brands", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_models(self):
        """Test getting vehicle models for a specific brand"""
        success, response, status = self.make_request(
            'GET', 'vehicles/models/Toyota',
            expected_status=200
        )
        
        if success and 'models' in response and len(response['models']) > 0:
            self.log_test("Get Vehicle Models", True, f"Found {len(response['models'])} Toyota models")
        else:
            self.log_test("Get Vehicle Models", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_create_vehicle(self):
        """Test creating a new vehicle"""
        vehicle_data = {
            "brand": "Toyota",
            "model": "Corolla",
            "year": 2020,
            "license_plate": "34 TEST 123",
            "current_km": 50000
        }
        
        success, response, status = self.make_request(
            'POST', 'vehicles',
            data=vehicle_data,
            expected_status=200
        )
        
        if success and 'id' in response:
            self.vehicle_id = response['id']
            self.qr_token = response.get('qr_token')
            self.log_test("Create Vehicle", True, f"Vehicle created with ID: {self.vehicle_id}")
        else:
            self.log_test("Create Vehicle", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_vehicles(self):
        """Test getting user's vehicles"""
        success, response, status = self.make_request(
            'GET', 'vehicles',
            expected_status=200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Get User Vehicles", True, f"Found {len(response)} vehicles")
        else:
            self.log_test("Get User Vehicles", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_vehicle_details(self):
        """Test getting specific vehicle details"""
        if not self.vehicle_id:
            self.log_test("Get Vehicle Details", False, error="No vehicle ID available")
            return False
            
        success, response, status = self.make_request(
            'GET', f'vehicles/{self.vehicle_id}',
            expected_status=200
        )
        
        if success and response.get('id') == self.vehicle_id:
            self.log_test("Get Vehicle Details", True, f"Retrieved vehicle: {response.get('brand')} {response.get('model')}")
        else:
            self.log_test("Get Vehicle Details", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_update_vehicle(self):
        """Test updating vehicle information"""
        if not self.vehicle_id:
            self.log_test("Update Vehicle", False, error="No vehicle ID available")
            return False
            
        update_data = {
            "current_km": 55000,
            "license_plate": "34 UPD 456"
        }
        
        success, response, status = self.make_request(
            'PUT', f'vehicles/{self.vehicle_id}',
            data=update_data,
            expected_status=200
        )
        
        if success and response.get('current_km') == 55000:
            self.log_test("Update Vehicle", True, "Vehicle updated successfully")
        else:
            self.log_test("Update Vehicle", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_vehicle_qr(self):
        """Test getting vehicle QR code"""
        if not self.vehicle_id:
            self.log_test("Get Vehicle QR", False, error="No vehicle ID available")
            return False
            
        success, response, status = self.make_request(
            'GET', f'vehicles/{self.vehicle_id}/qr',
            expected_status=200
        )
        
        if success and 'qr_token' in response and 'qr_url' in response:
            self.qr_token = response['qr_token']
            self.log_test("Get Vehicle QR", True, f"QR generated with token: {self.qr_token}")
        else:
            self.log_test("Get Vehicle QR", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Maintenance Tests ====================
    
    def test_create_maintenance(self):
        """Test creating maintenance record"""
        if not self.vehicle_id:
            self.log_test("Create Maintenance", False, error="No vehicle ID available")
            return False
            
        maintenance_data = {
            "vehicle_id": self.vehicle_id,
            "km_at_maintenance": 55000,
            "operations": ["Motor Yağı Değişimi", "Fren Balatası Ön Değişimi"],
            "labor_cost": 250.50,
            "performed_by": "Ahmet Usta - Oto Servis",
            "notes": "Rutin bakım yapıldı"
        }
        
        success, response, status = self.make_request(
            'POST', 'maintenance',
            data=maintenance_data,
            expected_status=200
        )
        
        if success and 'id' in response:
            self.maintenance_id = response['id']
            self.log_test("Create Maintenance", True, f"Maintenance created with ID: {self.maintenance_id}")
        else:
            self.log_test("Create Maintenance", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_maintenance_records(self):
        """Test getting maintenance records for vehicle"""
        if not self.vehicle_id:
            self.log_test("Get Maintenance Records", False, error="No vehicle ID available")
            return False
            
        success, response, status = self.make_request(
            'GET', f'maintenance/vehicle/{self.vehicle_id}',
            expected_status=200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Get Maintenance Records", True, f"Found {len(response)} maintenance records")
        else:
            self.log_test("Get Maintenance Records", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_reminders(self):
        """Test getting maintenance reminders"""
        success, response, status = self.make_request(
            'GET', 'maintenance/reminders',
            expected_status=200
        )
        
        if success and isinstance(response, list):
            self.log_test("Get Maintenance Reminders", True, f"Found {len(response)} reminders")
        else:
            self.log_test("Get Maintenance Reminders", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_update_maintenance(self):
        """Test updating maintenance record"""
        if not self.maintenance_id:
            self.log_test("Update Maintenance", False, error="No maintenance ID available")
            return False
            
        update_data = {
            "labor_cost": 300.00,
            "notes": "Güncellenen bakım notu"
        }
        
        success, response, status = self.make_request(
            'PUT', f'maintenance/{self.maintenance_id}',
            data=update_data,
            expected_status=200
        )
        
        if success and response.get('labor_cost') == 300.00:
            self.log_test("Update Maintenance", True, "Maintenance updated successfully")
        else:
            self.log_test("Update Maintenance", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Vehicle Search Tests ====================
    
    def test_vehicle_search(self):
        """Test vehicle search by license plate"""
        if not self.vehicle_id:
            self.log_test("Vehicle Search", False, error="No vehicle ID available")
            return False
            
        # Test exact search
        success, response, status = self.make_request(
            'GET', 'vehicles/search/34 UPD 456',
            expected_status=200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Vehicle Search - Exact", True, f"Found {len(response)} vehicles")
        else:
            self.log_test("Vehicle Search - Exact", False, error=f"Status: {status}, Response: {response}")
        
        # Test partial search (case insensitive)
        success2, response2, status2 = self.make_request(
            'GET', 'vehicles/search/upd',
            expected_status=200
        )
        
        if success2 and isinstance(response2, list) and len(response2) > 0:
            self.log_test("Vehicle Search - Partial", True, f"Found {len(response2)} vehicles with partial match")
        else:
            self.log_test("Vehicle Search - Partial", False, error=f"Status: {status2}, Response: {response2}")
        
        return success and success2

    def test_duplicate_prevention(self):
        """Test duplicate license plate prevention"""
        # Try to create vehicle with same license plate
        duplicate_vehicle_data = {
            "brand": "Honda",
            "model": "Civic",
            "year": 2021,
            "license_plate": "34 UPD 456",  # Same as updated vehicle
            "current_km": 30000
        }
        
        success, response, status = self.make_request(
            'POST', 'vehicles',
            data=duplicate_vehicle_data,
            expected_status=400  # Should fail with 400
        )
        
        if status == 400 and 'detail' in response and 'Plaka Daha Önceden Eklenmiş' in response['detail']:
            self.log_test("Duplicate Prevention", True, "Duplicate license plate correctly rejected")
            return True
        else:
            self.log_test("Duplicate Prevention", False, error=f"Expected 400 error with duplicate message, got Status: {status}, Response: {response}")
            return False

    def test_get_maintenance_operations(self):
        """Test getting available maintenance operations"""
        success, response, status = self.make_request(
            'GET', 'maintenance/operations',
            expected_status=200
        )
        
        if success and 'operations' in response and len(response['operations']) > 0:
            self.log_test("Get Maintenance Operations", True, f"Found {len(response['operations'])} operations")
        else:
            self.log_test("Get Maintenance Operations", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_vehicle_types(self):
        """Test getting vehicle types"""
        success, response, status = self.make_request(
            'GET', 'vehicles/types',
            expected_status=200
        )
        
        if success and 'types' in response and len(response['types']) > 0:
            self.log_test("Get Vehicle Types", True, f"Found {len(response['types'])} vehicle types")
        else:
            self.log_test("Get Vehicle Types", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_get_all_maintenance_records(self):
        """Test getting all maintenance records for user"""
        success, response, status = self.make_request(
            'GET', 'maintenance/all',
            expected_status=200
        )
        
        if success and isinstance(response, list):
            self.log_test("Get All Maintenance Records", True, f"Found {len(response)} total maintenance records")
        else:
            self.log_test("Get All Maintenance Records", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== User Management Tests ====================
    
    def test_get_all_users(self):
        """Test getting all users (user management)"""
        success, response, status = self.make_request(
            'GET', 'users',
            expected_status=200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_test("Get All Users", True, f"Found {len(response)} users")
        else:
            self.log_test("Get All Users", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Public Tests ====================
    
    def test_public_vehicle_view(self):
        """Test public vehicle view via QR token"""
        if not self.qr_token:
            self.log_test("Public Vehicle View", False, error="No QR token available")
            return False
            
        success, response, status = self.make_request(
            'GET', f'public/vehicle/{self.qr_token}',
            expected_status=200,
            auth_required=False
        )
        
        if success and 'brand' in response and 'maintenance_records' in response:
            self.log_test("Public Vehicle View", True, f"Public view accessible for {response['brand']} {response['model']}")
        else:
            self.log_test("Public Vehicle View", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Cleanup Tests ====================
    
    def test_delete_maintenance(self):
        """Test deleting maintenance record"""
        if not self.maintenance_id:
            self.log_test("Delete Maintenance", False, error="No maintenance ID available")
            return False
            
        success, response, status = self.make_request(
            'DELETE', f'maintenance/{self.maintenance_id}',
            expected_status=200
        )
        
        if success:
            self.log_test("Delete Maintenance", True, "Maintenance record deleted")
        else:
            self.log_test("Delete Maintenance", False, error=f"Status: {status}, Response: {response}")
        
        return success

    def test_delete_vehicle(self):
        """Test deleting vehicle"""
        if not self.vehicle_id:
            self.log_test("Delete Vehicle", False, error="No vehicle ID available")
            return False
            
        success, response, status = self.make_request(
            'DELETE', f'vehicles/{self.vehicle_id}',
            expected_status=200
        )
        
        if success:
            self.log_test("Delete Vehicle", True, "Vehicle deleted successfully")
        else:
            self.log_test("Delete Vehicle", False, error=f"Status: {status}, Response: {response}")
        
        return success

    # ==================== Main Test Runner ====================
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print(f"🚀 Starting Vehicle Maintenance API Tests")
        print(f"📍 Backend URL: {self.base_url}")
        print(f"📧 Test Email: {self.test_email}")
        print("=" * 60)
        
        # Authentication Tests
        print("\n🔐 Authentication Tests")
        self.test_user_registration()
        self.test_user_login()
        self.test_forgot_password()
        self.test_reset_password()
        
        # Vehicle Tests
        print("\n🚗 Vehicle Management Tests")
        self.test_get_brands()
        self.test_get_models()
        self.test_get_vehicle_types()
        self.test_create_vehicle()
        self.test_get_vehicles()
        self.test_get_vehicle_details()
        self.test_update_vehicle()
        self.test_get_vehicle_qr()
        self.test_vehicle_search()
        self.test_duplicate_prevention()
        
        # Maintenance Tests
        print("\n🔧 Maintenance Management Tests")
        self.test_get_maintenance_operations()
        self.test_create_maintenance()
        self.test_get_maintenance_records()
        self.test_get_all_maintenance_records()
        self.test_get_reminders()
        self.test_update_maintenance()
        
        # User Management Tests
        print("\n👥 User Management Tests")
        self.test_get_all_users()
        
        # Public Tests
        print("\n🌐 Public Access Tests")
        self.test_public_vehicle_view()
        
        # Cleanup Tests
        print("\n🧹 Cleanup Tests")
        self.test_delete_maintenance()
        self.test_delete_vehicle()
        
        # Results Summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed. Check the details above.")
            return 1

def main():
    """Main function"""
    tester = VehicleMaintenanceAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())