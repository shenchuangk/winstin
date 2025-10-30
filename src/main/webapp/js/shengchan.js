// @ts-nocheck

document.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault(); // 阻止默认行为
    event.stopPropagation(); // 阻止事件冒泡
  }
});

let dataManager = null;
const $dingdanSelect = $('#dingdanSelect');
const $chanpinSelect = $('#chanpinSelect');
const $zujianSelect = $('#zujianSelect');
const $bancaiSelect = $('#bancaiSelect');
const $xiaoHaoQuantityInput = $('#xiaoHaoQuantityInput');
const $xiaoHaoReasonSelect = $('#xiaoHaoReasonSelect');
const $beiZhuTextarea = $('#beiZhuTextarea');
const $submitXiaoHaoBtn = $('#submitXiaoHaoBtn');
// 使用全局modalElement
const $modal = window.parent?.modalElement ? $(window.parent.modalElement) : $('custom-form-modal');

// 存储当前选中的实体ID
let currentDingdanId = null;    // 订单ID
let currentChanpinId = null;    // 产品ID
let currentZujianId = null;     // 组件ID   
let currentBancaiId = null;     // 板材ID

// 页面加载完成后初始化
$(document).ready(function() {
    if (window.parent && window.parent.dataManager) {
        initPage();
        bindEvents();
    } else {
        window.parent.postMessage('RequestDataManager', '*');
    }
});

// 监听父窗口消息，DataManager 就绪或数据更新时刷新核心数据
window.addEventListener('message', function(event) {
    if (event.source === window.parent && (event.data === 'DataManagerReady' || event.data === 'DataUpdated')) {
        if (window.parent && window.parent.dataManager) {
            // 若已初始化则增量刷新关键列表
            try {
                if (typeof refreshDingdanList === 'function') refreshDingdanList();
                if (typeof refreshBancaiList === 'function') refreshBancaiList();
            } catch (e) {
                console.warn('刷新数据时发生异常:', e);
            }
        }
    }
});

function 权限() { 
    // 检查权限
    const role = parseInt(localStorage.getItem('role') || '0');

    if (role <= 1) {
        // 非管理员用户显示权限警告
        const contentContainer = document.querySelector('.container') || document.body;
        contentContainer.innerHTML = `
            <div class="permission-warning">
                <i class="fas fa-exclamation-triangle"></i>
                <h2>权限不足</h2>
                <p>抱歉，您没有访问此页面的权限。只有管理员可以管理生产消耗。</p>
                <button class="btn btn-primary" onclick="window.location.href='test.html'">返回首页</button>
            </div>
        `;
        return false;
    }
    return true;
}

// 初始化页面函数
async function initPage() {
    if (!权限()) return;
    dataManager = window.parent.dataManager;
    
    // 注册数据更新回调
    dataManager.registerCallback('all', (operation, entity, data) => {
        if (operation === 'refresh' || operation === 'add' || operation === 'update' || operation === 'delete') {
            if (entity === "dingdan") {
                refreshDingdanList(data.id);
            } else if (entity === 'dingdan_chanpin') {
                refreshChanpinList(data.dingdan?.id, data.chanpin?.id);
            } else if (entity === 'chanpin_zujian') {
                refreshZujianList(data.chanpin.id, data.id);
            } else if (entity === 'bancai') {
                refreshBancaiList(null, data.id);
            } else if (entity === 'shengchan_xiaohao') {
                console.log('生产消耗记录已更新');
            }
        }
    });
    
    // 填充订单下拉框
    await refreshDingdanList();
    // 填充板材下拉框
    await refreshBancaiList();
    // 初始化Select2下拉框
    initSelect2Dropdowns();
}

// 初始化Select2下拉框
function initSelect2Dropdowns() {
    // 订单选择框 - 初始可用
    $dingdanSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择生产订单',
        allowClear: true
    });
    
    // 产品选择框 - 初始禁用
    $chanpinSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择生产产品',
        allowClear: true,
        disabled: true
    });
    
    // 组件选择框 - 初始禁用
    $zujianSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择消耗组件',
        allowClear: true,
        disabled: true
    });
    
    // 板材选择框 - 初始可用
    $bancaiSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择消耗板材',
        allowClear: true
    });

    // 消耗原因选择框
    $xiaoHaoReasonSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择消耗原因',
        allowClear: true
    });
}

