import { execFileSync } from 'node:child_process';

const url = process.argv[2] || 'https://example.com';
const format = [
  'DNS (namelookup):   %{time_namelookup}s',
  'TCP (connect):      %{time_connect}s',
  'TLS (appconnect):   %{time_appconnect}s',
  'TTFB (first byte):  %{time_starttransfer}s',
  'Total:              %{time_total}s',
  'HTTP Status:        %{http_code}',
].join('\n');

try {
  const out = execFileSync('curl.exe', ['-o', 'NUL', '-s', '-w', format, url], {
    encoding: 'utf8',
  });
  console.log(`\n=== Kết quả đo timing cho ${url} ===`);
  console.log(out);
} catch (err) {
  console.error('Không chạy được curl.exe:', err.message);
  process.exit(1);
}
