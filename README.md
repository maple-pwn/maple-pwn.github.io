# Maple's blog

这是 [oldmaple.top](https://oldmaple.top/) 的可编辑 MkDocs 工程。文章放在 `docs/`，导航由 `mkdocs.yml` 中的 `nav` 控制，模板在 `overrides/`。修改 Markdown 后再构建即可，`site/` 是可重新生成的发布目录。

## 本地预览

使用 Python 3.12，在仓库根目录执行以下命令。已有 `.venv` 时可直接运行最后一行。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m mkdocs serve -a 127.0.0.1:8000
```

打开 <http://127.0.0.1:8000/>，保存文章后页面会自动刷新。按 Ctrl+C 停止预览。在 Windows PowerShell 下把 `.venv/bin/python` 换成 `.venv\Scripts\python.exe`。

## 编辑和构建

- 修改首页可编辑 `docs/index.md`。新增文章后，把文件的相对路径加入 `mkdocs.yml` 的 `nav`。
- 图片放在 `docs/images/`。例如 `docs/study/compiler/index.md` 中的图片可写成 `![图注](../../images/示例.png)`。
- 复习资料放在 `docs/resources/pdfs/study/`。可参照 `docs/study/OS/review.md` 设置 PDF 路径和标题，阅读器使用 `overrides/pdf-viewer.html`。
- 运行 `.venv/bin/python -m mkdocs build --strict` 生成静态站。通过 HTTP 服务预览，直接双击 HTML 可能导致目录链接或 PDF 阅读器失效。
- 远端默认分支 `gh-pages` 存放发布结果。远端 `main` 已配置推送后自动部署，切勿用未补齐的旧源码覆盖新内容。本地预览、构建和校验均不会发布。

## 还原记录

`restore/blog` 以 `main` 的 `dac5937` 为基础，对照 `gh-pages` 的 `58c8408`（2026-10-26）补齐了两篇随笔、四份试卷解析、PDF 阅读器、37 张图片和多篇笔记中的差异。共 132 个 Markdown 页面，包含首页和阅读器。另有 4 个独立 HTML 工具和 404 页。

该仓库早前也做过一次 HTML 转 Markdown。缺失部分按已发布内容还原，无法确定最初写作时的 Markdown 空行、缩进和标记写法。保留原发布效果所需的解析器版本见 `requirements.txt`。旧的 `scripts/recover_mkdocs_source.py` 是整站重建工具，日常编辑无需运行，它可能改写现有文章和导航。

在保留发布提交的完整 Git 仓库中，可在未修改的 `restore/blog` 分支运行以下命令，按原发布日期构建到临时目录，并核对全部 1,527 个文件的路径和 Git 对象哈希。

```bash
.venv/bin/python scripts/verify_restored_site.py
```

常规构建使用当天日期，站点地图会相应变化。评论数据仍由 GitHub Discussions 托管，远程热力图、字体、部分外链图片等不属于 Git 快照。
