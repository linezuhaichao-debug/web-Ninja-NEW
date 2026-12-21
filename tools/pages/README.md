# 发布 GitHub Pages 试玩版

在仓库根目录使用 Node.js、Python 3 和 Pillow 10 以上版本。浏览器测试沿用项目的 Chrome 和 playwright-core。

1. 增删界面切图时运行 `node tools/ui-assets.cjs`。运行 `node pack-ui.cjs` 时也会自动更新清单。
2. 运行 `node tools/pages/build.cjs`，最后一行给出本次构建的目录。构建会逐字节核对 8 张图集的 RGBA，其他 WebP 保持原始字节。
3. 运行 `node tools/pages/test.cjs <构建目录>`。测试禁用普通 HTTP 缓存，重启浏览器检查持久缓存，再删除和损坏各一个包，检查是否仅补齐两包。
4. 发布到 `gh-pages` 分支根目录，复制构建目录的 `index.html`、`.nojekyll` 和 `packs/`。保留上一版的资源包以兼容尚未更新的入口缓存。源站和离线包仍从 `main` 的文件构建。
5. 部署完成后运行 `node tools/pages/test.cjs https://linezuhaichao-debug.github.io/web-Ninja-NEW/`，用临时浏览器配置验证首次和再次加载。

入口页包含按内容命名的包清单。客户端用 Cache Storage 保存通过校验的包，加载成功后清理已替换的包。入口页仍会按浏览器规则检查更新。清除站点数据、浏览器回收空间或禁止持久缓存时，游戏会重新获取缺失的包。
