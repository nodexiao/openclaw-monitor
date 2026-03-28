-- OpenClaw 节点监控表
create table nodes (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null check (type in ('local', 'feishu', 'yuanbao')),
  url text not null,
  status text default 'offline' check (status in ('online', 'offline', 'checking')),
  last_heartbeat timestamptz,
  response_time_ms integer,
  version text,
  created_at timestamptz default now()
);

-- 心跳历史记录表
create table heartbeats (
  id uuid default gen_random_uuid() primary key,
  node_id uuid references(nodes) on delete cascade,
  status text not null check (status in ('online', 'offline')),
  response_time_ms integer,
  error_message text,
  created_at timestamptz default now()
);

-- 索引
create index idx_heartbeats_node_id on heartbeats(node_id);
create index idx_heartbeats_created_at on heartbeats(created_at);
