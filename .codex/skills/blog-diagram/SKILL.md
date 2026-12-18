---
name: blog-diagram
description: 通常ブログのMarkdown記事に図解を追加・修正する。既存記事の本文を保った図だけの追加、SVGテンプレートの選択、記事別のSVG・PNGの採番と参照確認に使う。HTML記事、Note、記事本文の生成は対象外。
---

# Markdown記事に図解を加える

対象記事と図にする箇所を読み、読者が図から読み取る関係を一文で決める。本文にない因果関係、数量、順序を補わない。

## 記事を特定する

- 標準は `Article/<slug>/index.md` と同じ階層の `assets/`。公開URLは frontmatter の `slug` で決まる。既存の値や日付を維持する。
- 平置きの `Article/*.md` に図を加える場合は、対象の1件だけを既存の slug のディレクトリへ移す。移動先の衝突や同一 slug の重複を確認し、既存の相対リンクは参照先を維持する。絶対URLや `/images/...` はそのままにする。移動禁止の場合は図案と挿入位置を提示する。
- 図のみの依頼では、本文・見出し・コード・frontmatterを保持し、画像行と必要な空行だけを挿入する。Markdown自体も編集禁止なら画像のみ納品し、挿入用Markdownを回答に添える。

## 図を作る

[配色と可読性](references/design-system.md) と [図の選び方](references/diagram-patterns.md) を読み、必要なテンプレートを選ぶ。以下はリポジトリ直下での例。Skillを別の場所に置いた場合は skill を読み替える。

```sh
skill=.codex/skills/blog-diagram
article=Article/example
asset_path=$(node "$skill/scripts/allocate-asset.mjs" "$article" svg) &&
  cp "$skill/templates/process.svg" "$article/$asset_path"
```

- Node.js の標準機能のみを使う。確保した空ファイルの相対パスが返る。SVGとPNGで既存ファイル・本文参照の最大番号の次を共有する。欠番を詰めず、999で停止する。修正なら既存ファイルを編集する。
- コピー先の図形、ラベル、title、desc を対象記事に合わせる。画面キャプチャなどは `png` で確保し、そのパスに実画像を保存する。
- 説明する段落の近くに `![下書きを校正してから公開する](./assets/001.svg)` のように、実際のパスと図の意味が伝わる代替テキストを入れる。

## 確認する

```sh
node "$skill/scripts/validate-assets.mjs" "$article"
```

検査対象は記事直下の assets と上記形式のインライン画像。命名、番号重複、参照漏れ、存在、alt、SVGの基本構造、PNGの署名を確認する。参照形式リンクや複雑なMarkdown構文、XMLの厳密な検証は扱わない。画像のみ納品する場合は未参照の指摘を報告する。既存の未参照ファイルを自動削除しない。

実際の図を狭幅と広幅で開き、文字切れ、矢印の向き、内容の一致を確認する。最後に差分を見て、依頼外の文章変更や別記事の変更がないことを確認する。
