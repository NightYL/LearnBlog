# 资料库框架

可直接发布到 GitHub Pages 的静态资料库。首页从空白的「通用」专题开始，添加内容后即可按专题、关键词和资料类型筛选。

## 文件结构

```text
LearnBlog/
├── README.md
└── docs/                       # GitHub Pages 发布目录
    ├── .nojekyll
    ├── index.html              # 资料目录
    ├── guide.html              # 新增资料与发布指南
    ├── assets/                 # 样式与目录交互
    ├── data/
    │   ├── catalog.json        # 专题、排序与资料类型
    │   └── modules/
    │       └── general.json    # 「通用」专题的空白索引
    └── materials/
        └── general/            # 「通用」专题的附件目录
```

## 新增资料

1. 打开专题对应的 JSON。默认的「通用」专题使用 [general.json](docs/data/modules/general.json)。
2. 把附件放进 `docs/materials/<专题 ID>/`。例如，将自己的 PDF 放在 `docs/materials/general/my-document.pdf`。在线资料直接使用网页地址。
3. 首次添加时，将 `[]` 替换为下面的示例并填写自己的内容。之后在数组内追加对象，用逗号分隔。

```json
[
  {
    "title": "我的资料",
    "description": "简要说明资料的内容和用途。",
    "type": "document",
    "url": "./materials/general/my-document.pdf",
    "keywords": ["关键词"],
    "source": "个人整理"
  }
]
```

`title`、`description`、`type` 和 `url` 为必填项。站内链接使用相对于 `docs/` 的路径。`type` 从 [总索引](docs/data/catalog.json) 的 `types` 中选取。给站内文件添加 `"download": true` 可让资料直接下载。

## 新增专题

1. 在 [总索引](docs/data/catalog.json) 的 `topics` 数组添加 `{ "id": "my-topic", "title": "我的专题" }`。ID 以小写英文字母开头，可包含小写字母、数字和连字符。
2. 创建 `docs/data/modules/my-topic.json`，填入 `[]` 或资料数组。附件放入 `docs/materials/my-topic/`。

编辑 `title` 可给专题改名。专题及条目按各自数组中的顺序显示。要添加一种资料类型，在总索引的 `types` 里新增映射，例如 `"slides": "幻灯片"`。

## 本地预览

在项目根目录运行以下命令，需要 Python 3。

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开[本地预览](http://127.0.0.1:8000/)。首页通过 HTTP 读取 JSON。修改后刷新页面，检查搜索结果及资料链接。页面导航中的「新增指南」也包含这些维护步骤。

## 发布到 GitHub Pages

1. 创建自己的 GitHub 仓库，并将项目文件推送到发布分支。
2. 在仓库的 **Settings** 中打开 **Pages**。在 **Build and deployment** 中选择 **Deploy from a branch**。
3. 选择实际分支（例如 `main`）、目录 `/docs`，然后点击 **Save**。目录中的 `.nojekyll` 用于直接发布静态文件。
4. 发布完成后，从 **Pages** 设置复制访问地址。后续推送发布分支时，Pages 会重新发布。

如果本地目录尚未初始化为 Git 仓库，可在创建空的远程仓库后，用下面的命令首次推送。将 `YOUR_USERNAME` 和 `YOUR_REPO` 换成实际的用户名和仓库名。

```powershell
git init -b main
git add README.md docs
git commit -m "Add finite fields resource library"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

普通项目站点的地址形如 `https://<用户名>.github.io/<仓库名>/`。个人站点仓库名为 `<用户名>.github.io`，地址在域名根路径。[GitHub 官方发布文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
