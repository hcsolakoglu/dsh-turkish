# dsh-turkish

Universal Turkish (`tr`) interface pack for the DeepSeek Harness (DSH) web GUI — compatible
with **DSH 0.2.x, 0.3.x, and 0.4.x+** (`>=0.2.0-0 <1.0.0-0`). Covers **99 namespaces and
6,145 strings** plus **216 version-specific overlay records** so placeholders and wording match
every supported DSH series. Installed as an ordinary client plugin through DSH's own locale
service — no core files are touched and user settings stay intact.

```sh
git clone https://github.com/hcsolakoglu/dsh-turkish.git
dsh plugin --profile web add ./dsh-turkish
```

Or install a pinned release directly from GitHub:

```sh
dsh plugin --profile web add "github:hcsolakoglu/dsh-turkish#v0.2.0"
```

Restart DSH, then **Settings → General → Language → Türkçe**. Strings without a Turkish entry
fall back to English. Sources, version overlays, validation and the glossary are in `README.md`
(Turkish) and `CONTRIBUTING.md`.

Known limits: the pre-boot shell strings (`Loading plugins…`) live outside the locale API and are
only changed by the opt-in `tools/shell-strings.mjs`; third-party plugins that hardcode their own
labels are not translatable; host messages and model output remain as produced.

MIT licensed.
