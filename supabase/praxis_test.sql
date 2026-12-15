begin;
create temp table rls_t(n serial, t text, ok text) on commit drop;
grant all on rls_t to authenticated; grant usage on sequence rls_t_n_seq to authenticated;
insert into praxen(id, owner, name, code) values ('00000000-0000-0000-0000-0000000000aa', '1c2d63f0-7fe8-40fe-afe1-ee9dce652ebd', 'Testpraxis', 'TST999');
insert into praxis_mitglieder(praxis_id, user_id, name, status) values ('00000000-0000-0000-0000-0000000000aa', 'bfe056e5-67c4-4f09-9afb-57b36fd7d8f4', 'Therapeutin T', 'aktiv');
insert into praxis_items(praxis_id, kind, id, patient_key, therapeut_id, daten) values
 ('00000000-0000-0000-0000-0000000000aa','patient','p1','Anna A','bfe056e5-67c4-4f09-9afb-57b36fd7d8f4','{"vorname":"Anna","nachname":"A","uebungen":[]}'),
 ('00000000-0000-0000-0000-0000000000aa','patient','p2','Bert B',null,'{"vorname":"Bert","nachname":"B"}'),
 ('00000000-0000-0000-0000-0000000000aa','termin','t1','Anna A',null,'{}'),
 ('00000000-0000-0000-0000-0000000000aa','termin','t2','Bert B',null,'{}'),
 ('00000000-0000-0000-0000-0000000000aa','protokoll','r1','Anna A',null,'{}'),
 ('00000000-0000-0000-0000-0000000000aa','protokoll','r2','Bert B',null,'{}');

-- ── Therapeutin ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bfe056e5-67c4-4f09-9afb-57b36fd7d8f4","role":"authenticated"}', true);
insert into rls_t(t, ok) select '1 Therapeutin sieht', string_agg(kind||':'||id, ' ' order by kind, id) from praxis_items where praxis_id = '00000000-0000-0000-0000-0000000000aa';
do $$ begin insert into praxis_items(praxis_id,kind,id,patient_key,daten) values ('00000000-0000-0000-0000-0000000000aa','protokoll','r3','Anna A','{"a":1}'); insert into rls_t(t,ok) values ('2 Protokoll eigene Patientin','erlaubt'); exception when others then insert into rls_t(t,ok) values ('2 Protokoll eigene Patientin','BLOCKIERT: '||sqlerrm); end $$;
do $$ begin insert into praxis_items(praxis_id,kind,id,patient_key,daten) values ('00000000-0000-0000-0000-0000000000aa','protokoll','r4','Bert B','{"a":1}'); insert into rls_t(t,ok) values ('3 Protokoll fremder Patient','ERLAUBT (Fehler!)'); exception when others then insert into rls_t(t,ok) values ('3 Protokoll fremder Patient','blockiert'); end $$;
do $$ declare n int; begin update praxis_items set daten='{"x":1}' where kind='termin'; get diagnostics n = row_count; insert into rls_t(t,ok) values ('4 Termin ändern', case when n=0 then 'blockiert (0 Zeilen)' else 'GEÄNDERT '||n||' (Fehler!)' end); exception when others then insert into rls_t(t,ok) values ('4 Termin ändern','blockiert'); end $$;
do $$ begin insert into praxis_items(praxis_id,kind,id,patient_key,daten) values ('00000000-0000-0000-0000-0000000000aa','termin','t9','Anna A','{}'); insert into rls_t(t,ok) values ('5 Termin anlegen','ERLAUBT (Fehler!)'); exception when others then insert into rls_t(t,ok) values ('5 Termin anlegen','blockiert'); end $$;
do $$ declare n int; begin update praxis_items set daten='{"x":1}' where kind='patient'; get diagnostics n = row_count; insert into rls_t(t,ok) values ('6 Patientendaten direkt ändern', case when n=0 then 'blockiert (0 Zeilen)' else 'GEÄNDERT '||n||' (Fehler!)' end); exception when others then insert into rls_t(t,ok) values ('6 Patientendaten direkt ändern','blockiert'); end $$;
do $$ begin perform praxis_uebungen('00000000-0000-0000-0000-0000000000aa','Anna A','[{"name":"Brücke"}]'); insert into rls_t(t,ok) values ('7 Übungen eigene Patientin','erlaubt'); exception when others then insert into rls_t(t,ok) values ('7 Übungen eigene Patientin','BLOCKIERT: '||sqlerrm); end $$;
do $$ begin perform praxis_uebungen('00000000-0000-0000-0000-0000000000aa','Bert B','[{"name":"x"}]'); insert into rls_t(t,ok) values ('8 Übungen fremder Patient','ERLAUBT (Fehler!)'); exception when others then insert into rls_t(t,ok) values ('8 Übungen fremder Patient','blockiert'); end $$;
do $$ declare n int; begin update praxis_mitglieder set status='aktiv' where praxis_id='00000000-0000-0000-0000-0000000000aa'; get diagnostics n = row_count; insert into rls_t(t,ok) values ('9 Mitglieder freigeben', case when n=0 then 'blockiert (0 Zeilen)' else 'GEÄNDERT (Fehler!)' end); exception when others then insert into rls_t(t,ok) values ('9 Mitglieder freigeben','blockiert'); end $$;
do $$ declare n int; begin update praxis_items set therapeut_id = 'bfe056e5-67c4-4f09-9afb-57b36fd7d8f4' where id = 'p2'; get diagnostics n = row_count; insert into rls_t(t,ok) values ('10 Sich fremden Patienten zuweisen', case when n=0 then 'blockiert (0 Zeilen)' else 'GEÄNDERT (Fehler!)' end); exception when others then insert into rls_t(t,ok) values ('10 Sich fremden Patienten zuweisen','blockiert'); end $$;
insert into rls_t(t, ok) select '11 Therapeutin sieht kv anderer', count(*)::text from kv where user_id <> 'bfe056e5-67c4-4f09-9afb-57b36fd7d8f4';

