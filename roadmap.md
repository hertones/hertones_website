# Roadmap

- [x] Fresh security review requested December 17: fixed the deep scan's oversized signup-input warning; bounded email validation and worker classification tests pass (62 tests total).
- [x] Build private cybersecurity worker: real event counts, private alerts, daily report storage, and tested read-only AI explanation. Daily schedule is created but paused until the new portal is published.
- [x] Connect the cybersecurity worker end to end: live event recording confirmed by a fresh counter row, daily review schedule activated, and hertones.com now counted as live traffic in tests.
- [x] Daily security review schedule activated: runs 02:38 UTC every day against the live review route, which responds on both the live site and the preview.
- [x] Connect the cybersecurity worker on dev-env.hertones.com: the dev site now reports with its own site key, and three test probes raised the sensitive-path count from 3 to 6. Dev-site activity is filed under Development / preview.
- [x] AI explanations on the Cloudflare-hosted site: the admin button uses a key-checked, report-only Lovable route, so no AI key is copied to Cloudflare. A real explanation was generated and saved; the published route and exact Cloudflare-style remote request both returned it, wrong keys were refused, and the dev site has the new route. The administrator button itself has not been clicked in the owner's session.
- [x] Redeploy dev-env.hertones.com from the current code: the router error is gone; home, packs and sign-in load with no page errors.
- [x] Dev-environment sign-in bounce: the portal gate no longer sends every failure to the homepage; only a confirmed "not on the team" answer does, and a failed check now stays on the page to report itself.
- [x] Decide how to block attackers: Cloudflare managed protection and bounded request limits enforce blocks; the AI worker stays read-only and never changes firewall rules.
- [x] Enable defensive blocking in Cloudflare: owner deployed dev-only Rules A and B and the zone-wide /auth request limit. Rule A probes verified secret paths blocked only on dev; Rule B verified empty browser identification blocked only on dev. Read-only inspection confirms /auth limit enabled at 30 requests per 10 seconds per IP and Cloudflare location, blocking for 10 seconds across dev, QA and production. A 40-request dev-only burst returned 31 successful responses and 9 rate-limit responses (429); all three homepages still returned 200.
- [x] Private Hertones portal: login/roles only, approved-email team access, administrator security/subscriber pages, and manufacturer-only welcome page. Verified real admin approval, report writes, AI, and manufacturer denial using a temporary test account.
- [ ] Owner's first account and recovery email delivery: create the approved administrator account and confirm the email; waits on owner action.
- [x] Reuse old operations portal's accessible login design; keep security/team first as chosen and connect to this site's real authenticated services. Old records/server code are not imported; store tools deferred by owner.
- [x] Match the screenshot's login aesthetic with lowercase hertones: warm gradient, dot texture, ivory panel, caramel controls, proportions; checked desktop and phone and password controls.

- [x] Restyle the Packs listing with image-first cards and tone previews, following the Shop page; keep “6 PACK ALL COLORS” and highlight its limited-time offer. Verified desktop and phone previews and product links.

- [x] Reduce construction-animation freezes while frames load; verified forward/reverse scrolling at desktop, phone, and the user's viewport, plus delayed-frame recovery.
- [x] Add magnifying-glass cursors and a fullscreen photo viewer with navigation, zoom controls, and drag panning to every product gallery; tested product and pack pages on desktop and phone.
- [x] Make the original construction animation follow scroll changes promptly, including frames that finish loading after scrolling stops; tested forward/reverse scrolling on desktop and phone.
- [x] Refresh reviews photos, videos, posters, and product thumbnails to the current Foundation Collection media, preserving quotes and layout; verified visible media and links.
- [x] Correct every pack photo to fill the entire gallery area, removing the rejected Bikini-strip height and empty side space; verified all four pages on desktop, tablet, and phone.
- [x] Set the 3-Pack displayed price to $48; verified its homepage card and product page.
- [x] Match all pack photo areas to the Bikini gallery dimensions on desktop, tablet, and phone; verified all four packs.
- [x] Set the 12-Pack displayed price to $209 and the 9-Pack to $119 throughout the storefront; verified homepage and product pages.
- [x] Align every pack product-page photo to the left screen edge without cropping the garments.
- [x] Restore the 9-Pack homepage card photo from before the mixed-color replacement.
- [x] Recompose 9-Pack and 12-Pack galleries to the 3-Pack's wide proportions, preserving all pairs and tone changes.
- [x] Create a separate nine-pair image with mixed site tones and shapes for the 9-Pack homepage card.
- [x] Match the 9-Pack and 12-Pack to the 3-Pack page, with tone and size only and exact-count tone-changing galleries; checked all six tones on desktop and phone.
- [x] Change the Full Kit page address and storefront links to /pack/12-pack; redirect /pack/10-pack without changing its price or selections.
- [x] Change the 9-Pack page address and storefront links to /pack/9-pack; redirect the previous /pack/7-pack address.
- [x] Rename the selected card to “12-Pack” and its title to “12 PACK THE FULL KIT”, keeping price, photo and link unchanged.

