// 只读核对双端规则和分组，使用内置模拟名称，不接触订阅或网络。
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const js = read('FlClash.js')
const conf = read('Shadowrocket.conf')
const lines = section => conf.split('[' + section + ']')[1].split(/^\[/m)[0]
  .split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))

// 从脚本声明读取候选组和默认项，避免硬编码两份预期结果。
const pools = JSON.parse(js.match(/var pools\s*=\s*(\[[\s\S]*?\]);/)[1])
const services = JSON.parse(js.match(/var services\s*=\s*(\[[\s\S]*?\]);/)[1])
const expected = services.map(([name, choices]) =>
  name + ' = select,' + choices.join(',') + ',policy-select-name=' + choices[0])
for (const [name, pattern, preferred] of pools) {
  if (preferred) assert(new RegExp(pattern).test(preferred), name + ' 的首选项不匹配')
  const pick = preferred ? 'policy-select-name=' + preferred + ',' : ''
  expected.push(name + ' = select,' + pick + 'policy-regex-filter=' + pattern)
}
const compare = (what, a, b) => {
  assert.equal(a.length, b.length, what + '数量不一致')
  a.forEach((line, i) => assert.equal(line, b[i], what + '第 ' + (i + 1) + ' 项不一致'))
}
compare('分组', lines('Proxy Group'), expected)

// 仅运行自己维护并审核过的脚本。测试时不使用真实节点数据。
const demo = {
  proxies: [...new Set(pools.map(row => row[2]).filter(Boolean))].map(name => ({ name })),
  'proxy-groups': [{ name: 'TAGSS', type: 'select', proxies: ['DIRECT'] }],
  rules: ['MATCH,DIRECT']
}
const result = runInNewContext(js + '\nmain(' + JSON.stringify(demo) + ')', {}, {
  timeout: 2000, contextCodeGeneration: { strings: false, wasm: false }
})
compare('运行时组名', Array.from(result['proxy-groups'], g => g.name), expected.map(x => x.split(' = ')[0]))
const desktop = Array.from(result.rules)
assert.equal(desktop[0], 'DOMAIN-KEYWORD,bestvike,DIRECT', 'bestvike 域名应优先直连')
assert.deepEqual(desktop.slice(-3), ['GEOSITE,cn,DIRECT', 'GEOIP,CN,DIRECT,no-resolve', 'MATCH,日常上网'])
const normalized = desktop.filter(r => r !== 'GEOSITE,cn,DIRECT')
  .map(r => r.replace(/^IP-CIDR6,/, 'IP-CIDR,').replace(/^MATCH,/, 'FINAL,'))
const mobile = lines('Rule')
compare('规则', mobile, normalized)

// 两端域名规则顺序相同。只模拟域名匹配，检查专用主机是否被更宽的规则抢先匹配。
function domainPolicy(host) {
  for (const rule of mobile) {
    const [type, value, policy] = rule.split(',')
    if (type === 'DOMAIN' && host === value) return policy
    if (type === 'DOMAIN-SUFFIX' && (host === value || host.endsWith('.' + value))) return policy
    if (type === 'DOMAIN-KEYWORD' && host.includes(value)) return policy
  }
}
for (const host of ['muse.ai', 'api.muse.ai', 'agent.meta.ai', 'hatch.metaaivm.com',
  'demo.cf.metaaiusercontent.com', 's.ecto1usercontent.com', 'demo.meta-agents-apps.workers.dev',
  'genai-graph.facebook.com']) {
  assert.equal(domainPolicy(host), 'AI统一', host)
}
assert.equal(domainPolicy('auth.meta.com'), '共享组件')
assert.equal(domainPolicy('graph.facebook.com'), '海外社交')
assert.equal(domainPolicy('bestvike.muse.ai'), 'DIRECT')
assert.equal(domainPolicy('unrelated.workers.dev'), undefined)
console.log('一致性通过。分组 %d 个，电脑 %d 条，手机 %d 条。', expected.length, desktop.length, mobile.length)
