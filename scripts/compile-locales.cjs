const { mkdirSync, readFileSync, readdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

// Versioned files remain the single source of truth. Keep the two lookup
// languages in the initial bundle and merge all other corrections at build time.
function compileLocales() {
  const source = join(__dirname, "../app/locales");
  const output = join(source, "compiled");
  const read = file => JSON.parse(readFileSync(join(source, file), "utf8"));
  const versions = readdirSync(source).filter(file => /^v\d+\.json$/.test(file))
    .sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
  const rows = versions.flatMap(read);
  mkdirSync(output, { recursive: true });
  function emit(file, value) {
    const path = join(output, file);
    const data = JSON.stringify(value) + "\n";
    try {
      if (readFileSync(path, "utf8") === data) return;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    writeFileSync(path, data);
  }
  emit("updates.json", rows.map(({ id, en, zh }) => [id, en, zh]));
  for (const locale of ["ja", "ko", "ru", "vi"]) {
    const labels = read(locale + ".json");
    for (const row of rows) labels[row.id] = row[locale];
    emit(locale + ".json", labels);
  }
}

module.exports = { compileLocales };
if (require.main === module) compileLocales();
