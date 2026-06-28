import React, { useState, useEffect } from 'react';
import { X, Activity, Cpu, Database, GitBranch, Zap, Clock, TrendingUp } from 'lucide-react';

function PerformanceMetric({ icon: Icon, label, value, unit, trend, theme }) {
  return (
    <div
      style={{
        background: theme.cardBg,
        border: `1px solid ${theme.border}`,
        borderRadius: 8,
        padding: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          background: `${theme.accent}22`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: theme.accent,
        }}
      >
        <Icon size={18} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 11, color: theme.textMuted, marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: theme.text }}>
          {value} <span style={{ fontSize: 12, fontWeight: 400, color: theme.textMuted }}>{unit}</span>
        </div>
      </div>
      {trend && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            color: trend > 0 ? theme.success : theme.error,
          }}
        >
          <TrendingUp size={12} style={{ transform: trend > 0 ? 'rotate(0deg)' : 'rotate(180deg)' }} />
          {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

function PerformanceChart({ data, theme }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  return (
    <div
      style={{
        height: 60,
        display: 'flex',
        alignItems: 'flex-end',
        gap: 2,
        padding: 8,
        background: theme.inputBg,
        borderRadius: 6,
        border: `1px solid ${theme.border}`,
      }}
    >
      {data.map((value, idx) => {
        const height = ((value - min) / range) * 100;
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              height: `${Math.max(height, 5)}%`,
              background: theme.accent,
              borderRadius: 2,
              opacity: 0.6 + (idx / data.length) * 0.4,
              transition: 'height 0.3s ease',
            }}
          />
        );
      })}
    </div>
  );
}

export default function PerformanceDashboard({ theme, onClose }) {
  const [metrics, setMetrics] = useState({
    apiResponseTime: 0,
    memoryUsage: 0,
    gitOperations: 0,
    websocketMessages: 0,
    ragQueryTime: 0,
    activeConnections: 0,
  });

  const [history, setHistory] = useState({
    apiResponseTime: Array(20).fill(0),
    memoryUsage: Array(20).fill(0),
    ragQueryTime: Array(20).fill(0),
  });

  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate metrics (in production, these would come from the backend)
      setMetrics(prev => ({
        apiResponseTime: Math.round(50 + Math.random() * 100),
        memoryUsage: Math.round(100 + Math.random() * 200),
        gitOperations: prev.gitOperations + Math.floor(Math.random() * 3),
        websocketMessages: prev.websocketMessages + Math.floor(Math.random() * 5),
        ragQueryTime: Math.round(100 + Math.random() * 200),
        activeConnections: Math.floor(1 + Math.random() * 4),
      }));

      setHistory(prev => ({
        apiResponseTime: [...prev.apiResponseTime.slice(1), 50 + Math.random() * 100],
        memoryUsage: [...prev.memoryUsage.slice(1), 100 + Math.random() * 200],
        ragQueryTime: [...prev.ragQueryTime.slice(1), 100 + Math.random() * 200],
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        width: 400,
        height: '100vh',
        background: theme.bg,
        borderLeft: `1px solid ${theme.border}`,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1000,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: 16,
          borderBottom: `1px solid ${theme.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={20} color={theme.accent} />
          <span style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>
            Performance Dashboard
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: theme.textMuted,
            cursor: 'pointer',
            padding: 4,
            borderRadius: 4,
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = `${theme.border}22`;
            e.currentTarget.style.color = theme.text;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = theme.textMuted;
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: 16, overflow: 'auto', flex: 1 }}>
        {/* API Performance */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text, marginBottom: 12 }}>
            API Performance
          </div>
          <PerformanceMetric
            icon={Zap}
            label="Avg Response Time"
            value={metrics.apiResponseTime}
            unit="ms"
            trend={-5}
            theme={theme}
          />
          <div style={{ marginTop: 8 }}>
            <PerformanceChart data={history.apiResponseTime} theme={theme} />
          </div>
        </div>

        {/* Memory Usage */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text, marginBottom: 12 }}>
            Memory Usage
          </div>
          <PerformanceMetric
            icon={Cpu}
            label="Memory Used"
            value={metrics.memoryUsage}
            unit="MB"
            trend={2}
            theme={theme}
          />
          <div style={{ marginTop: 8 }}>
            <PerformanceChart data={history.memoryUsage} theme={theme} />
          </div>
        </div>

        {/* RAG Performance */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text, marginBottom: 12 }}>
            RAG Performance
          </div>
          <PerformanceMetric
            icon={Database}
            label="Query Time"
            value={metrics.ragQueryTime}
            unit="ms"
            trend={-8}
            theme={theme}
          />
          <div style={{ marginTop: 8 }}>
            <PerformanceChart data={history.ragQueryTime} theme={theme} />
          </div>
        </div>

        {/* Operations */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text, marginBottom: 12 }}>
            Operations
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <PerformanceMetric
              icon={GitBranch}
              label="Git Operations"
              value={metrics.gitOperations}
              unit="total"
              theme={theme}
            />
            <PerformanceMetric
              icon={Clock}
              label="WebSocket Msgs"
              value={metrics.websocketMessages}
              unit="total"
              theme={theme}
            />
          </div>
        </div>

        {/* Connections */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text, marginBottom: 12 }}>
            Connections
          </div>
          <PerformanceMetric
            icon={Activity}
            label="Active Connections"
            value={metrics.activeConnections}
            unit="count"
            theme={theme}
          />
        </div>

        {/* System Status */}
        <div
          style={{
            padding: 12,
            background: `${theme.success}11`,
            border: `1px solid ${theme.success}44`,
            borderRadius: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: theme.success,
                animation: 'pulse 2s infinite',
              }}
            />
            <span style={{ fontSize: 12, color: theme.success }}>
              All systems operational
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
