const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/script.js'), 'utf8');

function submit(handler, fields) {
    const messages = [];
    const context = vm.createContext({
        document: { getElementById: id => fields[id] },
        alert: message => messages.push(message)
    });
    vm.runInContext(source, context);
    assert.equal(context[handler](), false, 'demo must never submit data');
    assert.equal(messages.length, 1);
    return messages[0];
}

function contact(overrides = {}) {
    const values = { xingming: '同学', youjian: 'a@example.test', liuyan: '建议', ...overrides };
    return submit('checklianxi', Object.fromEntries(
        Object.entries(values).map(([id, value]) => [id, { value }])));
}

test('contact rejects whitespace-only fields', () => {
    for (const id of ['xingming', 'youjian', 'liuyan']) {
        assert.match(contact({ [id]: '  ' }), /不能为空/);
    }
});

test('contact rejects malformed email addresses', () => {
    for (const youjian of ['@', 'a@', '@example.test', 'a@@example.test', 'a b@example.test']) {
        assert.match(contact({ youjian }), /邮箱格式/);
    }
});

test('valid contact remains a demo without submission', () => {
    assert.match(contact(), /不会发送或保存/);
});
