import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Progress, Table, Tag, Button, Space, Modal, Descriptions, Spin, Alert } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Models = () => {
  const [selectedModel, setSelectedModel] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch models data from API
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true);
        setError(null);
        // Try the primary endpoint first, then fallback
        let response = await fetch('http://localhost:8000/api/models/status').catch(() => null);
        
        if (!response) {
          // Fallback to alternative endpoint
          response = await fetch('http://localhost:8000/models/status');
        }
        
        if (!response || !response.ok) {
          throw new Error(`API error: ${response ? response.status : 'No response'}`);
        }
        
        const data = await response.json();
        
        // Transform API response to table format
        const formattedModels = Array.isArray(data) ? data : (data.models || data || []);
        
        const tableModels = formattedModels.map((model, index) => {
          // Parse percentage values (remove '%' if present)
          const parsePercent = (value) => {
            if (typeof value === 'string') {
              return parseFloat(value.replace('%', ''));
            }
            return value;
          };
          
          // Parse latency (remove 'ms' if present)
          const parseLatency = (value) => {
            if (typeof value === 'string') {
              return parseFloat(value.replace('ms', ''));
            }
            return value;
          };
          
          return {
            key: String(index + 1),
            name: model.name || 'Unknown',
            version: model.version || '1.0.0',
            status: model.status || 'active',
            accuracy: parsePercent(model.accuracy || 0),
            precision: parsePercent(model.precision || 0),
            recall: parsePercent(model.recall || 0),
            f1Score: parsePercent(model.f1_score || model.f1Score || 0),
            lastTrained: model.last_trained || model.lastTrained || new Date().toLocaleString(),
            trainingTime: model.training_time || model.trainingTime || 'N/A',
            predictions: model.total_predictions || model.predictions || 0,
            errors: model.errors || 0,
            latency: parseLatency(model.average_latency || model.latency || 0),
            details: model.details || {},
            type: model.type || 'Model'
          };
        });
        
        setModels(tableModels);
      } catch (err) {
        console.error('Error fetching models:', err);
        setError(`Failed to load models: ${err.message}`);
        // Show fallback data on error
        setModels([]);
      } finally {
        setLoading(false);
      }
    };

    fetchModels();
    
    // Refresh models every 30 seconds
    const interval = setInterval(fetchModels, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const performanceData = [
    { date: '2024-01-01', accuracy: 94.2, precision: 91.8, recall: 88.5 },
    { date: '2024-01-02', accuracy: 94.5, precision: 92.1, recall: 89.1 },
    { date: '2024-01-03', accuracy: 94.8, precision: 92.3, recall: 89.5 },
    { date: '2024-01-04', accuracy: 95.1, precision: 92.8, recall: 90.2 },
    { date: '2024-01-05', accuracy: 95.4, precision: 93.2, recall: 90.8 },
    { date: '2024-01-06', accuracy: 95.7, precision: 93.5, recall: 91.2 },
    { date: '2024-01-07', accuracy: 96.0, precision: 94.0, recall: 91.8 },
  ];

  const columns = [
    {
      title: 'Model Name',
      dataIndex: 'name',
      key: 'name',
      render: (name) => <strong>{name}</strong>,
    },
    {
      title: 'Version',
      dataIndex: 'version',
      key: 'version',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = {
          active: 'green',
          training: 'blue',
          inactive: 'gray',
          error: 'red',
        };
        return <Tag color={colors[status]}>{status.toUpperCase()}</Tag>;
      },
    },
    {
      title: 'Accuracy',
      dataIndex: 'accuracy',
      key: 'accuracy',
      render: (accuracy) => (
        <div>
          <Progress
            percent={accuracy}
            size="small"
            status={accuracy > 95 ? 'success' : accuracy > 90 ? 'normal' : 'exception'}
          />
          <span style={{ marginLeft: 8 }}>{accuracy}%</span>
        </div>
      ),
    },
    {
      title: 'F1 Score',
      dataIndex: 'f1Score',
      key: 'f1Score',
      render: (score) => `${score}%`,
    },
    {
      title: 'Latency (ms)',
      dataIndex: 'latency',
      key: 'latency',
      render: (latency) => (
        <span className={latency < 50 ? 'risk-score-low' : latency < 100 ? 'risk-score-medium' : 'risk-score-high'}>
          {latency}ms
        </span>
      ),
    },
    {
      title: 'Predictions',
      dataIndex: 'predictions',
      key: 'predictions',
      render: (predictions) => predictions.toLocaleString(),
    },
    {
      title: 'Errors',
      dataIndex: 'errors',
      key: 'errors',
      render: (errors) => (
        <span className={errors < 5 ? 'risk-score-low' : errors < 10 ? 'risk-score-medium' : 'risk-score-high'}>
          {errors}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => {
              setSelectedModel(record);
              setIsModalVisible(true);
            }}
          >
            Details
          </Button>
          <Button
            type="link"
            icon={record.status === 'active' ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
          >
            {record.status === 'active' ? 'Pause' : 'Start'}
          </Button>
          <Button
            type="link"
            icon={<ReloadOutlined />}
            disabled={record.status === 'training'}
          >
            Retrain
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}
      
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Active Models"
              value={models.filter(m => m.status === 'active').length}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Training Models"
              value={models.filter(m => m.status === 'training').length}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Average Accuracy"
              value={models.length > 0 ? (models.reduce((sum, m) => sum + m.accuracy, 0) / models.length).toFixed(1) : 0}
              precision={1}
              suffix="%"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Average Latency"
              value={models.length > 0 ? (models.reduce((sum, m) => sum + m.latency, 0) / models.length).toFixed(1) : 0}
              precision={1}
              suffix="ms"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24}>
          <Card title="Model Performance Over Time" size="small">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" stroke="#52c41a" strokeWidth={2} name="Accuracy %" />
                <Line type="monotone" dataKey="precision" stroke="#1890ff" strokeWidth={2} name="Precision %" />
                <Line type="monotone" dataKey="recall" stroke="#faad14" strokeWidth={2} name="Recall %" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Card title="Model Management">
        <Space style={{ marginBottom: 16 }}>
          <Button type="primary">Deploy New Model</Button>
          <Button>Bulk Retrain</Button>
          <Button>Export Models</Button>
          <Button onClick={() => window.location.reload()}>Refresh</Button>
        </Space>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <Spin size="large" tip="Loading models..." />
          </div>
        ) : models.length === 0 ? (
          <Alert message="No models available" type="info" showIcon />
        ) : (
          <Table
            columns={columns}
            dataSource={models}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} models`,
            }}
            scroll={{ x: 1200 }}
          />
        )}
      </Card>

      <Modal
        title="Model Details"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsModalVisible(false)}>
            Close
          </Button>,
          <Button key="retrain" type="primary" icon={<ReloadOutlined />}>
            Retrain Model
          </Button>,
        ]}
        width={800}
      >
        {selectedModel && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="Model Name" span={2}>
                {selectedModel.name}
              </Descriptions.Item>
              <Descriptions.Item label="Type">
                {selectedModel.type}
              </Descriptions.Item>
              <Descriptions.Item label="Version">
                {selectedModel.version}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={selectedModel.status === 'active' ? 'green' : selectedModel.status === 'training' ? 'blue' : 'gray'}>
                  {selectedModel.status.toUpperCase()}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Accuracy">
                <Progress percent={selectedModel.accuracy} size="small" />
                <span style={{ marginLeft: 8 }}>{selectedModel.accuracy}%</span>
              </Descriptions.Item>
              <Descriptions.Item label="Precision">
                {selectedModel.precision}%
              </Descriptions.Item>
              <Descriptions.Item label="Recall">
                {selectedModel.recall}%
              </Descriptions.Item>
              <Descriptions.Item label="F1 Score">
                {selectedModel.f1Score}%
              </Descriptions.Item>
              <Descriptions.Item label="Latency">
                <span className={selectedModel.latency < 50 ? 'risk-score-low' : selectedModel.latency < 100 ? 'risk-score-medium' : 'risk-score-high'}>
                  {selectedModel.latency}ms
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Predictions">
                {selectedModel.predictions.toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Errors">
                <span className={selectedModel.errors < 5 ? 'risk-score-low' : selectedModel.errors < 10 ? 'risk-score-medium' : 'risk-score-high'}>
                  {selectedModel.errors}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Last Trained">
                {selectedModel.lastTrained}
              </Descriptions.Item>
              <Descriptions.Item label="Training Time">
                {selectedModel.trainingTime}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 16 }}>
              <h4>Model Configuration</h4>
              <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, overflow: 'auto' }}>
                {JSON.stringify({
                  algorithm: selectedModel.name,
                  type: selectedModel.type,
                  version: selectedModel.version,
                  // Show LSTM-specific details if available
                  ...(selectedModel.details && Object.keys(selectedModel.details).length > 0 ? {
                    model_specific_details: selectedModel.details
                  } : {
                    parameters: {
                      learning_rate: 0.1,
                      max_depth: 6,
                      n_estimators: 100,
                      random_state: 42
                    },
                    features: 20,
                    training_samples: 100000,
                    validation_samples: 20000
                  })
                }, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Models;
