<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Render All Shapes Pack from one shared block (a single photo and copy, reflowed by a responsive grid) to keep its photo, copy, and shopping link consistent across breakpoints.
- Link pack promotions to the existing /pack/$handle route and resolve names from packs.ts so they use the shared product gallery and shopping controls.
- Pack detail pages reuse the All Colors cut controls and ProductOptions for sizing; custom packs show one shared tone selector, while All Colors hides it; match orderable variants by exact Cut and Size without a first-variant fallback, so previews cannot order a different pack.
- Keep Shop by Tone shade images mounted and preload/decode them before the section enters view so hover changes visibility without replacing image sources.
- Product size charts use one shared dialog and measurement module so unit conversion stays consistent across product pages.
- Share French Cut Chocolate media through src/lib/frenchCutChocolateMedia.ts so its homepage and gallery stay consistent; serve its files from public/images and public/videos because the external Cloudflare site cannot resolve Lovable-relative asset URLs.
- Use ProductGalleryLayout and SideBySideGallery on every product detail page, including packs and slip dress, to keep the French Cut Chocolate layout consistent without altering product-specific shopping logic.
- Use the opt-in fillSingleImage gallery presentation for the All Colors empty placeholder so it fills the gallery without altering other product photo strips.
- Resolve All Colors gallery photos by the selected cut key so each cut shows its own six-tone pack image, independent of shopping variant matching.
- Keep the All Colors default cut in packSelection.ts and use dedicated Chocolate cut-preview assets on reference-matched backgrounds, preserving original product media and Shopify option labels.
- Use completeProductGallery to preserve real media and append clearly labeled local placeholders until a gallery has four photographs.
- Serve Nude Boy Short model photos from public/images/models for compatibility with external Cloudflare hosting.
- Use per-photo framing metadata in SideBySideGallery for uncropped photos so other gallery images retain their existing crop.
- Resolve Espresso Bikini shopping imagery through productImages.ts; its gallery ends with the same studio photo, while ProductShowcase keeps independent model/video media for the Foundation Collection exception.
- Resolve French Cut Chocolate shopping imagery to frenchChocolateProductStudio through productImages.ts, preserving gallery order and independent Foundation Collection model/video media.
- Resolve Nude Boy Short shopping imagery to its studio product photo through productImages.ts, preserving gallery order and independent Foundation Collection model/video media.

- Resolve homepage pack cards from PACKS and link to /pack/$handle so names, prices, photos, and destinations stay consistent.
- Keep each pack Shopify handle separate from other pack counts; never order a different count as a fallback.
- Keep public pack handles independent of Shopify lookup handles; redirect retired public URLs so address corrections preserve shopping behavior.

- Custom pack variants match the displayed Cut, Size, and Tone exactly so choosing a shade cannot order a different one.
- Resolve the 3-Pack diagonal gallery through threePackGallery.ts using the selected tone, with local public/images/packs media, so all three shapes change together without altering other packs.
- Resolve fixed 9- and 12-piece gallery arrangements through mixedPackGallery.ts by tone so exact garment counts and full-image framing remain consistent.
- Fill single-image pack galleries with object-cover object-left and the full desktop column height; use a 3:2 mobile frame so photos occupy the entire area without altering other product strips.
- Use GalleryPhotoViewer from SideBySideGallery for all product photo enlargement, with Radix focus trapping and shared bounded zoom; exclude videos so their native controls remain intact.
- Prioritize the construction animation's requested frame and draw it after decode even when scrolling has stopped; keep one scheduled scroll render and do not restart preloading on the first frame.
- While a construction frame decodes, show the nearest loaded frame and warm adjacent frames; reset canceled render handles so remounts cannot lock scrolling.
- Reuse frenchCutChocolateMedia for the reviews French Cut photo/video and current Foundation media for the other two cuts; use matching studio product thumbnails to avoid obsolete shade imagery.
- Keep Packs listing cards image-first in the Shop style; tone previews reuse existing pack galleries without changing ordering state.
- Serve every site image and video from public/images and public/videos by plain path, never from .asset.json pointers, because the external Cloudflare site cannot resolve Lovable-relative asset URLs.
- Packs listing tone previews use the 3:4 "-card-" files in public/images/packs so the photo backdrop fills the card; the 6-Pack card shows no tone row.
- Packs listing cards are one bordered card holding a square photo and the details beneath it, three per row from tablet up.
- Packs listing photos all sit on the same flat backdrop (rgb 234,231,220, #EAE7DC), and the whole card uses that same color; the 6-Pack card uses public/images/packs/six-colors-card.webp so the shared pack-6 photo elsewhere stays untouched.
- Preload routes on link intent and reuse Shopify catalog reads through the short browser cache in shopify.ts so page changes do not wait on repeat requests; never cache cart calls.
- Card Pre-Order Now labels only open the product page; ordering needs a size chosen there.
- Products without a store listing add browser-only bag lines via localBag.ts (never sent to Shopify; checkout blocked while present) so the bag holds the exact choice; Your Bag names lines with bagLineTitle/bagLineOptions.
- Build Shop by Cut and Shop All cards through completeCutListing so every cut lists all six tones even where the store lacks a shade.
- Keep keep_vars and the public Supabase runtime vars in wrangler.jsonc: a wrangler deploy otherwise deletes dashboard-set Text variables and portal sign-in checks fail; private values stay dashboard Secrets.
