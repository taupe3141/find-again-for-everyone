<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All UI text comes from `src/lib/i18n` (ja source with `{漢字|かんじ}` furigana markup, other languages fall back to English); render via `Tx`/`Rt` from `src/lib/app-state.tsx` so furigana toggles work.
- Prototype data (posts, comments, notices, handwriting samples, settings) lives in localStorage via `AppProvider`; read it only after hydration to avoid SSR mismatches.
- AI features (photo auto-fill, handwriting match) run in `src/lib/ai.functions.ts` server functions through the Lovable AI Gateway SDK; never call models from the browser.
- Search logic is pure in `src/lib/search.ts` (normalizes kana/width, searches every language + furigana readings) and is covered by `search.test.ts`.
- Place lists (classrooms + special places) live only in `src/lib/classrooms.ts` and are reused by post, search filter and staff shelves; special places are i18n keys so every language reads them.
- Keep guide exit handling in Walkthrough's shared close callback so completion, skip, and dismissal persist the same state and navigate consistently.
- Keep action-pose assets optional in the shared mascot renderer so original illustrations remain available and all poses preserve their aspect ratio.
- Handwriting samples carry prototype person ownership; only owner images appear in the registry, and unattributed legacy samples are excluded rather than assigned to the current person.
- Keep classroom-aware handwriting ranking pure in `src/lib/handwriting.ts`: use the best sample per person, keep visual similarity unchanged, and batch all eligible samples through the existing server function.
- Keep phase-one handwriting translations in `src/lib/i18n/phase-one.ts`, merged into the shared dictionaries; randomized fortunes are explicitly entertainment, not AI personality inference.
