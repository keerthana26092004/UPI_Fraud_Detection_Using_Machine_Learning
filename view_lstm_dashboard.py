#!/usr/bin/env python3
"""
LSTM Model Dashboard Quick Start
Quick guide to view LSTM model metrics in the UPI Fraud Detection Dashboard
"""

import subprocess
import time
import os
import sys
import webbrowser
from pathlib import Path


class LSTMDashboardLauncher:
    """Launch and configure LSTM dashboard"""
    
    def __init__(self):
        self.base_path = Path(__file__).parent
        self.backend_port = 8000
        self.frontend_port = 3000
        self.backend_process = None
        self.frontend_process = None
    
    def print_header(self):
        """Print welcome header"""
        print("\n")
        print("╔" + "="*78 + "╗")
        print("║" + " "*78 + "║")
        print("║" + "🧠 LSTM FRAUD DETECTION - DASHBOARD LAUNCHER 🧠".center(78) + "║")
        print("║" + " "*78 + "║")
        print("╚" + "="*78 + "╝")
        print()
    
    def print_section(self, title):
        """Print section header"""
        print(f"\n{'─'*80}")
        print(f"  {title}")
        print(f"{'─'*80}\n")
    
    def check_ports(self):
        """Check if required ports are available"""
        print("🔍 Checking ports...")
        
        import socket
        
        def is_port_open(port):
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            result = sock.connect_ex(('127.0.0.1', port))
            sock.close()
            return result == 0
        
        # Check backend port
        if is_port_open(self.backend_port):
            print(f"⚠️  Port {self.backend_port} is in use (backend might be running)")
        else:
            print(f"✅ Port {self.backend_port} is available (backend)")
        
        # Check frontend port
        if is_port_open(self.frontend_port):
            print(f"⚠️  Port {self.frontend_port} is in use (frontend might be running)")
        else:
            print(f"✅ Port {self.frontend_port} is available (frontend)")
    
    def start_backend(self):
        """Start backend API server"""
        self.print_section("📡 Starting Backend API Server")
        
        print(f"Starting FastAPI on port {self.backend_port}...")
        print("Command: python simple_backend_api.py\n")
        
        try:
            self.backend_process = subprocess.Popen(
                [sys.executable, "simple_backend_api.py"],
                cwd=str(self.base_path),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            print("⏳ Waiting for backend to start...")
            time.sleep(3)
            
            if self.backend_process.poll() is None:
                print(f"✅ Backend API started on http://localhost:{self.backend_port}")
                print("   Status endpoint: http://localhost:8000/api/models/status")
            else:
                stdout, stderr = self.backend_process.communicate()
                print(f"❌ Backend failed to start")
                print(f"Error: {stderr}")
                return False
        except Exception as e:
            print(f"❌ Error starting backend: {e}")
            return False
        
        return True
    
    def start_frontend(self):
        """Start React frontend"""
        self.print_section("🎨 Starting React Frontend")
        
        dashboard_path = self.base_path / "dashboard"
        
        print(f"Starting React on port {self.frontend_port}...")
        print("Command: npm start\n")
        
        try:
            # Check if node_modules exists
            if not (dashboard_path / "node_modules").exists():
                print("📦 Installing dependencies...")
                subprocess.run(
                    ["npm", "install"],
                    cwd=str(dashboard_path),
                    capture_output=True,
                    check=False
                )
            
            self.frontend_process = subprocess.Popen(
                ["npm", "start"],
                cwd=str(dashboard_path),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            print("⏳ Waiting for frontend to compile...")
            time.sleep(8)
            
            if self.frontend_process.poll() is None:
                print(f"✅ React frontend started on http://localhost:{self.frontend_port}")
            else:
                stdout, stderr = self.frontend_process.communicate()
                print(f"❌ Frontend failed to start")
                if stderr:
                    print(f"Error: {stderr[:200]}")
                return False
        except Exception as e:
            print(f"❌ Error starting frontend: {e}")
            return False
        
        return True
    
    def open_dashboard(self):
        """Open dashboard in browser"""
        self.print_section("🌐 Opening Dashboard")
        
        url = f"http://localhost:{self.frontend_port}"
        
        print(f"Opening {url}...")
        try:
            webbrowser.open(url)
            print(f"✅ Dashboard opened in browser")
        except Exception as e:
            print(f"⚠️  Could not auto-open browser: {e}")
            print(f"   Manually visit: {url}")
    
    def print_instructions(self):
        """Print user instructions"""
        self.print_section("📋 How to View LSTM Model")
        
        print("""
1️⃣  NAVIGATE TO MODELS PAGE
   ├─ Click "Models" in the sidebar navigation
   └─ Or visit: http://localhost:3000/models
   
2️⃣  LOCATE LSTM MODEL IN TABLE
   ├─ Find the row with "LSTM" in the Model Name column
   ├─ Type: Sequence Neural Network
   ├─ Status: Active (green tag)
   └─ View metrics: Accuracy, Precision, Recall, F1-Score, Latency
   
3️⃣  VIEW LSTM DETAILS
   ├─ Click "Details" button on LSTM row
   ├─ Modal opens showing:
   │  ├─ Full metrics (Accuracy, Precision, Recall, F1-Score)
   │  ├─ Performance data (Latency, Predictions, Errors)
   │  ├─ Training info (Last Trained, Training Time)
   │  ├─ LSTM Configuration:
   │  │  ├─ Input Size: 10 features
   │  │  ├─ Hidden Size: 64 units
   │  │  ├─ Num Layers: 2
   │  │  ├─ Sequence Length: 10
   │  │  ├─ Dropout: 0.2
   │  │  └─ Device: CPU
   │  └─ [Retrain Model] button for manual retraining
   
4️⃣  COMPARE WITH OTHER MODELS
   ├─ XGBoost (Gradient Boosting)
   ├─ LightGBM (Fast Boosting)
   ├─ Autoencoder (Anomaly Detection)
   ├─ GNN (Graph Neural Network)
   └─ Ensemble (Combined Predictions)
   
5️⃣  MONITOR PERFORMANCE
   ├─ "Statistics" cards at top show:
   │  ├─ Active Models count
   │  ├─ Training Models count
   │  ├─ Average Accuracy (LSTM contributes)
   │  └─ Average Latency
   ├─ "Model Performance Over Time" chart shows trends
   └─ Real-time data updates every 30 seconds
        """)
    
    def print_api_guide(self):
        """Print API usage guide"""
        self.print_section("🔌 API Endpoints Reference")
        
        print("""
GET /api/models/status
─────────────────────────────────────────────────────────────────

Returns metrics for all models including LSTM.

Example Response:
{
  "name": "LSTM",
  "type": "Sequence Neural Network",
  "version": "1.0.0",
  "status": "active",
  "accuracy": "91.2%",
  "precision": "88.5%",
  "recall": "92.1%",
  "f1_score": "90.3%",
  "last_trained": "2024-01-15T08:45:00",
  "training_time": "4h 30m",
  "total_predictions": 12543,
  "errors": 8,
  "average_latency": "67ms",
  "details": {
    "input_size": 10,
    "hidden_size": 64,
    "num_layers": 2,
    "sequence_length": 10,
    "dropout": 0.2,
    "device": "CPU"
  }
}

Test with curl:
$ curl http://localhost:8000/api/models/status | python -m json.tool
        """)
    
    def print_troubleshooting(self):
        """Print troubleshooting guide"""
        self.print_section("🔧 Troubleshooting")
        
        print("""
ISSUE: LSTM not appearing in Models table
─────────────────────────────────────────
✓ Check browser console (F12 → Console)
✓ Verify API is running:
  $ curl http://localhost:8000/api/models/status
✓ Verify response includes LSTM entry
✓ Check network tab for API errors
✓ Restart frontend (Ctrl+C and npm start)

ISSUE: Port already in use
──────────────────────────
✓ Windows: tasklist | findstr :8000
✓ Linux/Mac: lsof -i :8000
✓ Kill process: taskkill /PID <pid> /F

ISSUE: npm: command not found
──────────────────────────────
✓ Install Node.js from nodejs.org
✓ Verify install: npm --version
✓ Reinstall dependencies: npm install

ISSUE: API Connection Error
────────────────────────────
✓ Check API is running on port 8000
✓ Check CORS headers
✓ Try direct API call: http://localhost:8000/api/models/status
✓ Check firewall settings

ISSUE: LSTM metrics show as NaN
───────────────────────────────
✓ Check API response format
✓ Verify percentage parsing in Dashboard
✓ Inspect browser console for errors
        """)
    
    def print_next_steps(self):
        """Print next steps"""
        self.print_section("🚀 Next Steps")
        
        print("""
1. Monitor LSTM Performance
   ├─ Check dashboard daily for accuracy trends
   ├─ Look for any error patterns
   └─ Verify latency stays within SLA (< 100ms)

2. Retrain LSTM Model
   ├─ Monthly retraining with new transaction data
   ├─ Click [Retrain Model] button in details modal
   ├─ Monitor training progress in dashboard
   └─ Validate against test set

3. Optimize LSTM Configuration
   ├─ Experiment with hidden_size (32, 64, 128)
   ├─ Vary num_layers (1, 2, 3)
   ├─ Adjust dropout for regularization
   └─ Tune learning_rate for convergence

4. Integrate with Production Pipeline
   ├─ Use /api/models/status for monitoring
   ├─ Implement automated anomaly detection
   ├─ Set up alerting for low accuracy
   └─ Create A/B testing framework

5. Enhance Feature Engineering
   ├─ Add more transaction features
   ├─ Implement sequence padding
   ├─ Add domain-specific features
   └─ Experiment with feature normalization

Useful Commands:
───────────────
# Test LSTM model
$ python test_lstm_integration.py

# Verify integration
$ python verify_lstm_integration.py

# Check API status
$ curl http://localhost:8000/api/models/status

# View backend logs
$ python simple_backend_api.py
        """)
    
    def main(self):
        """Main launcher"""
        self.print_header()
        self.check_ports()
        
        try:
            # Start backend
            if not self.start_backend():
                print("\n❌ Failed to start backend. Exiting.")
                return False
            
            # Start frontend
            if not self.start_frontend():
                print("\n❌ Failed to start frontend. Exiting.")
                return False
            
            # Open dashboard
            self.open_dashboard()
            
            # Print instructions
            self.print_instructions()
            self.print_api_guide()
            self.print_troubleshooting()
            self.print_next_steps()
            
            # Keep running
            self.print_section("✅ System Running")
            print("""
Backend API:  http://localhost:8000
Frontend:     http://localhost:3000
Models Page:  http://localhost:3000/models
API Status:   http://localhost:8000/api/models/status

Press Ctrl+C to stop all services
            """)
            
            # Wait for user exit
            try:
                while True:
                    time.sleep(1)
            except KeyboardInterrupt:
                print("\n\n🛑 Shutting down...")
                self.cleanup()
                print("✅ Shutdown complete")
                return True
                
        except Exception as e:
            print(f"\n❌ Error: {e}")
            self.cleanup()
            return False
    
    def cleanup(self):
        """Cleanup processes"""
        if self.backend_process:
            self.backend_process.terminate()
        if self.frontend_process:
            self.frontend_process.terminate()


if __name__ == "__main__":
    launcher = LSTMDashboardLauncher()
    success = launcher.main()
    exit(0 if success else 1)
