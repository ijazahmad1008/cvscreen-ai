import supabaseDb, { useSupabase } from '../supabase/db';
import fs from 'fs/promises';
import path from 'path';
import firebaseDb from '../firebase/db';

const remoteDb = () => useSupabase() ? supabaseDb : firebaseDb;
const useRemote = () => useSupabase() || String(process.env.DATA_DRIVER || 'json').trim().toLowerCase() === 'firebase';
const getPortalFile = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), 'storage', 'data'), 'portal.json');

export const DEFAULT_PORTAL_CONTENT = {
  announcements: [
    {
      id: 'ann_1',
      title: 'Spring 2026 Internship Applications Open',
      date: 'Dec 15, 2026',
      tag: 'Priority',
      detail: 'Submit your updated PDF or DOCX resume before the deadline to be included in the first review batch.',
    },
    {
      id: 'ann_2',
      title: 'Application Review & Shortlisting Schedule',
      date: 'Dec 22, 2026',
      tag: 'Update',
      detail: 'Shortlisted candidates will receive interview invitations via email and portal notifications.',
    },
  ],
  upcomingActivities: [
    {
      id: 'act_1',
      title: 'Live Career Q&A & Orientation Session',
      date: 'Dec 20, 2026',
      time: '3:00 PM PKT',
      mode: 'Online Webinar',
    },
    {
      id: 'act_2',
      title: 'Technical Interview Window',
      date: 'Dec 26 - Dec 30, 2026',
      time: '10:00 AM - 5:00 PM',
      mode: 'Remote / Hybrid',
    },
  ],
};

export const portalRepository = {
  async get() {
    if (useRemote()) {
      const parsed = await remoteDb().getSingleton('portal');
      if (parsed) {
        return {
          announcements: Array.isArray(parsed.announcements) ? parsed.announcements : DEFAULT_PORTAL_CONTENT.announcements,
          upcomingActivities: Array.isArray(parsed.upcomingActivities) ? parsed.upcomingActivities : DEFAULT_PORTAL_CONTENT.upcomingActivities,
        };
      }
      return {
        announcements: [...DEFAULT_PORTAL_CONTENT.announcements],
        upcomingActivities: [...DEFAULT_PORTAL_CONTENT.upcomingActivities],
      };
    }
    try {
      const raw = await fs.readFile(getPortalFile(), 'utf8');
      const parsed = JSON.parse(raw);
      return {
        announcements: Array.isArray(parsed.announcements) ? parsed.announcements : DEFAULT_PORTAL_CONTENT.announcements,
        upcomingActivities: Array.isArray(parsed.upcomingActivities) ? parsed.upcomingActivities : DEFAULT_PORTAL_CONTENT.upcomingActivities,
      };
    } catch {
      return {
        announcements: [...DEFAULT_PORTAL_CONTENT.announcements],
        upcomingActivities: [...DEFAULT_PORTAL_CONTENT.upcomingActivities],
      };
    }
  },

  async save(content) {
    const data = {
      announcements: Array.isArray(content.announcements) ? content.announcements : [],
      upcomingActivities: Array.isArray(content.upcomingActivities) ? content.upcomingActivities : [],
      updatedAt: new Date().toISOString(),
    };
    if (useRemote()) {
      return remoteDb().saveSingleton('portal', data);
    }
    const portalFile = getPortalFile();
    await fs.mkdir(path.dirname(portalFile), { recursive: true });
    const tmp = `${portalFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmp, portalFile);
    return data;
  },
};

export default portalRepository;
