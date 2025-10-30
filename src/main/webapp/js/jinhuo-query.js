// 库存变动查询页面的JavaScript文件
$(document).ready(function() {
    // 首先检查权限，如果没有权限则不初始化页面
    if (!PermissionUtil || !PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
        console.error('用户没有查看权限，无法访问此页面');
        $('#jinhuoTableBody').html('<tr><td colspan="8" class="text-center text-danger">您没有权限访问此页面，请联系管理员</td></tr>');
        return;
    }
    
    let dataManager = null;
    let currentPage = 1;
    const pageSize = 20;
    let allJinhuoData = [];
    let filteredData = [];
    
    // 初始化页面
    async function initPage() {
        try {
            // 等待DataManager准备就绪
            await waitForDataManager();
            
            // 初始化下拉框
            initSelectBoxes();
            
            // 初始化事件监听器
            initEventListeners();
            
            // 加载并显示数据
            loadAndDisplayData();
            
        } catch (error) {
            console.error('初始化页面失败:', error);
            $('#jinhuoTableBody').html('<tr><td colspan="8" class="text-center text-danger">加载失败，请刷新页面重试</td></tr>');
        }
    }
    
    // 等待DataManager准备就绪
    function waitForDataManager() {
        return new Promise((resolve, reject) => {
            // 尝试直接获取parent中的dataManager
            if (window.parent && window.parent.dataManager) {
                dataManager = window.parent.dataManager;
                resolve();
                return;
            }
            
            // 设置超时
            const timeout = setTimeout(() => {
                window.removeEventListener('message', onMessage);
                reject(new Error('获取DataManager超时'));
            }, 5000);
            
            // 监听消息事件
            function onMessage(event) {
                if (event.data === 'DataManagerReady' || event.data === 'DataUpdated') {
                    if (window.parent && window.parent.dataManager) {
                        clearTimeout(timeout);
                        window.removeEventListener('message', onMessage);
                        dataManager = window.parent.dataManager;
                        resolve();
                    }
                } else if (event.data && event.data.type === 'DataManagerReady') {
                    // 处理对象格式的消息
                    if (window.parent && window.parent.dataManager) {
                        clearTimeout(timeout);
                        window.removeEventListener('message', onMessage);
                        dataManager = window.parent.dataManager;
                        resolve();
                    }
                }
            }
            
            window.addEventListener('message', onMessage);
            
            // 主动请求DataManager
            if (window.parent) {
                window.parent.postMessage('RequestDataManager', '*');
                
                // 添加额外的兼容性检查，确保DataManager在parent中可用
                setTimeout(() => {
                    if (window.parent && window.parent.dataManager) {
                        clearTimeout(timeout);
                        window.removeEventListener('message', onMessage);
                        dataManager = window.parent.dataManager;
                        resolve();
                    }
                }, 1000);
            }
        });
    }
    
    // 初始化下拉框
    function initSelectBoxes() {
        // 初始化操作类型下拉框 - 已在HTML中定义
        
        // 初始化板材下拉框
        const bancais = dataManager.getBancais() || [];
        const bancaiSelect = $('#bancaiSelect');
        bancaiSelect.append('<option value="">全部</option>');
        
        bancais.forEach(bancai => {
            if (bancai && bancai.id) {
                const caizhiName = bancai.caizhi ? bancai.caizhi.name : '未知材质';
                const mupi1Name = bancai.mupi1 ? bancai.mupi1.name : '无';
                const mupi2Name = bancai.mupi2 ? bancai.mupi2.name : '无';
                const text = `${bancai.houdu}mm - ${caizhiName} - ${mupi1Name}/${mupi2Name}`;
                bancaiSelect.append(`<option value="${bancai.id}">${text}</option>`);
            }
        });
        
        // 初始化用户下拉框
        const users = dataManager.getUsers() || [];
        const userSelect = $('#userSelect');
        userSelect.append('<option value="">全部</option>');
        
        users.forEach(user => {
            if (user && user.id) {
                userSelect.append(`<option value="${user.id}">${user.name}</option>`);
            }
        });
        
        // 初始化Select2
        $('.select2').select2({
            theme: 'bootstrap',
            language: 'zh-CN',
            width: '100%'
        });
    }
    
    // 初始化事件监听器
    function initEventListeners() {
        // 查询按钮点击事件
        $('#searchBtn').on('click', function() {
            if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                return;
            }
            currentPage = 1;
            applyFilters();
        });
        
        // 重置按钮点击事件
        $('#resetBtn').on('click', function() {
            if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                return;
            }
            $('#startDate').val('');
            $('#endDate').val('');
            $('#operationTypeSelect').val('').trigger('change');
            $('#bancaiSelect').val('').trigger('change');
            $('#userSelect').val('').trigger('change');
            
            currentPage = 1;
            filteredData = [...allJinhuoData];
            renderTable();
            updatePagination();
        });
        
        // 日期输入改变事件
        $('#startDate, #endDate').on('change', function() {
            // 可以在这里添加日期验证逻辑
        });
        
        // 监听数据更新
        window.addEventListener('message', function(event) {
            if (event.data === 'DataUpdated') {
                loadAndDisplayData();
            }
        });
    }
    
    // 加载并显示数据
    async function loadAndDisplayData() {
        try {
            // 显示加载状态
            $('#jinhuoTableBody').html('<tr><td colspan="8" class="text-center"><i class="fa fa-spinner fa-spin"></i> 加载中...</td></tr>');
            
            // 尝试获取DataManager数据
            allJinhuoData = [];
            
            if (dataManager && typeof dataManager.getJinhuos === 'function') {
                allJinhuoData = dataManager.getJinhuos() || [];
                
                // 确保数据已完全加载
                if (allJinhuoData.length === 0 && typeof dataManager.syncData === 'function') {
                    // 尝试触发数据刷新
                    await new Promise(resolve => {
                        // 注册一次性回调监听数据更新
                        const tempCallback = () => {
                            if (dataManager) {
                                dataManager.unregisterCallback('DataUpdated', tempCallback);
                            }
                            resolve();
                        };
                        
                        if (dataManager) {
                            dataManager.registerCallback('DataUpdated', tempCallback);
                            dataManager.syncData();
                        }
                        
                        // 设置超时
                        setTimeout(() => {
                            if (dataManager) {
                                dataManager.unregisterCallback('DataUpdated', tempCallback);
                            }
                            resolve();
                        }, 3000);
                    });
                    
                    // 再次获取数据
                    if (dataManager) {
                        allJinhuoData = dataManager.getJinhuos() || [];
                    }
                }
            }
            
            // 如果仍然没有数据，使用模拟数据（仅用于测试）
            if (allJinhuoData.length === 0) {
                allJinhuoData = generateMockData();
                console.warn('使用模拟数据进行测试，实际部署时请确保DataManager正常工作');
            }
            
            // 预处理数据 - 确保关联数据已解析
            preprocessData();
            
            // 按照日期降序排序（最新的在前）
            allJinhuoData.sort((a, b) => {
                const dateA = new Date(a.date || 0);
                const dateB = new Date(b.date || 0);
                return dateB - dateA;
            });
            
            // 初始时没有过滤条件
            filteredData = [...allJinhuoData];
            
            // 渲染表格和分页
            renderTable();
            updatePagination();
            updateSummaryStatistics();
            
        } catch (error) {
            console.error('加载数据失败:', error);
            $('#jinhuoTableBody').html('<tr><td colspan="8" class="text-center text-danger">数据加载失败，请检查网络连接或刷新页面重试</td></tr>');
        }
    }
    
    // 预处理数据，确保关联数据已解析
    function preprocessData() {
        allJinhuoData.forEach(jinhuo => {
            // 确保dingdan_bancai关联已解析
            if (jinhuo.dingdan_bancai && typeof jinhuo.dingdan_bancai === 'object') {
                // 确保dingdan关联已解析
                if (jinhuo.dingdan_bancai.dingdanId && !jinhuo.dingdan_bancai.dingdan && dataManager && dataManager.getDingdanById) {
                    jinhuo.dingdan_bancai.dingdan = dataManager.getDingdanById(jinhuo.dingdan_bancai.dingdanId);
                }
                
                // 确保bancai关联已解析
                if (jinhuo.dingdan_bancai.bancaiId && !jinhuo.dingdan_bancai.bancai && dataManager && dataManager.getBancaiById) {
                    jinhuo.dingdan_bancai.bancai = dataManager.getBancaiById(jinhuo.dingdan_bancai.bancaiId);
                }
            }
            
            // 确保user关联已解析
            if (jinhuo.userId && !jinhuo.user && dataManager && dataManager.getUserById) {
                jinhuo.user = dataManager.getUserById(jinhuo.userId);
            }
        });
    }
    
   
    
    // 应用过滤条件
    function applyFilters() {
        const startDate = $('#startDate').val();
        const endDate = $('#endDate').val();
        const operationType = $('#operationTypeSelect').val();
        const bancaiId = $('#bancaiSelect').val();
        const userId = $('#userSelect').val();
        
        filteredData = allJinhuoData.filter(jinhuo => {
            // 日期过滤
            if (startDate && jinhuo.date) {
                const jinhuoDate = new Date(jinhuo.date).toISOString().split('T')[0];
                if (jinhuoDate < startDate) return false;
            }
            
            if (endDate && jinhuo.date) {
                const jinhuoDate = new Date(jinhuo.date).toISOString().split('T')[0];
                if (jinhuoDate > endDate) return false;
            }
            
            // 操作类型过滤
            if (operationType && jinhuo.theTypeOfOperation) {
                if (jinhuo.theTypeOfOperation.toString() !== operationType) return false;
            }
            
            // 板材过滤
            if (bancaiId && jinhuo.dingdan_bancai && jinhuo.dingdan_bancai.bancai) {
                if (jinhuo.dingdan_bancai.bancai.id.toString() !== bancaiId) return false;
            }
            
            // 用户过滤
            if (userId && jinhuo.user) {
                if (jinhuo.user.id.toString() !== userId) return false;
            }
            
            return true;
        });
        
        // 渲染表格和分页
        renderTable();
        updatePagination();
        updateSummaryStatistics();
    }
    
    // 渲染表格
    function renderTable() {
        const tbody = $('#jinhuoTableBody');
        tbody.empty();
        
        if (filteredData.length === 0) {
            tbody.append('<tr><td colspan="8" class="text-center">暂无数据</td></tr>');
            $('#startRecord').text('0');
            $('#endRecord').text('0');
            return;
        }
        
        // 计算分页数据
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, filteredData.length);
        const pageData = filteredData.slice(startIndex, endIndex);
        
        // 更新分页信息
        $('#startRecord').text(startIndex + 1);
        $('#endRecord').text(endIndex);
        
        // 渲染每行数据
        pageData.forEach(jinhuo => {
            const row = createTableRow(jinhuo);
            tbody.append(row);
        });
    }
    
    // 创建表格行
    function createTableRow(jinhuo) {
        // 格式化日期
        const dateStr = jinhuo.date ? new Date(jinhuo.date).toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        }) : '-';
        
        // 获取操作类型
        let operationTypeText = '-';
        let operationTypeClass = '';
        
        if (jinhuo.theTypeOfOperation === 1) {
            operationTypeText = '采购入库';
            operationTypeClass = 'in-stock';
        } else if (jinhuo.theTypeOfOperation === 2) {
            operationTypeText = '生产消耗';
            operationTypeClass = 'out-stock';
        } else if (jinhuo.theTypeOfOperation === 3) {
            operationTypeText = '库存调整';
            operationTypeClass = 'adjust-stock';
        } else if (jinhuo.theTypeOfOperation === 4) {
            operationTypeText = '库存分配';
            operationTypeClass = 'sale-out-stock';
        }
        
        // 获取板材信息
        let bancaiInfo = '-';
        if (jinhuo.dingdan_bancai && jinhuo.dingdan_bancai.bancai) {
            const bancai = jinhuo.dingdan_bancai.bancai;
          
            bancaiInfo = getBancaiDetail(bancai);
        }
        
        // 获取订单信息 - 使用dingdan_bancai.dingdan.number属性
        let orderInfo = '-';
        if (jinhuo.dingdan_bancai && jinhuo.dingdan_bancai.dingdan && jinhuo.dingdan_bancai.dingdan.number) {
            orderInfo = jinhuo.dingdan_bancai.dingdan.number;
        }
        
        // 获取操作人
        const userName = jinhuo.user ? jinhuo.user.name : '-';
        
        // 获取数量和样式
        let quantity = jinhuo.shuliang || 0;
        let quantityClass = '';
        
        if (quantity > 0) {
            quantityClass = 'in-stock';
            quantity = '+' + quantity;
        } else if (quantity < 0) {
            quantityClass = 'out-stock';
        }
        
        // 备注
        const text = jinhuo.text || '-';
        
        // 创建行
        const tr = $('<tr></tr>');
        tr.append(`<td>${dateStr}</td>`);
        tr.append(`<td class="${operationTypeClass}">${operationTypeText}</td>`);
        tr.append(`<td>${bancaiInfo}</td>`);
        tr.append(`<td>${orderInfo}</td>`);
        tr.append(`<td class="${quantityClass}">${quantity}</td>`);
        tr.append(`<td>${userName}</td>`);
        tr.append(`<td>${text}</td>`);
        tr.append(`<td><button class="btn btn-xs btn-info view-detail" data-id="${jinhuo.id}">详情</button></td>`);
        
        // 添加详情按钮事件
        tr.find('.view-detail').on('click', function() {
            if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                return;
            }
            viewJinhuoDetail(jinhuo);
        });
        
        return tr;
    }
    
    // 更新分页控件
    function updatePagination() {
        const pagination = $('#pagination');
        pagination.empty();
        
        const totalPages = Math.ceil(filteredData.length / pageSize);
        $('#totalPages').text(totalPages);
        
        if (totalPages <= 1) {
            return; // 无需分页
        }
        
        // 上一页
        const prevLi = $('<li></li>');
        const prevLink = $('<a href="#">&laquo;</a>');
        prevLi.append(prevLink);
        
        if (currentPage === 1) {
            prevLi.addClass('disabled');
        } else {
            prevLink.on('click', function(e) {
                if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                    e.preventDefault();
                    return;
                }
                e.preventDefault();
                currentPage--;
                renderTable();
                updatePagination();
            });
        }
        
        pagination.append(prevLi);
        
        // 页码按钮
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const li = $('<li></li>');
            const link = $(`<a href="#">${i}</a>`);
            li.append(link);
            
            if (i === currentPage) {
                li.addClass('active');
            } else {
                link.on('click', function(e) {
                    if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                        e.preventDefault();
                        return;
                    }
                    e.preventDefault();
                    currentPage = i;
                    renderTable();
                    updatePagination();
                });
            }
            
            pagination.append(li);
        }
        
        // 下一页
        const nextLi = $('<li></li>');
        const nextLink = $('<a href="#">&raquo;</a>');
        nextLi.append(nextLink);
        
        if (currentPage === totalPages) {
            nextLi.addClass('disabled');
        } else {
            nextLink.on('click', function(e) {
                if (!PermissionUtil.hasPermission(PermissionUtil.PERMISSIONS.VIEW)) {
                    e.preventDefault();
                    return;
                }
                e.preventDefault();
                currentPage++;
                renderTable();
                updatePagination();
            });
        }
        
        pagination.append(nextLi);
    }
    
    // 更新统计信息
    function updateSummaryStatistics() {
        // 更新统计时间范围显示
        const startDate = $('#startDate').val();
        const endDate = $('#endDate').val();
        let timeRangeText = '全部时间';
        
        if (startDate && endDate) {
            timeRangeText = `${startDate} 至 ${endDate}`;
        } else if (startDate) {
            timeRangeText = `${startDate} 至今`;
        } else if (endDate) {
            timeRangeText = `至 ${endDate}`;
        }
        
        $('#statisticsTimeRange').text(timeRangeText);
        
        // 总记录数
        $('#totalRecords').text(filteredData.length);
        
        // 计算入库总量和出库总量
        let totalInStock = 0;
        let totalOutStock = 0;
        
        // 按操作类型统计数量
        let purchaseCount = 0;
        let consumeCount = 0;
        let adjustCount = 0;
        let allocateCount = 0;
        
        filteredData.forEach(jinhuo => {
            const quantity = jinhuo.shuliang || 0;
            const operationType = jinhuo.theTypeOfOperation || 0;
            
            // 计算总量统计
            if (quantity > 0) {
                totalInStock += quantity;
            } else if (quantity < 0) {
                totalOutStock += Math.abs(quantity);
            }
            
            // 按操作类型统计
            switch(operationType) {
                case 1: // 采购入库
                    purchaseCount += Math.abs(quantity);
                    break;
                case 2: // 生产消耗
                    consumeCount += Math.abs(quantity);
                    break;
                case 3: // 库存调整
                    adjustCount += Math.abs(quantity);
                    break;
                case 4: // 库存分配
                    allocateCount += Math.abs(quantity);
                    break;
            }
        });
        
        // 净变动量
        const netChange = totalInStock - totalOutStock;
        
        // 更新统计信息
        $('#totalInStock').text(totalInStock);
        $('#totalOutStock').text(totalOutStock);
        
        const netChangeElem = $('#netChange');
        netChangeElem.text(netChange);
        
        // 设置净变动量的样式
        netChangeElem.removeClass('in-stock out-stock');
        if (netChange > 0) {
            netChangeElem.addClass('in-stock');
        } else if (netChange < 0) {
            netChangeElem.addClass('out-stock');
        }
        
        // 更新按操作类型的统计
        $('#purchaseCount').text(purchaseCount);
        $('#consumeCount').text(consumeCount);
        $('#adjustCount').text(adjustCount);
        $('#allocateCount').text(allocateCount);
    }
    
    // 查看库存变动详情
    function viewJinhuoDetail(jinhuo) {
        // 使用全局modalElement
        const modal = window.parent?.modalElement;
        if (modal) {
            // 打开弹窗查看进货详情
            modal.setModalName('jinhuo-detail-modal', { jinhuoId: jinhuo.id })
                .catch((err) => {
                    if (err && err.action === 'close') return;
                    console.error('查看进货详情失败:', err);
                });
        } else {
            // 如果没有全局弹窗组件，使用浏览器默认的alert
            const alertContent = buildAlertContent(jinhuo);
            alert(alertContent);
        }
    }
    
   
   
    
    // 获取操作类型文本
    function getOperationTypeText(type) {
        switch(type) {
            case 1: return '采购入库';
            case 2: return '生产消耗';
            case 3: return '库存调整';
            case 4: return '库存分配';
            default: return '未知类型';
        }
    }
    
    // 获取板材详细信息
    function getBancaiDetail(bancai) {
      
   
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
    
    // 获取订单详细信息
    function getOrderDetail(jinhuo) {
        if (!jinhuo.dingdan_bancai || !jinhuo.dingdan_bancai.dingdan) {
            return '-';
        }
        
        const dingdan = jinhuo.dingdan_bancai.dingdan;
        return dingdan.number || '-';
    }
    
    // 初始化页面
    initPage();
});