- [x] Change the selected pack title to “9 PACK FOUNDATION SET”.
- [x] Replace the 9-Pack photo with the 10-Pack's photo, keeping the 10-Pack unchanged.

- [x] Rename the selected 6-Pack title without a hyphen and match the 3-Pack's uppercase font treatment.

- [x] Show a full-size diagonal Bikini, French Cut and Boy Short photo on the 3-Pack page.
- [x] Change all three gallery garments to the clicked tone on the 3-Pack page.

- [x] Remove the cut heading and choices from the 3-Pack page, retaining tone and size options.

- [x] Correct the 3-Pack name to “3 PACK ALL COTTON SHAPES”.

- [x] Connect 3-, 7-, and 10-Pack cards to individual pages with the All Colors layout and cut/size selection; checked desktop and phone.
- [x] Show one shared tone selector directly under the cut choices and above sizes, not individual pair rows; checked desktop and phone.
- [ ] Enable actual pre-orders for 3-, 7-, and 10-packs; awaiting matching Shopify products (current handles return no listings).

- [x] Remove background colors from the three All Colors cut choices; verified desktop and phone.

- [x] Show all three All Colors cut previews in Chocolate on the reference's light-gray background; verified desktop and phone.
- [x] Match the selected-cut heading to the other product pages: uppercase label, dash, and normally written selected name; verified desktop and phone.

- [x] Match the All Colors cut choices to the reference with gray product tiles, selected name above, and Bikini selected by default; desktop/phone checks and six selection tests passed.

- [x] Create matching six-color French Cut and Boy Short pack photos; verified all cut switches and return to Bikini on desktop and phone.

- [x] Revise the six-color bikini photo to a staggered, overlapping arrangement; verified gallery loading without cropping on desktop and phone.

- [x] Show the generated six-color bikini photo in the 6-Pack gallery; verified uncropped loading on desktop and phone.
- [x] Remove “All pieces in your pack come in your chosen cut.” from the 6-Pack page.

- [x] Match all product detail pages to French Cut Chocolate and fill galleries to four photos with labeled placeholders; verified all 18 underwear pages, slip dress, and three packs on desktop, tablet, and phone.

- [x] Construction animation: scrolling controls the 3D-style Caramel Bikini turn, inside view, and organic-cotton gusset close-up; forward/reverse seeking verified on desktop and phone.
- [x] Construction animation: add a creative illustrative inside-gusset view, authorized by the user without a production reference; labeled as illustrative.

- [x] Why It Feels Different: replace the old animation with a Caramel Bikini studio image and verify scroll movement on desktop and phone.
- [x] Caramel Bikini construction image: generate a 100% organic cotton knit-texture version; visual texture fidelity still needs user review.

- [x] Espresso Bikini: append the uploaded studio product photo in the matching gallery frame and verify it loads.
- [x] Espresso Bikini: swap the first and third gallery photos and verify the new order.

- [x] Homepage model photos: add gentle hover zoom and verify it returns to normal when the pointer leaves.

- [x] Nude Boy Short: show the full width of the last two gallery photos without changing other photos; checked desktop and phone.

- [x] Product pages: add an Intimissimi-style size chart popup (photo, waist/hip table, cm/in switch).
- [ ] Confirm Hertones waist/hip measurements, including XS and slip dress sizing; awaiting the user's measurements.

- [x] Dropdown: keep Shop All, Shop by Cut, Slip Dress, and Shop by Tones; remove Bikini, French Cut, and Boy Short on every screen.

