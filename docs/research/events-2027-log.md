# Events 2027: research log (Phase 3)

## Checked on
- **2026-12-03.** Every page was opened this session with a headless browser (Chromium). Ticketmaster and MCD returned 403, so venue, organiser and Transport for Ireland (TFI) event pages were used instead.
- Self-audit re-opened a second time the same day (see below).

## Totals (`data/events-2027.json`, after R3 and the Leinster rows)
| Category | Rows | Confirmed | TBC |
|---|---|---|---|
| holiday | 22 | 22 | 0 |
| sport | 31 | 23 | 8 |
| concert | 158 | 157 | 1 |
| festival | 17 | 8 | 9 |
| conference | 20 | 18 | 2 |
| cruise | 87 | 0 | 87 |
| tourism_peak | 5 | 0 | 5 |
|TOTAL|340|228|112|

| Impact | Rows |
|---|---|
| peak | 16 |
| high | 88 |
| medium | 120 |
| low | 116 |

Phase 3 ended at 327 rows (215 confirmed). R3 split three rows that spanned dark nights (+4 rows), added Ella Langley and the GAA league finals (+2), and confirmed the Dublin Horse Show (333 rows, 221 confirmed). The R3 follow-up added 7 Leinster Rugby home matches at Laya Arena (the RDS), all confirmed (340 rows, 228 confirmed). See "R3 review" at the end.

## Per group

### 1. Holidays: 22 rows, all confirmed
- Sources: citizensinformation.ie public holidays page (all 10 Irish public holidays match the handoff list exactly; no conflict); Department of Education circular 0018/2026, Appendix A (assets.gov.ie PDF) for the Christmas, February mid-term, Easter and October mid-term breaks; gov.uk/bank-holidays and nibusinessinfo.co.uk for UK days; opm.gov for US Independence Day and Thanksgiving.
- Left out: the school summer break (a two-month row would fill a lane; it runs from the end of June to the end of August 2027).
- Christmas Day and St Stephen's Day are `low`, as the rubric says; all other Irish public holidays are `medium`, St Patrick's Day `peak`.
- Two school holiday rows are clipped to the year (Christmas 2026/27 starts 1 Jan; Christmas 2027/28 ends 31 Dec) and say so in `notes`.

### 2. Sport: 23 rows (15 confirmed, 8 tbc)
- Sources: irishrugby.ie (men's Six Nations 2027, women's fixture list 106, Rugby World Cup page), rte.ie (RWC 2027), avivastadium.ie, crokepark.ie, collegefootballireland.com, dublinmarathon.ie, leopardstown.com, TFI event pages, 3arena.ie.
- Confirmed (15): Ireland v England (5 Feb) and v France (13 Mar) at the Aviva; the Ireland v England women's match (8 May); Republic of Ireland v Croatia (27 Mar); Energia All Ireland League Finals (25 Apr); the Aer Lingus College Football Classic (Pitt v Wisconsin, 28 Aug); Dublin Marathon (24 Oct); Dublin Racing Festival (30 Jan); Irish Champions Festival day 1 (11 Sep); Irish Life Dublin Half Marathon (19 Sep); WWE Monday Night RAW and BetMGM Premier League Darts at 3Arena; the three Ireland RWC pool matches shown as `Broadcast` (kick-off times in `notes`).
- TBC: the GAA Leinster finals, All-Ireland semi-finals and finals (no official 2027 fixture list found; dates come from press reports), and the Leopardstown Christmas Festival. (The Dublin Horse Show was `tbc` here; R3 confirmed it from dublinhorseshow.com.)
- Leinster Rugby home matches at Laya Arena (the RDS): 7 rows, added in the R3 follow-up; see "R3 review".
- Not found, so no rows: Leinster Rugby home matches at the Aviva or Croke Park in 2027, big Croke Park league days, FAI internationals other than the Croatia play-off, and any NFL game in Dublin. These were not located on the pages opened; see "Not yet announced" and re-check.

