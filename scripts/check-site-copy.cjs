// Audit site-owned deployment assets; customer content is never rewritten by this check.
const fs = require('node:fs'), path = require('node:path');
const rules = [
  /\b(?:instagram|linked[ -]?in|twitter|tik[ -]?tok|facebook|pinterest|snapchat|threads|reddit|whatsapp|telegram|discord|twitch|wechat|weibo|mastodon|bluesky|bereal|tumblr|flickr|vimeo|clubhouse|quora)\b/i,
  /\bx\.com\b/i,
  /\b(?:every|all)\s+(?:(?:major|social(?:\s+media)?|your|supported)\s+)*(?:platforms?|channels?)\b/i,
  /\b(?:social\s+media|social\s+platforms?)\s+(?:under|in)\s+(?:one|a\s+single)\s+roof\b/i
];

function checkSiteCopy(directory, { skipStudio = false } = {}) {
  let count = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { if (skipStudio && entry.name === 'studio') continue; count += checkSiteCopy(file); continue; }
    if (!/\.(?:html|css|js|svg|json|webmanifest)$/.test(entry.name)) continue;
    const raw = fs.readFileSync(file, 'utf8'), text = raw.replace(/<[^>]*>/g, ' ');
    if (rules.some(rule => rule.test(raw) || rule.test(text))) throw Error('YouTube-only copy check failed in ' + file + '. Replace other social platform names and multi-platform claims before deploying.');
    count++;
  }
  return count;
}

module.exports = { checkSiteCopy };
if (require.main === module) console.log('YouTube-only copy checked in ' + checkSiteCopy(path.resolve(__dirname, '../public'), { skipStudio: true }) + ' site assets.');
