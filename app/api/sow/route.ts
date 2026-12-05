import { NextResponse } from 'next/server';
import slugify from 'slugify';
import { confirmAgreementInsert } from '../../lib/agreementInsertRetry';
// ✅ FIX 1: Use the relative path we know works
// ✅ FIX 2: Use "createClient" (because that is what we named the export in supabaseServer.ts)
import { createClient } from '../../supabaseServer';

export async function POST(req: Request) {
  try {
    const supabase = createClient();

    // ✅ Get logged-in user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (!user || userError) {
      return NextResponse.json(
        { error: 'Not authenticated. Please log in first.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    // Callers must retain this UUID until the original save is confirmed.
    // No current app caller uses this legacy endpoint; fail closed for old clients.
    if (!body || typeof body !== 'object' || typeof body.request_id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.request_id)) {
      return NextResponse.json({ error: 'A stable request_id (UUID v4) is required. Reuse it when retrying this save.' }, { status: 400 });
    }

    const slug =
      slugify(body.client_name || 'client', { lower: true }) +
      '-' +
      Math.random().toString(36).substring(2, 6);

    const cleanedMilestones = Array.isArray(body.milestones)
      ? body.milestones
          .filter((m: any) => m.due_date || m.amount)
          .map((m: any) => ({
            due_date: m.due_date || '',
            amount: parseFloat(m.amount || '0') || 0,
            status: m.status || 'due',
          }))
      : [];

    const payload = {
      id: body.request_id,
      user_id: user.id, // ⭐ THE BIG CHANGE: Linking the user!
      client_name: body.client_name || '',
      project_scope: body.project_scope || '',
      timeline: body.timeline || '',
      total_amount: parseFloat(body.total_amount || '0') || 0,
      currency: body.currency || 'USD',
      email: body.email || '',
      milestones: cleanedMilestones,
      slug,
    };

    let data;
    try {
      data = await confirmAgreementInsert(supabase, payload);
    } catch (error: any) {
      if (error?.code === '23514') {
        return NextResponse.json({ error: 'Free includes three currently saved agreements. Delete an eligible agreement or upgrade to save another.' }, { status: 409 });
      }
      return NextResponse.json({ error: 'Save could not be confirmed. Retry with the same request_id.' }, { status: 503 });
    }

    return NextResponse.json({ slug: data.slug }, { status: 200 });
  } catch (err: any) {
    console.error('❌ Server error:', err);
    return NextResponse.json(
      { error: 'Unexpected server error' },
      { status: 500 }
    );
  }
}