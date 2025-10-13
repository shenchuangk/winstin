// @ts-nocheck
// test.js
//全局变量
let currentSort = { column: null, direction: 'asc' };
let currentPage = 1;
const pageSize = 10;
let filteredResults = [];

//监听来自父窗口的消息
window.addEventListener('message', function(event) {
 if (event.source === window.parent && event.data === 'DataManagerReady') {
     initializeDataManager();
 }
});

// 页面加载完成后也尝试初始化
$(document).ready(function() {
    // 如果父窗口已经有DataManager，直接初始化
    if (window.parent && window.parent.dataManager) {
        initializeDataManager();
    } else {
        // 否则请求父窗口准备DataManager
        window.parent.postMessage('RequestDataManager', '*');
    }
});

// 初始化数据管理器
function initializeDataManager() {
    const dataManager = window.parent.dataManager;

    if (dataManager) {
        console.log('DataManager found, initializing...');
        
        // 注册数据刷新回调
        dataManager.registerCallback('all', function(operation, entity, data) {
            updatePageData(dataManager);
        });
        
        // 初始页面数据更新
        updatePageData(dataManager);
        
        // 设置搜索功能
        setupSearch(dataManager);
        
        // 设置排序功能
        setupSorting();
        
        // 设置分页事件
        setupPagination();
        
        // 隐藏加载行
        $('#loadingRow').hide();
    } else {
        console.error('DataManager not available');
        // 显示错误信息
        $('#resultBody').html(`
            <tr>
                <td colspan="9" class="text-center py-5">
                    <div class="text-danger">
                        <i class="bi bi-exclamation-triangle" style="font-size: 3rem;"></i>
                        <h4 class="mt-3">数据加载失败</h4>
                        <p>无法连接到数据管理器，请刷新页面重试</p>
                        <button class="btn btn-primary" onclick="location.reload()">刷新页面</button>
                    </div>
                </td>
            </tr>
        `);
    }
}

// 更新页面数据
function updatePageData(dataManager) {
    console.log('Updating page data...');
    updateStats(dataManager);
    updateTable(dataManager);
    $('#lastUpdate').text(new Date().toLocaleTimeString());
}

// 更新统计卡片数据
function updateStats(dataManager) {
    const data = dataManager.data;
    
    // 先渲染统计卡片HTML结构
    const statsHtml = `
        <div class="col-md-3">
            <div class="card text-white bg-primary mb-3">
                <div class="card-header">
                    <i class="bi bi-clipboard-data me-2"></i>订单总数
                </div>
                <div class="card-body">
                    <h4 class="card-title" id="orderCount">0</h4>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-white bg-success mb-3">
                <div class="card-header">
                    <i class="bi bi-grid me-2"></i>产品总数
                </div>
                <div class="card-body">
                    <h4 class="card-title" id="productCount">0</h4>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-white bg-warning mb-3">
                <div class="card-header">
                    <i class="bi bi-box me-2"></i>板材种类
                </div>
                <div class="card-body">
                    <h4 class="card-title" id="materialCount">0</h4>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card text-white bg-info mb-3">
                <div class="card-header">
                    <i class="bi bi-boxes me-2"></i>库存总量
                </div>
                <div class="card-body">
                    <h4 class="card-title" id="totalStock">0</h4>
                </div>
            </div>
        </div>
    `;
    
    $('#statsCards').html(statsHtml);
    
    // 更新统计数据
    const orderCount = data.dingdans?.length || 0;
    const productCount = data.chanpins?.length || 0;
    const materialCount = data.bancais?.length || 0;
    const totalStock = data.kucuns?.reduce((sum, kucun) => sum + (kucun.shuliang || 0), 0) || 0;
    
    $('#orderCount').text(orderCount);
    $('#productCount').text(productCount);
    $('#materialCount').text(materialCount);
    $('#totalStock').text(totalStock);
    
    console.log('Stats updated:', { orderCount, productCount, materialCount, totalStock });
}

