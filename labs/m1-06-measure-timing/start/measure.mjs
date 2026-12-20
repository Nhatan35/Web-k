import { execFileSync } from 'node:child_process';

const url = process.argv[2] || 'https://example.com';
// TODO: Gọi curl.exe với cờ -o NUL -s -w để in ra time_namelookup, time_connect, time_appconnect, time_starttransfer, time_total
console.log('Hãy gọi curl.exe đo timing cho:', url, typeof execFileSync);
