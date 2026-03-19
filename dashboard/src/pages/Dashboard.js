import React from 'react';
import { Row, Col, Card, Statistic, Table, Alert, Spin, Progress, Tag } from 'antd';
import { 
  ArrowUpOutlined, 
  ArrowDownOutlined, 
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  BrainOutlined
} from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

const Dashboard = () => {
  // Mock data - in real app, this would come from API
  const stats = [
    {
      title: 'Total Transactions',
      value: 12543,
      precision: 0,
      valueStyle: { color: '#1890ff' },
      prefix: <ArrowUpOutlined />,
    },
    {
      title: 'Fraud Detected',
      value: 89,
      precision: 0,
      valueStyle: { color: '#cf1322' },
      prefix: <ExclamationCircleOutlined />,
    },
    {
      title: 'Blocked Transactions',
      value: 67,
      precision: 0,
      valueStyle: { color: '#cf1322' },
      prefix: <ArrowDownOutlined />,
    },
    {
      title: 'Challenged Transactions',
      value: 156,
      precision: 0,
      valueStyle: { color: '#faad14' },
      prefix: <ClockCircleOutlined />,
    },
    {
      title: 'False Positives',
      value: 12,
      precision: 0,
      valueStyle: { color: '#52c41a' },
      prefix: <CheckCircleOutlined />,
    },
    {
      title: 'Accuracy Rate',
      value: 98.5,
      precision: 1,
      suffix: '%',
      valueStyle: { color: '#52c41a' },
      prefix: <CheckCircleOutlined />,
    },
  ];

  const fraudTrendData = [
    { time: '00:00', fraud: 2, normal: 45 },
    { time: '04:00', fraud: 1, normal: 23 },
    { time: '08:00', fraud: 3, normal: 67 },
    { time: '12:00', fraud: 5, normal: 89 },
    { time: '16:00', fraud: 4, normal: 78 },
    { time: '20:00', fraud: 6, normal: 92 },
  ];

  const decisionData = [
    { name: 'Allowed', value: 12300, color: '#52c41a' },
    { name: 'Challenged', value: 156, color: '#faad14' },
    { name: 'Blocked', value: 67, color: '#cf1322' },
  ];

  // Model performance data
  const modelPerformanceData = [
    { model: 'XGBoost', accuracy: 94.5, precision: 92.1, recall: 89.3, f1: 90.7 },
    { model: 'LSTM', accuracy: 91.2, precision: 88.5, recall: 92.1, f1: 90.3 },
    { model: 'LightGBM', accuracy: 93.8, precision: 91.5, recall: 88.7, f1: 90.1 },
    { model: 'Autoencoder', accuracy: 89.8, precision: 85.2, recall: 94.5, f1: 89.6 },
    { model: 'GNN', accuracy: 92.1, precision: 90.3, recall: 87.8, f1: 89.0 },
    { model: 'Ensemble', accuracy: 96.8, precision: 95.2, recall: 93.7, f1: 94.4 },
  ];

  // ML Models status
  const mlModels = [
    {
      id: 1,
      name: 'XGBoost',
      type: 'Gradient Boosting',
      status: 'Active',
      accuracy: 94.5,
      latency: '45ms',
      predictions: '12.5K',
      color: '#1890ff'
    },
    {
      id: 2,
      name: 'LSTM',
      type: 'Sequence Neural Network',
      status: 'Active',
      accuracy: 91.2,
      latency: '67ms',
      predictions: '12.5K',
      color: '#722ed1'
    },
    {
      id: 3,
      name: 'LightGBM',
      type: 'Fast Gradient Boosting',
      status: 'Active',
      accuracy: 93.8,
      latency: '38ms',
      predictions: '12.5K',
      color: '#13c2c2'
    },
    {
      id: 4,
      name: 'Autoencoder',
      type: 'Anomaly Detection',
      status: 'Active',
      accuracy: 89.8,
      latency: '52ms',
      predictions: '12.5K',
      color: '#eb2f96'
    },
    {
      id: 5,
      name: 'GNN',
      type: 'Graph Neural Network',
      status: 'Training',
      accuracy: 92.1,
      latency: '89ms',
      predictions: '12.5K',
      color: '#fa8c16'
    },
    {
      id: 6,
      name: 'Ensemble',
      type: 'Meta-Learner',
      status: 'Active',
      accuracy: 96.8,
      latency: '78ms',
      predictions: '12.5K',
      color: '#52c41a'
    }
  ];

  const recentTransactions = [
    {
      key: '1',
      transactionId: 'TXN123456789',
      amount: '₹15,000',
      merchant: 'Amazon India',
      riskScore: 0.85,
      decision: 'BLOCKED',
      time: '2 min ago',
    },
    {
      key: '2',
      transactionId: 'TXN123456790',
      amount: '₹2,500',
      merchant: 'Swiggy',
      riskScore: 0.25,
      decision: 'ALLOWED',
      time: '5 min ago',
    },
    {
      key: '3',
      transactionId: 'TXN123456791',
      amount: '₹50,000',
      merchant: 'Crypto Exchange',
      riskScore: 0.92,
      decision: 'CHALLENGED',
      time: '8 min ago',
    },
  ];

  const transactionColumns = [
    {
      title: 'Transaction ID',
      dataIndex: 'transactionId',
      key: 'transactionId',
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
    },
    {
      title: 'Merchant',
      dataIndex: 'merchant',
      key: 'merchant',
    },
    {
      title: 'Risk Score',
      dataIndex: 'riskScore',
      key: 'riskScore',
      render: (score) => (
        <span className={score > 0.7 ? 'risk-score-high' : score > 0.4 ? 'risk-score-medium' : 'risk-score-low'}>
          {(score * 100).toFixed(1)}%
        </span>
      ),
    },
    {
      title: 'Decision',
      dataIndex: 'decision',
      key: 'decision',
      render: (decision) => (
        <span className={`decision-${decision.toLowerCase()}`}>
          {decision}
        </span>
      ),
    },
    {
      title: 'Time',
      dataIndex: 'time',
      key: 'time',
    },
  ];

  return (
    <div>
      <Row gutter={[16, 16]}>
        {stats.map((stat, index) => (
          <Col xs={24} sm={12} lg={8} xl={4} key={index}>
            <Card>
              <Statistic
                title={stat.title}
                value={stat.value}
                precision={stat.precision}
                valueStyle={stat.valueStyle}
                prefix={stat.prefix}
                suffix={stat.suffix}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={16}>
          <Card title="Fraud Trend (Last 24 Hours)" size="small">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={fraudTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="fraud" stroke="#cf1322" strokeWidth={2} name="Fraud" />
                <Line type="monotone" dataKey="normal" stroke="#52c41a" strokeWidth={2} name="Normal" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Card title="Decision Distribution" size="small">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={decisionData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {decisionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="🧠 Model Performance Comparison" size="small">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modelPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="model" />
                <YAxis domain={[80, 100]} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#1890ff" name="Accuracy %" />
                <Bar dataKey="precision" fill="#52c41a" name="Precision %" />
                <Bar dataKey="recall" fill="#faad14" name="Recall %" />
                <Bar dataKey="f1" fill="#ff4d4f" name="F1 Score %" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="📊 ML Models Status" size="small">
            <Row gutter={[16, 16]}>
              {mlModels.map((model) => (
                <Col xs={24} sm={12} lg={8} key={model.id}>
                  <Card 
                    size="small" 
                    style={{ 
                      borderLeft: `4px solid ${model.color}`,
                      minHeight: '200px'
                    }}
                  >
                    <div style={{ marginBottom: 12 }}>
                      <h4 style={{ margin: '0 0 4px 0', color: model.color }}>
                        {model.name}
                      </h4>
                      <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                        {model.type}
                      </p>
                    </div>
                    
                    <div style={{ marginBottom: 12 }}>
                      <Tag 
                        color={model.status === 'Active' ? '#52c41a' : '#faad14'}
                      >
                        {model.status}
                      </Tag>
                    </div>

                    <div style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 4 }}>
                        <span>Accuracy</span>
                        <strong>{model.accuracy}%</strong>
                      </div>
                      <Progress 
                        percent={model.accuracy} 
                        strokeColor={model.color}
                        size="small"
                        format={(percent) => null}
                      />
                    </div>

                    <div style={{ marginBottom: 8, fontSize: '13px' }}>
                      <div style={{ color: '#666', marginBottom: 4 }}>
                        ⚡ Latency: <strong style={{ color: '#000' }}>{model.latency}</strong>
                      </div>
                      <div style={{ color: '#666' }}>
                        📌 Predictions: <strong style={{ color: '#000' }}>{model.predictions}</strong>
                      </div>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="Recent Transactions" size="small">
            <Table
              columns={transactionColumns}
              dataSource={recentTransactions}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Alert
            message="System Status"
            description="All systems operational. Last model update: 2 hours ago. Next scheduled retraining: 6 hours."
            type="success"
            showIcon
          />
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
