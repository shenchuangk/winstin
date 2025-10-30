/**
 * 权限管理工具类
 * 提供前端权限检查和验证功能
 */
const PermissionUtil = {
    // 权限常量定义（与后端Permission枚举对应）
    PERMISSIONS: {
        VIEW: 1,               // 1 << 0 - 查看权限
        CONSUME: 2,            // 1 << 1 - 消耗权限
        ORDER: 4,              // 1 << 2 - 订购权限
        INVENTORY_ADJUST: 8,   // 1 << 3 - 库存调整权限
        MANAGE: 16             // 1 << 4 - 管理权限
    },
    
    /**
     * 获取当前用户的权限值
     * @returns {number} 用户权限值
     */
    getUserPermissionValue: function() {
        const role = localStorage.getItem('role');
        return role ? parseInt(role, 10) : 0;
    },
    
    /**
     * 检查用户是否拥有指定权限
     * @param {number} permission 权限值
     * @returns {boolean} 是否拥有权限
     */
    hasPermission: function(permission) {
        const userPermissions = this.getUserPermissionValue();
        return (userPermissions & permission) === permission;
    },
    
    /**
     * 检查用户是否拥有多个权限中的至少一个
     * @param {...number} permissions 多个权限值
     * @returns {boolean} 是否拥有任一权限
     */
    hasAnyPermission: function(...permissions) {
        for (const permission of permissions) {
            if (this.hasPermission(permission)) {
                return true;
            }
        }
        return false;
    },
    
    /**
     * 检查用户是否拥有所有指定权限
     * @param {...number} permissions 多个权限值
     * @returns {boolean} 是否拥有所有权限
     */
    hasAllPermissions: function(...permissions) {
        for (const permission of permissions) {
            if (!this.hasPermission(permission)) {
                return false;
            }
        }
        return true;
    },
    
    /**
     * 检查用户是否是管理员（拥有管理权限）
     * @returns {boolean} 是否是管理员
     */
    isAdmin: function() {
        return this.hasPermission(this.PERMISSIONS.MANAGE);
    },
    
    /**
     * 根据权限控制元素显示/隐藏
     * @param {string} selector jQuery选择器
     * @param {number} permission 需要的权限
     */
    controlElementByPermission: function(selector, permission) {
        const $element = $(selector);
        if ($element.length > 0) {
            if (this.hasPermission(permission)) {
                $element.show();
            } else {
                $element.hide();
            }
        }
    },
    
    /**
     * 根据权限控制多个元素的显示/隐藏
     * @param {Array} elements 元素权限配置数组 [{selector: '...', permission: ...}]
     */
    controlElementsByPermissions: function(elements) {
        if (!Array.isArray(elements)) return;
        
        elements.forEach(config => {
            if (config.selector && config.permission !== undefined) {
                this.controlElementByPermission(config.selector, config.permission);
            }
        });
    },
    
    /**
     * 根据权限禁用/启用元素
     * @param {string} selector jQuery选择器
     * @param {number} permission 需要的权限
     */
    disableElementByPermission: function(selector, permission) {
        const $element = $(selector);
        if ($element.length > 0) {
            if (!this.hasPermission(permission)) {
                $element.prop('disabled', true);
                $element.addClass('disabled');
            } else {
                $element.prop('disabled', false);
                $element.removeClass('disabled');
            }
        }
    },
    
    /**
     * 为元素添加权限检查事件
     * @param {string} selector jQuery选择器
     * @param {number} permission 需要的权限
     * @param {function} callback 有权限的回调函数
     */
    addPermissionCheckEvent: function(selector, permission, callback) {
        $(selector).on('click', function(e) {
            if (!PermissionUtil.hasPermission(permission)) {
                e.preventDefault();
                e.stopPropagation();
                alert('您没有权限执行此操作');
                return false;
            }
            if (typeof callback === 'function') {
                callback.apply(this, arguments);
            }
        });
    },
    
    /**
     * 检查页面访问权限，无权限则重定向
     * @param {number} requiredPermission 需要的权限
     * @param {string} redirectUrl 重定向URL，默认跳转到index.html
     * @returns {boolean} 是否有权限访问
     */
    checkPageAccess: function(requiredPermission, redirectUrl = './test.html') {
        if (!this.hasPermission(requiredPermission)) {
            alert('您没有权限访问此页面');
            setTimeout(() => {
                window.location.href = redirectUrl;
            }, 500);
            return false;
        }
        return true;
    },
    
    /**
     * 获取用户权限文本描述
     * @returns {string} 权限描述
     */
    getPermissionDescription: function() {
        const permissionValue = this.getUserPermissionValue();
        const descriptions = [];
        
        if (this.hasPermission(this.PERMISSIONS.VIEW)) {
            descriptions.push('查看');
        }
        if (this.hasPermission(this.PERMISSIONS.CONSUME)) {
            descriptions.push('消耗');
        }
        if (this.hasPermission(this.PERMISSIONS.ORDER)) {
            descriptions.push('订购');
        }
        if (this.hasPermission(this.PERMISSIONS.INVENTORY_ADJUST)) {
            descriptions.push('库存调整');
        }
        if (this.hasPermission(this.PERMISSIONS.MANAGE)) {
            descriptions.push('管理');
        }
        
        return descriptions.length > 0 ? descriptions.join(', ') : '无权限';
    },
    
    /**
     * 初始化页面权限控制
     * @param {Object} config 配置对象
     */
    initPagePermissions: function(config) {
        // 检查页面访问权限
        if (config.requiredPermission) {
            if (!this.checkPageAccess(config.requiredPermission)) {
                return false;
            }
        }
        
        // 控制元素显示/隐藏
        if (config.elements) {
            this.controlElementsByPermissions(config.elements);
        }
        
        // 禁用无权限元素
        if (config.disabledElements) {
            config.disabledElements.forEach(item => {
                this.disableElementByPermission(item.selector, item.permission);
            });
        }
        
        // 添加权限检查事件
        if (config.events) {
            config.events.forEach(event => {
                this.addPermissionCheckEvent(event.selector, event.permission, event.callback);
            });
        }
        
        return true;
    }
};

// 确保jQuery已加载
if (typeof jQuery === 'undefined') {
    console.error('PermissionUtil requires jQuery');
} else {
    // 暴露到全局
    window.PermissionUtil = PermissionUtil;
}