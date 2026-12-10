function checklianxi() {
    var xingming = document.getElementById('xingming').value.trim();
    var youjian = document.getElementById('youjian').value.trim();
    var liuyan = document.getElementById('liuyan').value.trim();
    if (xingming == '' || youjian == '' || liuyan == '') {
        alert('请填写完整信息！所有字段都不能为空。');
        return false;
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(youjian)) {
        alert('请输入正确的电子邮箱格式！');
        return false;
    }
    alert('这是前端演示，留言不会发送或保存。');
    return false;
}
