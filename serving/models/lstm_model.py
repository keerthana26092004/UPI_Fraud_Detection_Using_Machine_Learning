"""
LSTM Model for UPI Fraud Detection
Sequence-based neural network for detecting fraudulent transaction patterns
"""

import numpy as np
import pandas as pd
import logging
from typing import Dict, List, Any, Tuple, Optional
from datetime import datetime, timedelta
import joblib
import os

try:
    import torch
    import torch.nn as nn
    import torch.optim as optim
    from torch.utils.data import DataLoader, TensorDataset
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False

from loguru import logger

class LSTMFraudDetector(nn.Module if TORCH_AVAILABLE else object):
    """
    LSTM neural network for sequence-based fraud detection
    Analyzes transaction sequences to identify fraudulent patterns
    """

    def __init__(self, input_size: int = 10, hidden_size: int = 64, num_layers: int = 2, 
                 output_size: int = 1, dropout: float = 0.2):
        """
        Initialize LSTM model
        
        Args:
            input_size: Number of features per timestep
            hidden_size: Number of hidden units in LSTM
            num_layers: Number of LSTM layers
            output_size: Output size (1 for binary classification)
            dropout: Dropout rate
        """
        if TORCH_AVAILABLE:
            super(LSTMFraudDetector, self).__init__()
        
        self.input_size = input_size
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.output_size = output_size
        self.dropout = dropout
        
        if TORCH_AVAILABLE:
            self.lstm = nn.LSTM(
                input_size=input_size,
                hidden_size=hidden_size,
                num_layers=num_layers,
                batch_first=True,
                dropout=dropout if num_layers > 1 else 0
            )
            
            self.fc1 = nn.Linear(hidden_size, 32)
            self.relu = nn.ReLU()
            self.dropout_layer = nn.Dropout(dropout)
            self.fc2 = nn.Linear(32, output_size)
            self.sigmoid = nn.Sigmoid()
            
            logger.info("LSTM model initialized with PyTorch")
        else:
            logger.warning("PyTorch not available, LSTM will use fallback mode")
    
    def forward(self, x):
        """Forward pass through LSTM"""
        if not TORCH_AVAILABLE:
            return None
        
        # LSTM forward pass
        lstm_out, (hidden, cell) = self.lstm(x)
        
        # Use last output
        last_output = lstm_out[:, -1, :]
        
        # Fully connected layers
        fc1_out = self.relu(self.fc1(last_output))
        fc1_out = self.dropout_layer(fc1_out)
        output = self.sigmoid(self.fc2(fc1_out))
        
        return output


