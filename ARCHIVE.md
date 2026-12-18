# 《忍战 · 月下召集》工程归档

本次快照包含 6,917 个原始文件，共 24,167,470,410 字节。仓库保存了 6,821 个非 ZIP 文件，包括离线版 NinjaWars.html、游戏源码、美术源文件、Unity 资源、演示视频、PDF、.test 下的测试与历史文件以及 tmp 下的预览图。

[下载根目录的 NinjaWars.zip](https://github.com/linezuhaichao-debug/web-Ninja-NEW/releases/download/project-archive/NinjaWars.zip) 可以单独取得当时保存的压缩包。这个包保留了原内容，未重新打包。要取得全部文件，请按下面的步骤还原。

## 还原 96 个原始 ZIP

使用 Python 3.9 或更新版本，无需安装第三方库。请预留约 30 GB 可用空间。首次运行会从 [GitHub Releases](https://github.com/linezuhaichao-debug/web-Ninja-NEW/releases/tag/project-archive) 下载约 2.4 GB 的去重数据。还原时需要使用本次快照里的原始素材。

~~~powershell
git clone --depth 1 --branch project-archive -c core.autocrlf=false https://github.com/linezuhaichao-debug/web-Ninja-NEW.git NinjaWars
cd NinjaWars
python restore-archives.py
~~~

如果已下载该版本的完整源码并解压，在工程根目录运行最后一条命令即可。脚本会按原路径写入根目录、output 和 .test，恢复空文件夹，并核对每个 ZIP 的 SHA-256。遇到内容不同的同名文件会停止，已有文件保留。网络中断后可重新运行，已验证的文件和缓存可继续使用。

在离线环境中，可以先将发布页上的 archive-index.zlib 和全部 37 个 archive-*.bin 文件放入工程根目录的 .archive-cache 文件夹。成功还原后可以删除该缓存。要另选缓存目录或还原位置，运行 python restore-archives.py --help。

[下载原始 ZIP 路径和 SHA-256 清单](https://github.com/linezuhaichao-debug/web-Ninja-NEW/releases/download/project-archive/SHA256SUMS.txt)