// 更新结果表格
function updateTable(dataManager) {
    const data = dataManager.data;
    filteredResults = [];
    
    console.log('Updating table with data:', data);
    
    // 处理订单产品数据
    if (data.dingdan_chanpins && data.dingdan_chanpins.length > 0) {
        data.dingdan_chanpins.forEach(dc => {
            if (!dc.dingdan || !dc.chanpin) return;
            
            if (dc.chanpin.chanpin_zujians && dc.chanpin.chanpin_zujians.length > 0) {
                dc.chanpin.chanpin_zujians.forEach(cz => {
                    if (!cz.zujian || !cz.bancai) return;
                    
                    const bancai = cz.bancai;
                    const materialInfo = getMaterialInfo(bancai);
                    
                    // 查找该板材的库存
                    const kucun = data.kucuns?.find(k => k.bancai?.id === bancai.id);
                    const stockQuantity = kucun ? kucun.shuliang : 0;

                    filteredResults.push({
                        orderNumber: dc.dingdan.number,
                        productInfo: dc.chanpin.bianhao,
                        productQuantity: dc.shuliang,
                        component: cz.zujian.name,
                        material: materialInfo,
                        materialPerComponent: cz.one_howmany,
                        materialOrderQuantity: dc.shuliang * cz.one_howmany,
                        stockQuantity: stockQuantity,
                        raw: {
                            orderNumber: dc.dingdan.number,
                            productQuantity: dc.shuliang,
                            materialPerComponent: cz.one_howmany,
                            materialOrderQuantity: dc.shuliang * cz.one_howmany,
                            stockQuantity: stockQuantity,
                            thickness: bancai.houdu || 0
                        },
                        bancaiId: bancai.id
                    });
                });
            }
        });
    }

    // 处理订单板材数据 (Dingdan_bancai)
    if (data.dingdan_bancais && data.dingdan_bancais.length > 0) {
        data.dingdan_bancais.forEach(db => {
            if (!db.dingdan || !db.bancai) return;
            
            const bancai = db.bancai;
            const materialInfo = getMaterialInfo(bancai);
            
            // 查找该板材的库存
            const kucun = data.kucuns?.find(k => k.bancai?.id === bancai.id);
            const stockQuantity = kucun ? kucun.shuliang : 0;

            // 确定产品信息
            let productInfo = '独立订购';
            if (db.chanpin) {
                productInfo = db.chanpin.bianhao;
            }
            
            // 确定组件信息
            let component = '独立板材';
            if (db.zujian) {
                component = db.zujian.name;
            } else if (db.chanpin) {
                component = '产品板材';
            }

            filteredResults.push({
                orderNumber: db.dingdan.number,
                productInfo: productInfo,
                productQuantity: db.shuliang, // 直接订购的板材数量
                component: component,
                material: materialInfo,
                materialPerComponent: 1, // 直接订购时，每件用量为1
                materialOrderQuantity: db.shuliang,
                stockQuantity: stockQuantity,
                raw: {
                    orderNumber: db.dingdan.number,
                    productQuantity: db.shuliang,
                    materialPerComponent: 1,
                    materialOrderQuantity: db.shuliang,
                    stockQuantity: stockQuantity,
                    thickness: bancai.houdu || 0
                },
                bancaiId: bancai.id
            });
        });
    }

    console.log('Filtered results:', filteredResults.length);

    // 应用排序
    if (currentSort.column !== null) {
        filteredResults = sortResults(filteredResults, currentSort.column, currentSort.direction);
    }

    // 渲染表格和分页
    renderTable();
    renderPagination();
}

// 渲染表格数据
function renderTable() {
    const $tableBody = $('#resultBody');
    $tableBody.empty();
    
    const startIndex = (currentPage - 1) * pageSize;
    const pageData = filteredResults.slice(startIndex, startIndex + pageSize);
    
    if (pageData.length === 0) {
        $('#noResults').show();
        $('nav[aria-label="Results pagination"]').hide();
    } else {
        $('#noResults').hide();
        $('nav[aria-label="Results pagination"]').show();
        
        pageData.forEach(row => {
            const $tr = $('<tr>');
            $tr.append(`<td>${row.orderNumber}</td>`);
            $tr.append(`<td>${row.productInfo}</td>`);
            $tr.append(`<td>${row.productQuantity}</td>`);
            $tr.append(`<td>${row.component}</td>`);
            $tr.append(`<td>${row.material}</td>`);
            $tr.append(`<td>${row.materialPerComponent}</td>`);
            $tr.append(`<td>${row.materialOrderQuantity}</td>`);
            $tr.append(`<td>${row.stockQuantity}</td>`);
            $tr.append(`<td><button class="btn btn-sm btn-outline-primary" onclick="showMaterialDetail(${row.bancaiId})">详情</button></td>`);
            $tableBody.append($tr);
        });
    }
    
    $('#resultCount').text(filteredResults.length);
}

