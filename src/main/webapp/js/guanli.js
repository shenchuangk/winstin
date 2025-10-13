// 用户管理模块

// 角色名称映射
const roleMap = {
    0: '普通用户',
    1: '生产专员',
    2: '库存专员',
    3: '管理员'
};

// 微信用户状态映射
const wechatUserStatus = {
    names: {
        0: '待审核',
        1: '已通过',
        2: '已拒绝'
    },
    classes: {
        0: 'pending',
        1: 'approved',
        2: 'rejected'
    }
};

// 初始化用户管理
export function initUserManagement(dataManager) {
    // 获取内容容器
    const contentContainer = document.getElementById('contentContainer');
    
    // 显示加载指示器
    contentContainer.innerHTML = `
        <div class="loading-indicator">
            <div class="loading-spinner"></div>
            <p>正在加载用户数据...</p>
        </div>
    `;
    
    // 检查权限
    const role = parseInt(localStorage.getItem('role') || '0');
    if (role !== 3) {
        // 非管理员用户显示权限警告
        contentContainer.innerHTML = `
            <div class="permission-warning">
                <i class="fas fa-exclamation-triangle"></i>
                <h2>权限不足</h2>
                <p>抱歉，您没有访问此页面的权限。只有管理员可以管理用户。</p>
                <button class="btn btn-primary" onclick="window.location.href='test.html'">返回首页</button>
            </div>
        `;
        return;
    }
    
    // 使用父窗口的DataManager实例加载用户数据
    loadAndRenderUsers();
    
    // 加载并渲染用户数据
    async function loadAndRenderUsers() {
        try {
            // 确保数据已加载
            if (!dataManager.data.users || dataManager.data.users.length === 0) {
                await dataManager.refreshData();
            }
            
            // 加载微信用户数据
            if (!dataManager.data.wechat_users) {
                // 尝试从服务器获取微信用户数据
                await dataManager.fetchAll();
            }
            
            // 渲染用户界面
            renderUserInterface();
            
            // 设置事件监听器
            setupEventListeners();
        } catch (error) {
            console.error('加载用户数据失败:', error);
            contentContainer.innerHTML = `
                <div class="permission-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h2>数据加载失败</h2>
                    <p>${error.message || '无法加载用户数据，请重试'}</p>
                    <button class="btn btn-primary" onclick="location.reload()">重新加载</button>
                </div>
            `;
        }
    }
    
    // 渲染用户界面
    function renderUserInterface() {
        const users = dataManager.data.users || [];
        const wechatUsers = dataManager.data.wechat_users || [];
        
        contentContainer.innerHTML = `
            <div class="toolbar">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" id="searchInput" placeholder="搜索用户...">
                </div>
                <div class="tabs">
                    <button class="tab-btn active" id="systemUserTab">系统用户</button>
                    <button class="tab-btn" id="wechatUserTab">微信用户</button>
                </div>
                <button class="btn btn-primary" id="addUserBtn">
                    <i class="fas fa-plus"></i> 添加用户
                </button>
            </div>
            
            <!-- 系统用户表格 -->
            <div class="table-container" id="systemUserTableContainer">
                <div class="table-wrapper">
                    <table class="user-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>姓名</th>
                                <th>账号</th>
                                <th>角色</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="userTableBody">
                            ${renderUserRows(users)}
                        </tbody>
                    </table>
                </div>
                <div class="pagination" id="pagination">
                    <div class="page-btn active">1</div>
                    <div class="page-btn">2</div>
                    <div class="page-btn">3</div>
                </div>
            </div>
            
            <!-- 微信用户表格 -->
            <div class="table-container" id="wechatUserTableContainer" style="display: none;">
                <div class="table-wrapper">
                    <table class="user-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>昵称</th>
                                <th>头像</th>
                                <th>手机号</th>
                                <th>申请时间</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody id="wechatUserTableBody">
                            ${renderWechatUserRows(wechatUsers)}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- 自定义弹窗组件 -->
            <custom-form-modal id="customFormModal"></custom-form-modal>
        `;
    }
    
    // 渲染系统用户行
    function renderUserRows(users) {
        if (users.length === 0) {
            return `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 30px;">
                        <i class="fas fa-user-slash" style="font-size: 3rem; color: #ccc; margin-bottom: 15px;"></i>
                        <h3>暂无用户数据</h3>
                        <p>点击"添加用户"按钮创建新用户</p>
                    </td>
                </tr>
            `;
        }
        
        return users.map(user => `
            <tr>
                <td>${user.id}</td>
                <td>${user.name}</td>
                <td>${user.andy}</td>
                <td>${getRoleName(user.role)}</td>
                <td><span class="status ${user.status}">${user.status !== 'active' ? '启用' : '禁用'}</span></td>
                <td class="action-buttons">
                    <button class="btn btn-warning action-btn edit-btn" data-id="${user.id}">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                    <button class="btn btn-danger action-btn delete-btn" data-id="${user.id}">
                        <i class="fas fa-trash-alt"></i> 删除
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    // 渲染微信用户行
    function renderWechatUserRows(wechatUsers) {
        if (wechatUsers.length === 0) {
            return `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 30px;">
                        <i class="fas fa-weixin" style="font-size: 3rem; color: #ccc; margin-bottom: 15px;"></i>
                        <h3>暂无微信用户数据</h3>
                    </td>
                </tr>
            `;
        }
        
        return wechatUsers.map(user => `
            <tr>
                <td>${user.id}</td>
                <td>${user.nickname || '未知'}</td>
                <td>
                    ${user.avatar_url ? 
                        `<img src="${user.avatar_url}" style="width: 30px; height: 30px; border-radius: 50%;" alt="头像">` : 
                        '<i class="fas fa-user"></i>'
                    }
                </td>
                <td>${user.phone_number || '未绑定'}</td>
                <td>${user.create_time || '未知'}</td>
                <td>
                    <span class="status ${getWechatUserStatusClass(user.status)}">
                        ${getWechatUserStatusName(user.status)}
                    </span>
                </td>
                <td class="action-buttons">
                    ${user.status === 0 ? 
                        `<button class="btn btn-primary action-btn review-btn" data-id="${user.id}">
                            <i class="fas fa-check-circle"></i> 审核
                        </button>` : 
                        `<button class="btn btn-secondary action-btn view-btn" data-id="${user.id}">
                            <i class="fas fa-eye"></i> 查看
                        </button>`
                    }
                </td>
            </tr>
        `).join('');
    }
    
    // 获取微信用户状态名称
    function getWechatUserStatusName(status) {
        return wechatUserStatus.names[status] || '未知';
    }
    
    // 获取微信用户状态样式类
    function getWechatUserStatusClass(status) {
        return wechatUserStatus.classes[status] || '';
    }
    
    // 获取角色名称
    function getRoleName(roleCode) {
        return roleMap[roleCode] || '未知角色';
    }
    
    // 设置事件监听器
    function setupEventListeners() {
        // 选项卡切换
        document.getElementById('systemUserTab').addEventListener('click', () => {
            switchToTab('systemUser');
        });
        
        document.getElementById('wechatUserTab').addEventListener('click', () => {
            switchToTab('wechatUser');
        });
        
        // 添加用户按钮
        document.getElementById('addUserBtn').addEventListener('click', () => {
            // 使用弹窗辅助系统打开添加用户弹窗
            window.modalHelper.openModal('add_user');
            
            // 监听弹窗结果
            window.addEventListener('modalResult', async function handleAddResult(event) {
                if (event.detail) {
                    try {
                        // 刷新表格
                        await dataManager.refreshData();
                        renderUserInterface();
                        
                        // 显示成功消息
                        showNotification('用户添加成功', 'success');
                    } catch (error) {
                        console.error('添加用户失败:', error);
                        showNotification(`添加用户失败: ${error.message}`, 'error');
                    }
                }
                // 移除事件监听器
                window.removeEventListener('modalResult', handleAddResult);
            });
        });
        
        // 微信用户审核按钮
        document.getElementById('wechatUserTableBody').addEventListener('click', (e) => {
            const reviewBtn = e.target.closest('.review-btn');
            if (reviewBtn) {
                const wechatUserId = reviewBtn.dataset.id;
                openWechatReviewModal(wechatUserId);
            }
            
            const viewBtn = e.target.closest('.view-btn');
            if (viewBtn) {
                const wechatUserId = viewBtn.dataset.id;
                openWechatReviewModal(wechatUserId, true);
            }
        });
        
        // 编辑用户（事件委托）
        document.getElementById('userTableBody').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-btn');
            if (editBtn) {
                const userId = editBtn.dataset.id;
                const user = dataManager.data.users.find(u => u.id == userId);
                
                if (user) {
                    // 使用弹窗辅助系统打开编辑用户弹窗
                    window.modalHelper.openModal('edit_user', user);
                    
                    // 监听弹窗结果
                    window.addEventListener('modalResult', async function handleEditResult(event) {
                        if (event.detail) {
                            try {
                                // 刷新表格
                                await dataManager.refreshData();
                                renderUserInterface();
                                
                                // 显示成功消息
                                showNotification('用户信息已更新', 'success');
                            } catch (error) {
                                console.error('更新用户失败:', error);
                                showNotification(`更新用户失败: ${error.message}`, 'error');
                            }
                        }
                        // 移除事件监听器
                        window.removeEventListener('modalResult', handleEditResult);
                    });
                }
            }
        });
        
        // 删除用户（事件委托）
        document.getElementById('userTableBody').addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.delete-btn');
            if (deleteBtn) {
                const userId = deleteBtn.dataset.id;
                const user = dataManager.data.users.find(u => u.id == userId);
                
                if (user) {
                    // 使用弹窗辅助系统显示确认框
                    window.modalHelper.showConfirm('确认删除', `确定要删除用户 <strong>${user.name}</strong> 吗？此操作无法撤销。`)
                        .then(async (confirmed) => {
                            if (confirmed) {
                                try {
                                    // 使用DataManager删除用户
                                    await dataManager.deleteEntity('user', { id: userId });
                                    
                                    // 刷新表格
                                    await dataManager.refreshData();
                                    renderUserInterface();
                                    
                                    showNotification('用户已删除', 'success');
                                } catch (error) {
                                    console.error('删除用户失败:', error);
                                    showNotification(`删除用户失败: ${error.message}`, 'error');
                                }
                            }
                        });
                }
            }
        });
        
        // 微信用户审核按钮
        document.getElementById('wechatUserTableBody').addEventListener('click', (e) => {
            const reviewBtn = e.target.closest('.review-btn');
            if (reviewBtn) {
                const wechatUserId = reviewBtn.dataset.id;
                openWechatReviewModal(wechatUserId);
            }
            
            const viewBtn = e.target.closest('.view-btn');
            if (viewBtn) {
                const wechatUserId = viewBtn.dataset.id;
                openWechatReviewModal(wechatUserId, true);
            }
        });
        
        // 搜索功能
        document.getElementById('searchInput').addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredUsers = dataManager.data.users.filter(user => 
                (user.name && user.name.toLowerCase().includes(searchTerm)) || 
                (user.andy && user.andy.toLowerCase().includes(searchTerm))
            );
            
            document.getElementById('userTableBody').innerHTML = renderUserRows(filteredUsers);
        });
    }
    
    // 显示通知
    function showNotification(message, type = 'info') {
        // 移除现有的通知
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        // 显示通知
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // 3秒后隐藏通知
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }
    
    // 切换选项卡
    function switchToTab(tabName) {
        // 隐藏所有表格容器
        document.getElementById('systemUserTableContainer').style.display = 'none';
        document.getElementById('wechatUserTableContainer').style.display = 'none';
        
        // 移除所有选项卡的激活状态
        document.getElementById('systemUserTab').classList.remove('active');
        document.getElementById('wechatUserTab').classList.remove('active');
        
        // 显示当前表格容器
        if (tabName === 'systemUser') {
            document.getElementById('systemUserTableContainer').style.display = 'block';
            document.getElementById('systemUserTab').classList.add('active');
            document.getElementById('addUserBtn').style.display = 'block';
        } else if (tabName === 'wechatUser') {
            document.getElementById('wechatUserTableContainer').style.display = 'block';
            document.getElementById('wechatUserTab').classList.add('active');
            document.getElementById('addUserBtn').style.display = 'none';
        }
    }
    
    // 打开微信用户审核弹窗
    function openWechatReviewModal(wechatUserId, isViewMode = false) {
        // 使用弹窗辅助系统打开微信用户审核弹窗
        window.modalHelper.openModal('wechat-review-modal', wechatUserId);
        
        // 监听弹窗结果
        window.addEventListener('modalResult', async function handleReviewResult(event) {
            if (event.detail) {
                try {
                    // 刷新微信用户列表
                    await dataManager.fetchAll();
                    const wechatUsers = dataManager.data.wechat_users || [];
                    document.getElementById('wechatUserTableBody').innerHTML = renderWechatUserRows(wechatUsers);
                    showNotification('微信用户审核已完成', 'success');
                } catch (error) {
                    console.error('刷新微信用户列表失败:', error);
                    showNotification(`刷新失败: ${error.message}`, 'error');
                }
            }
            // 移除事件监听器
            window.removeEventListener('modalResult', handleReviewResult);
        });
    }
    
    // 刷新微信用户列表（供外部调用使用）
    window.refreshWechatUserList = async function() {
        try {
            await dataManager.fetchAll();
            const wechatUsers = dataManager.data.wechat_users || [];
            document.getElementById('wechatUserTableBody').innerHTML = renderWechatUserRows(wechatUsers);
        } catch (error) {
            console.error('刷新微信用户列表失败:', error);
        }
    };
}

// 导出其他可能需要的函数
export { roleMap, wechatUserStatus };
