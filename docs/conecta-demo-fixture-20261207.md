# Conecta demo fixture — 2026-12-07

Temporary demonstration-only profiles created for the user's beta visual review. No real authentication identities, verified IDs, contracts, completed platform projects, or ratings were created. All photos contain DEMO reference markings; bios identify stock images and fictitious experience. Do not interpret them as a real person's profile, an endorsement or completed jobs.

- Account issuer: `https://conecta-demo.invalid`.
- Subjects: `conecta-demo-20261207-01`, `-02`, `-03`.
- Profile UUIDs: `c0de1207-0001-4000-8000-000000000001`, `...000002`, `...000003`.
- Stores: `matchter.swipe_cards`, `profile_details`, `provider_availability`, `provider_coverage`, `public_social_profiles`, `swipe_main_photos`, `social_profile_photos`, `social_highlights`.
- Photos are stored as JPEG bytes. Main work photo is also used as social cover. Highlight slot 1 reuses work1–3. This fixture has 15 distinct stock photographs.
- Later cleanup: identify the three accounts by exact issuer and subject, then check for test requests/favorites/other references before removing records. Do not delete any unrelated user data. Unpublish demo cards and public social profiles first if immediate hiding is needed.

## Source photo IDs and roles

All sourced from Pexels, https://www.pexels.com/license/ (free-use license; no implied endorsement). IDs below link to the corresponding stock-photo pages. Original photos cropped/resized and marked DEMO.

| Profile | Avatar | Main work / cover | Work 1 | Work 2 | Work 3 |
| --- | --- | --- | --- | --- | --- |
| Carlos Muñoz | [3772616](https://www.pexels.com/photo/3772616/) | [5974344](https://www.pexels.com/photo/5974344/) | [29614849](https://www.pexels.com/photo/29614849/) | [6790079](https://www.pexels.com/photo/6790079/) | [6284230](https://www.pexels.com/photo/6284230/) |
| Andrés Silva | [4981783](https://www.pexels.com/photo/4981783/) | [27928762](https://www.pexels.com/photo/27928762/) | [257736](https://www.pexels.com/photo/257736/) | [5691590](https://www.pexels.com/photo/5691590/) | [5767595](https://www.pexels.com/photo/5767595/) |
| Rodrigo Fuentes | [28196526](https://www.pexels.com/photo/28196526/) | [4692281](https://www.pexels.com/photo/4692281/) | [38076239](https://www.pexels.com/photo/38076239/) | [30447426](https://www.pexels.com/photo/30447426/) | [35493881](https://www.pexels.com/photo/35493881/) |

The original Conecta photo and profile routes remain authenticated, and public Social routes only expose published material. The published-media patch consumes the existing Social API; no new database tables or public write routes are introduced.