//设置排序功能
function setupSorting() {
 // 为每个可排序表头添加点击事件
 $('#resultsTable th[data-sortable]').each((index, header) => {
     $(header).on('click', () => {
         // 更新排序状态
         if (currentSort.column === index) {
             currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
         } else {
             currentSort.column = index;
             currentSort.direction = 'asc';
         }
         
         // 更新UI指示器
         updateSortIndicators();
         
         // 重新排序和渲染表格
         filteredResults = sortResults(filteredResults, currentSort.column, currentSort.direction);
         renderTable();
         renderPagination();
     });
 });
}

//排序函数
function sortResults(results, columnIndex, direction) {
 return results.sort((a, b) => {
     // 根据列索引确定排序字段
     let field;
     switch(columnIndex) {
         case 0: field = 'orderNumber'; break;
         case 1: field = 'productInfo'; break;
         case 2: field = 'productQuantity'; break;
         case 3: field = 'component'; break;
         case 4: return sortByThickness(a, b, direction); // 特殊处理：按厚度排序
         case 5: field = 'materialPerComponent'; break;
         case 6: field = 'materialOrderQuantity'; break;
         case 7: field = 'stockQuantity'; break;
         default: return 0;
     }

     // 数值排序
     if (['productQuantity', 'materialPerComponent', 'materialOrderQuantity', 'stockQuantity'].includes(field)) {
         return sortNumeric(a.raw[field], b.raw[field], direction);
     }
     
     // 字符串排序
     return sortString(a[field], b[field], direction);
 });
}

//按厚度排序（特殊处理）
function sortByThickness(a, b, direction) {
 return sortNumeric(a.raw.thickness, b.raw.thickness, direction);
}

//数值排序辅助函数
function sortNumeric(aVal, bVal, direction) {
 const aNum = parseFloat(aVal) || 0;
 const bNum = parseFloat(bVal) || 0;
 return direction === 'asc' ? aNum - bNum : bNum - aNum;
}

//字符串排序辅助函数
function sortString(aVal, bVal, direction) {
 const aStr = String(aVal).toLowerCase();
 const bStr = String(bVal).toLowerCase();
 
 if (aStr < bStr) return direction === 'asc' ? -1 : 1;
 if (aStr > bStr) return direction === 'asc' ? 1 : -1;
 return 0;
}

//更新排序指示器UI
function updateSortIndicators() {
 // 清除所有指示器
 $('#resultsTable th[data-sortable] .sort-indicator').text('');
 
 // 为当前排序列添加指示器
 if (currentSort.column !== null) {
     const $currentHeader = $(`#resultsTable th[data-sortable]:eq(${currentSort.column})`);
     $currentHeader.find('.sort-indicator').text(currentSort.direction === 'asc' ? '↑' : '↓');
 }
}

// 获取板材详细信息函数
function getMaterialInfo(bancai) {
    if (!bancai) return '未知板材';

    // 获取材质名称
    const caizhiName = bancai.caizhi?.name || '未知材质';
    
    // 获取木皮信息
    const formatMupi = (mupi) => {
        if (!mupi) return null;
        return `${mupi.name}${mupi.you ? '(油)' : ''}`;
    };
    
    const mupi1Str = formatMupi(bancai.mupi1) || '无';
    const mupi2Str = formatMupi(bancai.mupi2) || '无';
    const mupiInfo = mupi1Str + (mupi2Str !== '无' ? `/${mupi2Str}` : '');
    
    // 厚度转换为字符串
    const thickness = bancai.houdu ? `${bancai.houdu.toFixed(1)}mm` : '未知厚度';
    
    return `${caizhiName}-${mupiInfo} (${thickness})`;
}

