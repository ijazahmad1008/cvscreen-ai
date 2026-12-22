import { randomUUID } from 'node:crypto';
import { getPktYear } from '../../utils/timezone';

export const useSupabase = () => process.env.DATA_DRIVER?.trim().toLowerCase() === 'supabase';

async function request(path, method = 'GET', value, prefer) 


// URL AND Secret Key used  // used the project URL and secret key to connect our backend with Supabase.
  
{
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY?.trim();


  

  
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url || '') ||
      !(key?.startsWith('sb_secret_') || key?.startsWith('eyJ'))) {
    throw new Error('Check server SUPABASE_URL and SUPABASE_SECRET_KEY');
  }
  const binary = Buffer.isBuffer(value);


// API Key connections // used the API key to authenticate database requests.

  
  const headers = { apikey: key };



  
  
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
  if (prefer) headers.Prefer = prefer;
  if (value !== undefined) headers['Content-Type'] = binary ? 'application/octet-stream' : 'application/json';



  //Database Communication  // used the Fetch API to communicate with Supabase through HTTP requests.
  const response = await fetch(url + path, {
    method, headers, cache: 'no-store', redirect: 'error',
    body: binary ? value : JSON.stringify(value),
  });




  
  if (!response.ok) {
    const info = await response.json().catch(() => ({}));
    const code = String(info.code || '').replace(/[^A-Za-z0-9_]/g,'').slice(0,24);
    throw new Error('Supabase ' + method + ' ' + path.split('?')[0] + ' failed ' + response.status + ' ' + code);
  }
  if (method === 'GET' && path.startsWith('/storage/')) return Buffer.from(await response.arrayBuffer());
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}


//Database Table Selection  // The endpoint identifies the main database table.
const table = '/rest/v1/cvscreen_records';


const match = (kind, id) => table + '?' + new URLSearchParams({
  kind: 'eq.' + kind, ...(id == null ? {} : {id:'eq.' + id})
});
const row = (kind, data) => ({kind, id:String(data.id), data});
const now = () => new Date().toISOString();


//CRUD Operations

const db = {
  async getAll(kind) {
    const items = [];
    while (true) {
      const page = await request(match(kind) + '&select=data&order=id.asc&limit=200&offset=' + items.length);
      items.push(...page.map(r => r.data));
      if (page.length < 200) return items;
    }
  },
  async getById(kind, id) {
    if (!id) return null;
    return (await request(match(kind,id) + '&select=data'))[0]?.data || null;
  },
  async userByEmail(email) {
    const filter = new URLSearchParams({ 'data->>email': 'eq.' + email, limit:'1', select:'data' });
    return (await request(match('users') + '&' + filter))[0]?.data || null;
  },
  async find(kind, fn) { return (await this.getAll(kind)).filter(fn); },
  async findOne(kind, fn) { return (await this.getAll(kind)).find(fn) || null; },
  async insert(kind, item) {
    const data = {...item,id:String(item.id || randomUUID()),createdAt:item.createdAt || now()};
    await request(table,'POST',row(kind,data));
    return data;
  },
  async update(kind, id, patch) {
    if (!id) return null;
    return request('/rest/v1/rpc/cvscreen_change','POST',{
      p_kind:kind, p_id:String(id), p_patch:{...patch,updatedAt:now()}
    });
  },
  async remove(kind,id) {
    if (!id) return false;
    return (await request(match(kind,id),'DELETE',undefined,'return=representation')).length > 0;
  },
  async saveAll(kind, items) {
    if (!Array.isArray(items)) throw new TypeError('Expected records');
    const rows = items.map(item => row(kind,{...item,id:String(item.id || randomUUID())}));
    await request('/rest/v1/rpc/cvscreen_replace','POST',{p_kind:kind,p_rows:rows});
    return items;
  },
  async nextCounter(name='applications') {
    const year = getPktYear();
    const n = await request('/rest/v1/rpc/cvscreen_next','POST',{p_label:name+'-'+year});
    return 'APP-'+year+'-'+String(n).padStart(5,'0');
  },
  async getSingleton(name) { return this.getById('app_config',name); },
  async saveSingleton(name,item) {
    const data = {...item,updatedAt:now()};
    await request(table,'POST',{kind:'app_config',id:name,data},'resolution=merge-duplicates');
    return data;
  }
};
export default db;

const bucket = 'cvscreen-private';
const object = '/storage/v1/object/';
function fileKey(id) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error('Invalid CV id');
  return 'files/' + id;
}
export async function putCv(meta, bytes) {
  const key = fileKey(meta.id);
  await request(object+bucket+'/'+key,'POST',bytes);
  try { return await db.insert('cv_files',meta); }
  catch (err) {
    await request(object+bucket,'DELETE',{prefixes:[key]}).catch(() => {});
    throw err;
  }
}
export async function fetchCv(id) {
  const meta = await db.getById('cv_files',id);
  if (!meta) return null;
  const bytes = await request(object+'authenticated/'+bucket+'/'+fileKey(id));
  return {...meta,bytes,name:meta.cvName};
}
export async function removeCv(id) {
  await request(object+bucket,'DELETE',{prefixes:[fileKey(id)]});
  await db.remove('cv_files',id);
}
