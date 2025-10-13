/* 库存管理页面 - 基于小程序版改造 */

$(document).ready(function() {
    const dataManager = window.parent.dataManager;
    
    // 页面状态
    let bancai = null;
    let kucun = null;
    let assignedList = [];
    let modifiedItems = new Map();
    let unassignedTotal = 0;
    let assignedTotal = 0;
    
    // 获取URL参数
    const urlParams = new URLSearchParams(window.location.search);
    const bancaiId = parseInt(urlParams.get('id'));
    
    if (!bancaiId) {
        showError('缺少板材ID参数');
        return;
    }
    
    // 检查用户权限
    const role = parseInt(localStorage.getItem('role') || '0');
    if (role <= 1) {
        $('body').html(`
            <div class="container mt-5">
                <div class="alert alert-danger text-center">
                    <i class="bi bi-exclamation-triangle fa-3x mb-3"></i>
                    <h2>权限不足</h2>
                    <p>抱歉，您没有访问此页面的权限。只有管理员可以管理库存。</p>
                    <button class="btn btn-primary" onclick="history.back()">返回</button>
                </div>
            </div>
        `);
        return;
    }
    
    /**
     * 加载数据
     */
    function loadData() {
        if (!dataManager || !dataManager.data) {
            setTimeout(loadData, 100);
            return;
        }
        
        // 加载板材和库存数据
        bancai = dataManager.data.bancais.find(b => b.id === bancaiId);
        kucun = dataManager.data.kucuns.find(k => k.bancai && k.bancai.id === bancaiId);
        
        if (!bancai) {
            showError('未找到指定的板材');
            return;
        }
        
        // 加载dingdan_bancai数据
        const allDingdan_bancai = dataManager.data.dingdan_bancais.filter(db => 
            db.bancai && db.bancai.id === bancaiId
        );
        
        // 分离未分配和已分配记录
        const unassignedList = allDingdan_bancai.filter(db => !db.dingdan);
        assignedList = allDingdan_bancai.filter(db => db.dingdan);
        
        // 计算总量
        unassignedTotal = unassignedList.reduce((sum, item) => sum + (item.shuliang || 0), 0);
        assignedTotal = assignedList.reduce((sum, item) => sum + (item.shuliang || 0), 0);
        
        // 渲染页面
        renderBancaiInfo();
        renderStockDistribution();
        renderAssignedList();
        
        // 清空修改记录
        modifiedItems.clear();
        updateSaveButton();
    }
    
    /**
     * 渲染板材信息
     */
    function renderBancaiInfo() {
        const bancaiInfo = $('#bancaiInfo');
        bancaiInfo.html(`
            <div class="col-md-2">
                <div class="info-item">
                    <span class="info-label">材质:</span>
                    <span class="info-value">${bancai.caizhi?.name || ''}</span>
                </div>
            </div>
            <div class="col-md-2">
                <div class="info-item">
                    <span class="info-label">木皮1:</span>
                    <span class="info-value">${bancai.mupi1 ? (bancai.mupi1.name + (bancai.mupi1.you ? '(油)' : '')) : ''}</span>
                </div>
            </div>
            <div class="col-md-2">
                <div class="info-item">
                    <span class="info-label">木皮2:</span>
                    <span class="info-value">${bancai.mupi2 ? (bancai.mupi2.name + (bancai.mupi2.you ? '(油)' : '')) : ''}</span>
                </div>
            </div>
            <div class="col-md-2">
                <div class="info-item">
                    <span class="info-label">厚度:</span>
                    <span class="info-value">${bancai.houdu}mm</span>
                </div>
            </div>
            <div class="col-md-4">
                <div class="info-item">
                    <span class="info-label">库存:</span>
                    <span class="info-value">${kucun ? kucun.shuliang : 0}</span>
                    <button class="btn btn-primary btn-sm edit-stock-btn" id="editStockBtn">
                        <i class="bi bi-pencil"></i> 编辑
                    </button>
                </div>
            </div>
        `);
        
        // 绑定编辑库存按钮事件
        $('#editStockBtn').on('click', openEditStockModal);
    }
    
    /**
     * 渲染库存分布
     */
    function renderStockDistribution() {
        $('#unassignedTotal').text(unassignedTotal);
        $('#assignedTotal').text(assignedTotal);
    }
    
    /**
     * 渲染已分配列表
     */
    function renderAssignedList() {
        const tableBody = $('#assignedTableBody');
        const recordCount = $('#recordCount');
        const noRecords = $('#noRecords');
        const loadingRow = $('#loadingRow');
        
        loadingRow.hide();
        
        if (assignedList.length === 0) {
            tableBody.hide();
            noRecords.show();
            recordCount.text('0 条记录');
            return;
        }
        
        noRecords.hide();
        tableBody.show();
        recordCount.text(`${assignedList.length} 条记录`);
        
        tableBody.empty();
        
        assignedList.forEach(item => {
            const row = $(`
                <tr data-id="${item.id}">
                    <td>${item.dingdan?.number || '无编号'}</td>
                    <td>${item.chanpin ? item.chanpin.bianhao : '无产品'}</td>
                    <td>${item.zujian ? item.zujian.name : '无组件'}</td>
                    <td>
                        <input 
                            type="number" 
                            class="quantity-input" 
                            value="${item.shuliang}" 
                            min="0"
                            step="1"
                            data-id="${item.id}"
                            data-original="${item.shuliang}"
                        />
                    </td>
                </tr>
            `);
            tableBody.append(row);
        });
        
        // 绑定数量输入事件
        $('.quantity-input').on('input', onQuantityInput);
    }
    
    /**
     * 处理数量输入
     */
    function onQuantityInput(e) {
        const input = $(e.target);
        const id = parseInt(input.data('id'));
        const originalValue = parseInt(input.data('original'));
        const newValue = parseInt(input.val()) || 0;
        
        // 更新本地数据
        const item = assignedList.find(item => item.id === id);
        if (item) {
            item.shuliang = newValue;
        }
        
        // 记录修改
        if (newValue !== originalValue) {
            modifiedItems.set(id, newValue);
            input.addClass('modified');
        } else {
            modifiedItems.delete(id);
            input.removeClass('modified');
        }
        
        // 重新计算总量
        assignedTotal = assignedList.reduce((sum, item) => sum + (item.shuliang || 0), 0);
        unassignedTotal = (kucun?.shuliang || 0) - assignedTotal;
        
        renderStockDistribution();
        updateSaveButton();
        
        // 检查库存是否超限
        if (unassignedTotal < 0) {
            input.addClass('is-invalid');
            showWarning(`分配总量(${assignedTotal})超过库存(${kucun?.shuliang || 0})`);
        } else {
            input.removeClass('is-invalid');
        }
    }
    
    /**
     * 更新保存按钮状态
     */
    function updateSaveButton() {
        const saveBtn = $('#saveChangesBtn');
        if (modifiedItems.size > 0) {
            saveBtn.prop('disabled', false);
            saveBtn.html('<i class="bi bi-check-circle me-2"></i>保存修改 (' + modifiedItems.size + ')');
        } else {
            saveBtn.prop('disabled', true);
            saveBtn.html('<i class="bi bi-check-circle me-2"></i>保存修改');
        }
    }
    
    /**
     * 打开编辑库存模态框
     */
    function openEditStockModal() {
        $('#currentStock').text(kucun ? kucun.shuliang : 0);
        $('#newStock').val(kucun ? kucun.shuliang : 0);
        $('#adjustReason').val('');
        
        const modal = new bootstrap.Modal(document.getElementById('editStockModal'));
        modal.show();
    }
    
    /**
     * 保存库存编辑
     */
    function saveStock() {
        const newStock = parseInt($('#newStock').val()) || 0;
        const adjustReason = $('#adjustReason').val().trim();
        
        if (!kucun) {
            showError('库存记录不存在');
            return;
        }
        
        const oldStock = kucun.shuliang;
        const changeAmount = newStock - oldStock;
        
        if (changeAmount === 0) {
            showWarning('库存未变化');
            bootstrap.Modal.getInstance(document.getElementById('editStockModal')).hide();
            return;
        }
        
        // 显示加载状态
        const saveBtn = $('#saveStockBtn');
        const originalText = saveBtn.html();
        saveBtn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>保存中...');
        
        // 使用事务API更新库存
        dataManager.Transaction.updateStock({
            kucunId: kucun.id,
            shuliang: newStock,
            text: adjustReason || "",
            userId: localStorage.getItem('userId') || 1
        })
        .then(() => {
            bootstrap.Modal.getInstance(document.getElementById('editStockModal')).hide();
            showSuccess('库存更新成功');
            loadData(); // 重新加载数据
        })
        .catch(error => {
            console.error('库存更新失败:', error);
            showError(error.message || '库存更新失败');
        })
        .finally(() => {
            saveBtn.prop('disabled', false).html(originalText);
        });
    }
    
    /**
     * 保存所有修改
     */
    function saveAllChanges() {
        if (modifiedItems.size === 0) {
            showWarning('没有修改需要保存');
            return;
        }
        
        // 前端数据核对：检查分配总量是否超过库存
        const totalAssigned = assignedList.reduce((sum, item) => 
            sum + (modifiedItems.has(item.id) ? modifiedItems.get(item.id) : item.shuliang), 0);
        
        if (totalAssigned > (kucun?.shuliang || 0)) {
            showError(`分配总量(${totalAssigned})超过库存(${kucun?.shuliang || 0})`);
            return;
        }
        
        // 构建批量更新数据
        const updates = [];
        modifiedItems.forEach((newValue, id) => {
            const record = assignedList.find(item => item.id === id);
            if (!record) return;
            
            updates.push({
                id: id,
                shuliang: newValue,
                originalShuliang: record.shuliang // 原始值用于核对
            });
        });
        
        // 显示加载状态
        const saveBtn = $('#saveChangesBtn');
        const originalText = saveBtn.html();
        saveBtn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span>保存中...');
        
        // 使用事务API批量保存
        dataManager.Transaction.batchUpdateDingdan_bancai({
            updates: updates,
            userId: localStorage.getItem('userId') || 1,
            kucunId: kucun.id
        })
        .then(() => {
            showSuccess('保存成功');
            loadData(); // 重新加载数据并清空修改记录
        })
        .catch(error => {
            console.error('批量保存失败:', error);
            
            // 更详细的错误处理
            let errorMsg = '保存失败';
            if (error.code === 'DATA_CONFLICT') {
                errorMsg = '数据冲突，请刷新后重试';
            } else if (error.code === 'INSUFFICIENT_STOCK') {
                errorMsg = '库存不足，请调整分配量';
            }
            
            showError(errorMsg);
        })
        .finally(() => {
            saveBtn.prop('disabled', false).html(originalText);
        });
    }
    
    /**
     * 显示成功消息
     */
    function showSuccess(message) {
        showAlert(message, 'success');
    }
    
    /**
     * 显示警告消息
     */
    function showWarning(message) {
        showAlert(message, 'warning');
    }
    
    /**
     * 显示错误消息
     */
    function showError(message) {
        showAlert(message, 'danger');
    }
    
    /**
     * 显示提示消息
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
    
    // 绑定事件
    $('#saveStockBtn').on('click', saveStock);
    $('#saveChangesBtn').on('click', saveAllChanges);
    
    // 初始化数据
    loadData();
});