-- ── Fremde Person (nicht Mitglied) ──
reset role; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e7baa903-54f8-4534-9bd1-db2ce581dbb1","role":"authenticated"}', true);
insert into rls_t(t, ok) select '12 Fremde Person sieht Einträge', count(*)::text from praxis_items where praxis_id = '00000000-0000-0000-0000-0000000000aa';
insert into rls_t(t, ok) select '13 Fremde Person sieht Praxis', count(*)::text from praxen where id = '00000000-0000-0000-0000-0000000000aa';
do $$ begin perform praxis_beitreten('TST999','Fremd'); insert into rls_t(t,ok) values ('14 Beitritt mit Code','möglich (wartet auf Freigabe)'); exception when others then insert into rls_t(t,ok) values ('14 Beitritt mit Code','Fehler: '||sqlerrm); end $$;
insert into rls_t(t, ok) select '15 Nach Beitritt (offen) sieht Einträge', count(*)::text from praxis_items where praxis_id = '00000000-0000-0000-0000-0000000000aa';

-- ── Chef:in ──
reset role; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"1c2d63f0-7fe8-40fe-afe1-ee9dce652ebd","role":"authenticated"}', true);
insert into rls_t(t, ok) select '16 Chefin sieht', count(*)::text from praxis_items where praxis_id = '00000000-0000-0000-0000-0000000000aa';
insert into rls_t(t, ok) select '17 Chefin sieht Anfragen', string_agg(coalesce(name,'?')||'='||status, ', ') from praxis_mitglieder where praxis_id = '00000000-0000-0000-0000-0000000000aa';
do $$ declare n int; begin update praxis_mitglieder set status='aktiv' where praxis_id='00000000-0000-0000-0000-0000000000aa' and name='Fremd'; get diagnostics n = row_count; insert into rls_t(t,ok) values ('18 Chefin gibt frei', n||' Zeile(n)'); end $$;

reset role;
delete from praxen where id = '00000000-0000-0000-0000-0000000000aa';
select t as test, ok as ergebnis from rls_t order by n;
