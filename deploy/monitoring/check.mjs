// Smoke-test the actual provisioned dashboards through Grafana's data source.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const password = readFileSync(new URL('../../.env.monitoring/grafana_password', import.meta.url), 'utf8').trim();
const port = Number(process.env.GRAFANA_PORT || 3000);
const headers = { authorization: 'Basic ' + Buffer.from('admin:' + password).toString('base64') };
async function api(path) {
  const res = await fetch('http://127.0.0.1:' + port + '/api/' + path, { headers, redirect: 'error', signal: AbortSignal.timeout(10000) });
  assert.ok(res.ok, 'Grafana returned ' + res.status + ' for ' + path);
  return res.json();
}
const prom = async path => {
  const response = await api('datasources/proxy/uid/daymark-prometheus/api/v1/' + path);
  assert.equal(response.status, 'success', path);
  return response.data;
};
const query = async expr => (await prom('query?query=' + encodeURIComponent(expr))).result;
const target = (await prom('targets')).activeTargets.find(item => item.labels.job === 'daymark');
assert.equal(target?.health, 'up', target?.lastError || 'No successful Daymark scrape yet.');
const rules = (await prom('rules')).groups.find(group => group.name === 'daymark')?.rules;
assert.ok(rules?.length && rules.every(rule => rule.health === 'ok'), 'Check Prometheus rule evaluations.');
const enabled = (await query('daymark_team_enabled{job="daymark"}'))[0]?.value[1];
assert.ok(['0', '1'].includes(enabled), 'Missing runtime gauge.');
console.log('Daymark is up in ' + (enabled === '1' ? 'Team' : 'Solo') + ' mode. ' + rules.length + ' alert rules loaded.');
for (const rule of rules) if (rule.state !== 'inactive') console.warn(rule.name, rule.state);
for (const uid of ['daymark-traffic', 'daymark-team']) {
  const { dashboard } = await api('dashboards/uid/' + uid);
  let count = 0;
  for (const panel of dashboard.panels) {
    for (const { expr } of panel.targets) {
      await query(expr.replaceAll('$__rate_interval', '1m').replaceAll('$__range', '6h'));
      count++;
    }
  }
  console.log(dashboard.title, dashboard.panels.length, 'panels,', count, 'queries checked.');
}