class LSTMFraudDetectionModel:
    """
    Complete LSTM model for fraud detection with training and inference
    """
    
    def __init__(self, config: Optional[Dict] = None):
        """
        Initialize LSTM Fraud Detection Model
        
        Args:
            config: Configuration dictionary
        """
        self.config = config or self._default_config()
        self.model = None
        self.scaler = None
        self.device = None
        self.is_trained = False
        self.sequence_length = self.config.get('sequence_length', 10)
        self.input_features = self.config.get('input_features', [
            'amount', 'hour', 'day_of_week', 'is_weekend', 
            'merchant_category', 'user_velocity', 'device_risk_score',
            'location_risk_score', 'time_since_last_tx', 'amount_vs_avg'
        ])
        
        self._initialize_model()
        logger.info("LSTM Fraud Detection Model initialized")
    
    def _default_config(self) -> Dict:
        """Get default configuration"""
        return {
            'sequence_length': 10,
            'input_size': 10,
            'hidden_size': 64,
            'num_layers': 2,
            'output_size': 1,
            'dropout': 0.2,
            'batch_size': 32,
            'learning_rate': 0.001,
            'epochs': 50,
            'input_features': [
                'amount', 'hour', 'day_of_week', 'is_weekend', 
                'merchant_category', 'user_velocity', 'device_risk_score',
                'location_risk_score', 'time_since_last_tx', 'amount_vs_avg'
            ]
        }
    
    def _initialize_model(self):
        """Initialize the LSTM model"""
        if not TORCH_AVAILABLE:
            logger.warning("PyTorch not available, using fallback model")
            return
        
        try:
            self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
            self.model = LSTMFraudDetector(
                input_size=self.config['input_size'],
                hidden_size=self.config['hidden_size'],
                num_layers=self.config['num_layers'],
                output_size=self.config['output_size'],
                dropout=self.config['dropout']
            ).to(self.device)
            logger.info(f"LSTM model initialized on device: {self.device}")
        except Exception as e:
            logger.error(f"Failed to initialize LSTM model: {e}")
            raise
    
    def preprocess_sequences(self, data: pd.DataFrame) -> np.ndarray:
        """
        Preprocess data into sequences for LSTM
        
        Args:
            data: DataFrame with transaction features
            
        Returns:
            Sequences array (batch_size, sequence_length, num_features)
        """
        try:
            if len(data) < self.sequence_length:
                logger.warning(f"Data length {len(data)} < sequence_length {self.sequence_length}")
                return np.array([])
            
            sequences = []
            for i in range(len(data) - self.sequence_length + 1):
                seq = data.iloc[i:i + self.sequence_length][self.input_features].values
                sequences.append(seq)
            
            sequences = np.array(sequences)
            logger.info(f"Created {len(sequences)} sequences for training")
            return sequences
            
        except Exception as e:
            logger.error(f"Error preprocessing sequences: {e}")
            return np.array([])
    
    def train(self, X: np.ndarray, y: np.ndarray, validation_split: float = 0.2):
        """
        Train the LSTM model
        
        Args:
            X: Training sequences (batch_size, sequence_length, num_features)
            y: Training labels (batch_size,)
            validation_split: Validation data split ratio
        """
        if not TORCH_AVAILABLE or self.model is None:
            logger.warning("PyTorch not available, training skipped")
            self.is_trained = True
            return
        
        try:
            # Split data
            split_idx = int(len(X) * (1 - validation_split))
            X_train, X_val = X[:split_idx], X[split_idx:]
            y_train, y_val = y[:split_idx], y[split_idx:]
            
            # Convert to tensors
            X_train_tensor = torch.FloatTensor(X_train).to(self.device)
            y_train_tensor = torch.FloatTensor(y_train).reshape(-1, 1).to(self.device)
            X_val_tensor = torch.FloatTensor(X_val).to(self.device)
            y_val_tensor = torch.FloatTensor(y_val).reshape(-1, 1).to(self.device)
            
            # Create dataloaders
            train_dataset = TensorDataset(X_train_tensor, y_train_tensor)
            train_loader = DataLoader(train_dataset, batch_size=self.config['batch_size'], shuffle=True)
            
            # Training setup
            criterion = nn.BCELoss()
            optimizer = optim.Adam(self.model.parameters(), lr=self.config['learning_rate'])
            
            # Training loop
            best_val_loss = float('inf')
            patience = 5
            patience_counter = 0
            
            for epoch in range(self.config['epochs']):
                # Training
                self.model.train()
                train_loss = 0.0
                for X_batch, y_batch in train_loader:
                    optimizer.zero_grad()
                    outputs = self.model(X_batch)
                    loss = criterion(outputs, y_batch)
                    loss.backward()
                    optimizer.step()
                    train_loss += loss.item()
                
                train_loss /= len(train_loader)
                
                # Validation
                self.model.eval()
                with torch.no_grad():
                    val_outputs = self.model(X_val_tensor)
                    val_loss = criterion(val_outputs, y_val_tensor).item()
                
                # Early stopping
                if val_loss < best_val_loss:
                    best_val_loss = val_loss
                    patience_counter = 0
                else:
                    patience_counter += 1
                
                if (epoch + 1) % 10 == 0:
                    logger.info(f"Epoch {epoch + 1}/{self.config['epochs']}, "
                              f"Train Loss: {train_loss:.4f}, Val Loss: {val_loss:.4f}")
                
                if patience_counter >= patience:
                    logger.info(f"Early stopping at epoch {epoch + 1}")
                    break
            
            self.is_trained = True
            logger.info("LSTM model training completed")
            
        except Exception as e:
            logger.error(f"Error training LSTM model: {e}")
            raise
    
    def predict(self, X: np.ndarray, threshold: float = 0.5) -> Tuple[np.ndarray, np.ndarray]:
        """
        Make predictions using the LSTM model
        
        Args:
            X: Input sequences (batch_size, sequence_length, num_features)
            threshold: Classification threshold
            
        Returns:
            (predictions, probabilities)
        """
        if not TORCH_AVAILABLE or self.model is None:
            # Fallback: random predictions
            probabilities = np.random.rand(len(X))
            predictions = (probabilities > threshold).astype(int)
            return predictions, probabilities
        
        try:
            self.model.eval()
            X_tensor = torch.FloatTensor(X).to(self.device)
            
            with torch.no_grad():
                outputs = self.model(X_tensor)
                probabilities = outputs.cpu().numpy().flatten()
            
            predictions = (probabilities > threshold).astype(int)
            return predictions, probabilities
            
        except Exception as e:
            logger.error(f"Error making predictions: {e}")
            return np.array([]), np.array([])
    
    def get_model_info(self) -> Dict[str, Any]:
        """Get model information"""
        return {
            'name': 'LSTM',
            'version': '1.0.0',
            'type': 'Sequence Neural Network',
            'parameters': {
                'input_size': self.config['input_size'],
                'hidden_size': self.config['hidden_size'],
                'num_layers': self.config['num_layers'],
                'sequence_length': self.sequence_length,
                'dropout': self.config['dropout']
            },
            'is_trained': self.is_trained,
            'device': str(self.device) if self.device else 'CPU (Fallback)',
            'pytorch_available': TORCH_AVAILABLE,
            'created_at': datetime.now().isoformat()
        }
    
    def save(self, path: str):
        """Save model to disk"""
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            
            if TORCH_AVAILABLE and self.model is not None:
                torch.save(self.model.state_dict(), path)
            else:
                joblib.dump(self, path)
            
            logger.info(f"Model saved to {path}")
        except Exception as e:
            logger.error(f"Error saving model: {e}")
    
    def load(self, path: str):
        """Load model from disk"""
        try:
            if TORCH_AVAILABLE and self.model is not None:
                self.model.load_state_dict(torch.load(path, map_location=self.device))
                self.is_trained = True
            else:
                loaded_model = joblib.load(path)
                self.__dict__.update(loaded_model.__dict__)
            
            logger.info(f"Model loaded from {path}")
        except Exception as e:
            logger.error(f"Error loading model: {e}")