// 绑定事件处理函数
function bindEvents() {
    // 订单选择变化
    $dingdanSelect.on('change', async function() {
        currentDingdanId = $(this).val();
        if (currentDingdanId) {
            // 启用产品选择
            await refreshChanpinList(currentDingdanId);
            $chanpinSelect.prop('disabled', false);
            $chanpinSelect.select2('enable');
            
            // 重置下级选择
            resetZujianSelection();
            // 注意：不重置板材选择，因为板材可以独立选择
        } else {
            // 重置产品和组件选择
            resetChanpinSelection();
            resetZujianSelection();
        }
    });
    
    // 产品选择变化
    $chanpinSelect.on('change', async function() {
        currentChanpinId = $(this).val();
        if (currentChanpinId) {
            // 启用组件选择
            await refreshZujianList(currentChanpinId);
            $zujianSelect.prop('disabled', false);
            $zujianSelect.select2('enable');
        } else {
            // 重置组件选择
            resetZujianSelection();
        }
    });
    
    // 组件选择事件
    $zujianSelect.on('change', function() {
        currentZujianId = $(this).val();
        if (currentZujianId) {
            // 根据组件自动固定板材，禁用板材选择
            refreshBancaiList(currentZujianId);
        } else {
            // 恢复板材自由选择
            refreshBancaiList();
        }
        checkSubmitCondition();
    });

    // 板材选择事件
    $bancaiSelect.on('change', function() {
        currentBancaiId = $(this).val();
        if (currentBancaiId) {
            // 启用消耗数量输入
            $xiaoHaoQuantityInput.prop('disabled', false);
            $xiaoHaoReasonSelect.prop('disabled', false);
            $beiZhuTextarea.prop('disabled', false);
            
            // 设置默认消耗数量和显示库存信息
            setDefaultQuantityAndShowStock();
        } else {
            // 禁用消耗数量输入
            $xiaoHaoQuantityInput.prop('disabled', true).val('');
            $xiaoHaoReasonSelect.prop('disabled', true).val('');
            $beiZhuTextarea.prop('disabled', true).val('');
            
            // 清除库存信息显示
            clearStockInfo();
        }
        checkSubmitCondition();
    });

    // 添加组件按钮
    $('#addZujianBtn').on('click', async function() {
        if (!currentChanpinId) {
            alert('请先选择产品');
            return;
        }
        $modal[0].setModalName('chanpin-zujian-modal', currentChanpinId);
    });
    
    // 提交消耗记录按钮
    $submitXiaoHaoBtn.on('click', async function() {
        const quantity = parseInt($xiaoHaoQuantityInput.val());
        const reason = $xiaoHaoReasonSelect.val();
        const remark = $beiZhuTextarea.val().trim();
        
        // 只校验核心条件：板材选择和消耗数量
        if (!quantity || quantity <= 0) {
            alert('请输入有效的消耗数量');
            return;
        }
        
        if (!currentBancaiId) {
            alert('请选择消耗板材');
            return;
        }
        
        try {
            // 准备消耗记录数据
            const xiaoHaoData = {
                dingdanId: currentDingdanId,
                chanpinId: currentChanpinId,
                zujianId: currentZujianId,
                bancaiId: currentBancaiId,
                shuliang: quantity,
                yuanyin: reason,
                beizhu: remark,
                date: new Date().toISOString(),
                user: { id: localStorage.getItem("userId") }
            };
            
            // 显示确认弹窗
            console.log('显示消耗确认弹窗，消耗数据:', xiaoHaoData);
            $modal[0].setModalName('xiaohao-confirm-modal', xiaoHaoData).then((result) => {
                console.log('确认弹窗结果:', result);
                if (result) {
                    // 提交成功后重置表单
                    resetForm();
                }
            }).catch((error) => {
                console.error('确认弹窗出错:', error);
            });
            
        } catch (error) {
            console.error('准备消耗数据失败:', error);
            alert('准备消耗数据失败: ' + error.message);
        }
    });
    
    // 绑定输入事件，添加数量限制检查
    $xiaoHaoQuantityInput.on('input', function() {
        const quantity = parseInt($(this).val());
        const totalStock = $(this).data('totalStock') || 0;
        
        // 确保数量不超过总库存
        if (quantity > totalStock && totalStock > 0) {
            $(this).val(totalStock);
            alert(`消耗数量不能超过总库存(${totalStock})`);
        } else if (quantity <= 0 && $(this).val() !== '') {
            $(this).val(1);
        }
        
        checkSubmitCondition();
    });
    
    // 刷新按钮事件
    $('#refreshBtn').on('click', async function() {
        console.log('刷新数据...');
        await refreshDingdanList();
        await refreshBancaiList();
        console.log('数据刷新完成');
    });

    // 查看统计按钮事件
    $('#viewStatsBtn').on('click', function() {
        console.log('查看生产消耗统计');
        // 这里可以添加查看统计的逻辑
        alert('统计功能开发中...');
    });
}

