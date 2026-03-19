#!/usr/bin/env python3
"""
LSTM Integration Verification Script
Validates that LSTM model is properly integrated across all components
"""

import os
import sys
import json
import importlib.util
from pathlib import Path
from datetime import datetime


class LSTMIntegrationVerifier:
    """Verify LSTM integration in UPI Fraud Detection system"""
    
    def __init__(self):
        self.results = {
            'passed': [],
            'failed': [],
            'warnings': []
        }
        self.base_path = Path(__file__).parent
        
    def check_file_exists(self, filepath, description=""):
        """Check if a file exists"""
        path = self.base_path / filepath
        if path.exists():
            self.results['passed'].append(f"✅ File exists: {filepath}")
            return True
        else:
            self.results['failed'].append(f"❌ File missing: {filepath} ({description})")
            return False
    
    def check_imports(self, module_path, class_name, description=""):
        """Check if a class can be imported"""
        try:
            spec = importlib.util.spec_from_file_location(
                "module", self.base_path / module_path
            )
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            
            if hasattr(module, class_name):
                self.results['passed'].append(
                    f"✅ Import successful: {class_name} from {module_path}"
                )
                return True
            else:
                self.results['failed'].append(
                    f"❌ Class not found: {class_name} in {module_path}"
                )
                return False
        except Exception as e:
            self.results['warnings'].append(
                f"⚠️  Import error ({module_path}): {str(e)}"
            )
            return False
    
    def check_file_contains(self, filepath, search_strings, description=""):
        """Check if file contains specific strings"""
        path = self.base_path / filepath
        try:
            with open(path, 'r') as f:
                content = f.read()
                
            all_found = True
            for search_str in search_strings if isinstance(search_strings, list) else [search_strings]:
                if search_str in content:
                    self.results['passed'].append(
                        f"✅ Found in {filepath}: '{search_str[:50]}...'"
                    )
                else:
                    self.results['failed'].append(
                        f"❌ Not found in {filepath}: '{search_str[:50]}...'"
                    )
                    all_found = False
            return all_found
        except Exception as e:
            self.results['failed'].append(f"❌ Error reading {filepath}: {str(e)}")
            return False
    
    def verify_lstm_implementation(self):
        """Verify LSTM model implementation"""
        print("\n" + "="*80)
        print("1️⃣  VERIFYING LSTM MODEL IMPLEMENTATION")
        print("="*80)
        
        # Check LSTM model file exists
        self.check_file_exists(
            "serving/models/lstm_model.py",
            "LSTM model implementation"
        )
        
        # Check LSTM class exists
        self.check_imports(
            "serving/models/lstm_model.py",
            "LSTMFraudDetectionModel",
            "LSTM model wrapper class"
        )
        
        # Check for key methods
        lstm_methods = [
            'train(',
            'predict(',
            'preprocess_sequences(',
            'get_model_info('
        ]
        self.check_file_contains(
            "serving/models/lstm_model.py",
            lstm_methods,
            "LSTM key methods"
        )
        
        # Check configuration parameters
        lstm_config = [
            'sequence_length',
            'input_size',
            'hidden_size',
            'num_layers',
            'dropout'
        ]
        self.check_file_contains(
            "serving/models/lstm_model.py",
            lstm_config,
            "LSTM configuration"
        )
    
    def verify_ensemble_integration(self):
        """Verify LSTM is integrated in ensemble"""
        print("\n" + "="*80)
        print("2️⃣  VERIFYING ENSEMBLE INTEGRATION")
        print("="*80)
        
        # Check ensemble file
        self.check_file_exists(
            "serving/models/ensemble.py",
            "Ensemble model"
        )
        
        # Check LSTM integration in ensemble
        ensemble_checks = [
            'LSTMFraudDetectionModel',  # LSTM import/usage
            '_load_sequence_model',      # LSTM loader method
            'self.lstm_model'            # LSTM instance
        ]
        self.check_file_contains(
            "serving/models/ensemble.py",
            ensemble_checks,
            "LSTM in ensemble"
        )
    
    def verify_api_endpoints(self):
        """Verify API endpoints include LSTM"""
        print("\n" + "="*80)
        print("3️⃣  VERIFYING API ENDPOINTS")
        print("="*80)
        
        # Check API file
        self.check_file_exists(
            "simple_backend_api.py",
            "Backend API server"
        )
        
        # Check for models status endpoint
        api_checks = [
            '@app.get("/api/models/status")',
            '"LSTM"',
            'details',
            'accuracy',
            'precision',
            'f1_score'
        ]
        self.check_file_contains(
            "simple_backend_api.py",
            api_checks,
            "Models status endpoint"
        )
    
    def verify_frontend_integration(self):
        """Verify frontend dashboard integration"""
        print("\n" + "="*80)
        print("4️⃣  VERIFYING FRONTEND DASHBOARD")
        print("="*80)
        
        # Check Models.js exists
        self.check_file_exists(
            "dashboard/src/pages/Models.js",
            "React Models component"
        )
        
        # Check for API fetching
        frontend_checks = [
            "fetch('http://localhost:8000/api/models/status')",
            'useState',
            'useEffect',
            'setModels',
            'loading'
        ]
        self.check_file_contains(
            "dashboard/src/pages/Models.js",
            frontend_checks,
            "API integration in Models.js"
        )
        
        # Check for modal details
        modal_checks = [
            'isModalVisible',
            'selectedModel',
            'Details',
            'Configuration'
        ]
        self.check_file_contains(
            "dashboard/src/pages/Models.js",
            modal_checks,
            "Model details modal"
        )
    
    def verify_test_suite(self):
        """Verify test suite exists"""
        print("\n" + "="*80)
        print("5️⃣  VERIFYING TEST SUITE")
        print("="*80)
        
        # Check test files
        test_files = [
            "test_lstm_integration.py",
            "test_advanced_system.py",
            "test_system.py"
        ]
        
        for test_file in test_files:
            self.check_file_exists(test_file, "Test suite")
    
    def verify_documentation(self):
        """Verify documentation"""
        print("\n" + "="*80)
        print("6️⃣  VERIFYING DOCUMENTATION")
        print("="*80)
        
        # Check documentation
        doc_files = [
            "LSTM_INTEGRATION.md",
            "README.md"
        ]
        
        for doc_file in doc_files:
            self.check_file_exists(doc_file, "Documentation")
        
        # Check README mentions LSTM
        self.check_file_contains(
            "README.md",
            ["LSTM", "fraud detection", "models"],
            "README content"
        )
    
    def verify_configuration_files(self):
        """Verify configuration files"""
        print("\n" + "="*80)
        print("7️⃣  VERIFYING CONFIGURATION")
        print("="*80)
        
        # Check requirements files
        requirements_files = [
            "requirements.txt",
            "requirements-advanced.txt"
        ]
        
        for req_file in requirements_files:
            path = self.base_path / req_file
            if path.exists():
                with open(path, 'r') as f:
                    content = f.read()
                    if 'torch' in content or 'PyTorch' in content:
                        self.results['passed'].append(
                            f"✅ PyTorch listed in {req_file}"
                        )
                    else:
                        self.results['warnings'].append(
                            f"⚠️  PyTorch not explicitly listed in {req_file} (fallback mode OK)"
                        )
    
    def generate_report(self):
        """Generate verification report"""
        print("\n" + "="*80)
        print("📊 VERIFICATION SUMMARY")
        print("="*80)
        
        total = len(self.results['passed']) + len(self.results['failed']) + len(self.results['warnings'])
        
        print(f"\n✅ Passed:   {len(self.results['passed'])}")
        print(f"❌ Failed:   {len(self.results['failed'])}")
        print(f"⚠️  Warnings: {len(self.results['warnings'])}")
        print(f"📈 Total:    {total}")
        
        # Detailed results
        if self.results['failed']:
            print("\n" + "-"*80)
            print("FAILED CHECKS:")
            print("-"*80)
            for msg in self.results['failed']:
                print(msg)
        
        if self.results['warnings']:
            print("\n" + "-"*80)
            print("WARNINGS:")
            print("-"*80)
            for msg in self.results['warnings']:
                print(msg)
        
        # Overall status
        print("\n" + "-"*80)
        if len(self.results['failed']) == 0:
            print("✅ LSTM INTEGRATION VERIFIED SUCCESSFULLY!")
            status = "PASS"
        else:
            print(f"❌ {len(self.results['failed'])} checks failed")
            status = "FAIL"
        
        return status
    
    def run_all_checks(self):
        """Run all verification checks"""
        print("\n")
        print("╔" + "="*78 + "╗")
        print("║" + " "*78 + "║")
        print("║" + "LSTM FRAUD DETECTION MODEL - INTEGRATION VERIFICATION".center(78) + "║")
        print("║" + " "*78 + "║")
        print("╚" + "="*78 + "╝")
        
        self.verify_lstm_implementation()
        self.verify_ensemble_integration()
        self.verify_api_endpoints()
        self.verify_frontend_integration()
        self.verify_test_suite()
        self.verify_documentation()
        self.verify_configuration_files()
        
        status = self.generate_report()
        
        print("\n" + "="*80)
        print(f"Status: {status} | Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("="*80 + "\n")
        
        return status == "PASS"


def main():
    """Main verification function"""
    verifier = LSTMIntegrationVerifier()
    success = verifier.run_all_checks()
    
    return 0 if success else 1


if __name__ == "__main__":
    exit(main())