- [x] All Shapes Pack: use the mobile image-above-text layout on desktop and tablet too.

- [x] Show exact existing on-site model photos for matching cut and color on Shop by Cut.
- [x] Keep underwear-only photos where no matching on-site model exists.
- [x] Verify Shop by Cut on mobile and desktop.
- [x] Slip dress: shown on Shop All; on Shop by Cut only under the Slip Dress pill (not All Cuts).
- [x] Shop by Cut: French Cut model card shows her rear shot.

- [x] All images and videos stored in public/images/ and referenced via static /images/... paths (no CDN, external, or module imports)
- [x] Videos served from public/videos/
- [x] Optimize homepage media loading, defer offscreen videos and animation frames, and compress oversized assets.

- [x] Foundation collection: Bikini | Espresso background recolored to match the pale ivory of the other two cards (still + hover video).
- [x] Foundation collection: Boy Short | Caramel plays the v2 turn video instead of v3.
- [x] Homepage: every static AI model photo (bikini espresso and the other static models) recolored to the same ivory backdrop.
- [x] Foundation collection: Boy Short | Caramel hover video plays at the same turning speed as Bikini | Espresso.
- [x] Shop by Tone: hovering a color circle previews that shade temporarily; clicking it keeps it selected.
- [x] Foundation collection: tapping a model photo on a phone opens that product page.
- [x] Why It Feels Different section: remove the excess white space between the heading and the Thoughtful Construction text.
- [x] Packs page (/packs) + pack product pages (/pack/$handle) with required cut selection, cut-swapped gallery, and Shopify cart handoff

- [x] Foundation collection: French Cut card shows the new model photo on its own tan backdrop, tone Chocolate.
- [x] Foundation collection: Bikini card restored to the previous model and turn video.
- [x] French Cut Chocolate: replace the product gallery with the three uploaded photos and the shared homepage photo; retain Chocolate when opening from the homepage.
- [x] French Cut Chocolate: try a desktop side-by-side gallery with thumbnails below; phones keep the swipe gallery.
- [x] French Cut Chocolate: phone view uses the same side-by-side gallery as tablet.
- [x] Homepage French Cut Chocolate hover video: the whole model fits the card frame with her head visible; the empty sides carry the backdrop's own shading.
- [x] Homepage French Cut Chocolate: the video plays on its own on phone, tablet, and desktop; no hover needed.

- [x] Fix French Cut Chocolate media links for external hosting; add actual media to public/images and public/videos; verify homepage playback and gallery photos in preview.
- [ ] Keep hertones.com and www.hertones.com on the existing Cloudflare hosting. Use the existing GitHub-connected CI/CD pipeline for the portal too: /auth and /portal verified on dev-env.hertones.com; still to do is the same check on hertones.com itself.
- [x] Nude Boy Short: replace the 5th gallery photo with the uploaded rear view (1080x1920, fits the frame).
- [x] Nude Boy Short: replace the last gallery photo with the uploaded studio product shot (1080x1920, fills the frame).

- [x] French Cut Chocolate gallery: add the chocolate panty studio photo as the last picture (extended to the 9:16 frame); homepage unchanged.

- [x] Product pages: stop the selected tone circle outline ring from being sliced off at the left edge of the scrolling info panel; checked Espresso, Chocolate, and Nude.

- [x] Homepage: rebuild the soft pictures (hero slides, all-shapes fan, reviews, signup popup) at full screen resolution.
- [x] Espresso Bikini: add the uploaded rear-view photo to the product gallery; sharpen the organic cotton texture image.
- [ ] Espresso Bikini: the new rear photo is 4:5 while the gallery frame is 9:16 — it cannot fill the frame without cutting the sides. Needs a taller version of the shot.

