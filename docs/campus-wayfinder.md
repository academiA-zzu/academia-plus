# Campus wayfinder — design note (v2.0)

**Status:** planned for version 2.0. **Zero hours in the v1.0 build.**
**Requirement id:** FR-W06 (excluded from v1.0, traceable).

This note exists so the feature can be answered in a viva as *costed and deliberately
deferred*, rather than as something that was forgotten.

---

## 1. What the feature is

A student enters the campus through any gate, searches for a building by name, and sees a
walking route drawn on a campus map, with short turn-by-turn text.

It is **not** an AI feature. It is a shortest-path search over a small walking graph, which is
why its behaviour is predictable and can be checked by hand.

## 2. Web, not a native app

The deliverable stays a responsive web app (FR-W02). Reasons, in order of weight:

| Reason | Detail |
|---|---|
| Same stack | The map is one route inside the existing Next.js app. Nothing new is installed on a phone. |
| Distribution | A URL works instantly for the teacher and for every student. An app needs store review, and in mainland China a store listing also needs registration the team does not have. |
| No install step | A student who opens the link once can add it to the home screen (PWA) and it behaves like an app. |
| Effort | A native build would be a second codebase with no shared code, inside 17 days, with no one on the team having shipped a store app. |

## 3. How it would be built (10 hours)

| Step | Work | Hours |
|---|---|---|
| 1 | Leaflet + vector tiles, map shell, zoom limits, attribution | 2 |
| 2 | Gate markers and building polygons with names, loaded from `db/campus.geojson` | 2 |
| 3 | Walking graph: nodes on real paths, edges with distance, drawn by hand in geojson.io | 3 |
| 4 | Dijkstra over the graph, route polyline, "Gate East → 120 m → turn right at the library" | 2 |
| 5 | Mobile layout, geolocation permission, "location unavailable" fallback | 1 |

Search is a name match on the building table (`ilike`), not semantic search.

## 4. The three limits that must be stated up front

1. **Coordinates in mainland China are offset (GCJ-02).** OpenStreetMap and Google publish
   WGS-84 positions. Placed on a Chinese map, they land 50–500 m away, so a route would cross
   roofs. Either use AMap/Tencent tiles under their terms, or convert the coordinates once and
   store the converted values. This is a known property of Chinese mapping law, not a bug to be
   fixed later.
2. **GPS is accurate to roughly 10–20 m outdoors and not at all indoors.** The "you are here"
   dot must snap to the nearest path node, and the interface must say so.
3. **The coordinates must be real.** They come from a phone taken around campus, or from the
   university's own campus map — `[need from NK]`. They are never invented, because a route
   built on guessed positions is worse than no route.

### 4.1 What already exists in OpenStreetMap (checked 3 December 2026)

A query over the main campus (bounding box 34.8092–34.8279 N, 113.5230–113.5355 E) returns:

| Feature | Count |
|---|---|
| Building footprints | 184 |
| Buildings with a Chinese name | 124 |
| Footpaths and pedestrian ways | 48 |
| Gate nodes tagged `barrier=gate` | 0 |

So roughly two thirds of step 2 is free, under the ODbL licence, provided the map carries the
attribution "© OpenStreetMap contributors". What is **not** free:

- English or pinyin names for the buildings — a one-off mapping pass, about an hour
- the campus gates — no gate is tagged, so four to six points must be marked by hand
- cleaning the footpath graph into a connected network, because OSM paths include service roads
  and dead ends

OpenStreetMap data is WGS-84. It aligns with OpenStreetMap tiles, and must be converted to
GCJ-02 before it is drawn on AMap or Tencent tiles. Mixing the two without conversion is exactly
the 50–500 m error described above.

Scraping AMap or Google is not a substitute: both forbid extracting their data in their terms,
and Google's map endpoints are not reachable from mainland China. A university-issued campus
plan, or a phone walked around the site, is the legitimate alternative.

## 5. Why it was deferred

On 3 December the build had 17 days left, M1 was not yet verified, and every person was already
carrying 48 hours. The only honest way to fund 10 hours was to cut the quiz module (FA-4,
10 hours), which was already marked as the first cut candidate and does not appear in the demo
script. That trade was offered and declined: the quiz is a graded feature of the course, the map
is not, and a broken route on demo day would damage the impression more than a missing map.

The feature therefore goes to version 2.0 with its cost known.

## 6. What to say if it is asked about

> "Campus wayfinding is designed and costed at ten hours, and it is on the version 2.0 list. We
> did not build it because it needs real survey coordinates and a tile provider that respects
> GCJ-02, and because the ten hours would have come out of the quiz module, which is part of the
> course assessment. Deferring it was a scope decision, not an oversight."

## 7. Version 2.0 backlog

| Item | Requirement | Hours |
|---|---|---|
| Campus wayfinder with walking routes | FR-W06 | 10 |
| Passkey / WebAuthn login | FR-W05 | 6 |
| Attendance risk prediction | FR-12 | 4 |
| Native mobile application | FR-W02 | — |
