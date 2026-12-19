import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { usersRepository } from '@/lib/repositories';
import { cleanText } from '@/lib/security/sanitize';
import { getSmtpConfig, saveSmtpConfig } from '@/lib/services/mailer';

export async function GET() {
  try {
    const user = await requireRole(['hr']);
    const smtp = await getSmtpConfig();
    return NextResponse.json({
      settings: {
        name: user.name || '',
        email: user.email || '',
        role: user.role,
        notifications: {
          inApp: user.preferences?.notifications?.inApp !== false,
          email: user.preferences?.notifications?.email !== false,
        },
        smtp: {
          configured: smtp.configured,
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
          user: smtp.user,
          from: smtp.from,
        },
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: error.status || 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await requireRole(['hr']);
    const body = await request.json();

    if (body?.smtp) {
      const savedSmtp = await saveSmtpConfig({
        host: cleanText(body.smtp.host, 200),
        port: Number(body.smtp.port || 587),
        secure: body.smtp.secure === true,
        user: cleanText(body.smtp.user, 254),
        pass: typeof body.smtp.pass === 'string' ? body.smtp.pass : '',
        from: cleanText(body.smtp.from, 254),
      });
      return NextResponse.json({ smtp: savedSmtp, message: 'Email (SMTP) settings saved.' });
    }

    const name = cleanText(body?.name, 100);
    const notifications = body?.notifications;
    if (!name.trim()) return NextResponse.json({ error: 'Display name is required.' }, { status: 400 });
    if (!notifications || typeof notifications.inApp !== 'boolean' || typeof notifications.email !== 'boolean') {
      return NextResponse.json({ error: 'Choose valid notification preferences.' }, { status: 400 });
    }
    const updated = await usersRepository.update(user.id, {
      name,
      preferences: { ...(user.preferences || {}), notifications },
    });
    return NextResponse.json({ settings: { name: updated.name, email: updated.email, role: updated.role, notifications } });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not save settings.' }, { status: error.status || 500 });
  }
}
