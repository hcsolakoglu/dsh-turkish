# dsh-turkish

Turkish (`tr`) interface pack for the DeepSeek Harness (DSH) web GUI. 91 namespaces,
5,450 translated strings, installed as an ordinary client plugin through DSH's own locale
service — no core files are touched.

```sh
git clone https://github.com/hcsolakoglu/dsh-turkish.git
dsh plugin --profile web add ./dsh-turkish
```

Restart DSH, then **Settings → General → Language → Türkçe**. Strings without a Turkish entry
fall back to English. Sources, validation and the glossary are in `README.md` (Turkish) and
`CONTRIBUTING.md`.

Known limits: the pre-boot shell strings (`Loading plugins…`) live outside the locale API and are
only changed by the opt-in `tools/shell-strings.mjs`; third-party plugins that hardcode their own
labels are not translatable; host messages and model output remain as produced.

MIT licensed.
