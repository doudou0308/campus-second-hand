const {chromium} = require("playwright");
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const assert = require("node:assert/strict");
(async () => {
  const root = process.cwd();
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, "." + new URL(req.url, "http://localhost").pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end(); return;
    }
    const mime = {".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css"};
    res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN || undefined,
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
    });
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    const base = "http://127.0.0.1:" + server.address().port;
    await page.goto(base + "/index.html");
    await page.getByRole("link", {name:"发布闲置", exact:true}).first().click();
    await page.locator("#biaoti").fill("<b>测试书</b>");
    assert.equal(await page.locator("#fenlei").evaluate(el => el.checkValidity()), false);
    await page.locator("#jiage").fill("-1");
    assert.equal(await page.locator("#jiage").evaluate(el => el.checkValidity()), false);
    await page.locator("#fenlei").selectOption({label:"教材资料"});
    await page.locator("#jiage").fill("12.50");
    await page.locator("#miaoshu").fill("只在本浏览器可见");
    await page.getByRole("button",{name:"立即发布"}).click();
    await page.waitForURL("**/wode.html");
    await page.evaluate(() => history.back());
    await page.waitForURL("**/index.html", {waitUntil:"commit", timeout:5000});
    assert.match(await page.locator("#local-listings article").textContent(), /¥12\.50/);
    await page.getByRole("link", {name:"我的发布", exact:true}).first().click();
    await page.reload();
    assert.equal(await page.locator("#my-listings article h3").textContent(), "<b>测试书</b>");
    assert.equal(await page.locator("#my-listings h3 b").count(), 0);
    await page.getByRole("link",{name:"编辑",exact:true}).click();
    assert.equal(await page.locator("#jiage").inputValue(), "12.5");
    await page.locator("#jiage").fill("8");
    await page.getByRole("button",{name:"保存修改"}).click();
    await page.waitForURL("**/wode.html");
    await page.evaluate(() => history.go(-2));
    await page.waitForURL("**/index.html", {waitUntil:"commit", timeout:5000});
    assert.match(await page.locator("#local-listings article").textContent(), /¥8\.00/);
    await page.getByRole("link", {name:"我的发布", exact:true}).first().click();
    const home = await page.context().newPage();
    await home.goto(base + "/index.html");
    assert.match(await home.locator("#local-listings").textContent(), /¥8\.00/);
    await page.getByText("备份和导入", {exact:true}).click();
    const activeDownload = page.waitForEvent("download");
    await page.getByRole("button", {name:"下载备份"}).click();
    const activeBackup = fs.readFileSync(await (await activeDownload).path());
    assert.equal(JSON.parse(activeBackup).listings[0].active, true);
    page.once("dialog", d => d.accept());
    await page.getByRole("button",{name:"下架"}).click();
    await home.waitForSelector("#local-section", {state:"hidden"});
    await page.reload();
    assert.match(await page.locator("#my-listings").textContent(), /已下架/);
    await page.evaluate(() => history.back());
    await page.waitForURL("**/index.html", {waitUntil:"commit", timeout:5000});
    await page.waitForSelector("#local-section", {state:"hidden"});
    await home.reload();
    assert.equal(await home.locator("#local-listings article").count(), 0);
    await page.goto(base + "/wode.html");
    await page.getByText("备份和导入", {exact:true}).click();
    const download = page.waitForEvent("download");
    await page.getByRole("button", {name:"下载备份"}).click();
    const exported = await download;
    assert.equal(exported.suggestedFilename(), "campus-listings.json");
    const inactiveBackup = fs.readFileSync(await exported.path());
    assert.equal(JSON.parse(inactiveBackup).listings[0].active, false);

    const restoredContext = await browser.newContext();
    const restored = await restoredContext.newPage();
    restored.on("pageerror", err => errors.push(err.message));
    await restored.goto(base + "/wode.html");
    await restored.getByText("备份和导入", {exact:true}).click();
    const importBackup = async (buffer, message) => {
      await restored.getByLabel("选择 JSON 备份").setInputFiles({
        name:"campus-listings.json", mimeType:"application/json", buffer,
      });
      await restored.getByRole("button", {name:"导入备份"}).click();
      await restored.getByText(message, {exact:true}).waitFor();
    };
    await importBackup(inactiveBackup, "导入 1 条，跳过 0 条已有记录。");
    assert.match(await restored.locator("#my-listings").textContent(), /¥8\.00已下架/);
    assert.equal(await restored.locator("#my-listings article h3").textContent(), "<b>测试书</b>");
    assert.equal(await restored.locator("#my-listings h3 b").count(), 0);
    await importBackup(activeBackup, "导入 0 条，跳过 1 条已有记录。");
    const otherBackup = JSON.parse(activeBackup);
    otherBackup.listings[0].id = "b".repeat(32);
    otherBackup.listings[0].title = "另一件在售物品";
    const restoredHome = await restoredContext.newPage();
    await restoredHome.goto(base + "/index.html");
    await importBackup(Buffer.from(JSON.stringify(otherBackup)), "导入 1 条，跳过 0 条已有记录。");
    await restoredHome.locator("#local-listings h3").getByText("另一件在售物品", {exact:true}).waitFor();
    assert.equal(await restoredHome.locator("#local-listings article").count(), 1);
    assert.match(await restored.locator("#my-listings").textContent(), /已下架/);

    const invalidBackup = JSON.parse(activeBackup);
    invalidBackup.listings[0].id = "a".repeat(32);
    invalidBackup.listings.push({...invalidBackup.listings[0], price:-1});
    await importBackup(Buffer.from(JSON.stringify(invalidBackup)),
      "无法读取此备份，请选择本平台导出的有效 JSON 文件。");
    await restored.reload();
    assert.equal(await restored.locator("#my-listings article").count(), 2);
    assert.match(await restored.locator("#my-listings").textContent(), /已下架/);
    assert.deepEqual(errors, []);
    console.log("PASS publish, reload, literal text, back navigation, edit, cross-tab removal, persisted state and backup restore");
  } finally { try { if (browser) await browser.close(); } finally { server.close(); } }
})().catch(e => {console.error(e); process.exitCode=1;});
