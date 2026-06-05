# THE MR·Q · 便利命令
#
# 用法:
#   make            # 默认目标:rebuild + serve
#   make build      # 重生成 manifest.html + rss.xml + sitemap.xml
#   make serve      # 起本地 http.server 预览
#   make rebuild    # 同 build
#   make clean      # 删生成产物(manifest / rss / sitemap)
#   make stats      # 跑 desktop + mobile 截图验证(需要 playwright)

.PHONY: all build serve rebuild clean stats help

# 检测 python / node / playwright
PYTHON ?= python
NODE   ?= node

# ---------- 默认 ----------
all: build

# ---------- 重新生成 manifest / rss / sitemap ----------
build rebuild:
	@echo "==> 扫 articles/*.html 重新生成 manifest.html"
	@cd "$(CURDIR)" && $(NODE) tools/build_articles.js
	@echo "==> 生成 rss.xml + sitemap.xml"
	@cd "$(CURDIR)" && $(PYTHON) tools/generate_rss.py

# ---------- 本地预览 ----------
serve:
	@echo "==> http://localhost:8000  (Ctrl+C 退出)"
	@cd "$(CURDIR)" && $(PYTHON) -m http.server 8000

# ---------- 清理 ----------
clean:
	@echo "==> 删 articles/manifest.html + rss.xml + sitemap.xml"
	@cd "$(CURDIR)" && rm -f articles/manifest.html rss.xml sitemap.xml

# ---------- 截图验证(可选,需要 playwright) ----------
stats:
	@echo "==> 跑 desktop 截图(需要先起服务 make serve)"
	@cd "$(CURDIR)" && $(PYTHON) C:/Users/admin/AppData/Local/Temp/opencode/shoot.py
	@echo "==> 跑 mobile 截图"
	@cd "$(CURDIR)" && $(PYTHON) C:/Users/admin/AppData/Local/Temp/opencode/shoot_mobile.py

help:
	@echo "目标:  build / rebuild / serve / clean / stats / all"
	@echo ""
	@echo "初次部署:"
	@echo "  1. make build         # 生成 manifest + rss + sitemap"
	@echo "  2. 编辑 categories.json / authors.json 同步部署 base URL"
	@echo "  3. 提交 + push 到 GitHub,GitHub Pages 自动服务"
