import { readFileSync } from "node:fs";
import pg from 'pg';
import { active, load } from './keychain.js';

export const managed = () => process.env.STUDIO_DATABASE === 'supabase' || active('supabase');
export function createPool({ project, host, password }) {
  if (!/^[a-z]{20}$/.test(project) || !/^aws-\d+-ap-south-1\.pooler\.supabase\.com$/.test(host) ||
      !password) throw Error('Check the Supabase project settings.');
  const pool = new pg.Pool({
    host, port: 5432, user: 'fabri_runtime.' + project, password, database: 'postgres',
    ssl: { rejectUnauthorized: true, servername: host, ca: readFileSync(new URL('./supabase-ca.crt', import.meta.url)) }, max: 3,
    connectionTimeoutMillis: 6500, idleTimeoutMillis: 20000, query_timeout: 10000,
  });
  pool.on('error', () => console.warn('Studio database connection lost.'));
  return pool;
}

let connection;
export function store() {
  if (!managed()) throw Error('Supabase is disabled.');
  if (!connection) {
    const settings = active('supabase') ? load('supabase') : {
      project: process.env.SUPABASE_PROJECT_REF, host: process.env.SUPABASE_POOLER_HOST,
      password: process.env.STUDIO_DB_PASSWORD,
    };
    connection = repository(createPool(settings));
  }
  return connection;
}