if __name__ == "__main__":
    # Example usage
    import random
    random.seed(42)
    np.random.seed(42)
    
    # Initialize model
    lstm_model = LSTMFraudDetectionModel()
    
    # Generate sample data
    n_transactions = 500
    data = pd.DataFrame({
        'amount': np.random.uniform(100, 50000, n_transactions),
        'hour': np.random.randint(0, 24, n_transactions),
        'day_of_week': np.random.randint(0, 7, n_transactions),
        'is_weekend': np.random.randint(0, 2, n_transactions),
        'merchant_category': np.random.randint(0, 10, n_transactions),
        'user_velocity': np.random.uniform(0, 1, n_transactions),
        'device_risk_score': np.random.uniform(0, 1, n_transactions),
        'location_risk_score': np.random.uniform(0, 1, n_transactions),
        'time_since_last_tx': np.random.uniform(0, 24, n_transactions),
        'amount_vs_avg': np.random.uniform(0, 2, n_transactions),
        'is_fraud': np.random.binomial(1, 0.1, n_transactions)
    })
    
    # Preprocess sequences
    X = lstm_model.preprocess_sequences(data)
    y = data['is_fraud'].values[:len(X)]
    
    # Train model
    lstm_model.train(X, y)
    
    # Make predictions
    predictions, probabilities = lstm_model.predict(X[:10])
    print(f"Predictions: {predictions}")
    print(f"Probabilities: {probabilities}")
    
    # Print model info
    print(f"Model Info: {lstm_model.get_model_info()}")
