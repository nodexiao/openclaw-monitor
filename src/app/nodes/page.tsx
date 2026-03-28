'use client';

import { useState, useEffect } from 'react';
import { Node, NodeType } from '@/lib/supabase';
import { RefreshCw, Plus, Trash2, Server, CheckCircle, XCircle, Clock, ExternalLink } from 'lucide-react';

const TYPE_LABELS: Record<NodeType, string> = {
  local: '本地虾',
  feishu: '飞书妙搭',
  yuanbao: '元宝',
};

const TYPE_COLORS: Record<NodeType, string> = {
  local: 'bg-blue-500',
  feishu: 'bg-purple-500',
  yuanbao: 'bg-orange-500',
};

export default function NodesPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newNode, setNewNode] = useState({ name: '', type: 'local' as NodeType, url: '' });
  const [checking, setChecking] = useState<string | null>(null);

  const fetchNodes = async () => {
    try {
      const res = await fetch('/api/nodes');
      const data = await res.json();
      setNodes(data.nodes || []);
    } catch (error) {
      console.error('Failed to fetch nodes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNodes();
    const interval = setInterval(fetchNodes, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAdd = async () => {
    if (!newNode.name || !newNode.url) return;
    
    try {
      await fetch('/api/nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newNode),
      });
      setNewNode({ name: '', type: 'local', url: '' });
      setShowAdd(false);
      fetchNodes();
    } catch (error) {
      console.error('Failed to add node:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该节点？')) return;
    
    try {
      await fetch(`/api/nodes?id=${id}`, { method: 'DELETE' });
      fetchNodes();
    } catch (error) {
      console.error('Failed to delete node:', error);
    }
  };

  const handleCheck = async (node: Node) => {
    setChecking(node.id);
    
    const startTime = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch(node.url, { method: 'HEAD', signal: controller.signal });
      clearTimeout(timeout);
      
      const responseTime = Date.now() - startTime;
      const version = res.headers.get('x-openclaw-version') || 'unknown';
      
      await fetch('/api/nodes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          nodeId: node.id, 
          status: res.ok ? 'online' : 'offline', 
          responseTime, 
          version 
        }),
      });
    } catch {
      await fetch('/api/nodes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: node.id, status: 'offline' }),
      });
    }
    
    setChecking(null);
    fetchNodes();
  };

  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return '-';
    return new Date(timestamp).toLocaleString('zh-CN', { hour12: false });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Server className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold">OpenClaw 节点监控</h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchNodes}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              <RefreshCw className="w-4 h-4" />
              刷新
            </button>
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-500 transition"
            >
              <Plus className="w-4 h-4" />
              添加节点
            </button>
          </div>
        </div>

        {showAdd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gray-900 p-6 rounded-xl w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">添加节点</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">节点名称</label>
                  <input
                    type="text"
                    value={newNode.name}
                    onChange={e => setNewNode({ ...newNode, name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 outline-none"
                    placeholder="例如：本地虾"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">节点类型</label>
                  <select
                    value={newNode.type}
                    onChange={e => setNewNode({ ...newNode, type: e.target.value as NodeType })}
                    className="w-full px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 outline-none"
                  >
                    <option value="local">本地虾</option>
                    <option value="feishu">飞书妙搭</option>
                    <option value="yuanbao">元宝</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">健康检查 URL</label>
                  <input
                    type="text"
                    value={newNode.url}
                    onChange={e => setNewNode({ ...newNode, url: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 outline-none"
                    placeholder="https://xxx.workers.dev/api/health"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowAdd(false)}
                    className="flex-1 px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleAdd}
                    className="flex-1 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-500 transition"
                  >
                    添加
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-4">
          {nodes.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Server className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无节点，点击添加按钮开始监控</p>
            </div>
          ) : (
            nodes.map(node => (
              <div
                key={node.id}
                className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-gray-700 transition"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${
                      node.status === 'online' ? 'bg-green-500' : 
                      node.status === 'checking' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'
                    }`} />
                    <div>
                      <h3 className="text-lg font-semibold">{node.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${TYPE_COLORS[node.type]} bg-opacity-20 text-white`}>
                          {TYPE_LABELS[node.type]}
                        </span>
                        <span className={`text-sm ${
                          node.status === 'online' ? 'text-green-500' : 
                          node.status === 'checking' ? 'text-yellow-500' : 'text-red-500'
                        }`}>
                          {node.status === 'online' ? '在线' : 
                           node.status === 'checking' ? '检测中' : '离线'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCheck(node)}
                      disabled={checking === node.id}
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition disabled:opacity-50"
                      title="立即检测"
                    >
                      <RefreshCw className={`w-4 h-4 ${checking === node.id ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleDelete(node.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-gray-800 rounded-lg transition"
                      title="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-800 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">最后心跳</p>
                    <p className="flex items-center gap-1 mt-1">
                      <Clock className="w-4 h-4 text-gray-400" />
                      {formatTime(node.last_heartbeat)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">响应时间</p>
                    <p className="mt-1">{node.response_time_ms ? `${node.response_time_ms}ms` : '-'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">版本</p>
                    <p className="mt-1">{node.version || '-'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">检查 URL</p>
                    <a 
                      href={node.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="mt-1 text-xs truncate block max-w-[200px] hover:text-blue-400 flex items-center gap-1"
                      title={node.url}
                    >
                      {node.url.substring(0, 30)}...
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <p className="text-center text-gray-600 text-sm mt-8">
          自动刷新间隔：10秒
        </p>
      </div>
    </div>
  );
}
