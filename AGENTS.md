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
- Scope SideBySideGallery to French Cut Chocolate on every screen (phone, tablet, desktop); leave other product galleries unchanged for this trial.