// 设置搜索功能
function setupSearch(dataManager) {
    // 订单搜索
    $('#orderSearch').on('input', function() {
        filterTable($(this).val().toLowerCase(), 0);
    });
    
    // 产品搜索
    $('#productSearch').on('input', function() {
        filterTable($(this).val().toLowerCase(), 1);
    });
    
    // 板材材质搜索
    $('#materialSearch').on('input', function() {
        filterTable($(this).val().toLowerCase(), 4);
    });
    
    // 木皮搜索
    $('#woodSearch').on('input', function() {
        const searchTerm = $(this).val().toLowerCase();
        // 支持中文和数字搜索
        const searchKeywords = {
            '有油': '有油', '无油': '无油', 
            'you': '有油', 'wu': '无油',
            '1': '有油', '0': '无油',
            '(油)': '(油)'
        };
        const actualTerm = searchKeywords[searchTerm] || searchTerm;
        filterTable(actualTerm, 4);
    });
    
    // 厚度搜索
    $('#thicknessSearch').on('input', function() {
        filterTable($(this).val().toLowerCase(), 4);
    });
    
    // 库存状态搜索
    $('#stockStatusBtn').on('click', function() {
        const minStock = parseInt($('#minStock').val()) || 0;
        const maxStock = parseInt($('#maxStock').val()) || Number.MAX_SAFE_INTEGER;
        filterByStock(minStock, maxStock);
    });
    
    // 重置搜索
    $('#resetFilters').on('click', function() {
        $('.form-control').val('');
        currentPage = 1;
        updateTable(window.parent.dataManager);
    });
}

// 设置分页功能
function setupPagination() {
    // 分页按钮事件委托
    $(document).on('click', '.page-link', function(e) {
        e.preventDefault();
        const action = $(this).data('action');
        
        if (action === 'prev' && currentPage > 1) {
            currentPage--;
        } else if (action === 'next' && currentPage < Math.ceil(filteredResults.length / pageSize)) {
            currentPage++;
        } else if (action === 'page') {
            currentPage = parseInt($(this).data('page'));
        }
        
        renderTable();
        renderPagination();
    });
}

// 渲染分页控件
function renderPagination() {
    const $pagination = $('#pagination');
    $pagination.empty();
    
    const totalPages = Math.ceil(filteredResults.length / pageSize);
    if (totalPages <= 1) return;
    
    // 添加上一页按钮
    $pagination.append(`
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" data-action="prev">上一页</a>
        </li>
    `);
    
    // 添加页码按钮
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    
    for (let i = startPage; i <= endPage; i++) {
        $pagination.append(`
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" data-action="page" data-page="${i}">${i}</a>
            </li>
        `);
    }
    
    // 添加下一页按钮
    $pagination.append(`
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" data-action="next">下一页</a>
        </li>
    `);
}

// 表格过滤函数
function filterTable(searchTerm, columnIndex) {
    currentPage = 1; // 重置到第一页
    
    if (!searchTerm) {
        updateTable(window.parent.dataManager);
        return;
    }
    
    const $rows = $('#resultBody tr');
    let visibleCount = 0;
    
    $rows.each(function() {
        const $cell = $(this).find(`td:eq(${columnIndex})`);
        const cellText = $cell.text().toLowerCase();
        let isMatch = false;
        
        // 特殊处理油状态搜索
        if (searchTerm === '有油' || searchTerm === '无油' || searchTerm === '(油)') {
            isMatch = cellText.includes(searchTerm);
        } 
        // 处理厚度字符串匹配
        else if (columnIndex === 4 && !isNaN(parseFloat(searchTerm))) {
            // 提取厚度数字部分进行匹配
            const thicknessMatch = cellText.match(/(\d+\.?\d*)/);
            if (thicknessMatch) {
                const thicknessValue = parseFloat(thicknessMatch[1]);
                const searchValue = parseFloat(searchTerm);
                // 允许小数点误差
                isMatch = Math.abs(thicknessValue - searchValue) < 0.5;
            }
        }
        // 常规文本匹配
        else {
            isMatch = cellText.includes(searchTerm);
        }
        
        if (isMatch) {
            $(this).show();
            visibleCount++;
        } else {
            $(this).hide();
        }
    });
    
    $('#resultCount').text(visibleCount);
    $('#noResults').toggle(visibleCount === 0);
    $('nav[aria-label="Results pagination"]').toggle(visibleCount > 0);
}

// 按库存量过滤
function filterByStock(minStock, maxStock) {
    currentPage = 1; // 重置到第一页
    
    const $rows = $('#resultBody tr');
    let visibleCount = 0;
    
    $rows.each(function() {
        const $stockCell = $(this).find('td:eq(7)');
        const stockText = $stockCell.text();
        const stockValue = parseInt(stockText) || 0;
        
        const isMatch = stockValue >= minStock && stockValue <= maxStock;
        
        if (isMatch) {
            $(this).show();
            visibleCount++;
        } else {
            $(this).hide();
        }
    });
    
    $('#resultCount').text(visibleCount);
    $('#noResults').toggle(visibleCount === 0);
    $('nav[aria-label="Results pagination"]').toggle(visibleCount > 0);
}

