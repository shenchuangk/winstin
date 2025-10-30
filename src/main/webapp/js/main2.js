// @ts-nocheck
// 优化后的代码
// 定义全局变量以便下级页面使用
window.modalElement = null;

$(document).ready(function () {
    // 获取modalElement并暴露到全局
    window.modalElement = document.querySelector('custom-form-modal');
    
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
        
        // 在手机端自动关闭侧边菜单
        if ($(window).width() <= 768) {
            $("#sideMenu").removeClass("active");
        }
    });

    // ===== 用户管理功能 =====
    // 头像点击显示下拉菜单
    $("#userAvatar, #adminInfo").click(function(e) {
        e.stopPropagation();
        $("#userDropdown").toggleClass("active");
    });

    // 点击页面关闭下拉菜单
    $(document).click(function(e) {
        if (!$(e.target).closest('.user-avatar, .user-dropdown, #adminName').length) {
            $("#userDropdown").removeClass("active");
        }
    });

    // 点击下拉菜单项时关闭下拉菜单
    $("#userDropdown .dropdown-item").click(function(e) {
        $("#userDropdown").removeClass("active");
    });

    // 个人资料功能
    $("#userDropdown .dropdown-item:contains('个人资料')").click(function(e) {
        e.preventDefault();
        try {
            // 使用全局modalElement
            if (window.modalElement) {
                window.modalElement.setModalName('user-profile-modal');
                window.modalElement.open();
            } else {
                console.error('未找到弹窗组件');
                alert('系统组件未加载，请刷新页面重试');
            }
        } catch (error) {
            console.error('打开个人资料弹窗失败:', error);
            alert('打开个人资料失败');
        }
    });

    // 修改密码功能
    $("#userDropdown .dropdown-item:contains('修改密码')").click(function(e) {
        e.preventDefault();
        try {
            // 使用全局modalElement
            if (window.modalElement) {
                window.modalElement.setModalName('change-password-modal');
                window.modalElement.open();
            } else {
                console.error('未找到弹窗组件');
                alert('系统组件未加载，请刷新页面重试');
            }
        } catch (error) {
            console.error('打开修改密码弹窗失败:', error);
            alert('打开修改密码失败');
        }
    });

    // 注销功能
    $("#logout-btn").click(function(e) {
        e.preventDefault();
        try {
            // 使用全局modalElement
            if (window.modalElement) {
                window.modalElement.setModalName('logout-confirm-modal');
                window.modalElement.open();
            } else {
                // 降级处理：如果弹窗组件不存在，使用传统confirm
                if (confirm('确定要注销登录吗？')) {
                    localStorage.removeItem("name");
                    localStorage.removeItem("role");
                    localStorage.removeItem("isLoggedIn");
                    localStorage.removeItem("Logindate");
                    window.location.href = 'login.html';
                }
            }
        } catch (error) {
            console.error('打开注销确认弹窗失败:', error);
            // 降级处理：出错时使用传统confirm
            if (confirm('确定要注销登录吗？')) {
                localStorage.removeItem("name");
                localStorage.removeItem("role");
                localStorage.removeItem("isLoggedIn");
                localStorage.removeItem("Logindate");
                window.location.href = 'login.html';
            }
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
