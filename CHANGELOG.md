# Changelog

# Updates - December 2, 2026

## 🔒 Security

- **IP allow list takes ranges**: `ADMIN_ALLOWED_IPS` accepts single addresses and CIDR ranges, IPv4 or IPv6. A malformed entry now stops the app at startup instead of silently matching nobody.
- **Proxy setting enforced**: Setting the allow list without `TRUST_PROXY` stops the app at startup. Without it, every visitor behind a proxy looks like the proxy.
- **Refusals hidden from search**: The "Access denied" response now tells search engines not to index it and browsers not to cache it.

## ⚠️ Breaking Changes

- `ALLOWED_IPS` is renamed to `ADMIN_ALLOWED_IPS`, matching the other apps. Rename it in `.env`: the old name is ignored, so only localhost could reach the app.
- An allow list set without `TRUST_PROXY` now stops the app from starting. Set `TRUST_PROXY` when you set the list.

# Updates - November 17, 2026

## ⚠️ Breaking Changes

- If the database is missing a column this version needs, the app now refuses to start and prints the exact SQL to run. Before, it started anyway and saving images failed. Run the printed SQL, then start the app again.

# Updates - November 13, 2026

## ✨ New Features

- **Remove your stored OpenAI key**: Settings has a "Remove the stored key" option. The app then falls back to `OPENAI_API_KEY` from the environment.

## 🔧 Improvements

- **Flexible proxy setup**: `TRUST_PROXY` accepts a number of proxy hops or a list of proxy addresses, as well as `true`.
- **Better proxy warnings**: Proxy setup is checked on every request. A new warning shows when proxy headers arrive while `TRUST_PROXY` is off, because then every visitor looks like localhost.
- **Shared images get their own rate limit**: Images and downloads on shared pages have a separate limit, 10× the share-page limit, so big galleries no longer use up the page limit.
- **Clearer OpenAI errors**: When OpenAI is limiting requests you get a "try again" error. Other OpenAI failures no longer look like your mistake.
- **Correct share links behind a proxy**: Share links use the forwarded host name when it comes from a trusted proxy.
- **Cleaner shutdown**: Stopping the server closes idle connections, and it exits after 10 seconds if it hangs.
- **JSON errors for background requests**: Requests made by the page get errors as JSON, not an HTML page.
- …and 1 smaller change: setting `PUBLIC_GALLERY` without `PUBLIC_SHARE` now logs a warning instead of blocking startup.

## 🔒 Security

- **Forged IP addresses blocked**: `TRUST_PROXY=true` used to trust every proxy hop, so a visitor could fake `X-Forwarded-For` to get past the IP allow list or reset rate limits. Now only the hops you configure are trusted.
- **CSRF check on upload forms**: Before, every multipart form skipped the token check. Now only the five upload endpoints defer it until after the file is read, and any other multipart post without a token is rejected.
- **No internal error details**: Unexpected errors show a generic message instead of raw error text.
- **Download and archive limits**: Images fetched from OpenAI are capped at 64 MB and 60 seconds. Restores refuse archives over 100,000 entries, over 64 GB, or larger than the free disk space.
- **Backups no longer hold login sessions**: The database copy drops sessions and is securely wiped and compacted, so no trace of the API key survives. Restoring a backup logs you out.
- **Path tricks refused**: Empty, `.` and `..` file names return "not found" instead of reaching the folder above uploads.
- **Stricter input handling**: IDs must be plain whole numbers, and "false", "0", "off" and "no" now really mean off.
- …and 2 smaller changes: IPv6 allow-list entries match however the address is written, and a stored API key with a damaged encryption tag is rejected.

## ⚠️ Breaking Changes

- `TRUST_PROXY=true` now trusts exactly one proxy. Behind two or more proxies, set the hop count or the proxy addresses.
- Secure cookies and HSTS are turned on only by `NODE_ENV=production`, no longer by `TRUST_PROXY`. Set `NODE_ENV=production` if you relied on `TRUST_PROXY` for HTTPS cookies.
- The restore script refuses to run while the app is running, and non-interactive restores must pass `--yes`.
- Scripts that call the API see different error codes: OpenAI failures return 502 or 503 instead of 400, and a failed prompt import returns 500.

## 🐛 Fixes

