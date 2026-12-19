Browser dependencies (vendored locally)

- marked 18.1.1 — MIT license; see MARKED-LICENSE.txt
- DOMPurify 3.4.17 — Apache License 2.0 or Mozilla Public License 2.0; see the DOMPURIFY license files
- supabase-js 2.120.1 (supabase.js = dist/umd/supabase.js from the npm package) — MIT license; see SUPABASE-JS-LICENSE.txt
  sha256 (base64): zWssIBVNVpoGsY8+c0k9sOLVmyrkTdgxegRqhhPKUkY=
- lottie-web 5.12.2 (lottie.min.js = build/player/lottie.min.js from the npm package; identical to cdnjs bodymovin/5.12.2) — MIT license; see LOTTIE-WEB-LICENSE.txt
  sha256 (base64): oHVzIfl0UnvaPMJZO/Vsx//kV4QhJJztauSf+xxSn5A=
- qrcodejs 1.0.0 (qrcode.min.js from the npm package) — MIT license; see QRCODEJS-LICENSE.txt
  sha256 (base64): xUHvBjJ4hahBW8qN9gceFBibSFUzbe9PNttUvehITzY=

User-authored Markdown is parsed in the browser and sanitized with DOMPurify before being inserted into the preview.

These libraries are served from this site instead of a CDN so that every page, including /admin,
runs a fixed, reviewed copy and a compromised CDN or package release cannot inject code into the
site's origin (where the admin session lives). To upgrade one, replace its file with the same file
from the new npm release and update the version and hash above. Hashes refer to the files with LF
line endings, as stored in Git.