### 3. Concerts and shows: 153 rows (152 confirmed, 1 tbc)
- Sources: 3arena.ie event pages (60 concert rows), bordgaisenergytheatre.ie show pages (40), 3olympia.ie (22), vicarstreet.com (11), avivastadium.ie and crokepark.ie (Bruno Mars, Noah Kahan, Harry Styles, Foo Fighters), TFI event pages for the outdoor shows (Marlay Park, Malahide Castle, Trinity College, Royal Hospital Kilmainham, Fairview Park).
- Olympia: 68 single-night shows left out; 24 runs of 2+ nights included as rows (22 rows after merging consecutive nights).
- Vicar Street: 99 nights in 2027, of which 31 are in runs of 2+ nights; only runs are included. Single nights are left out.
- TBC: St Anne's Park Summer Concerts (dates on a TFI series page, no per-act confirmation).
- Left out: single-night headliners at the Olympia and Vicar Street, as the handoff allows.

### 4. Festivals: 17 rows (8 confirmed, 9 tbc)
- Confirmed (8): St Patrick's Festival (13-17 Mar, stpatricksfestival.ie), Temple Bar TradFest (20-24 Jan), Dublin Pride festival (23-27 Jun) and parade (Sat 26 Jun), Bord Bia Bloom (3 Jun), Dublin Fringe Festival (4-19 Sep), Dublin Theatre Festival (from 30 Sep) and New Year's Festival Dublin (1 Jan, the tail of the 2026/27 edition, clipped to 2027).
- TBC: Bloomsday Festival, Taste of Dublin, Forbidden Fruit, Everwinter and Winter Funderland at the RDS, Culture Night (second last Friday of September per culturenight.ie), Bram Stoker Festival, Dublin Christmas Markets and Lights, New Year's Festival Dublin (2027/28 programme not announced).
- Reason for each `tbc` is in the row's `notes`.

### 5. Conferences: 20 rows (18 confirmed, 2 tbc)
- Sources: rds.ie/whats-on (the RDS publishes its events only on this listing, so the listing is the source for 10 confirmed rows) and theccd.ie event pages (8 confirmed rows, each its own page).
- TBC: Dublin Coffee Festival, European Power Platform Conference 2027.
- Visitor numbers are mostly not published, so most rows are `low` or `medium`; see Judgement calls.

### 6. Cruise calls: 87 rows, all tbc
- Source: cruisetimetables.com 2027 Dublin page (one row per call day). Dublin Port's own 2027 schedule was not found in a readable form, and a third-party timetable is not an accepted source for `confirmed`, so every call is `tbc` with that reason in the notes.
- Passenger capacity is used as `expected_attendance` where the timetable lists it.

### 7. Tourism peaks: 5 rows, all tbc
- Easter Weekend 26-29 Mar, Halloween Weekend 29-31 Oct, Mad Friday 17 Dec, Christmas Eve 24 Dec, New Year's Eve 31 Dec.
- All are trading patterns with no organiser, so all are `tbc`.
- Easter Weekend was first marked confirmed from a TFI page. The audit found that page is titled "(tbc)" and reads as carried over from an earlier year, so it was downgraded to `tbc`.
- Overlaps: Easter Monday and Christmas Day / St Stephen's Day have their own holiday rows; the Easter weekend row exists because it covers the whole four days; New Year's Eve is separate from the New Year's Festival row because it is the trading peak.

## Not yet announced: re-check later
| Item | When it is usually announced |
|---|---|
| GAA 2027 fixtures (Leinster finals, All-Ireland semi-finals and finals) | Autumn 2026 to early 2027 (GAA fixtures release) |
| Leinster Rugby 2027/28 home fixtures and Aviva / Croke Park dates | Summer 2027 |
| Six Nations 2028 fixtures | Summer 2027 |
| Leopardstown Christmas Festival 2027 | Mid 2027 |
| Forbidden Fruit, Taste of Dublin, Bloomsday, Culture Night, Bram Stoker Festival | Between January and summer 2027 |
| Dublin Christmas Markets and Lights; New Year's Festival Dublin | Autumn 2027 |
| Dublin Port cruise schedule | Check dublinport.ie before 2027 season |
| Rugby World Cup 2027 knockout Irish kick-off times | After the pool stage |
| Olympia and Vicar Street shows (added weekly) | Re-run the listing check each quarter |
| 3Arena shows (added weekly) | Re-run the listing check each quarter; R3 found one new booking (Ella Langley) on the day of research |
| Leinster Rugby knockout matches (URC play-offs, Champions Cup knockouts, April to June 2027) | Venue and date depend on results; add once leinsterrugby.ie lists them. The 7 regular home matches at Laya Arena were added in the R3 follow-up |
| GAA All-Ireland football quarter-finals (provisional 26/27 June) | Same Irish Examiner list; venue not published |
| Marlay Park, Malahide and Iveagh Gardens line-ups | Typically announced between October and March |

