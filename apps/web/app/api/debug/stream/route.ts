import { NextRequest } from 'next/server';
import { logStore, snapshot } from '../../../../lib/log/state';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest){
  const { clients, buffer } = logStore;
  const stream = new ReadableStream({
    start(controller){
      function send(e:any){ controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(e)}\n\n`)); }
      send({ hello:true, backlog: Math.min(buffer.length,200) });
      for(const e of snapshot(200)) send(e);
      const id = crypto.randomUUID();
      const sub = (e:string)=> controller.enqueue(new TextEncoder().encode(e));
      clients.set(id, { id, send: sub });
      const ping = setInterval(()=> controller.enqueue(new TextEncoder().encode(':keepalive\n\n')), 15000);
      (controller as any)._cleanup = ()=>{ clients.delete(id); clearInterval(ping); };
    },
    cancel(){ /* noop */ }
  });
  return new Response(stream, { headers:{ 'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive' } });
}
