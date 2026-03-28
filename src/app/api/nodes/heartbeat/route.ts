import { NextResponse } from 'next/server';
import { getNodes, updateNodeStatus, recordHeartbeat } from '@/lib/supabase';

// 定时心跳检测 job（可由外部 cron 调用）
export async function POST() {
  try {
    const nodes = await getNodes();
    
    const results = await Promise.allSettled(
      nodes.map(async (node) => {
        const startTime = Date.now();
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 10000);
          
          const res = await fetch(node.url, { method: 'HEAD', signal: controller.signal });
          clearTimeout(timeout);
          
          const responseTime = Date.now() - startTime;
          const version = res.headers.get('x-openclaw-version') || 'unknown';
          const status = res.ok ? 'online' : 'offline';
          
          await updateNodeStatus(node.id, status, responseTime, version);
          await recordHeartbeat(node.id, status, responseTime);
          
          return { nodeId: node.id, status, responseTime };
        } catch (error) {
          await updateNodeStatus(node.id, 'offline');
          await recordHeartbeat(node.id, 'offline', undefined, String(error));
          
          return { nodeId: node.id, status: 'offline', error: String(error) };
        }
      })
    );
    
    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;
    
    return NextResponse.json({ 
      success: true, 
      total: nodes.length,
      succeeded,
      failed,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Heartbeat job error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
