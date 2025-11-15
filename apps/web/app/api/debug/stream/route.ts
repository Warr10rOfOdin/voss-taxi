import { NextRequest } from 'next/server';
import { snapshot, sseRegister, sseUnregister } from '../../../../lib/log/state';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest){
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    start(controller){
      const send = (s: string) => controller.enqueue(enc.encode(s));
      // initial snapshot
      send(`data: ${JSON.stringify({ hello: true, backlog: snapshot(200).length })}\n\n`);
      for (const e of snapshot(200)) send(`data: ${JSON.stringify(e)}\n\n`);
      // live
      const id = sseRegister(send);
      const ping = setInterval(() => send(':keepalive\n\n'), 15000);
      (controller as any)._cleanup = () => { clearInterval(ping); sseUnregister(id); };
    },
    cancel(){ const fn = (this as any)._cleanup; if (fn) fn(); }
  });
  return new Response(stream, { headers:{ 'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive' } });
}
