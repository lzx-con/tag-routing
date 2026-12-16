// 只读核对双端规则、分组与 FlClash 0.9.6 (Concord) 专属行为，使用内置模拟名称，不接触订阅或网络。
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const js = read('FlClash.js')
const conf = read('Shadowrocket.conf')
const lines = section => conf.split('[' + section + ']')[1].split(/^\[/m)[0]
  .split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))

// 从 FlClash.js 单一数据源读取声明，避免硬编码两份预期结果。
const hkFallback = JSON.parse(js.match(/var hkFallback\s*=\s*(\[[\s\S]*?\]);/)[1])
const pools = JSON.parse(js.match(/var pools\s*=\s*(\[[\s\S]*?\]);/)[1])
const services = JSON.parse(js.match(/var services\s*=\s*(\[[\s\S]*?\]);/)[1])
const desktopOnlyGroup = hkFallback[0]

// 校验每个线路池的首选项与 Concord policy-priority（禁止 Rust regex 不支持的环视语法）。
const expectedMobileGroups = services.map(([name, rawChoices]) => {
  const choices = rawChoices.filter(c => c !== desktopOnlyGroup)
  return name + ' = select,' + choices.join(',') + ',policy-select-name=' + choices[0]
})
for (const [name, pattern, preferred, desktopType, priority] of pools) {
  assert(desktopType === 'smart' || desktopType === 'select', name + ' 桌面端策略类型非法')
  if (preferred) assert(new RegExp(pattern).test(preferred), name + ' 的首选项不匹配正则')
  if (priority) {
    assert(!/\(\?[=!<]/.test(priority), name + ' 的 policy-priority 不应含 Rust 正则不支持的环视语法')
    for (const pair of priority.split(';')) {
      const idx = pair.lastIndexOf(':')
      assert(idx > 0 && Number(pair.slice(idx + 1)) > 0, name + ' 的 policy-priority 格式非法: ' + pair)
    }
  }
  const pick = preferred ? 'policy-select-name=' + preferred + ',' : ''
  expectedMobileGroups.push(name + ' = select,' + pick + 'policy-regex-filter=' + pattern)
}

const compare = (what, a, b) => {
  assert.equal(a.length, b.length, what + '数量不一致')
  a.forEach((line, i) => assert.equal(line, b[i], what + '第 ' + (i + 1) + ' 项不一致'))
}
compare('手机端分组', lines('Proxy Group'), expectedMobileGroups)

// 沙箱模拟节点：覆盖所有 10 个线路池，不接触真实订阅。
const demoProxies = [
  '🇭🇰 香港家宽 01丨1x HK',
  '🇭🇰 香港 01丨1x HK',
  '🇹🇼 台湾 01丨1x TW',
  '🇸🇬 新加坡 01丨1x SG',
  '🇺🇸 美国-洛杉矶 01丨1x US',
  '🇨🇦 加拿大-家宽 02丨1x CA',
  '🇹🇼 台湾家宽 01丨2x TW',
  '🇺🇸 美国-家宽 01丨5x US',
  '🇸🇬 新加坡家宽 01丨10x SG'
].map(name => ({ name }))

function runDesktop(groupName, allowLan = false) {
  const demo = {
    'allow-lan': allowLan,
    'cfw-bypass': ['localhost', '127.*', '10.*', '192.168.*', '<local>'],
    dns: {
      enable: true,
      listen: '0.0.0.0:7874',
      'use-hosts': false,
      'proxy-server-nameserver': ['udp://127.0.0.1:7874']
    },
    hosts: { 'entry.example.net': 'relay.example.net' },
    proxies: demoProxies,
    'proxy-groups': [{ name: groupName, type: 'select', proxies: ['DIRECT'] }],
    rules: ['MATCH,DIRECT']
  }
  return runInNewContext(js + '\nmain(' + JSON.stringify(demo) + ')', {}, {
    timeout: 2000, contextCodeGeneration: { strings: false, wasm: false }
  })
}

const result = runDesktop('🛫 TAGSS', false)
const resultMinimal = runDesktop('🙂 TAG极简', true)

// 校验桌面端组名、类型（smart / fallback / select）以及幂等重入保护。
const expectedDesktopNames = [
  ...services.map(s => s[0]),
  desktopOnlyGroup,
  ...pools.map(p => p[0])
]
compare('桌面端运行时组名', Array.from(result['proxy-groups'], g => g.name), expectedDesktopNames)
compare('TAG极简兼容组名', Array.from(resultMinimal['proxy-groups'], g => g.name), expectedDesktopNames)

const byGroup = new Map(Array.from(result['proxy-groups'], g => [g.name, g]))
assert.equal(byGroup.get(desktopOnlyGroup).type, 'fallback', '香港优先1x 应为 fallback 组')
for (const [name, , , desktopType, priority] of pools) {
  const g = byGroup.get(name)
  assert.equal(g.type, desktopType, name + ' 组类型不符')
  if (priority) assert.equal(g['policy-priority'], priority, name + ' policy-priority 缺失')
}

// 校验幂等性：对已生成配置再次运行 main() 应原样返回。
const rerun = runInNewContext(js + '\nmain(' + JSON.stringify(result) + ')', {}, {
  timeout: 2000, contextCodeGeneration: { strings: false, wasm: false }
})
compare('幂等重入组名', Array.from(rerun['proxy-groups'], g => g.name), expectedDesktopNames)

// 校验 DNS 与 hosts 保护逻辑。
assert.equal(result.dns['use-hosts'], true, '应强制启用 use-hosts')
assert.equal(result.dns.listen, '127.0.0.1:7874', 'allow-lan=false 时应收紧 dns.listen 至回环地址')
assert.equal(resultMinimal.dns.listen, '0.0.0.0:7874', 'allow-lan=true 时应保留原 dns.listen')
assert.equal(result.hosts['entry.example.net'], 'relay.example.net', '原订阅 hosts 应完整保留')
assert(result['cfw-bypass'].includes('*.local') && result['cfw-bypass'].includes('172.16.*'), 'cfw-bypass 应补齐内网绕过')

// 校验桌面端与手机端规则顺序一致性。
const desktop = Array.from(result.rules)
assert.equal(desktop[0], 'DOMAIN-KEYWORD,bestvike,DIRECT', 'bestvike 域名应优先直连')
assert(desktop.includes('GEOSITE,category-ads-all,广告拦截'), '桌面端应启用本机 GeoSite 广告分类')
assert.deepEqual(desktop.slice(-3), ['GEOSITE,cn,DIRECT', 'GEOIP,CN,DIRECT,no-resolve', 'MATCH,日常上网'])

const normalized = desktop.filter(r => !r.startsWith('GEOSITE,'))
  .map(r => r.replace(/^IP-CIDR6,/, 'IP-CIDR,').replace(/^MATCH,/, 'FINAL,'))
const mobile = lines('Rule')
compare('双端同步规则', mobile, normalized)

// 模拟域名顺序匹配，检查专用主机、锁港业务、直连保护与防误杀白名单是否按预期命中。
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
assert.equal(domainPolicy('bestvike.muse.ai'), 'DIRECT')
assert.equal(domainPolicy('user.tagss14.pro'), 'DIRECT')
assert.equal(domainPolicy('lol.qq.com'), 'DIRECT')
assert.equal(domainPolicy('wegame.com.cn'), 'DIRECT')
assert.equal(domainPolicy('anticheatexpert.com'), 'DIRECT')
assert.equal(domainPolicy('steamcontent.com'), 'DIRECT')
assert.equal(domainPolicy('chatgpt.com'), 'OpenAI')
assert.equal(domainPolicy('chatgpt.livekit.cloud'), 'OpenAI')
assert.equal(domainPolicy('claude.ai'), 'Claude')
assert.equal(domainPolicy('antigravity-pa.googleapis.com'), '谷歌AI')
assert.equal(domainPolicy('augmentcode.com'), '编程助手')
assert.equal(domainPolicy('auth.meta.com'), '共享组件')
assert.equal(domainPolicy('us-west.turn.livekit.cloud'), '共享组件')
assert.equal(domainPolicy('api.statsig.com'), '共享组件')
assert.equal(domainPolicy('wxsnsdy.tc.qq.com'), 'DIRECT')
assert.equal(domainPolicy('chat1.jd.com'), 'DIRECT')
assert.equal(domainPolicy('pagead2.googlesyndication.com'), '广告拦截')
assert.equal(domainPolicy('mcdn.bilivideo.cn'), '广告拦截')
assert.equal(domainPolicy('pcdn.yximgs.com'), '广告拦截')
assert.equal(domainPolicy('dyp2p-ali.douyucdn.cn'), '广告拦截')
assert.equal(domainPolicy('tiktok.com'), 'TikTok')
assert.equal(domainPolicy('v16.tiktokcdn.com'), 'TikTok')
assert.equal(domainPolicy('ani.gamer.com.tw'), '台湾媒体')
assert.equal(domainPolicy('litv.tv'), '台湾媒体')
assert.equal(domainPolicy('youtube.com'), '影音视频')
assert.equal(domainPolicy('graph.facebook.com'), '海外社交')
assert.equal(domainPolicy('tagss.pro'), '日常上网')
assert.equal(domainPolicy('unrelated.workers.dev'), undefined)

console.log(
  '一致性通过。桌面分组 %d 个（含香港优先1x），手机分组 %d 个；电脑 %d 条规则，手机 %d 条规则。',
  expectedDesktopNames.length, expectedMobileGroups.length, desktop.length, mobile.length
)
