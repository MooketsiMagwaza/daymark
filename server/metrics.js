// No browser script, persistent identifiers or labels derived from user input.
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { sameToken } from './auth.js';
import { sharedTables } from './store.js';

const buckets = [10, 50, 100, 250, 500, 1000, 5000];
const pages = ['home', 'today', 'project', 'downloads', 'windows', 'android', 'docs'];
function pageName(path) {
  if (path === '/' || path === '/home/') return 'home';
  if (path === '/dashboard/') return 'today';
  if (path === '/project/') return 'project';
  if (path === '/downloads/') return 'downloads';
  if (path === '/docs/') return 'docs';
  if (path.startsWith('/downloads/') && path.endsWith('.exe')) return 'windows';
  if (path.startsWith('/downloads/') && path.endsWith('.apk')) return 'android';
}

const zeroes = keys => Object.fromEntries(keys.map(key => [key, 0]));

export function createMetrics(now = () => performance.now()) {
  const since = now();
  const counts = { requests: 0, rejected: 0, failed: 0, aborted: 0, slow: 0 };
  const duration = new Array(buckets.length + 1).fill(0);
  const views = zeroes(pages);
  const changes = zeroes(sharedTables);
  const batches = { committed: 0, replayed: 0 };
  let sumMs = 0, active = 0, uploadBytes = 0, edits = 0, overlaps = 0, evictions = 0;

  // DM-55. Only compare the immediately preceding save to an existing block.
  // Salt per process, forget after 10 s, cap memory even during bulk changes.
  const key = randomBytes(32);
  const hash = value => createHmac('sha256', key).update(value).digest('base64url');
  const recent = new Map();
  function expire() {
    const cutoff = now() - 10000;
    for (const [block, last] of recent) {
      if (last.at >= cutoff) break;
      recent.delete(block);
    }
  }
  function changed({ repeated, patches }, by) {
    if (repeated) { batches.replayed++; return; }
    batches.committed++;
    expire();
    const at = now();
    const actor = hash(by);
    for (const patch of patches) {
      changes[patch.table]++;
      if (patch.table !== 'notes') continue;
      for (const block of patch.lists?.blocks?.set ?? []) {
        if (block.isNew || typeof block.set?.text !== 'string') continue;
        const id = hash(JSON.stringify([patch.id, block.id]));
        const last = recent.get(id);
        edits++;
        if (last && last.actor !== actor && at - last.at <= 10000) overlaps++;
        recent.delete(id);
        recent.set(id, { actor, at });
        if (recent.size > 20000) { recent.delete(recent.keys().next().value); evictions++; }
      }
    }
  }

  return {
    expire, changed,
    uploaded(bytes) { uploadBytes += bytes; },
    page(response, path) {
      const page = pageName(path);
      if (page) response.once('finish', () => {
        if ([200, 304].includes(response.statusCode)) views[page]++;
      });
    },
    track(response) {
      const start = now();
      active++;
      response.once('close', () => {
        active--;
        if (!response.writableFinished) { counts.aborted++; return; }
        const ms = now() - start;
        sumMs += ms;
        counts.requests++;
        if (response.statusCode >= 500) counts.failed++;
        else if (response.statusCode >= 400) counts.rejected++;
        if (ms >= 1000) counts.slow++;
        const index = buckets.findIndex(limit => ms <= limit);
        duration[index < 0 ? buckets.length : index]++;
      });
    },
    snapshot() {
      let sum = 0;
      const index = duration.findIndex(count => (sum += count) >= counts.requests * 0.95);
      return { uptimeSeconds: Math.floor((now() - since) / 1000), ...counts,
        p95UpperMs: counts.requests ? buckets[index] ?? '>5000' : null };
    },

    // Prometheus text format. All label names and values come from fixed lists.
    render(team) {
      const lines = [];
      const metric = (name, help, type, value, label) => {
        const id = 'daymark_' + name;
        lines.push('# HELP ' + id + ' ' + help, '# TYPE ' + id + ' ' + type);
        if (label) for (const [key, count] of Object.entries(value)) lines.push(`${id}{${label}="${key}"} ${count}`);
        else if (value !== undefined) lines.push(id + ' ' + Number(value));
      };
      const gauge = (name, help, value) => metric(name, help, 'gauge', value);
      const counter = (name, help, value, label) => metric(name + '_total', help, 'counter', value, label);
      const memory = process.memoryUsage();
      const cpu = process.cpuUsage();
      gauge('uptime_seconds', 'Time since this server started.', (now() - since) / 1000);
      gauge('resident_memory_bytes', 'Resident memory of the server process.', memory.rss);
      gauge('heap_used_bytes', 'Memory used on the JavaScript heap.', memory.heapUsed);
      counter('cpu_seconds', 'User and system CPU time consumed by the process.', (cpu.user + cpu.system) / 1e6);
      gauge('team_enabled', 'Whether the server provides team collaboration.', Boolean(team));
      counter('page_requests', 'Completed GET responses with status 200 or 304. Excludes partial transfers.', views, 'page');
      if (team) {
        gauge('database_ready', 'Database schema readiness.', team.ready);
        gauge('database_schema', 'Current schema version.', team.schema);
        gauge('workspace_revision', 'Latest workspace revision.', team.revision);
        gauge('live_streams', 'Current server-sent event connections.', team.streams);
        gauge('connected_people', 'Distinct accounts with a live connection.', team.people);
        gauge('storage_bytes', 'Space used by team uploads.', team.storageBytes);
        gauge('capacity_bytes', 'Configured upload capacity.', team.capacityBytes);
        if (team.backupEnabled !== undefined) {
          gauge('backup_enabled', 'Automatic backups configured.', team.backupEnabled);
          gauge('last_backup_timestamp_seconds', 'Oldest daily database copy across configured destinations, or zero until observed.', team.lastBackup);
        }
        if (team.disk) {
          gauge('disk_available_bytes', 'Disk space available for the data folder.', team.disk.bavail * team.disk.bsize);
          gauge('disk_size_bytes', 'Total disk space for the data folder.', team.disk.blocks * team.disk.bsize);
        }
        counter('uploaded_bytes', 'Accepted upload bytes before deduplication.', uploadBytes);
        counter('batches', 'Accepted change batches by outcome.', batches, 'outcome');
        counter('record_changes', 'Committed record patches from the changes API.', changes, 'table');
        counter('block_edits', 'Committed text edits to existing page blocks.', edits);
        counter('block_overlaps', 'Text edits within ten seconds of a different account editing the same block.', overlaps);
        counter('block_evictions', 'Recent block fingerprints discarded early at the memory limit.', evictions);
        gauge('api_in_flight', 'In-flight API requests excluding events.', active);
        counter('api_requests', 'Completed API requests excluding events.', {
          success: counts.requests - counts.rejected - counts.failed, '4xx': counts.rejected, '5xx': counts.failed,
        }, 'status');
        counter('api_aborted', 'API responses closed before completion.', counts.aborted);
        counter('api_slow', 'Completed API requests taking at least one second.', counts.slow);
        const name = 'api_request_duration_seconds';
        metric(name, 'API time through response completion, excluding events.', 'histogram');
        let cumulative = 0;
        duration.forEach((n, index) => {
          cumulative += n;
          const upper = index === buckets.length ? '+Inf' : buckets[index] / 1000;
          lines.push(`daymark_${name}_bucket{le="${upper}"} ${cumulative}`);
        });
        lines.push(`daymark_${name}_sum ${sumMs / 1000}`, `daymark_${name}_count ${counts.requests}`);
      }
      return lines.join('\n') + '\n';
    },
  };
}

// Separate listener. The public app, including its owner session, cannot scrape.
export function createMonitor(token, render) {
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) throw new Error('Use a 32–128 character base64url metrics token.');
  return createServer(async (request, response) => {
    response.setHeader('cache-control', 'no-store');
    if (request.method !== 'GET' || request.url !== '/metrics') return response.writeHead(404).end();
    if (!sameToken(request.headers.authorization || '', 'Bearer ' + token)) {
      return response.writeHead(401, { 'www-authenticate': 'Bearer' }).end();
    }
    try {
      const body = await render();
      response.writeHead(200, { 'content-type': 'text/plain; version=0.0.4; charset=utf-8' }).end(body);
    } catch {
      response.writeHead(503).end('Metrics unavailable.\n');
    }
  });
}
