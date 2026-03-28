import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type NodeType = 'local' | 'feishu' | 'yuanbao';
export type NodeStatus = 'online' | 'offline' | 'checking';

export interface Node {
  id: string;
  name: string;
  type: NodeType;
  url: string;
  status: NodeStatus;
  last_heartbeat: string | null;
  response_time_ms: number | null;
  version: string | null;
  created_at: string;
}

export interface Heartbeat {
  id: string;
  node_id: string;
  status: NodeStatus;
  response_time_ms: number | null;
  error_message: string | null;
  created_at: string;
}

export async function getNodes(): Promise<Node[]> {
  const { data, error } = await supabase
    .from('nodes')
    .select('*')
    .order('created_at', { ascending: true });
  
  if (error) throw error;
  return data || [];
}

export async function addNode(node: { name: string; type: NodeType; url: string }) {
  const { data, error } = await supabase
    .from('nodes')
    .insert(node)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateNodeStatus(
  id: string, 
  status: NodeStatus, 
  responseTimeMs?: number, 
  version?: string
) {
  const { error } = await supabase
    .from('nodes')
    .update({
      status,
      last_heartbeat: new Date().toISOString(),
      response_time_ms: responseTimeMs,
      version,
    })
    .eq('id', id);
  
  if (error) throw error;
}

export async function deleteNode(id: string) {
  const { error } = await supabase
    .from('nodes')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

export async function recordHeartbeat(
  nodeId: string, 
  status: NodeStatus, 
  responseTimeMs?: number, 
  errorMessage?: string
) {
  const { error } = await supabase
    .from('heartbeats')
    .insert({
      node_id: nodeId,
      status,
      response_time_ms: responseTimeMs,
      error_message: errorMessage,
    });
  
  if (error) throw error;
}