## Conflicts
- **Amble (Fairview Park)**: the TFI page URL slug says 27 June, the page text says Thursday 24 June 2027. The row uses 24 June, the page text.
- **The Saw Doctors (Fairview Park)**: the TFI series page lists "Tue 26 Jun"; 26 June 2027 is a Saturday, and the event page states Saturday 26 Jun 2027. The row uses 26 June.
- **Women's Six Nations**: an Irish Examiner article was replaced by the irishrugby.ie fixture list as the source (8 May Ireland v England at the Aviva).
- **Holidays**: no disagreement; citizensinformation.ie matches the handoff list for all ten dates.

## Judgement calls
- Venue capacities for the Bord Gáis Energy Theatre (about 2,000 seats), Olympia and Vicar Street (both under 2,000) were **not read from a page**; the row notes say so. They are rubric judgements only. Distances from Temple Bar are approximate (Olympia about 0.3 km: +1; Vicar Street about 1.2 km: no uplift; Bord Gáis about 1.5 km). 3Arena is the exception: its capacity ("over 13,000") is read from 3arena.ie/about, so its shows are `high` and carry that figure as `expected_attendance`. If the team has official capacities for the other venues, they should be checked.
- 3Arena concerts are `high` by capacity (about 10,000+); Trinity College concerts are `high` by the +1 proximity rule from `medium`.
- Marlay Park: `high`, Malahide Castle and Fairview Park: `medium`. No crowd figure is published on the TFI pages, so these are judgements and the notes say "crowd not stated".
- Dublin Pride Parade `high` (crowd figure not on the page); BT Young Scientist `medium` (no figure published; an earlier version of the note quoted a past attendance figure from memory and that was removed in the audit).
- Dublin Marathon `high` (22,500 runners plus supporters). Dublin Half Marathon `medium`.
- US holidays `low`; RWC matches `low` (broadcast only); Christmas Day and St Stephen's Day `low` (exception stated in the rubric).
- Mad Friday: no source defines it for Ireland. A search found only the UK usage, "the last Friday before Christmas, between 18 and 24 December". In 2027 that Friday is Christmas Eve (24 Dec), which has its own row, so Mad Friday is placed on 17 December as `tbc`. **Team decision (R3 follow-up, 2026-12-03): Mad Friday is 17 December.** It stays `tbc` because no organiser publishes it.
- Cruise ships: 3,000+ passengers is `medium`, otherwise `low`, as the handoff says.

## Self-audit
Two random samples of 15 confirmed rows were chosen with `Math.random` and each `source_url` was re-opened and compared with the row title and dates.

**Sample 1 (15 rows)**: Chris de Burgh (31 May), Tommy Tiernan (29 Apr-1 May), Mika, St Patrick's Festival, Temple Bar TradFest, The Jacksons + Sister Sledge, Charli XCX, Grease, Dublin Pride Festival, School Easter Holidays (circular PDF, via a direct download), Scorpions, The Saw Doctors, Brandi Carlile, Dublin Fringe Festival, Deacon Blue. **15 of 15 matched.** The Tommy Tiernan page lists 10 nights as three runs (1-3, 8-11 and 29 Apr-1 May); the row is the third run.