// 检查提交条件 - 只校验板材选择和消耗数量
function checkSubmitCondition() {
    const bancaiId = $bancaiSelect.val();
    const quantity = parseInt($xiaoHaoQuantityInput.val());
    
    // 只需要板材选择和有效的消耗数量
    if (bancaiId && quantity > 0) {
        $submitXiaoHaoBtn.prop('disabled', false);
    } else {
        $submitXiaoHaoBtn.prop('disabled', true);
    }
}

// 重置表单
function resetForm() {
    $xiaoHaoQuantityInput.val('');
    $xiaoHaoReasonSelect.val('').trigger('change');
    $beiZhuTextarea.val('');
    $bancaiSelect.val('').trigger('change');
    $submitXiaoHaoBtn.prop('disabled', true);
    
    // 清除库存信息显示
    clearStockInfo();
    
    // 重置所有选择框到初始状态
    $dingdanSelect.val('').trigger('change');
    $chanpinSelect.val('').trigger('change');
    $zujianSelect.val('').trigger('change');
    
    // 重置当前选中的ID
    currentDingdanId = null;
    currentChanpinId = null;
    currentZujianId = null;
    currentBancaiId = null;
    
    console.log('表单已重置');
}

// 重置产品选择
function resetChanpinSelection() {
    $chanpinSelect.prop('disabled', true).empty();
    $chanpinSelect.select2('destroy');
    $chanpinSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择生产产品',
        allowClear: true,
        disabled: true
    });
    currentChanpinId = null;
}

// 重置组件选择
function resetZujianSelection() {
    $zujianSelect.prop('disabled', true).empty();
    $zujianSelect.select2('destroy');
    $zujianSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择消耗组件',
        allowClear: true,
        disabled: true
    });
    $('#addZujianBtn').prop('disabled', true);
    currentZujianId = null;
    
    // 组件重置时，恢复板材的自由选择状态
    if (!currentZujianId) {
        refreshBancaiList();
    }
}

// 设置默认消耗数量和显示库存信息
function setDefaultQuantityAndShowStock() {
    if (!currentBancaiId) return;
    
    let defaultQuantity = 1;
    let totalStock = 0;
    let unallocatedStock = 0;

    // 获取板材的库存信息
    const kucun = dataManager.data.kucuns.find(b => b.bancai&&b.bancai.id == currentBancaiId);

    if (kucun) {
        totalStock = kucun.shuliang || 0;
    }
        console.log(dataManager.data.kucuns,kucun,currentBancaiId)
    // 如果有订单-产品-组件选择，查找对应的dingdan_bancai记录
    if (currentDingdanId ) {
        const dingdan_bancais = dataManager.data.dingdan_bancais || [];
        const matchingRecord = dingdan_bancais.find(db => 
            db.dingdan && db.dingdan.id == currentDingdanId &&
            ((!currentChanpinId&&!db.chanpin)||(db.chanpin && db.chanpin.id == currentChanpinId)) &&
            ((!currentZujianId&&!db.zujian)||(db.zujian && db.zujian.id == currentZujianId)) &&
            db.bancai && db.bancai.id == currentBancaiId
        );
        
        if (matchingRecord) {
            defaultQuantity = matchingRecord.shuliang || 1;
        }
    }
    
    // 计算未分配库存（订单产品组件都为空的dingdan_bancai）
    const dingdan_bancais = dataManager.data.dingdan_bancais || [];
    const unallocatedRecords = dingdan_bancais.filter(db => 
        db.bancai && db.bancai.id == currentBancaiId &&
        (!db.dingdan && !db.chanpin && !db.zujian)
    );
    
    unallocatedStock = unallocatedRecords.reduce((sum, record) => {
        return sum + (record.shuliang || 0);
    }, 0);
    
    // 设置默认数量
    if (defaultQuantity > totalStock && totalStock > 0) {
        defaultQuantity = totalStock;
    }
    
    $xiaoHaoQuantityInput.val(defaultQuantity);
    
    // 存储总库存信息到输入框的data属性中，用于后续验证
    $xiaoHaoQuantityInput.data('totalStock', totalStock);
    
    // 显示库存信息
    showStockInfo(totalStock, unallocatedStock);
}

