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
    assert.deepEqual(errors, []);
    console.log("PASS publish, reload, literal text, back navigation, edit, cross-tab removal and persisted state");
  } finally { try { if (browser) await browser.close(); } finally { server.close(); } }
})().catch(e => {console.error(e); process.exitCode=1;});
