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

- Render All Shapes Pack with one shared layout across breakpoints to keep its photo, copy, and shopping link consistent.
- Keep Shop by Tone shade images mounted and preload/decode them before the section enters view so hover changes visibility without replacing image sources.
- Product size charts use one shared dialog and measurement module so unit conversion stays consistent across product pages.
- Share French Cut Chocolate media through src/lib/frenchCutChocolateMedia.ts so its homepage and gallery stay consistent; serve its files from public/images and public/videos because the external Cloudflare site cannot resolve Lovable-relative asset URLs.
- Share SideBySideGallery between French Cut Chocolate, Nude Boy Short and Espresso Bikini on every screen; keep other galleries unchanged to limit this layout to the requested products.
- Serve Nude Boy Short model photos from public/images/models for compatibility with external Cloudflare hosting.
- Use per-photo framing metadata in SideBySideGallery for uncropped photos so other gallery images retain their existing crop.
- Drive the construction section's 3D-style animation by seeking one compressed video from scroll progress, with a fitted poster and reduced-motion fallback; avoid large frame sequences to keep loading lightweight.
