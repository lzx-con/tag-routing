// TAG Windows 分流 1.2（系统代理）  |  Clash Verge Rev 2.5.10  |  2026-12-12
// 仅用于 TAG 卡片的「扩展脚本」。不要双击，不要再叠加旧脚本。
// 重新生成本次运行的分组和规则，保留订阅节点、DNS、端口、TUN 等配置。
// 组名与手机端一致。日常优先香港家宽 01，海外 AI 优先洛杉矶 01。
// 单个 AI 更换线路后，如需共享支付与验证主机跟随，请在「共享组件」选择该服务。
// 使用 Google 登录时可同步调整「谷歌账号」，完成后恢复。共享主机影响其他网站。
// 本脚本不读取节点连接信息，不发起网络请求，不载入远程脚本。
function main(config, profileName) {
  function note(s) {
    if (typeof console !== "undefined" && typeof console.log === "function") console.log("[TAG] " + s);
  }
  function skip(reason) {
    note("未应用，继续使用输入配置。原因：" + reason);
    return config;
  }
  if (!config || !Array.isArray(config.proxies) || !config.proxies.length ||
      !Array.isArray(config["proxy-groups"]) || !Array.isArray(config.rules)) {
    return skip("需要带有内联节点和规则的完整订阅");
  }
  var prior = config["proxy-groups"];
  var tagged = false, built = 0, i, k, p, n;
  for (i=0; i<prior.length; ++i) {
    n = prior[i] && prior[i].name;
    if (typeof n !== "string") return skip("原策略组结构异常");
    if (/(?:^|\s)TAGSS\s*$/i.test(n)) tagged = true;
    if (n === "影音港家宽1x" || n === "下载港家宽1x" || n === "AI统一") built++;
  }
  if (!tagged && built === 3) return config;
  if (!tagged) return skip("未识别到 TAGSS，请确认订阅");
  if (config["sub-rules"] && Object.keys(config["sub-rules"]).length) return skip("存在额外子规则，需先检查依赖");

  // 格式为组名、正则、首选节点。高倍率线路只作为可选项。
  var pools = [
    ["香港家宽1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*香港家[宽寬]\\s*[0-9]+\\s*[丨|｜]\\s*1[xX]\\s*[Hh][Kk]\\s*$","🇭🇰 香港家宽 01丨1x HK"],
    ["美国常规1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*美[国國]\\s*[-－–—]\\s*(?!.*家[宽寬])(?!.*住宅)[一-鿿]+(?:\\s*[0-9]+)?\\s*[丨|｜]\\s*1[xX]\\s*[Uu][Ss]\\s*$","🇺🇸 美国-洛杉矶 01丨1x US"],
    ["香港普通1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*香港\\s*[0-9]+\\s*[丨|｜]\\s*1[xX]\\s*[Hh][Kk]\\s*$","🇭🇰 香港 01丨1x HK"],
    ["影音港家宽1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*香港家[宽寬]\\s*[0-9]+\\s*[丨|｜]\\s*1[xX]\\s*[Hh][Kk]\\s*$","🇭🇰 香港家宽 01丨1x HK"],
    ["下载港家宽1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*香港家[宽寬]\\s*[0-9]+\\s*[丨|｜]\\s*1[xX]\\s*[Hh][Kk]\\s*$","🇭🇰 香港家宽 01丨1x HK"],
    ["台日新1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*(?:台[湾灣]|臺灣|日本|新加坡)\\s*[0-9]+\\s*[丨|｜]\\s*1[xX]\\s*(?:[Tt][Ww]|[Jj][Pp]|[Ss][Gg])\\s*$",""],
    ["全球常规1x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*[丨|｜]\\s*1[xX]\\s*[A-Za-z][A-Za-z]\\s*$",""],
    ["美国家宽5x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量)).*美[国國]\\s*[-－–—]?\\s*家[宽寬]\\s*[0-9]+\\s*[丨|｜]\\s*5[xX]\\s*[Uu][Ss]\\s*$","🇺🇸 美国-家宽 01丨5x US"],
    ["其他家宽2至10x","^(?!.*(?:实验|實驗|测试|測試|游戏|遊戲|专用|專用|星链|星鏈|蜂窝|蜂窩|到期|剩余|流量))(?!.*[Uu][Ss]\\s*$).*家[宽寬].*[丨|｜]\\s*(?:2|3|5|10)[xX]\\s*[A-Za-z][A-Za-z]\\s*$",""]
  ];
  var services = [
    ["日常上网",["香港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x"]],
    ["AI统一",["美国常规1x","香港家宽1x","台日新1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["OpenAI",["AI统一","香港家宽1x","美国常规1x","台日新1x","美国家宽5x","其他家宽2至10x"]],
    ["Claude",["AI统一","香港家宽1x","美国常规1x","台日新1x","美国家宽5x","其他家宽2至10x"]],
    ["谷歌AI",["AI统一","香港家宽1x","美国常规1x","台日新1x","美国家宽5x","其他家宽2至10x"]],
    ["编程助手",["AI统一","香港家宽1x","美国常规1x","台日新1x","美国家宽5x","其他家宽2至10x"]],
    ["共享组件",["AI统一","OpenAI","Claude","谷歌AI","编程助手","日常上网"]],
    ["谷歌账号",["香港家宽1x","AI统一","谷歌AI","OpenAI","Claude","编程助手"]],
    ["影音视频",["香港家宽1x","影音港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["Netflix",["影音视频","香港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["Disney",["影音视频","香港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["开发下载",["香港家宽1x","下载港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["海外社交",["香港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["谷歌通用",["香港家宽1x","AI统一","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]],
    ["微软服务",["DIRECT","香港家宽1x","香港普通1x","台日新1x","美国常规1x","全球常规1x","美国家宽5x","其他家宽2至10x"]]
  ];
  var used = Object.create(null), byName = Object.create(null), lines = [], out = [];
  for (i=0; i<config.proxies.length; ++i) {
    p = config.proxies[i];
    n = p && p.name;
    if (!n || typeof n !== "string" || used[n]) return skip("节点重名或缺名");
    used[n] = true;
  }
  for (i=0; i<pools.length; ++i) {
    var spec = pools[i], rx = new RegExp(spec[1]), hits = [], pick = -1, backup = -1;
    if (used[spec[0]]) return skip("存在与线路组同名的节点");
    for (k=0; k<config.proxies.length; ++k) {
      n = config.proxies[k].name;
      if (!rx.test(n)) continue;
      if (spec[2] && n === spec[2]) pick = hits.length;
      if (spec[2] && backup < 0) {
        var key = spec[2].split("丨")[0].replace(/^[^一-鿿]*/, "").replace(/\s/g, "");
        var label = n.split(/[丨|｜]/)[0].replace(/\s/g, "").replace(/[－–—]/g, "-").replace(/寬/g, "宽").replace(/國/g, "国");
        if (label.slice(-key.length) === key) backup = hits.length;
      }
      hits.push(n);
    }
    if (pick < 0) pick = backup;
    if (pick > 0) hits.unshift(hits.splice(pick,1)[0]);
    if (!hits.length) {
      note(spec[0] + " 没有符合条件的节点，该组暂时拒绝连接。请手动换组或还原脚本。");
      hits = ["REJECT"];
    } else if (spec[2] && pick < 0) note(spec[0] + " 原首选已缺失，请重新确认同组编号。");
    byName[spec[0]] = true;
    lines.push({name:spec[0], type:"select", proxies:hits});
  }
  for (i=0; i<services.length; ++i) {
    n = services[i][0];
    if (used[n] || byName[n]) return skip("业务组与节点或线路组重名");
    byName[n] = true;
    out.push({name:n, type:"select", proxies:services[i][1].slice()});
  }
  // 专用主机优先；广告只拦截明确列出的主机。规则与手机端一一对应。
  var rules = [];
  function add(kind, dest, names) {
    var tokens = names.split(" ");
    for (var q=0; q<tokens.length; ++q) rules.push(kind + "," + tokens[q] + "," + dest);
  }
  function exact(dest, names) { add("DOMAIN",dest,names); }
  function suffix(dest, names) { add("DOMAIN-SUFFIX",dest,names); }

  // 01   优先直连、局域网、系统连通性和支付
  rules.push("DOMAIN-KEYWORD,bestvike,DIRECT");
  rules.push("IP-CIDR,127.0.0.0/8,DIRECT,no-resolve");
  rules.push("IP-CIDR,10.0.0.0/8,DIRECT,no-resolve");
  rules.push("IP-CIDR,172.16.0.0/12,DIRECT,no-resolve");
  rules.push("IP-CIDR,192.168.0.0/16,DIRECT,no-resolve");
  rules.push("IP-CIDR,169.254.0.0/16,DIRECT,no-resolve");
  rules.push("IP-CIDR,100.64.0.0/10,DIRECT,no-resolve");
  rules.push("IP-CIDR,224.0.0.0/4,DIRECT,no-resolve");
  rules.push("IP-CIDR,255.255.255.255/32,DIRECT,no-resolve");
  rules.push("IP-CIDR6,::1/128,DIRECT,no-resolve");
  rules.push("IP-CIDR6,fc00::/7,DIRECT,no-resolve");
  rules.push("IP-CIDR6,fe80::/10,DIRECT,no-resolve");
  rules.push("IP-CIDR6,ff00::/8,DIRECT,no-resolve");
  suffix("DIRECT", "localhost local lan home.arpa internal msftncsi.com msftconnecttest.com alipay.com alipayobjects.com");
  suffix("DIRECT", "alipayplus.com tenpay.com unionpay.com unionpayintl.com jdpay.com chinapay.com chinaums.com 95516.com");
  suffix("DIRECT", "cmbchina.com cmbimg.com ccb.com icbc.com boc.com abchina.com bankcomm.com psbc.com cgbchina.com spdb.com");
  suffix("DIRECT", "hxb.com citicbank.com pingan.com");

  // 02   国内模型、国产工具和开发镜像
  suffix("DIRECT", "z.ai minimax.io qwen.ai moonshot.ai deepseek.com kimi.com kimi.ai zhipuai.com glm.ai zhipuai.net");
  suffix("DIRECT", "doubao.com volces.com volcengine.com volcengineapi.com minimax.chat minimaxi.com qwenlm.ai tongyi.com");
  suffix("DIRECT", "modelscope.net iflytek.com baichuan-ai.com stepfun.com stepfun.ai npmmirror.com npmmirror.net taobao.org");
  suffix("DIRECT", "gitee.com gitee.io gitcode.com gitcode.net coding.net dcloud.io dcloud.net uniapp.io segmentfault.com");
  suffix("DIRECT", "csdn.net oschina.net cnblogs.com bootcdn.net bootcss.com staticfile.org upyun.com qiniu.com qiniucdn.com");
  suffix("DIRECT", "qbox.me myqcloud.com tencentcs.com huaweicloud.com myhuaweicloud.com 123pan.com");

  // 03   海外 AI 的服务域名，放在通用 Google、GitHub 和微软之前
  exact("OpenAI", "cdn.openaimerge.com o207216.ingest.sentry.io o33249.ingest.sentry.io o207216.ingest.us.sentry.io");
  exact("OpenAI", "o33249.ingest.us.sentry.io chat.openai.com.cdn.cloudflare.net openai-api.arkoselabs.com");
  exact("OpenAI", "chatgpt.livekit.cloud openaicom-api-bdcpf8c6d2e9atf6.z01.azurefd.net");
  exact("OpenAI", "openaicomproductionae4b.blob.core.windows.net production-openaicom-storage.azureedge.net");
  exact("OpenAI", "openaiapi-site.azureedge.net openaicom.imgix.net");
  suffix("OpenAI", "oaistatsig.com chatgpt.com openai.com oaistatic.com oaiusercontent.com chat.com sora.com");
  suffix("OpenAI", "openaipublic.blob.core.windows.net");
  exact("Claude", "servd-anthropic-website.b-cdn.net");
  suffix("Claude", "anthropic.com claude.ai claude.com claudeusercontent.com claudemcpclient.com claudemcpcontent.com clau.de");
  suffix("谷歌AI", "gemini.google.com gemini.google aistudio.google.com ai.google.dev ai.studio antigravity.google");
  suffix("谷歌AI", "antigravity.google.com antigravity-unleash.goog gemini.gstatic.com notebooklm.google.com");
  suffix("谷歌AI", "notebooklm.google notebook.google.com notebook.google makersuite.google.com generativeai.google");
  suffix("谷歌AI", "bard.google.com labs.google labs.google.com jules.google jules.google.com deepmind.google deepmind.com");
  suffix("谷歌AI", "flow.google flow.google.com opal.google opal.google.com stitch.withgoogle.com");
  exact("谷歌AI", "geller-pa.googleapis.com proactivebackend-pa.googleapis.com robinfrontend-pa.googleapis.com");
  exact("谷歌AI", "aiplatform.googleapis.com cloudcode-pa.googleapis.com daily-cloudcode-pa.googleapis.com");
  exact("谷歌AI", "cloudaicompanion.googleapis.com businessaicode.googleapis.com generativelanguage.googleapis.com");
  exact("谷歌AI", "antigravity-pa.googleapis.com antigravity.googleapis.com notebooklm-pa.googleapis.com");
  exact("谷歌AI", "notebooklm.googleapis.com geminiweb-pa.clients6.google.com geminiweb-pa.clients.google.com");
  exact("谷歌AI", "appsgenaiserver-pa.googleapis.com appsgenaiserver-pa.clients6.google.com");
  exact("谷歌AI", "appsgenaiserver-pa.clients.google.com alkalimakersuite-pa.clients6.google.com");
  exact("谷歌AI", "alkalicore-pa.clients6.google.com webchannel-alkalimakersuite-pa.clients6.google.com");
  exact("谷歌AI", "aisandbox-pa.googleapis.com aicode.googleapis.com aida.googleapis.com");
  suffix("编程助手", "cursor.sh cursor.com cursorapi.com cursor-cdn.com windsurf.com codeium.com codeiumdata.com");
  suffix("编程助手", "githubcopilot.com copilot.microsoft.com");
  exact("编程助手", "origin-tracker.githubusercontent.com copilot-proxy.githubusercontent.com");
  exact("编程助手", "copilot-telemetry.githubusercontent.com copilot.github.com");
  exact("AI统一", "router.huggingface.co api-inference.huggingface.co");
  suffix("AI统一", "services.ai.azure.com openai.azure.com endpoints.huggingface.cloud ollama.com perplexity.ai pplx.ai");
  suffix("AI统一", "openrouter.ai grok.com x.ai mistral.ai poe.com character.ai cohere.com cohere.ai together.ai groq.com");

  // Muse 的对话、云端虚拟机和文件。只匹配专用主机，保留其他 Facebook 和 Workers 流量的原策略。
  suffix("AI统一", "muse.ai meta.ai metaaivm.com metaaiusercontent.com ecto1usercontent.com meta-agents-apps.workers.dev");
  exact("AI统一", "ai.meta.com genai-graph.facebook.com production.museai.com hatch.ecto1.ai");

  // 03B  共享登录、结账、遥测和支持。按主机分流，其他网站调用这些主机也受影响
  suffix("共享组件", "auth.meta.com");
  exact("共享组件", "cdn.workos.com forwarder.workos.com frontend-apps-multi-region.workos.com images.workoscdn.com");
  exact("共享组件", "setup.workos.com workos.imgix.net challenges.cloudflare.com client-api.arkoselabs.com");
  suffix("共享组件", "js.stripe.com link.com");
  exact("共享组件", "humb.apple.com connect-js.stripe.com checkout.stripe.com api.stripe.com billing.stripe.com buy.stripe.com");
  exact("共享组件", "invoice.stripe.com hooks.stripe.com m.stripe.com m.stripe.network q.stripe.com r.stripe.com");
  exact("共享组件", "payments.stripe.com pay.stripe.com auth.stripe.com verify.stripe.com a.stripecdn.com b.stripecdn.com");
  exact("共享组件", "c.stripecdn.com f.stripecdn.com rum.browser-intake-datadoghq.com rum.browser-intake-us5-datadoghq.com");
  exact("共享组件", "http-intake.logs.us5.datadoghq.com api.statsig.com events.statsigapi.net js.intercomcdn.com");
  exact("共享组件", "widget.intercom.io api-iam.intercom.io host.livekit.cloud turn.livekit.cloud");
  exact("谷歌账号", "accounts.google.com accounts.google.com.hk oauth2.googleapis.com accounts.youtube.com payments.google.com");
  exact("谷歌账号", "pay.google.com");

  // 04   仅精确匹配独立广告主机
  exact("REJECT", "pagead2.googlesyndication.com googleads.g.doubleclick.net ad.doubleclick.net pubads.g.doubleclick.net");
  exact("REJECT", "securepubads.g.doubleclick.net adservice.google.com ads.mopub.com ads.youtube.com");
  exact("REJECT", "adserver.unityads.unity3d.com");

  // 05   视频与音乐
  suffix("Netflix", "netflix.com netflix.net netflix.ca nflxvideo.net nflxext.com nflxso.net nflximg.com nflximg.net");
  suffix("Netflix", "nflxsearch.net fast.com");
  suffix("Disney", "disneyplus.com disney-plus.net bamgrid.com dssott.com disneystreaming.com disney.com disneypluscdn.com");
  suffix("Disney", "hotstar.com hotstar-cdn.net starott.com starplus.com");
  suffix("影音视频", "youtube.com youtube-nocookie.com youtu.be yt.be ytimg.com googlevideo.com youtubekids.com");
  suffix("影音视频", "youtubegaming.com youtubeeducation.com withyoutube.com youtubei.googleapis.com youtube.googleapis.com");
  suffix("影音视频", "yt3.ggpht.com yt4.ggpht.com primevideo.com amazonvideo.com aiv-cdn.net aiv-delivery.net pv-cdn.net");
  suffix("影音视频", "max.com hbomax.com hbomaxcdn.com hbogo.com hbo.com hbonow.com hboasia.com hbogoasia.com hbogoasia.hk");
  suffix("影音视频", "hulu.com huluim.com hulustream.com hulu.jp peacocktv.com paramountplus.com discoveryplus.com tv.apple.com");
  suffix("影音视频", "tv.apple.com.edgesuite.net tvapp.apple.com spotify.com spotifycdn.com spotifycdn.net scdn.co pscdn.co");
  suffix("影音视频", "spoti.fi tidal.com tidalhifi.com deezer.com dzcdn.net qobuz.com soundcloud.com sndcdn.com twitch.tv");
  suffix("影音视频", "twitchcdn.net ttvnw.net jtvnw.net ext-twitch.tv kick.com vimeo.com vimeocdn.com crunchyroll.com");
  suffix("影音视频", "crunchyrollcdn.com abema.tv abema.io abema-tv.com niconico.jp nicovideo.jp nimg.jp dmm.com kkbox.com");
  suffix("影音视频", "kktv.me litv.tv mytvsuper.com tvb.com viu.com viu.tv dazn.com dazndn.com bbc.co.uk bbci.co.uk tiktok.com");
  suffix("影音视频", "tiktokv.com tiktokcdn.com tiktokcdn-us.com tiktokv.us tiktokstaticb.com tiktokcdn-eu.com musical.ly");

  // 06   包管理、模型文件、容器和制品下载
  exact("开发下载", "registry.npmjs.org registry.yarnpkg.com registry.npmjs.com codeload.github.com");
  exact("开发下载", "objects.githubusercontent.com release-assets.githubusercontent.com raw.githubusercontent.com");
  exact("开发下载", "github-releases.githubusercontent.com github-production-release-asset-2e65be.s3.amazonaws.com");
  exact("开发下载", "github-production-repository-file-5c1aeb.s3.amazonaws.com media.githubusercontent.com");
  exact("开发下载", "pkg-containers.githubusercontent.com downloads.gradle.org services.gradle.org");
  suffix("开发下载", "pypi.org pythonhosted.org crates.io static.rust-lang.org proxy.golang.org sum.golang.org");
  suffix("开发下载", "repo.maven.apache.org repo1.maven.org plugins.gradle.org nuget.org packagist.org rubygems.org");
  suffix("开发下载", "registry.terraform.io pub.dev ghcr.io pkg.github.com docker.io dockerusercontent.com");
  suffix("开发下载", "docker-images-prod.6aa30f8b08e16409b46e0173d6de2f56.r2.cloudflarestorage.com quay.io gcr.io");
  suffix("开发下载", "registry.k8s.io pkg.dev ecr.aws mcr.microsoft.com registry.gitlab.com nodejs.org bun.sh deno.land");
  suffix("开发下载", "get.pnpm.io dl.google.com download.jetbrains.com download-cdn.jetbrains.com extensions.jetbrains.com");
  suffix("开发下载", "update.code.visualstudio.com vscode.download.prss.microsoft.com vscode.blob.core.windows.net");
  suffix("开发下载", "marketplace.visualstudio.com gallery.vsassets.io gallerycdn.vsassets.io vscode-cdn.net vscode-unpkg.net");
  suffix("开发下载", "huggingface.co hf.co");
  exact("开发下载", "production.cloudfront.docker.com production.cloudflare.docker.com objects-origin.githubusercontent.com");
  exact("开发下载", "github-registry-files.githubusercontent.com github-cloud.githubusercontent.com registry.ollama.ai");
  exact("开发下载", "download.visualstudio.microsoft.com");

  // 07   海外社交、聊天和消息
  suffix("海外社交", "t.me telegram.org telegram.me telegram.dog telegra.ph telesco.pe tdesktop.com telegram-cdn.org tg.dev");
  suffix("海外社交", "twitter.com x.com twimg.com t.co twittercdn.com instagram.com cdninstagram.com facebook.com facebook.net");
  suffix("海外社交", "fb.com fbcdn.net messenger.com threads.net threads.com whatsapp.com whatsapp.net wa.me discord.com");
  suffix("海外社交", "discordapp.com discordapp.net discord.gg discord.media reddit.com redditstatic.com redditmedia.com");
  suffix("海外社交", "redd.it signal.org line.me line-apps.com line-scdn.net linkedin.com licdn.com");
  rules.push("IP-CIDR,91.108.4.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.108.8.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.108.12.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.108.16.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.108.20.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.108.56.0/22,海外社交,no-resolve");
  rules.push("IP-CIDR,91.105.192.0/23,海外社交,no-resolve");
  rules.push("IP-CIDR,149.154.160.0/20,海外社交,no-resolve");
  rules.push("IP-CIDR,185.76.151.0/24,海外社交,no-resolve");
  rules.push("IP-CIDR6,2001:b28:f23c::/48,海外社交,no-resolve");
  rules.push("IP-CIDR6,2001:b28:f23d::/48,海外社交,no-resolve");
  rules.push("IP-CIDR6,2001:b28:f23f::/48,海外社交,no-resolve");
  rules.push("IP-CIDR6,2001:67c:4e8::/48,海外社交,no-resolve");
  rules.push("IP-CIDR6,2a0a:f280::/32,海外社交,no-resolve");

  // 08   常用国内应用和基础服务
  suffix("DIRECT", "cn xn--fiqs8s xn--fiqz9s xn--55qx5d xn--io0a7i qq.com servicewechat.com tenpayglobal.com biliimg.com");
  suffix("DIRECT", "bilivideo.net bilicdn1.com bilicdn2.com bilicdn3.com bilicdn4.com bilicdn5.com douyinfe.com");
  suffix("DIRECT", "idouyinvod.com idouyinpic.com idouyinstatic.com douyinpay.com ulpay.com qqmail.com qqmusic.com qcloud.com");
  suffix("DIRECT", "tencent.com tencent-cloud.net tencentcloudapi.com weixin.com wechat.com wechatapp.com weixinbridge.com");
  suffix("DIRECT", "weiyun.com gtimg.com idqqimg.com myapp.com foxmail.com smtcdns.com taobao.com tmall.com tmall.hk");
  suffix("DIRECT", "tbcdn.com taobaocdn.com tbcache.com etao.com 1688.com alibaba.com aliapp.org alibabausercontent.com");
  suffix("DIRECT", "alicdn.com aliimg.com alisoft.com alikunlun.com aliyun.com aliyuncs.com aliyuncdn.com alibabacloud.com");
  suffix("DIRECT", "aliyundrive.com aliyundrive.net alipan.com alicloudccp.com amap.com autonavi.com dingtalk.com ele.me");
  suffix("DIRECT", "hichina.com ucweb.com mmstat.com ykimg.com youku.com jd.com jd.hk jdcloud.com jdhealth.com jingdong.com");
  suffix("DIRECT", "jcloudcs.com 360buy.com 360buyimg.com pinduoduo.com pinduoduo.net yangkeduo.com pddugc.com pddpic.com");
  suffix("DIRECT", "vip.com vipstatic.com vipshop.com meituan.com meituan.net dianping.com dpfile.com maoyan.com");
  suffix("DIRECT", "xiaohongshu.com xhscdn.com xhslink.com dewucdn.com dewu.com poizon.com baidu.com baiducontent.com");
  suffix("DIRECT", "baidupcs.com baidustatic.com baidubce.com bcebos.com bdimg.com bdstatic.com bdurl.net hao123.com");
  suffix("DIRECT", "qhres.com qhstatic.com 360.com 360safe.com so.com 58.com 12306.com ctrip.com c-ctrip.com qunar.com");
  suffix("DIRECT", "qunarzz.com didiglobal.com xiaojukeji.com udache.com 10010.com chinatelecom.com 139.com chinamobile.com");
  suffix("DIRECT", "bilibili.com biliapi.net biliapi.com biligame.com bilivideo.com b23.tv hdslb.com acg.tv acgvideo.com");
  suffix("DIRECT", "acfun.tv huya.com msstatic.com douyu.com douyuscdn.com douyutv.com iqiyi.com iqiyipic.com qiyi.com");
  suffix("DIRECT", "qiyipic.com ppsimg.com 71.am mgtv.com hitv.com hunantv.com cctv.com cctvpic.com letv.com yinyuetai.com");
  suffix("DIRECT", "kugou.com kugou.net ximalaya.com xmcdn.com douyin.com douyinpic.com douyinstatic.com douyinvod.com");
  suffix("DIRECT", "douyincdn.com douyinliving.com iesdouyin.com amemv.com snssdk.com pstatp.com byteimg.com bytedance.com");
  suffix("DIRECT", "bytedance.net bytescm.com bytetos.com bytedns.net bytegoofy.com ibytedapm.com toutiao.com toutiaocdn.com");
  suffix("DIRECT", "toutiaoimg.com zijieapi.com zijieimg.com ixigua.com kuaishou.com kuaishouzt.com kspkg.com yximgs.com");
  suffix("DIRECT", "gifshow.com zhihu.com zhimg.com douban.com doubanio.com weibo.com weibocdn.com sina.com sinaimg.com");
  suffix("DIRECT", "sohu.com sohucs.com sogou.com sogoucdn.com 163.com 126.com 126.net 127.net netease.com 163yun.com");
  suffix("DIRECT", "youdao.com ydstatic.com lofter.com 36kr.com hupu.com eastmoney.com xueqiu.com feishucdn.com");
  suffix("DIRECT", "feishustatic.com larkoffice.com jinshuju.net wps.com ksosoft.com ksyun.com kingsoft.com iflyrec.com");
  suffix("DIRECT", "xunlei.com sandai.net 115.com 4399.com 17173.com dnspod.com dnspod.net doh.pub mi.com miui.com xiaomi.com");
  suffix("DIRECT", "xiaomi.net xiaomicp.com mi-img.com duokan.com huawei.com hicloud.com dbankcdn.com hihonor.com vmall.com");
  suffix("DIRECT", "vmallres.com heytap.com oppo.com oppomobile.com vivo.com oneplus.com coloros.com meizu.com");

  // 09   苹果与微软，保留本地商店、更新和推送
  suffix("DIRECT", "apple.com icloud.com icloud.net icloud-content.com apple-cloudkit.com apple-dns.net apple-mapkit.com");
  suffix("DIRECT", "aaplimg.com cdn-apple.com mzstatic.com itunes.com me.com mac.com windowsupdate.com update.microsoft.com");
  suffix("DIRECT", "delivery.mp.microsoft.com windowsupdate.microsoft.com");
  exact("DIRECT", "download.microsoft.com officecdn.microsoft.com software.download.prss.microsoft.com");
  exact("DIRECT", "storeedgefd.dsx.mp.microsoft.com b.c2r.ts.cdn.office.net f.c2r.ts.cdn.office.net");
  suffix("微软服务", "microsoft.com microsoftonline.com microsoft365.com live.com office.com office365.com office.net");
  suffix("微软服务", "outlook.com onedrive.com 1drv.com 1drv.ms onenote.com sharepoint.com sharepointonline.com skype.com");
  suffix("微软服务", "s-microsoft.com bing.com msn.com xbox.com xboxlive.com");

  // 10   谷歌公共服务、海外代码托管和通用网站
  suffix("谷歌通用", "google.com google.com.hk google.co.jp googleapis.com googleusercontent.com gstatic.com gmail.com");
  suffix("谷歌通用", "googledomains.com googlemail.com android.com ggpht.com");
  suffix("日常上网", "auth0.com stripe.com sentry.io datadoghq.com intercom.io intercomcdn.com ct.sendgrid.net workos.com");
  suffix("日常上网", "cloudflareinsights.com unpkg.com esm.sh github.com githubusercontent.com githubassets.com github.io");
  suffix("日常上网", "github.dev github.blog gitlab.com gitlab.io sourceforge.net bitbucket.org atlassian.net npmjs.com");
  suffix("日常上网", "npmjs.org yarnpkg.com jsdelivr.net stackoverflow.com stackexchange.com python.org rust-lang.org");
  suffix("日常上网", "golang.org go.dev developer.mozilla.org code.visualstudio.com jetbrains.com jetbrains.net jetbrains.space");
  suffix("日常上网", "cloudflare.com wikipedia.org wikimedia.org medium.com notion.so notion.site notion.com figma.com");
  suffix("日常上网", "slack.com slack-edge.com zoom.us dropbox.com dropboxusercontent.com proton.me amazon.com amazon.co.jp");
  suffix("日常上网", "duckduckgo.com duck.com speedtest.net");

  // 11   用本机 geosite.dat 的 cn 类别补充国内域名。保留前面各服务的优先级。
  rules.push("GEOSITE,cn,DIRECT");
  // 已有目标 IP 时才查地区。避免仅为了判断地区，先将未知域名交给本地 DNS。
  rules.push("GEOIP,CN,DIRECT,no-resolve");
  rules.push("MATCH,日常上网");
  config["proxy-groups"] = out.concat(lines);
  config.rules = rules;
  note("已生成 " + config["proxy-groups"].length + " 个手选组、" + rules.length + " 条规则。");
  return config;
}