// 显示板材详情模态框
function showMaterialDetail(bancaiId) {
    const dataManager = window.parent.dataManager;
    if (!dataManager) return;

    const bancais = dataManager.data.bancais || [];
    const bancai = bancais.find(b => b.id === bancaiId);
    const kucun = dataManager.data.kucuns?.find(k => k.bancai?.id === bancaiId);
    
    if (!bancai) {
        alert('未找到板材信息');
        return;
    }
    
    // 格式化木皮信息
    const formatMupiDetail = (mupi) => {
        if (!mupi) return '无';
        return `${mupi.name}${mupi.you ? '(油)' : ''}`;
    };
    
    // 获取相关订单
    const relatedOrders = getRelatedOrders(bancai);
    
    // 构建详情HTML
    const detailHtml = `
        <div class="row mb-3">
            <div class="col-md-6">
                <h5>基本信息</h5>
                <ul class="list-group">
                    <li class="list-group-item"><strong>ID:</strong> ${bancai.id}</li>
                    <li class="list-group-item"><strong>材质:</strong> ${bancai.caizhi?.name || '未知'}</li>
                    <li class="list-group-item"><strong>厚度:</strong> ${bancai.houdu ? bancai.houdu.toFixed(1) + 'mm' : '未知'}</li>
                    <li class="list-group-item"><strong>库存数量:</strong> ${kucun ? kucun.shuliang : 0}</li>
                </ul>
            </div>
            <div class="col-md-6">
                <h5>表面处理</h5>
                <ul class="list-group">
                    <li class="list-group-item"><strong>木皮1:</strong> ${formatMupiDetail(bancai.mupi1)}</li>
                    <li class="list-group-item"><strong>木皮2:</strong> ${formatMupiDetail(bancai.mupi2)}</li>
                </ul>
            </div>
        </div>
        
        <div class="mt-3">
            <h5>相关订单 (${relatedOrders.length})</h5>
            <div class="table-responsive">
                <table class="table table-sm table-hover">
                    <thead>
                        <tr>
                            <th>订单号</th>
                            <th>下单日期</th>
                            <th>交货日期</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${relatedOrders.map(order => `
                            <tr>
                                <td>${order.number}</td>
                                <td>${order.xiadan ? new Date(order.xiadan).toLocaleDateString() : '-'}</td>
                                <td>${order.jiaohuo ? new Date(order.jiaohuo).toLocaleDateString() : '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    // 设置模态框内容
    $('#materialDetailContent').html(detailHtml);
    
    // 显示模态框
    const materialModal = new bootstrap.Modal('#materialDetailModal');
    materialModal.show();
}

// 获取板材相关订单
function getRelatedOrders(bancai) {
    const dataManager = window.parent.dataManager;
    if (!dataManager) return [];
    
    const orderMap = new Map(); // 使用Map进行订单去重
    
    // 查找直接订单组件关联
    const dingdan_bancais = dataManager.data.dingdan_bancais || [];
    dingdan_bancais.forEach(db => {
        if (db.bancai?.id === bancai.id && db.dingdan) {
            orderMap.set(db.dingdan.id, db.dingdan);
        }
    });
    
    // 查找产品组件关联
    const chanpin_zujians = dataManager.data.chanpin_zujians || [];
    chanpin_zujians.forEach(cz => {
        if (cz.bancai?.id === bancai.id) {
            const dingdan_chanpins = dataManager.data.dingdan_chanpins || [];
            dingdan_chanpins.forEach(dc => {
                if (dc.chanpin?.id === cz.chanpin?.id && dc.dingdan) {
                    orderMap.set(dc.dingdan.id, dc.dingdan);
                }
            });
        }
    });
    
    // 转换为数组并排序（按下单日期降序）
    return Array.from(orderMap.values()).sort((a, b) => {
        const dateA = a.xiadan ? new Date(a.xiadan) : new Date(0);
        const dateB = b.xiadan ? new Date(b.xiadan) : new Date(0);
        return dateB - dateA; // 最近的订单在前
    });
}

// 添加全局函数供按钮调用
window.showMaterialDetail = showMaterialDetail;