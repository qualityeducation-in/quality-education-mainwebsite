-- update49.sql
-- Ad Report, detail list: every visit from an ad link with its time, page and device, and, once the visitor has
-- logged in or created a profile, the student's name, mobile and what was bought.
-- A visitor who never logs in stays unnamed: a website cannot know the name or number of such a visitor.
-- Run once in Supabase > SQL Editor. Safe to run again. Needs update48.sql.

alter table public.ad_visits add column if not exists device text not null default '';

-- Same as ad_visit (update48.sql) and also keeps the kind of device: mobile, tablet or desktop.
-- ad_visit stays in place for browsers that still hold the older website files.
create or replace function public.ad_hit(p_vid text, p_source text, p_medium text, p_campaign text, p_page text, p_device text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_source text := left(lower(btrim(coalesce(p_source, ''))), 40);
  v_campaign text := left(btrim(coalesce(p_campaign, '')), 80);
begin
  if p_vid is null or p_vid !~ '^[A-Za-z0-9_-]{12,40}$' then return; end if;
  if v_source !~ '^[a-z0-9_.-]{1,40}$' then return; end if;
  if v_campaign !~ '^[A-Za-z0-9 _.+-]{0,80}$' then v_campaign := ''; end if;
  if (select count(*) from public.ad_visits where created_at > now() - interval '1 minute') > 600 then return; end if;
  insert into public.ad_visits (vid, source, medium, campaign, page, device, student_id)
  values (p_vid, v_source,
          case when coalesce(p_medium, '') ~ '^[A-Za-z0-9 _.+-]{0,40}$' then coalesce(p_medium, '') else '' end,
          v_campaign,
          case when coalesce(p_page, '') ~ '^[a-z0-9-]{0,40}$' then coalesce(p_page, '') else '' end,
          case when p_device in ('mobile', 'tablet', 'desktop') then p_device else '' end,
          (select s.id from public.students s where s.id = v_uid))
  on conflict (vid, source, campaign, day) do nothing;
end;
$$;
revoke all on function public.ad_hit(text, text, text, text, text, text) from public;
grant execute on function public.ad_hit(text, text, text, text, text, text) to anon, authenticated;

-- The detail list for the admin page: the newest visits first (at most p_limit, never more than 5000).
--   p_days     : last so many days (0 = all time)
--   p_source   : only this source, or '' for all
--   p_campaign : only this ad name; null for all ('' means the visits without an ad name)
--   p_known    : true = only visitors who logged in or created a profile
-- For a known visitor: name, mobile, city, state; "is_new" when the profile was created after coming from this ad;
-- "paid" is what the student paid online after that first visit (rupees) and "bought" the packages paid for.
create or replace function public.ad_visit_list(p_days int default 30, p_source text default '', p_campaign text default null,
                                                p_known boolean default false, p_limit int default 500)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from timestamptz := case when coalesce(p_days, 0) > 0 then now() - make_interval(days => p_days) else '-infinity'::timestamptz end;
  v_limit int := least(greatest(coalesce(p_limit, 500), 1), 5000);
  v_out json;
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  with v as (
    select a.* from public.ad_visits a
    where a.created_at >= v_from
      and (coalesce(p_source, '') = '' or a.source = p_source)
      and (p_campaign is null or a.campaign = p_campaign)
      and (not coalesce(p_known, false) or a.student_id is not null)
    order by a.created_at desc
    limit v_limit
  ),
  -- the first visit of each student for each campaign (over all time, so that "new" and "paid" do not depend on the period)
  firsts as (
    select a.source, a.campaign, a.student_id, min(a.created_at) as first_at
    from public.ad_visits a
    where a.student_id in (select student_id from v where student_id is not null)
    group by a.source, a.campaign, a.student_id
  )
  select coalesce(json_agg(json_build_object(
           'at', v.created_at, 'source', v.source, 'campaign', v.campaign, 'page', v.page, 'device', v.device,
           'visitor', right(v.vid, 6),
           'name', s.name, 'phone', s.phone, 'city', s.city, 'state', s.state,
           'is_new', s.id is not null and s.created_at >= f.first_at - interval '10 minutes',
           'paid', coalesce((select sum(o.amount) from public.ras_orders o
                             where o.student_id = s.id and o.status = 'paid' and o.paid_at >= f.first_at), 0),
           'bought', coalesce((select string_agg(distinct p.title, ', ')
                               from public.ras_orders o join public.ras_packages p on p.id = o.package_id
                               where o.student_id = s.id and o.status = 'paid' and o.paid_at >= f.first_at), '')
         ) order by v.created_at desc), '[]'::json)
  into v_out
  from v
  left join public.students s on s.id = v.student_id
  left join firsts f on f.source = v.source and f.campaign = v.campaign and f.student_id = v.student_id;
  return v_out;
end;
$$;
revoke all on function public.ad_visit_list(int, text, text, boolean, int) from public, anon;
grant execute on function public.ad_visit_list(int, text, text, boolean, int) to authenticated;