// 显示库存信息
function showStockInfo(totalStock, unallocatedStock) {
    // 在消耗数量输入框后添加库存信息显示
    let stockInfoHtml = `
        <div id="stockInfo" class="stock-info" style="margin-top: 5px; font-size: 12px; color: #666;">
            <span class="total-stock">总库存: <strong>${totalStock}</strong></span>
            <span class="unallocated-stock" style="margin-left: 15px;">未分配库存: <strong>${unallocatedStock}</strong></span>
        </div>
    `;
    
    // 移除已存在的库存信息
    $('#stockInfo').remove();
    
    // 在消耗数量输入框后插入库存信息
    $xiaoHaoQuantityInput.after(stockInfoHtml);
}

// 清除库存信息显示
function clearStockInfo() {
    $('#stockInfo').remove();
}

// 将resetForm函数暴露到全局，供确认弹窗调用
window.resetForm = resetForm;

// 刷新订单列表
async function refreshDingdanList(dingdanId) {
    console.log('开始刷新订单列表...');
    const currentValue = $dingdanSelect.val();
    $dingdanSelect.empty().append('<option value="">请选择生产订单</option>');
    
    // 获取所有订单
    const dingdans = dataManager.data.dingdans || [];
    
    // 按下单日期降序排序
    dingdans.sort((a, b) => new Date(b.xiadan) - new Date(a.xiadan));
    
    // 填充下拉框
    dingdans.forEach(dingdan => {
        const option = $('<option>')
            .val(dingdan.id)
            .text(`${dingdan.number} (${formatDate(dingdan.xiadan)})`);
        $dingdanSelect.append(option);
    });
    
    // 恢复之前的选择
    if (dingdanId) {
        $dingdanSelect.val(dingdanId);
    } else if (currentValue) {
        $dingdanSelect.val(currentValue);
    }
    
    // 刷新后重新初始化Select2
    $dingdanSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择生产订单',
        allowClear: true
    });
    $dingdanSelect.trigger('change');
}

// 刷新产品列表（基于订单）
async function refreshChanpinList(dingdanId, chanpinId) {
    const currentValue = $chanpinSelect.val();
    $chanpinSelect.empty().append('<option value="">请选择生产产品</option>');
    
    // 获取订单对应的产品
    const dingdan_chanpins = dataManager.data.dingdan_chanpins || [];
    const relatedChanpins = dingdan_chanpins.filter(dc => 
        dc.dingdan && dc.dingdan.id == dingdanId
    );
   
    // 填充下拉框
    relatedChanpins.forEach(dc => {
        if (dc.chanpin) {
            const option = $('<option>')
                .val(dc.chanpin.id)
                .text(`${dc.chanpin.bianhao} (数量: ${dc.shuliang})`);
            $chanpinSelect.append(option);
        }
    });
    
    // 恢复之前的选择
    if (chanpinId) {
        $chanpinSelect.val(chanpinId);
    } else if (currentValue) {
        $chanpinSelect.val(currentValue);
    }
   
    // 刷新后重新初始化Select2
    $chanpinSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择生产产品',
        allowClear: true
    }).prop('disabled', false);
    $chanpinSelect.trigger('change');
}

