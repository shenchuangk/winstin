// @ts-nocheck
// 优化后的代码
$(document).ready(function () {
    // ===== 登录状态验证 =====
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    if (!isLoggedIn || isLoggedIn !== "true") {
        window.location.href = './login.html';
        return;
    }

    // 显示当前用户
    const username = localStorage.getItem("name");
    $("#adminName").text(username || "管理员");

    // ===== 菜单导航功能 =====
    function loadIframe(url) {
        $("#iframeid")
            .attr("src", `${url}?v=${new Date().getTime()}`)
            .on('load', function() {
                // 通知iframe弹窗系统就绪
                this.contentWindow.postMessage({ 
                    type: 'modalSystemReady', 
                    status: 'ready' 
                }, '*');
            });
    }

    // 菜单点击事件
    $(".frame-ul li a").click(function(e) {
        e.preventDefault();
        $(".frame-ul li a").removeClass("active");
        $(this).addClass("active");
        loadIframe($(this).attr("href"));
    });

    // ===== 用户管理功能 =====
    // 头像点击显示下拉菜单
    $("#userAvatar, #adminInfo").click(function(e) {
        e.stopPropagation();
        $("#userDropdown").toggleClass("active");
    });

    // 点击页面关闭下拉菜单
    $(document).click(function(e) {
        if (!$(e.target).closest('.user-avatar, .user-dropdown').length) {
            $("#userDropdown").removeClass("active");
        }
    });

    // 注销功能
    $("#logout-btn").click(function(e) {
        e.preventDefault();
        if (confirm('确定要注销登录吗？')) {
            localStorage.removeItem("name");
            localStorage.removeItem("role");
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("Logindate");
            window.location.href = 'login.html';
        }
    });

    // ===== 响应式布局处理 =====
    $("#hamburger").click(function(e) {
        e.stopPropagation();
        $("#sideMenu").toggleClass("active");
    });

    $(window).resize(function() {
        if ($(window).width() > 768) {
            $("#sideMenu").removeClass("active");
        }
    });

    // 初始加载默认页面
    const defaultPage = $(".frame-ul li a.active").attr("href") || "main/test.html";
    loadIframe(defaultPage);
});