- [x] Why It Feels Different animation: swapped in the 216 rebuilt, sharper frames (1242x1662) from public/images/frames; checked in the browser on desktop and phone.
- [x] Move pack photos out of asset pointers into public/images and fix broken media links
- [x] Packs listing card photos fill the full card image area
- [x] Remove the included-tones label and circles from the 6-Pack listing card
- [x] Packs page shows three cards per row on tablet and desktop
- [x] Packs cards sized like the reference: one bordered card with a square photo and details beneath
- [x] Small space between each pack name and its price on the Packs cards
- [x] Chocolate is the default selected color on the 3-, 9- and 12-Pack cards
- [x] Remove all "Choose Your Cut" wording from the site
- [x] Packs card photos all share the same background color
- [x] Packs cards: the photo background color fills the whole card
- [x] Packs cards: Shop-page hover effect with Pre-Order button; remove Shop Pack link
- [x] Make page-to-page navigation feel instant (preload pages on hover/touch, cache product data)
- [x] Re-check that every image and video is saved in public/images and public/videos with no broken links
- [x] Packs cards are all exactly the same width and height
- [x] Packs cards: Pre-Order Now opens the pack page again (quick add to bag dropped)
- [x] Shop cards: Pre-Order Now opens the product page instead of adding to the bag
- [x] Tested Pre-Order on all 18 underwear pages, Slip Dress and 4 packs
- [x] Pre-Order adds packs, Slip Dress and Chocolate/Almond/Nude shades to the bag without a store listing
- [ ] Waiting on owner (later): a store with listings for packs, Slip Dress and Chocolate/Almond/Nude before checkout can open for them
- [x] Shop by Cut and Shop All list every cut in all six colors (Chocolate added)
- [x] Security check: quick scan, deep scan, package updates, checks from the owner's three Instagram reels
- [x] Host the site fonts on our own server instead of Google, so visitor data is not sent to Google on every page load; verified no Google requests on home, packs, product and shop pages.
- [x] Fix the deep security scan findings: subscriber exports cannot carry spreadsheet formulas, a phone number can only be added by an email that already signed up and never replaces an existing one, and the signup form gives everyone the same thank-you.
- [x] Pre-publish check: every page, link, photo and video on desktop and phone, plus menu, bag and signup click-through
- [x] Full in-depth security re-scan (quick scan, deep scan, packages, database checks); removed submitted contact details from error logs and paused optional text signup until email-ownership verification exists. Email signup is unchanged; 56 tests and desktop/phone popup checks passed.
- [x] Live-site signup test: owner submitted a real email on the published site and received the welcome email, confirming the email service and welcome workflow work end to end.
- [x] Portal access is hard-gated: a signed-in shopper who opens /portal, /admin/security or /admin/subscribers is sent back to the storefront; a signed-out visitor still goes to the sign-in page.
- [x] Account creation restricted to approved team emails only: the sign-in page refuses an unapproved email, and the database refuses it too. Approved emails still create accounts.
- [x] Owner decision on the portal address: keep it at hertones.com/portal on the existing Cloudflare hosting; no separate portal subdomain or DNS change.
- [x] Protect browser delivery: verified encrypted HTTPS, no published source maps, and server-only private keys; added baseline browser security headers. Browser code cannot be encrypted or fully hidden, and right-click blocking is not security. Preview and 65 tests pass; live header update waits on publishing.
- [x] Owner deployed the Free-plan Cloudflare /auth request limit: saved settings and dev-only burst verified; ordinary /auth and homepage requests returned 200 on dev, QA and production. No production or QA burst test performed. This limits page requests, not backend password checks.
- [x] Sign-in attempt limit: 5 wrong passwords per email in 15 minutes, then a 15-minute pause. Verified in the preview and on the deployed dev site (six wrong passwords: five refused, sixth paused with the wait message). Owner signed in successfully with a real team account, which cleared the count.

- [x] Selected security scan fixes: wrong passwords are counted per email and network by the server only, so a stranger cannot pause someone else's sign-in; a visitor or visit in Analytics can only be continued by the browser that started it; browsers cannot report purchases; a signup is counted only with proof from a completed signup. Needs a deploy to reach dev, QA and production; until dev is redeployed its sign-in has no attempt limit and its visits are not recorded.

## Later deployment and QA protection

- [ ] Deploy the existing sign-in attempt limit to QA and production; the owner asked to leave this for later.
- [ ] Owner to decide: extend the two dev-only blocking rules to qa-env.hertones.com; the owner asked to leave this for later.

## Implemented: Hertones web analytics

Full saved brief: [tasks/web-analytics.md](tasks/web-analytics.md). Existing storefront and portal styling is unchanged apart from the requested admin Analytics card and page. The owner chose the custom collection limit: 120 events per IP each minute, using only a keyed IP hash.

