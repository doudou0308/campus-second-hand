(() => {
    "use strict";
    const key = "campus-second-hand.listings.v1";
    const byId = id => document.getElementById(id);
    const form = byId("fabu");
    const editId = new URLSearchParams(location.search).get("edit");
    const categories = ["教材资料", "电子产品", "生活用品", "运动器材", "其他闲置"];

    function isListing(row) {
        return row && ["id", "title", "description"].every(field => typeof row[field] === "string") &&
            categories.includes(row.category) && Number.isFinite(row.price) &&
            row.price > 0 && typeof row.active === "boolean";
    }

    function load() {
        const raw = localStorage.getItem(key);
        const rows = raw === null ? [] : JSON.parse(raw);
        if (!Array.isArray(rows) || !rows.every(isListing)) {
            throw new Error("Invalid listing data");
        }
        return rows;
    }

    function readBackup(text) {
        const backup = JSON.parse(text);
        if (backup?.version !== 1 || !Array.isArray(backup.listings)) {
            throw new Error("Unsupported backup");
        }
        const ids = new Set();
        return backup.listings.map(row => {
            if (!isListing(row) || !/^[a-f0-9]{32}$/.test(row.id) || ids.has(row.id)) {
                throw new Error("Invalid backup listing");
            }
            const {id, title, description, category, price, active} = row;
            ids.add(id);
            return {id, title, description, category, price, active};
        });
    }

    function element(tag, value, style) {
        const node = document.createElement(tag);
        node.textContent = value;
        if (style) node.className = style;
        return node;
    }

    function showError() {
        alert("无法读取或保存本机记录。请检查浏览器的站点存储设置及剩余空间。");
    }

    function removeFromHome(id) {
        if (!confirm("确认下架这件物品？")) return;
        try {
            const rows = load();
            const row = rows.find(item => item.id === id);
            if (row) row.active = false;
            localStorage.setItem(key, JSON.stringify(rows));
            render();
        } catch { showError(); }
    }

    function card(row, manage) {
        const box = element("article", "", "kapian local-card");
        box.append(element("h3", row.title), element("p", row.description),
            element("p", row.category + " · ¥" + row.price.toFixed(2)));
        if (manage && row.active) {
            const edit = element("a", "编辑", "anniu cianniu");
            edit.href = "fabu.html?edit=" + encodeURIComponent(row.id);
            const remove = element("button", "下架", "anniu weianniu");
            remove.type = "button";
            remove.addEventListener("click", () => removeFromHome(row.id));
            box.append(edit, remove);
        } else if (!row.active) {
            box.append(element("p", "已下架"));
        }
        return box;
    }

    function render() {
        const mine = byId("my-listings");
        const home = byId("local-listings");
        if (!mine && !home) return;
        try {
            const rows = load();
            if (mine) {
                mine.replaceChildren(...rows.map(row => card(row, true)));
                if (!rows.length) mine.append(element("p", "还没有发布物品。"));
            }
            if (home) {
                home.replaceChildren(...rows.filter(row => row.active).map(row => card(row, false)));
                byId("local-section").hidden = !home.childElementCount;
            }
        } catch {
            (mine || home).textContent = "无法读取本机发布记录，请检查站点存储设置。";
            if (home) byId("local-section").hidden = false;
        }
    }

    if (form) {
        const submit = form.querySelector('[type="submit"]');
        if (editId !== null) {
            try {
                const item = load().find(row => row.id === editId && row.active);
                if (!item) {
                    submit.disabled = true;
                    submit.textContent = "物品不存在或已下架";
                } else {
                    byId("biaoti").value = item.title;
                    byId("fenlei").value = item.category;
                    byId("jiage").value = item.price;
                    byId("miaoshu").value = item.description;
                    document.querySelector("h2.biaoti").textContent = "编辑物品";
                    submit.textContent = "保存修改";
                }
            } catch {
                submit.disabled = true;
                showError();
            }
        }
        form.addEventListener("submit", event => {
            event.preventDefault();
            const title = byId("biaoti").value.trim();
            const description = byId("miaoshu").value.trim();
            const category = byId("fenlei").value;
            const price = Number(byId("jiage").value);
            if (!title || !description || !categories.includes(category) ||
                !Number.isFinite(price) || price <= 0) {
                alert("请填写有效的标题、分类、价格和描述。");
                return;
            }
            try {
                const rows = load();
                const fields = {title, description, category, price};
                if (editId !== null) {
                    const row = rows.find(item => item.id === editId && item.active);
                    if (!row) { alert("物品已下架或不存在。"); return; }
                    Object.assign(row, fields);
                } else {
                    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n =>
                        n.toString(16).padStart(8, "0")).join("");
                    rows.unshift({id, active: true, ...fields});
                }
                localStorage.setItem(key, JSON.stringify(rows));
                location.replace("wode.html");
            } catch { showError(); }
        });
    }
    const backupForm = byId("import-listings");
    if (backupForm) {
        const status = byId("listing-backup-status");
        const fileInput = byId("listing-backup-file");
        const importButton = backupForm.querySelector('button[type="submit"]');

        byId("export-listings").addEventListener("click", () => {
            try {
                const json = JSON.stringify({version: 1, listings: load()}, null, 2);
                const url = URL.createObjectURL(new Blob([json], {type: "application/json"}));
                const link = document.createElement("a");
                link.href = url;
                link.download = "campus-listings.json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                status.textContent = "已开始下载备份。";
            } catch {
                status.textContent = "无法导出本机记录，请检查站点存储设置。";
            }
        });

        backupForm.addEventListener("submit", async event => {
            event.preventDefault();
            const file = fileInput.files[0];
            if (!file || importButton.disabled) return;
            importButton.disabled = true;
            fileInput.disabled = true;
            status.textContent = "正在读取备份。";
            try {
                let imported;
                try {
                    imported = readBackup(await file.text());
                } catch {
                    status.textContent = "无法读取此备份，请选择本平台导出的有效 JSON 文件。";
                    return;
                }
                const existing = load();
                const ids = new Set(existing.map(row => row.id));
                const additions = imported.filter(row => !ids.has(row.id));
                if (additions.length > 0) {
                    localStorage.setItem(key, JSON.stringify([...existing, ...additions]));
                    render();
                }
                status.textContent = `导入 ${additions.length} 条，跳过 ${imported.length - additions.length} 条已有记录。`;
                backupForm.reset();
            } catch {
                status.textContent = "无法保存备份记录，请检查站点存储设置及剩余空间。";
            } finally {
                importButton.disabled = false;
                fileInput.disabled = false;
            }
        });
    }

    window.addEventListener("storage", event => {
        if (event.key === key || event.key === null) render();
    });
    render();
})();
