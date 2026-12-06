-- A news SMS is one SMS, whatever the team calls the news (owner, 2026-12-06: «push updates cleanly» — found
-- by supabase/tests/049_sms_one_segment.sql and 067_i18n.sql).
--
-- Test: supabase/tests/049_sms_one_segment.sql, supabase/tests/067_i18n.sql
--
-- TWO FAULTS, ONE MESSAGE. 0167 wrote «AgriZed: خبر جديد على زيتونتك: {title}. شوفو في زيتونتي.» — 49
-- characters before the title is even in it, against the 70 an Arabic SMS holds. The French was 68 before the
-- title, so it was two messages with an EMPTY one. And the title is free text the grove team types, so no
-- wording could have made the message safe on its own: «بدا الجني في ضيعة الوادي الأخضر هذا الصباح» is a
-- perfectly reasonable headline and three SMS to every holder of the offer.
--
-- SO BOTH HALVES ARE FIXED. The five bodies are shortened to at most 45 characters around the title, and the
-- title itself is cut to sms.news_title_max_chars (25) on its way into the SMS — 45 + 25 = 70, exactly one
-- message in any language. The push keeps the full title: it is not metered by the character.
--
-- THE CAP IS A SETTING, so it is the owner's; and because tests 049 and 067 read the same setting to build
-- their worst case, raising it past what the bodies can afford turns them red instead of turning a campaign
-- into three invoices.

insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('sms.news_title_max_chars', to_jsonb(25), 'integer', 'sms', 'أقصى طول لعنوان الخبر في الـSMS',
   'العنوان الأطول من هكّا يتقصّ بـ«…» في الـSMS برك (الإشعار ياخذ العنوان كامل). 70 حرف عربي = SMS واحد.', false, 5610)
on conflict (key) do nothing;

update public.message_templates set body_ar = 'AgriZed: زيتونتك: {title}. شوفها في زيتونتي.' where key = 'tree_news.sms';

update public.translations set value = to_jsonb(v.body)
from (values ('fr', 'AgriZed : olivier : {title}. Dans votre espace.'), ('de', 'AgriZed: Olivenbaum: {title}. Mehr im Bereich.'), ('it', 'AgriZed: olivo: {title}. Guarda nel tuo spazio.'), ('en', 'AgriZed: olive tree: {title}. See your space.')) as v (locale, body)
where translations.entity = 'message_template' and translations.entity_key = 'tree_news.sms'
  and translations.field = 'body' and translations.locale = v.locale;

CREATE OR REPLACE FUNCTION public.staff_publish_tree_news(p_id uuid, p_push boolean, p_sms boolean, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_row     public.tree_news;
  v_project public.projects;
  v_vars    jsonb;
  v_sms_vars jsonb;
  v_cap     integer;
  v_holders integer := 0;
  v_push    integer := 0;
  v_sms     integer := 0;
  r         record;
begin
  if not app.can_manage_operations() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform app.set_reason(p_reason);
  select * into v_row from public.tree_news n where n.id = p_id and n.archived_at is null for update;
  if not found then
    raise exception 'news_not_found' using errcode = 'P0001';
  end if;
  select * into v_project from public.projects pj where pj.id = v_row.project_id;

  if v_row.published_at is null then
    update public.tree_news set published_at = now() where id = p_id;
  end if;

  if v_row.notified_at is null and (coalesce(p_push, false) or coalesce(p_sms, false)) then
    v_vars := jsonb_build_object('title', v_row.title, 'offer', v_project.name);
    -- The SMS gets a title that cannot overflow one message; the push keeps the whole thing, because a push
    -- costs nothing by the character and is read on a screen, not metered by the operator.
    v_cap := app.setting_int('sms.news_title_max_chars', 25);
    v_sms_vars := v_vars || jsonb_build_object('title',
      case when char_length(v_row.title) > v_cap then left(v_row.title, greatest(v_cap - 1, 1)) || '…'
           else v_row.title end);
    for r in select * from app.tree_news_audience(v_row.project_id) loop
      v_holders := v_holders + 1;
      if coalesce(p_push, false) and app.enqueue_push('tree_news.push', r.phone_e164, v_vars, 'tree_news', p_id) > 0 then
        v_push := v_push + 1;
      end if;
      if coalesce(p_sms, false) then
        perform app.enqueue_message('tree_news.sms', r.phone_e164, v_sms_vars, 'tree_news', p_id);
        v_sms := v_sms + 1;
      end if;
    end loop;
    update public.tree_news set notified_at = now(), push_sent = v_push, sms_sent = v_sms where id = p_id;
  else
    select count(*) into v_holders from app.tree_news_audience(v_row.project_id);
  end if;

  return jsonb_build_object('holders', v_holders, 'push', v_push, 'sms', v_sms,
                            'already_notified', v_row.notified_at is not null);
end $function$
;