**Sample 2 (15 rows)**: Lucy Darling, Ireland v England (Women's Six Nations), October Bank Holiday, James Blunt, May Bank Holiday, Greta Van Fleet, The Spring PTSB Ideal Home Show, Bryn Terfel, Adam Cohen, Foo Fighters, The Dublin Card Show, Trivium, The Human League, S Club, SSIEM Annual Symposium. **15 of 15 dates matched.** One source fault: the SSIEM row cited the CCD events list page (`/event/page/2/`) rather than its event page; it now cites the event page.

**Other findings fixed during the audit (outside the random samples)**
- Easter Weekend was confirmed from a TFI page titled "(tbc)" that reads as carried over from an earlier year: now `tbc`.
- BT Young Scientist note quoted a past attendance figure with no page opened for it: removed.
- 22 notes ended with a doubled full stop: fixed.

**Source quality note**: the 10 RDS conference rows all cite `rds.ie/whats-on` because the RDS has no per-event pages; the listing states the dates.

## R3 review (Opus, 2026-12-03)
Sources were re-opened with a headless browser and compared with the rows.

**Coverage of the check.** 200 of the 221 confirmed rows:
- every peak row, every confirmed sport and festival row, and the 20 Irish, school and UK holiday rows (gov.uk's JSON feed for the UK days);
- every 3Olympia and Bord Gáis Energy Theatre row: each performance date on its page was compared with the row's days;
- every 3Arena row: the full 3arena.ie listing was compared in both directions;
- every Aviva Stadium row (the avivastadium.ie listing), every RDS row (the expanded rds.ie listing), 6 Vicar Street rows, 3 CCD rows and 8 Transport for Ireland pages;
- not re-opened: 5 Vicar Street runs, 10 outdoor shows on TFI pages, 4 CCD events and the 2 US holidays (the OPM page did not render its 2027 table; the dates follow the federal rules).

**Found and fixed**
| Row | Problem | Fix |
|---|---|---|
| Dave Lofts (3Olympia) | Row spanned 18-20 Feb; the page lists Thu 18 and Sat 20 Feb only | Two rows, 18 Feb and 20 Feb |
| Jarlath Regan: Craic Pot (3Olympia) | Row spanned 22-30 Jan; the page lists 22, 29 and 30 Jan | Two rows, 22 Jan and 29-30 Jan |
| Turandot (Bord Gáis) | Row spanned 4-10 Apr; the page lists 4, 7 and 10 Apr | Three rows |
| The Kavanaghs, The Quiet Man (3Olympia) | Notes said "some nights may be dark" | Kept as one run each (only Mondays are dark); notes now name the dark nights |
| Ella Langley (3Arena, 19-20 Aug) | Missing: on the 3Arena listing, on sale 10 Dec 2026 | Added, confirmed |
| Dublin Horse Show | `tbc`, but dublinhorseshow.com states "4 - 8 August 2027" | Now confirmed |
| GAA: All-Ireland Football Final | Note said a Congress motion in February 2027 could move the final; the cited article says no such thing (that motion was at Congress 2026 and was withdrawn) | Claim removed |
| GAA: National Football League Finals | "Big Croke Park league days" were on the coverage list; the cited Irish Examiner list gives 27/28 March | Added as `tbc`, venue TBC |

Rule used for theatre runs from now on: one row per run of consecutive performance nights. A single dark night inside a run of 5 or more performances does not split it; any other gap does.

**Checked and correct**: all dates on the other 190 rows; the GAA `tbc` dates match the Irish Examiner's provisional list; the 87 cruise rows match the cruisetimetables.com page day for day.

**R3 follow-up (2026-12-03), after the team accepted the review's suggestions**
- **Leinster Rugby: 7 home matches added, all confirmed.** Each `source_url` is the leinsterrugby.ie match page, which states the date, kick-off and venue (Laya Arena, the renamed RDS Arena). The URC rows were cross-checked against unitedrugby.com's "2026/27 Fixtures in Full" (19 May 2026). Both sources agree on every date and kick-off.
  - URC: v Ulster on 2 Jan (19:45), v Dragons on 23 Jan (17:30), v Vodacom Bulls on 30 Jan (17:30), v Benetton on 20 Mar (19:45), v Connacht on 17 Apr (17:45), v DHL Stormers on 8 May (19:45).
  - Champions Cup: v Section Paloise on 9 Jan (17:30). The rds.ie listing also shows pre-match hospitality that day.
  - **Impact: high.** rds.ie gives a "20,000+ capacity", so 20,000 is `expected_attendance`. The earlier "about 18,500" in this log was the capacity before the redevelopment. Ballsbridge is about 3 km from Temple Bar, so there is no proximity uplift. The 17:30 and 17:45 kick-offs end after 19:00, so they are not treated as daytime events.
  - **Not added:** away matches, and the knockout rounds (venue and date depend on results).
- **Mad Friday:** the team chose 17 December. The note now says so; the row stays `tbc`.

**Tip for the next refresh**: the rds.ie month filter shows dates one day early in summer time. Use the unfiltered listing ("Show more").