- **Safer saving**: Saving never overwrites an existing file. A failed save removes the partial file, frees the storage quota and keeps the image so you can try again.
- **Correct image types**: JPEG and WebP results are saved and previewed with the right file type, not labelled PNG.
- **Crop behaves**: Crop handles stop at the image edge, and ratio-locked resizing keeps the opposite corner fixed.
- **Edit masks**: A mask drawn only with the eraser no longer counts as a selection. Flatten refuses a source with a different shape instead of stretching it.
- **Prompt order holds**: Rating or pinning a prompt keeps the list in the right order, and a double click on a star sends one rating.
- **Empty Trash is exact**: Only the images listed on the confirmation page are deleted.
- **Accurate dashboard**: Counts leave out trashed images, and tiny costs show "<$0.001" instead of "$0.00".
- …and 12 smaller fixes, including:
  - half-filled prices refused instead of saved as $0;
  - backups made in the same second no longer overwrite each other;
  - restore working on a fresh install;
  - storage totals no longer corrupted by overlapping scans.

# Updates - November 6, 2026

## ✨ New Features

- **Compare with a second take**: Compare sends your prompt to all three models plus a second image from your selected model. The results show in a labelled 2×2 grid, and a failure names the exact image that failed.

## 🔧 Improvements

- **New default model**: gpt-image-2.6-sunburst is now the default for both generating and editing.
- **Model picker stays usable while comparing**: Before, it was locked.
- **Tidier upload page**: The model buttons sit in three columns, and a model left alone on the last row spans the full width.

## ⚠️ Breaking Changes

- gpt-image-1.5, gpt-image-2.5-sunburst and gpt-image-2.5-flare are removed. They are replaced by gpt-image-2.6-sunburst and gpt-image-2.6-flare.
  - A saved default model and prompt defaults move to the new models automatically.
  - An `OPENAI_MODEL` in `.env` that names a removed model falls back to the default, so update it.
  - Already-saved images keep their original model label.

# Updates - October 6, 2026

## 🔧 Improvements

- **Model buttons on Edit and Upload**: Buttons replace the model dropdown, as on the Generate page.
- **Out-of-credits message**: When your OpenAI account runs out of credits, you're told to add funds. When OpenAI is only limiting requests, you're told to wait and try again. A compare where every model fails for the same reason shows the message once.
- **Fixed edit model**: The Edit page always starts on a set edit model, instead of the image's original model.
- **Long status messages wrap** on the Generate and Edit pages.

# Updates - September 2026

## ✨ New Features

- **Edit an image's prompt**: Change the prompt saved with an image from its "Show Prompt" pop-up. The prompt in your library stays unchanged.
- **Generation time**: Each generated or edited image records how long OpenAI took, shown on image cards and public share pages.
- **New models**: gpt-image-2.5-sunburst and gpt-image-2.5-flare are available.

## 🔧 Improvements

- **Compare all models**: Compare now sends the prompt to all four models, which costs four images.
- **Model buttons**: A row of buttons replaces the model dropdown on Generate and Settings.
- **Health check**: A public `/health` address answers for uptime monitors.

## ⚠️ Breaking Changes

- Existing databases need the new generation-time column. Run `node scripts/schema-gaps.js` and apply the SQL it prints.

# Initial Release - August 29, 2026

## ✨ New Features

- **Generate images**:
  - gpt-image-1.5 or gpt-image-2, in four sizes, one, two or four at a time.
  - Preview before saving.
  - Side-by-side compare of the two models.
  - Prompt templates with fill-in fields.
- **Edit and crop**: Paint a mask to edit part of an image, crop with free or fixed ratios, and compare an edit with its original on a slider.
- **Prompt library**: Ratings, pins, categories, per-prompt default size and model, notes, and JSON import and export.
- **Gallery**:
  - Grid or list view with search, favourites and collections.
  - Manual uploads.
  - Bulk zip download.
  - A Trash with restore.
- **Sharing**: Public links for single images (with optional readable URLs), collections, favourites and a public gallery. Each area has its own on/off switch.
- **Backups**: One-click backup and restore of the database, images and prompts, in the app or from the command line.
- **Usage and costs**: A dashboard with spend per model, a 30-day chart and storage use against a 500 MB quota. Prices are editable per model.
- …and settings and branding: your own name and icon, plus an optional "Made with" footer.

## 🔒 Security

- **IP allow list**: Only localhost and the addresses in `ALLOWED_IPS` can reach the app. It was renamed to `ADMIN_ALLOWED_IPS` on December 2, 2026. Public pages open only when their switch is on.
- **Login and sessions**: Single admin login with a constant-time password check, server-side sessions and a new session ID at sign-in.
- **CSRF tokens** on every form and background request.
- **Strict security headers**: A self-only Content Security Policy, no framing, and HSTS in production.
- **Rate limits** on login, generation, saving, share pages and zip downloads.
- **Encrypted API key**: The stored OpenAI key is encrypted with AES-256-GCM when `SETTINGS_ENC_KEY` is set. In production the app refuses to start without its secrets.
- **Public pages kept out of search** with `noindex, nofollow`.