// 刷新组件列表（基于产品）
async function refreshZujianList(chanpinId, zujianId) {
    const currentValue = $zujianSelect.val();
    $zujianSelect.empty().append('<option value="">请选择消耗组件</option>');
    
    // 获取该产品的所有组件关联
    const chanpin_zujians = dataManager.data.chanpin_zujians.filter(
        cz => cz.chanpin && cz.chanpin.id == chanpinId
    );
    console.log('组件数据:', chanpin_zujians.length, '条记录');
    
    // 填充下拉框
    chanpin_zujians.forEach(cz => {
        if (cz.zujian) {
            const option = $('<option>')
                .val(cz.zujian.id)
                .text(`${cz.zujian.name} (产量: ${cz.one_howmany})`);
            $zujianSelect.append(option);
        }
    });
    
    // 恢复之前的选择
    if (zujianId) {
        $zujianSelect.val(zujianId);
    } else if (currentValue) {
        $zujianSelect.val(currentValue);
    }
    
    // 刷新后重新初始化Select2
    $zujianSelect.select2({
        theme: 'bootstrap',
        placeholder: '请选择消耗组件',
        allowClear: true
    }).prop('disabled', false);
    $('#addZujianBtn').prop('disabled', false);
    $zujianSelect.trigger('change');
}

// 刷新板材列表
async function refreshBancaiList(zujianId, bancaiId) {
    console.log('开始刷新板材列表...');
    const currentValue = $bancaiSelect.val();
    $bancaiSelect.empty().append('<option value="">请选择消耗板材</option>');

    if (zujianId) {
        // 根据组件ID加载关联板材，并固定选择
        const chanpin_zujian = dataManager.data.chanpin_zujians.find(
            cz => cz.zujian && cz.zujian.id == zujianId
        );

        if (!chanpin_zujian || !chanpin_zujian.bancai) {
            console.log('未找到组件关联的板材');
            return;
        }

        const bancai = chanpin_zujian.bancai;
        const option = $('<option>')
            .val(bancai.id)
            .text(formatBancaiInfo(bancai));
        $bancaiSelect.append(option);

        // 自动选择并禁用板材选择框
        $bancaiSelect.val(bancai.id);
        currentBancaiId = bancai.id;
        
        $bancaiSelect.select2({
            theme: 'bootstrap',
            placeholder: '请选择消耗板材',
            allowClear: false  // 组件固定时不允许清空
        }).prop('disabled', true);
        
        // 启用消耗数量输入
        $xiaoHaoQuantityInput.prop('disabled', false);
        $xiaoHaoReasonSelect.prop('disabled', false);
        $beiZhuTextarea.prop('disabled', false);
        
        // 设置默认消耗数量和显示库存信息
        setDefaultQuantityAndShowStock();
        
        checkSubmitCondition();
    } else {
        // 加载所有板材，允许自由选择
        const bancais = dataManager.data.bancais || [];
        console.log('板材数据:', bancais.length, '条记录');

        bancais.forEach(bancai => {
            const option = $('<option>')
                .val(bancai.id)
                .text(formatBancaiInfo(bancai));
            $bancaiSelect.append(option);
        });

        // 恢复之前的选择
        if (bancaiId) {
            $bancaiSelect.val(bancaiId);
            currentBancaiId = bancaiId;
        } else if (currentValue) {
            $bancaiSelect.val(currentValue);
            currentBancaiId = currentValue;
        }

        $bancaiSelect.select2({
            theme: 'bootstrap',
            placeholder: '请选择消耗板材',
            allowClear: true
        }).prop('disabled', false);
        
        // 根据是否有选择来决定输入框状态
        if ($bancaiSelect.val()) {
            $xiaoHaoQuantityInput.prop('disabled', false);
            $xiaoHaoReasonSelect.prop('disabled', false);
            $beiZhuTextarea.prop('disabled', false);
            
            // 设置默认消耗数量和显示库存信息
            setDefaultQuantityAndShowStock();
        } else {
            $xiaoHaoQuantityInput.prop('disabled', true).val('');
            $xiaoHaoReasonSelect.prop('disabled', true).val('');
            $beiZhuTextarea.prop('disabled', true).val('');
            
            // 清除库存信息显示
            clearStockInfo();
        }
        
        checkSubmitCondition();
    }
}

// 格式化板材信息
function formatBancaiInfo(bancai) {
    let info = `厚度: ${bancai.houdu}mm, 材质: `;
    
    if (bancai.caizhi) {
        info += bancai.caizhi.name;
    }
    
    if (bancai.mupi1) {
        info += `, 木皮1: ${bancai.mupi1.name}${bancai.mupi1.you ? ' (油)' : ''}`;
    }
    
    if (bancai.mupi2) {
        info += `, 木皮2: ${bancai.mupi2.name}${bancai.mupi2.you ? ' (油)' : ''}`;
    }
    
    return info;
}

// 日期格式化辅助函数
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
}