export function repository(pool) {
  const rows = async (sql, args) => (await pool.query(sql, args)).rows;
  const first = async (...args) => (await rows(...args))[0];
  const projectFields = 'id as "_id", project, state, sort, revision, expires_at as "expiresAt", updated_at as "updatedAt"';
  const mediaFields = 'id as "_id", url, resource, mime as type, cloud_id as "cloudId", version, created_at as "createdAt"';
  const detailFields = 'request_id as "_id", details, created_at as "createdAt", receipt, email_copy as "emailCopy"';
  function unpack({details, ...record}) { return {...details, ...record}; }
  return {
    answers: () => rows('select key,entry,revision from fabri_private.assistant_knowledge order by key'),
    publishAnswer(key,revision,entry,actor) {
      // One statement keeps the revision check, write and activity record atomic.
      const change = revision === 0
        ? 'insert into fabri_private.assistant_knowledge(key,entry,revision) values($1,$2,$3::integer+1) on conflict do nothing'
        : 'update fabri_private.assistant_knowledge set entry=$2, revision=revision+1, updated_at=now() where key=$1 and revision=$3';
      return first(`with changed as (${change} returning key)
        insert into fabri_private.activity(actor,action,item) select $4,'Published assistant answer',key from changed returning id`,
        [key,entry,revision,actor]);
    },
    appendTurn(token,turn) {
      return first(`insert into fabri_private.assistant_chats as c(token_hash,consent_version,turns,needs_review)
        values($1,1,jsonb_build_array($2::jsonb),$3)
        on conflict(token_hash) do update set
          turns=case when c.turns @> jsonb_build_array(jsonb_build_object('id',$4::text)) then c.turns else c.turns || excluded.turns end,
          updated_at=now(),needs_review=c.needs_review or excluded.needs_review
        where not c.revoked and c.started_at > now()-interval '90 days' and jsonb_array_length(c.turns)<60 returning id`,
        [token,turn,turn.needsReview,turn.id]);
    },
    // Leave only a revocation marker so an in-flight write cannot recreate the conversation.
    forgetChat: token => rows(`insert into fabri_private.assistant_chats(token_hash,consent_version,revoked,turns)
      values($1,1,true,'[]') on conflict(token_hash) do update set turns='[]',revoked=true,needs_review=false`,[token]),
    conversations: (page,review) => rows(`select id,updated_at as "at",needs_review as "needsReview",
      jsonb_array_length(turns) as count, left(turns->-1->>'question',140) as preview,
      turns->-1->>'service' as service from fabri_private.assistant_chats
      where not revoked and started_at>now()-interval '90 days' and (not $1 or needs_review)
      order by updated_at desc,id limit 21 offset $2`,[review,page*20]),
    conversation: id => first(`select started_at as "at", turns from fabri_private.assistant_chats
      where id=$1 and not revoked and started_at>now()-interval '90 days'`,[id]),
    async healthy() { await rows('select 1 from fabri_private.portfolio limit 1'); return true; },
    addPageTotals(totals) {
      return rows(`insert into fabri_private.page_totals as counts(day,channel,total)
        select day,channel,total from jsonb_to_recordset($1::jsonb)
        as batch(day date,channel text,total bigint) order by day,channel
        on conflict(day,channel) do update set total=counts.total + excluded.total`, [JSON.stringify(totals)]);
    },
    recordAnalytics(visitor, events) {
      return rows(`insert into fabri_private.analytics_events(id,visitor,channel,action,choice)
        select id,$1::uuid,channel,action,choice from jsonb_to_recordset($2::jsonb)
        as batch(id uuid,channel text,action text,choice text)
        on conflict(id) do nothing`, [visitor,JSON.stringify(events)]);
    },
    async saveEnquiry(channel, { _id, receipt, emailCopy, createdAt, ...details }) {
      // A concurrent insert may commit while ON CONFLICT waits. Read the winner
      // in a separate statement with a fresh snapshot, without updating its data.
      const inserted = await first(`insert into fabri_private.enquiries
        (channel, request_id, details, receipt, email_copy, created_at) values ($1,$2,$3,$4,$5,$6)
        on conflict(channel,request_id) do nothing returning ${detailFields}`,
        [channel, _id, details, receipt, emailCopy, createdAt]);
      return unpack(inserted || await first(`select ${detailFields} from fabri_private.enquiries
        where channel=$1 and request_id=$2`, [channel, _id]));
    },
    mailStatus: (channel, id, state) => rows("update fabri_private.enquiries set email_copy=$3 where channel=$1 and request_id=$2 and email_copy='pending'", [channel,id,state]),
    async inbox(channel, receipt, page) {
      const data = await rows(`select ${detailFields} from fabri_private.enquiries
        where channel=$1 and ($2::text is null or receipt=$2) order by created_at desc, request_id limit 26 offset $3`,
        [channel,receipt || null,page*25]);
      return data.map(({_id,...item}) => unpack(item));
    },
    log: (actor,action,item) => rows('insert into fabri_private.activity(actor,action,item) values($1,$2,$3)', [actor,action,item]),
    logs: () => rows('select at,actor,action,item from fabri_private.activity order by at desc limit 100'),
    published: async () => (await rows("select project from fabri_private.portfolio where state='published' order by sort,id")).map(r=>r.project),
    projects: () => rows(`select ${projectFields} from fabri_private.portfolio where state<>'purged' order by sort,id`),
    project: id => first(`select ${projectFields} from fabri_private.portfolio where id=$1`,[id]),
    expired: () => rows("select id as \"_id\", revision from fabri_private.portfolio where state='bin' and expires_at<=now()"),
    async writeProject(id, previous, changes) {
      const row = {...previous, ...changes};
      const values = [id,row.project,row.state,row.sort,row.revision,row.expiresAt || null];
      if (!previous) return first('insert into fabri_private.portfolio(id,project,state,sort,revision,expires_at) values($1,$2,$3,$4,$5,$6) returning id',values);
      return first(`update fabri_private.portfolio set project=$2, state=$3, sort=$4, revision=$5, expires_at=$6, updated_at=now()
        where id=$1 and revision=$7 returning id`,[...values,previous.revision]);
    },
    addMedia: m => rows('insert into fabri_private.media(id,url,resource,mime,cloud_id,version) values($1,$2,$3,$4,$5,$6)',
      [m._id,m.url,m.resource,m.type,m.cloudId,m.version]),
    media: id => first(`select ${mediaFields} from fabri_private.media where id=$1`,[id]),
    validMedia: (url,resource) => first('select id from fabri_private.media where url=$1 and resource=$2',[url,resource]),
    used: (url,published=false) => first(`select id from fabri_private.portfolio where
      (not $2 or state='published') and $1 in (project->>'thumbnail',project->>'phone',project->>'scroll',project->>'video') limit 1`,[url,published]),
    markMedia: urls => rows(`update fabri_private.media set remove_if_unused=true where url=any($1) returning ${mediaFields}`,[urls]),
    staleMedia: () => rows(`select ${mediaFields} from fabri_private.media where remove_if_unused or created_at<now()-interval '30 days'`),
    deleteMedia: id => rows('delete from fabri_private.media where id=$1',[id]),
  };
}
