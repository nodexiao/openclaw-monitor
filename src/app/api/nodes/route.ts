import { NextResponse } from 'next/server';
import { getNodes, addNode, updateNodeStatus, deleteNode } from '@/lib/supabase';

export async function GET() {
  try {
    const nodes = await getNodes();
    return NextResponse.json({ nodes });
  } catch (error) {
    console.error('Get nodes error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, type, url } = body;
    
    if (!name || !type || !url) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    const node = await addNode({ name, type, url });
    return NextResponse.json({ node });
  } catch (error) {
    console.error('Add node error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { nodeId, status, responseTime, version } = body;
    
    if (!nodeId || !status) {
      return NextResponse.json({ error: 'Missing nodeId or status' }, { status: 400 });
    }
    
    await updateNodeStatus(nodeId, status, responseTime, version);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update node error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Missing node id' }, { status: 400 });
    }
    
    await deleteNode(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete node error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