- [x] Admin-only Analytics card and /portal/analytics page with server-side role enforcement; existing administrator and signed-out denial verified in Chromium.
- [x] Invisible first-party tracking for page/session, product, tone, cut, bag, checkout, purchase, signup and outbound events; portal/auth and signed-in team traffic excluded, bots and privacy opt-outs suppressed, and no raw IPs or contact details stored. Rapid-navigation event loss was found and fixed; real tone, product and bag interactions verified.
- [x] Dashboard with URL-driven date ranges, previous-period comparison, overview, pausable 15-second live view, pages/sources/campaigns/geo/devices reports, funnel, tone/cut engagement, and CSV exports; real download verified.
- [x] Strict same-origin collection endpoint and versioned read APIs with scoped, hashed, show-once keys; creation, read use, rotation, revocation and last-used logging verified. Documentation, retention controls and optional signed purchase/signup webhook settings are included.
- [x] Private events/sessions/visitors storage with admin-only reads, collection-only writes, query indexes and event-driven 25-month retention. API and dashboard use the same aggregate functions; burst test accepted 120 events and refused the 121st. All 87 project tests pass.
- [ ] Production acceptance: deploy through the existing Cloudflare pipeline, visit hertones.com and confirm events appear in Live within seconds; also exercise employee/manufacturer route denial with a non-admin account. Preview admin, signed-out, privacy, API, dashboard and CSV checks passed.
- [ ] Automatic purchase capture needs a real order-confirmation source from the external checkout provider. Purchase events, funnel reporting and signed outgoing webhooks are ready, but no completed-order callback currently exists.

## Daily penetration testing by the security worker

- [x] Daily attack tests built (owner chose the dev site only): eleven harmless attack attempts against dev-env.hertones.com and the database's public access, results on the Security page with a Run tests now button. First run: nothing got in; 9 passed, 2 unclear.
- [ ] Publish the Lovable-hosted app so the 02:48 UTC daily schedule can reach the new tests; until then they only run from the Run tests now button in the preview.
- [x] Fixed the two unclear results: a made-up analytics key is now refused with a clean "valid API key required" answer instead of a server error, and the security worker's own doors answer "unauthorized" on a site that has no schedule key configured instead of a server error. Verified by tests; the dev site's own answers change only after its next deploy.
- [ ] Owner to decide: the dev site rejected a visit record that the preview accepted, so the analytics code running there is behind the current code. Re-check the collection endpoint and the two fixed doors after the next dev deploy.

## Analytics visual refresh

- [x] Modernize the Analytics page while preserving Hertones’ warm, understated aesthetic and existing tracking and reporting behavior; desktop and phone layouts, date comparison, live pause, CSV export, and settings access checked.

## Portal visual refresh

- [x] Modernize portal home, Security worker, and Launch list to match Analytics; preserve existing sign-in and permissions.
- [x] Check desktop and phone layouts and navigation for all three pages; team controls, monitoring selection, subscriber search, and signup tabs checked without changing real records.

## Later: in-app notifications

- [ ] Add in-app notifications for important Security worker and Launch list updates. Deferred at the owner's request; do not start until requested.

## Second round of selected security scan fixes

- [x] Analytics keys stop working the moment their creator loses admin access, and removing an admin switches off the keys they created. Database rule confirmed in place; no keys exist yet, so no live key was exercised.
- [x] Sign-in pause can no longer be triggered against a team member's usual browser by someone sharing their network: a browser that has signed in before is counted on its own. Rule covered by tests; wrong-password pause re-verified in the preview. The recognised-browser path was not exercised with a real sign-in. Needs a deploy to reach dev, QA and production.
- [x] Public visit collection finding left as is and marked not applicable: visit tracking has to accept anonymous browsers, and the existing protections stay.
- [x] Regression tests run for the selected findings: 20 targeted checks and all 102 project tests pass, including familiar-browser sign-in separation and a real temporary Analytics key losing access when its creator has no admin role. A separate live role-removal check confirmed automatic key revocation and rolled back every temporary change; no test keys or admin-access changes remain.

## Hertones tab icon

- [x] Owner only wanted the uploaded "her" wordmark with five skin-tone dots as the browser tab icon. Site-wide logo placement was not wanted and has been reverted.
