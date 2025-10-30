

$(document).ready(function() {
    let dataManager = window.parent?.dataManager;
    
    // 注册与监听：数据真正更新完成时触发刷新
    function registerCallbacks() {
        if (dataManager && typeof dataManager.registerCallback === 'function') {
            // 用户实体变化时刷新
            dataManager.registerCallback('user', (operation, updated) => {
                try { loadUserData(); } catch (e) { console.warn('刷新用户数据失败:', e); }
            });
            // 微信用户申请实体变化时刷新
            dataManager.registerCallback('wechatUser', (operation, updated) => {
                try { loadWechatUserData(); } catch (e) { console.warn('微信用户数据刷新失败:', e); }
            });
            // 全局刷新时刷新
            dataManager.registerCallback('all', (operation, entity) => {
                if (operation === 'refresh' || entity === 'user' || entity === 'wechatUser') {
                    try {
                        loadUserData();
                        loadWechatUserData();
                    } catch (e) { console.warn('刷新数据失败:', e); }
                }
            });
        }
    }
    if (dataManager) {
        registerCallbacks();
        loadUserData();
                        loadWechatUserData();
    }

    
    
    
    
    // 为PermissionUtil添加根据权限值获取描述的方法
    if (window.PermissionUtil && !window.PermissionUtil.getPermissionDescriptionFromValue) {
        window.PermissionUtil.getPermissionDescriptionFromValue = function(permissionValue) {
            const descriptions = [];
            const perm = this.PERMISSIONS || {
                VIEW: 1,
                CONSUME: 2,
                ORDER: 4,
                INVENTORY_ADJUST: 8,
                MANAGE: 16
            };
            
            if ((permissionValue & perm.VIEW) === perm.VIEW) {
                descriptions.push('查看');
            }
            if ((permissionValue & perm.CONSUME) === perm.CONSUME) {
                descriptions.push('消耗');
            }
            if ((permissionValue & perm.ORDER) === perm.ORDER) {
                descriptions.push('订购');
            }
            if ((permissionValue & perm.INVENTORY_ADJUST) === perm.INVENTORY_ADJUST) {
                descriptions.push('库存调整');
            }
            if ((permissionValue & perm.MANAGE) === perm.MANAGE) {
                descriptions.push('管理');
            }
            
            return descriptions.length > 0 ? descriptions.join(', ') : '无权限';
        };
    }
    
        // 日期格式化函数
    function formatDate(date) {
        if (!date) return '';
        const d = new Date(date);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
    
    /**
     * 加载用户数据
     */
    async function loadUserData() {
        try {
            // 等待数据管理器准备就绪
         
            
            let users = [];
            
           
            
            // 尝试直接访问dataManager.data
            if (!users || users.length === 0 && dataManager?.data?.users) {
                console.log('从dataManager.data获取用户数据');
                users = dataManager.data.users;
            }
         
            
            const tableBody = $('#usersTableBody');
            tableBody.empty();
            
            if (users.length === 0) {
                tableBody.html('<tr><td colspan="5" class="text-center">暂无用户数据</td></tr>');
                return;
            }
            
            users.forEach(user => {
                const row = $('<tr>');
                
                // 用户名
                row.append($('<td>').text(user.name));
                // 用户账号
                row.append($('<td>').text(user.andy || user.username));
                // 用户权限
                const permissionNames = getPermissionNames(user.role || user.permissions);
                row.append($('<td>').text(permissionNames));
              
               // 操作按钮
                const actions = $('<td>');
                const editBtn = $('<button>')
                    .addClass('btn btn-sm btn-primary')
                    .html('<i class="fas fa-edit"></i> 编辑')
                    .click(() => editUser(user));
                const deleteBtn = $('<button>')
                    .addClass('btn btn-sm btn-danger')
                    .html('<i class="fas fa-trash"></i> 删除')
                    .click(() => deleteUser(user.id, user.name));
                actions.append(editBtn).append(' ').append(deleteBtn);
                row.append(actions);
                
                tableBody.append(row);
            });
        } catch (error) {
            console.error('加载用户数据失败:', error);
            $('#usersTableBody').html('<tr><td colspan="5" class="text-center">数据加载失败</td></tr>');
        }
    }
    
    /**
     * 加载微信用户申请数据
     */
    async function loadWechatUserData() {
        try {
     
            
            // 尝试从dataManager获取数据
            let wechatUsers = [];
            
        
            
            // 如果dataManager.query没有数据，尝试直接访问dataManager.data
            if (!wechatUsers || wechatUsers.length === 0 && dataManager?.data?.wechatUsers) {
                console.log('从dataManager.data获取微信用户数据');
                wechatUsers = dataManager.data.wechatUsers;
            }
            
        
            
            // 如果仍没有数据，使用模拟数据
            if (!wechatUsers || wechatUsers.length === 0) {
                console.log('使用模拟微信用户数据');
                // 模拟数据，实际应用中应移除
                wechatUsers = [
                    { id: 1, nickname: '微信用户1', applyTime: '2024-06-01 10:00:00', status: 0 },
                    { id: 2, nickname: '微信用户2', applyTime: '2024-06-02 14:30:00', status: 1 },
                    { id: 3, nickname: '微信用户3', applyTime: '2024-06-03 09:15:00', status: 0 }
                ];
            }
            
            const tableBody = $('#wechatTableBody');
            tableBody.empty();
            
            if (wechatUsers.length === 0) {
                tableBody.html('<tr><td colspan="4" class="text-center">暂无微信用户申请</td></tr>');
                return;
            }
            
            wechatUsers.forEach(user => {
                const row = $('<tr>');
                
                // 用户昵称
                row.append($('<td>').text(user.nickname));
                // 申请时间 - 使用日期格式化函数
                row.append($('<td>').text(formatDate(user.applyTime) || ''));
                // 审核状态
                let statusText, statusClass;
                switch (user.status) {
                    case 0:
                        statusText = '待审核';
                        statusClass = 'label-warning';
                        break;
                    case 1:
                        statusText = '已通过';
                        statusClass = 'label-success';
                        break;
                    case 2:
                        statusText = '已拒绝';
                        statusClass = 'label-danger';
                        break;
                    default:
                        statusText = '未知';
                        statusClass = 'label-default';
                }
                row.append($('<td>').html(`<span class="label ${statusClass}">${statusText}</span>`));
                // 操作按钮
                const actions = $('<td>');
                if (user.status === 0) { // 只有待审核的可以审核
                    const reviewBtn = $('<button>')
                        .addClass('btn btn-sm btn-info')
                        .html('<i class="fas fa-check-circle"></i> 审核')
                        .click(() => openWechatReviewModal(user));
                    actions.append(reviewBtn);
                } else {
                    const viewBtn = $('<button>')
                        .addClass('btn btn-sm btn-secondary')
                        .html('<i class="fas fa-eye"></i> 查看')
                        .click(() => openWechatReviewModal(user, true));
                    actions.append(viewBtn);
                }
                row.append(actions);
                
                tableBody.append(row);
            });
        } catch (error) {
            console.error('加载微信用户申请数据失败:', error);
            $('#wechatTableBody').html('<tr><td colspan="4" class="text-center">数据加载失败</td></tr>');
        }
    }
    
    /**
     * 添加用户
     */
    async function addUser() {
        try {
            // 使用全局modalElement
            const modal = window.parent?.modalElement;
            if (!modal) {
                showError('未找到全局弹窗组件');
                return;
            }
            
            // 传递mode参数，表明是添加模式
            await modal.setModalName('user-modals', { mode: 'add' });
            
            // 刷新用户列表
            loadUserData();
        } catch (error) {
            console.error('添加用户失败:', error);
            // 如果是用户关闭弹窗，不显示错误
            if (error && error.action !== 'close') {
                showError('添加用户失败，请重试');
            }
        }
    }
    
    /**
     * 编辑用户
     * @param {Object} user 用户对象
     */
    async function editUser(user) {
        try {
            // 使用全局modalElement
            const modal = window.parent?.modalElement;
            if (!modal) {
                showError('未找到全局弹窗组件');
                return;
            }
            
            // 准备编辑数据，确保数据格式正确
            const editData = {
                id: user.id,
                name: user.name,
                andy: user.andy,
                role: user.role,
                incumbency: user.incumbency
            };
            
            // 传递user数据和mode参数，表明是编辑模式
            await modal.setModalName('user-modals', { 
                user: editData,
                mode: 'edit'
            });
            
            // 刷新用户列表
            loadUserData();
        } catch (error) {
            console.error('编辑用户失败:', error);
            // 如果是用户关闭弹窗，不显示错误
            if (error && error.action !== 'close') {
                showError('编辑用户失败，请重试');
            }
        }
    }
    
    /**
     * 删除用户
     * @param {number} userId 用户ID
     * @param {string} userName 用户名
     */
    async function deleteUser(userId, userName) {
        if (!confirm(`确定要删除用户"${userName}"吗？此操作不可撤销。`)) {
            return;
        }
        
        try {
    
            
            // 调用数据管理器删除用户
            await dataManager.deleteUser(userId);
            
            showSuccess('用户删除成功');
            // 刷新用户列表
            loadUserData();
        } catch (error) {
            console.error('删除用户失败:', error);
            showError('删除用户失败，请重试');
        }
    }
    
    /**
     * 打开微信用户审核弹窗
     * @param {Object} wechatUser 微信用户对象
     * @param {boolean} viewMode 是否为查看模式
     */
    async function openWechatReviewModal(wechatUser, viewMode = false) {
        try {
            // 使用全局modalElement
            const modal = window.parent?.modalElement;
            if (!modal) {
                showError('未找到全局弹窗组件');
                return;
            }
            
            // 准备弹窗数据
            const modalData = {
                wechatUser,
                viewMode
            };
            
            // 打开微信审核弹窗
            await modal.setModalName('wechat-review-modal', modalData);
            
            // 注意：不需要在这里刷新列表，等审核完成后在弹窗的回调中刷新
        } catch (error) {
            console.error('微信用户审核失败:', error);
            // 如果是用户关闭弹窗，不显示错误
            if (error && error.action !== 'close') {
                showError('微信用户审核失败，请重试');
            }
        }
    }
    
    /**
     * 刷新微信用户列表
     * 这个函数将被微信审核弹窗回调调用
     */
    function refreshWechatUserList() {
        try {
            console.log('刷新微信用户列表');
            loadWechatUserData();
        } catch (error) {
            console.error('刷新微信用户列表失败:', error);
        }
    }
    
    // 将刷新函数暴露给window对象，以便弹窗组件可以调用
    window.refreshWechatUserList = refreshWechatUserList;
    
    /**
     * 获取权限名称
     * @param {number} role 权限值
     * @returns {string} 权限名称字符串
     */
    function getPermissionNames(role) {
        const permissionNames = [];
        const permissions = {
            1: '查看',
            2: '消耗',
            4: '订购',
            8: '库存调整',
            16: '管理'
        };
        
        // 检查每个权限位
        for (const [value, name] of Object.entries(permissions)) {
            if ((role & parseInt(value)) === parseInt(value)) {
                permissionNames.push(name);
            }
        }
        
        return permissionNames.length > 0 ? permissionNames.join(', ') : '无权限';
    }
  
    
    
    /**
     * 显示成功消息
     * @param {string} message 消息内容
     */
    function showSuccess(message) {
        showAlert(message, 'success');
    }
    
    /**
     * 显示警告消息
     * @param {string} message 消息内容
     */
    function showWarning(message) {
        showAlert(message, 'warning');
    }
    
    /**
     * 显示错误消息
     * @param {string} message 消息内容
     */
    function showError(message) {
        showAlert(message, 'danger');
    }
    
    /**
     * 显示提示消息
     * @param {string} message 消息内容
     * @param {string} type 消息类型
     */
    function showAlert(message, type) {
        // 移除现有的提示
        $('.alert-floating').remove();
        
        const alert = $(`
            <div class="alert alert-${type} alert-dismissible fade show alert-floating" role="alert">
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `);
        
        $('body').append(alert);
        
        // 3秒后自动消失
        setTimeout(() => {
            alert.alert('close');
        }, 3000);
    }
    
    /**
     * 切换选项卡
     * @param {string} tabId 选项卡ID
     */
    function switchTab(tabId) {
        // 移除所有选项卡和内容的活动状态
        $('.tab-btn').removeClass('active');
        $('.tab-content').removeClass('active');
        
        // 添加当前选项卡和内容的活动状态
        $(`#${tabId}`).addClass('active');
        $(`#${tabId}Content`).addClass('active');
    }
    
    // 绑定事件
    // 添加新用户按钮
    $('#addUserBtn').on('click', addUser);
    
    // 微信用户审核按钮
    $('#wechatReviewBtn').on('click', () => {
        switchTab('wechatTab');
    });
    
    // 选项卡切换
    $('#usersTab').on('click', () => switchTab('usersTab'));
    $('#wechatTab').on('click', () => switchTab('wechatTab'));
    
    // 初始加载数据
    loadData();
    
    // 加载数据
    async function loadData() {
        try {
            console.log('开始加载数据...');
         
            // 加载用户数据和微信用户数据
            await Promise.all([
                loadUserData(),
                loadWechatUserData()
            ]);
            
            console.log('数据加载完成');
            
        } catch (error) {
            console.error('加载数据失败:', error);
            showError('加载数据失败，请刷新页面重试');
            
            // 出错时回退到模拟数据
            try {
                console.log('尝试使用模拟数据...');
                // 延迟一点时间确保UI已准备好
                setTimeout(() => {
                    loadUserData();
                    loadWechatUserData();
                }, 500);
            } catch (e) {
                console.error('加载模拟数据也失败:', e);
            }
        }
    }
    
    // 定期检查dataManager状态并尝试重新获取
    function setupDataManagerMonitor() {
        let lastUpdateTime = Date.now();
        
        setInterval(() => {
            const now = Date.now();
            
            // 如果超过30秒没有更新，尝试重新获取dataManager
            if (now - lastUpdateTime > 30000) {
                console.log('检测到长时间没有数据更新，尝试重新获取dataManager...');
                
                if (window.parent?.dataManager && window.parent.dataManager !== dataManager) {
                    dataManager = window.parent.dataManager;
                    registerCallbacks();
                    console.log('已更新dataManager引用，刷新数据...');
                    loadData();
                    lastUpdateTime = now;
                }
            }
        }, 5000); // 每5秒检查一次
    }
    
    // 启动数据管理器监控
    setupDataManagerMonitor();
    
    // 首次尝试获取dataManager引用
    if (window.parent?.dataManager) {
        dataManager = window.parent.dataManager;
        registerCallbacks();
    }
});