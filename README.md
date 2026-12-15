# Maple's blog

这是 [oldmaple.top](https://oldmaple.top/) 的可编辑 MkDocs 工程。文章放在 `docs/`，导航由 `mkdocs.yml` 中的 `nav` 控制，模板在 `overrides/`。修改 Markdown 后再构建即可，`site/` 是可重新生成的发布目录。

当前工作版共 218 个 Markdown 页面，已优化加载速度，修复了图表、加粗、提示框和折叠框。原有文章中除已移除的四篇外，网址均保持不变。原版 `restore/blog` 可精确复现 2026-10-26 的发布文件。具体测量见 [加载速度检查](PERFORMANCE.md)。

## 课程笔记

[课程索引](docs/courses/index.md)按主题列出 10 个分类，收录 89 篇笔记。AI 学习、强化学习与 GPU 在「AI 篇」，其余课程和总索引在「校内篇」。强化学习分为[基础方法](docs/courses/rl/index.md)和[发展史与算法推导](docs/courses/ai/rl/index.md)两组。

新增章节时，同时更新课程目录和 `mkdocs.yml`。跨章引用用相对路径，可在标题后写 `{#topic-01}`，再从同目录的另一篇笔记用 `[章节名](01.md#topic-01)` 跳转。修改标题时保留已有锚点，以免旧链接失效。课程配图放在对应目录的 `images/` 中。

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

## 加粗、提示框和流程图

加粗直接写成 `这是**重点**内容`。双星号紧贴要加粗的文字。若要原样显示星号，可以把示例放进行内代码。

提示框内的每段文字、列表、图片和代码围栏都要比标题多缩进四个空格。段落间可以留空行。恢复到标题所在的缩进后，正文就回到框外。把 `!!! tip` 换成 `??? note "展开说明"` 可生成折叠框。

````markdown
!!! tip "启动过程"
    第一段包含**重点**。

    第二段仍在框内。

    ```mermaid
    flowchart LR
        A[开机] --> B[自检] --> C[加载系统]
    ```

这一段在框外。
````

单独使用 Mermaid 时，围栏与正文左侧对齐。宽图可横向滚动，点击“查看全图”可缩放到正文宽度。图表渲染器取自 npm 包 `mermaid@11.17.2` 的 `dist/mermaid.min.js` 和 `LICENSE`，保存在 `docs/resources/mermaid/`。仅带图表的页面加载这些脚本，构建时无需运行 npm。

## 优化版检查

```bash
.venv/bin/python scripts/test_rendering.py
.venv/bin/python -m mkdocs build --strict
.venv/bin/python scripts/check_site.py
```

第一条命令用当前配置测试加粗、中文高亮、图表和嵌套提示框。构建后的检查程序会核对站内文件、正文链接的目标章节、图片加载设置、MathJax 和 Mermaid 的使用范围。正文配图在构建时设置延迟加载和原始宽高。若希望某张图片立即显示，可显式设置 `loading="eager"`。

`scripts/archived_images.json` 记录了 35 张外链配图对应的来源。首页先展示带日期的本地热力图，在线服务响应后会更新。Giscus 在评论区接近视口后才启动，仍使用原来的仓库、分类和路径映射。

公式使用 npm 包 `mathjax@3.2.2`，依赖已放入 `docs/resources/mathjax/`，本地构建无需 npm。保留了原包的 LICENSE、`es5/tex-mml-chtml.js`、`es5/ui/lazy.js`、`es5/input/tex/extensions/` 和 `es5/output/chtml/fonts/woff-v2/`。更新资源时应一起更新脚本、扩展和字体。

## 还原记录

`restore/blog` 以 `main` 的 `dac5937` 为基础，对照 `gh-pages` 的 `58c8408`（2026-10-26）补齐了两篇随笔、四份试卷解析、PDF 阅读器、37 张图片和多篇笔记中的差异。共 132 个 Markdown 页面，包含首页和阅读器。另有 4 个独立 HTML 工具和 404 页。

该仓库早前也做过一次 HTML 转 Markdown。缺失部分按已发布内容还原，无法确定最初写作时的 Markdown 空行、缩进和标记写法。工作版对照转换前的 `14b67a3` 核对了旧文章提示框的范围。保留原发布效果所需的解析器版本见 `requirements.txt`。旧的 `scripts/recover_mkdocs_source.py` 和 `scripts/normalize_admonitions.py` 仅用于早期迁移，日常编辑无需运行。它们会批量改写内容，后者只给第一个自然段增加缩进。

以下命令仅用于完整 Git 仓库中未修改的 `restore/blog` 分支，按原发布日期构建到临时目录，并核对全部 1,527 个文件的路径和 Git 对象哈希。

```bash
.venv/bin/python scripts/verify_restored_site.py
```

常规构建使用当天日期，站点地图会相应变化。评论数据由 GitHub Discussions 托管。原发布分支没有收录全部外链资源，优化分支另存了外链静态配图和热力图快照。
