// @ts-nocheck
// 全局变量存储当前排序状态
let currentSort = {
    column: null,
    direction: 'asc' // 'asc' 或 'desc'
};

// 分页相关全局变量
let currentPage = 1;
const pageSize = 10;
let totalResults = 0;
let filteredResults = [];

// 监听来自父窗口的消息
window.addEventListener('message', function(event) {
    if (event.source === window.parent && event.data === 'DataManagerReady') {
        initializeDataManager();
    }
});

// 初始化数据管理器
function initializeDataManager() {
    const dataManager = window.parent.dataManager;

    if (dataManager) {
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
        
        // 设置重置按钮
        setupResetButton(dataManager);
    } else {
        console.error('DataManager not available');
    }
}

// 更新页面数据
function updatePageData(dataManager) {
    updateStats(dataManager);
    updateTable(dataManager);
    document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString();
}

// 更新统计卡片数据
function updateStats(dataManager) {
    const data = dataManager.data;
    
    document.getElementById('orderCount').textContent = data.dingdans?.length || 0;
    document.getElementById('productCount').textContent = data.chanpins?.length || 0;
    document.getElementById('materialCount').textContent = data.bancais?.length || 0;
    
    const totalStock = data.kucuns?.reduce((sum, kucun) => sum + kucun.shuliang, 0) || 0;
    document.getElementById('totalStock').textContent = totalStock;
}

// 更新结果表格（添加分页功能）
function updateTable(dataManager) {
    const tableBody = document.getElementById('resultBody');
    tableBody.innerHTML = '';

    const data = dataManager.data;
    let results = []; // 改为let以便排序
    totalResults = 0;

    // 处理订单产品数据
    if (data.dingdan_chanpins) {
        data.dingdan_chanpins.forEach(dc => {
            if (!dc.dingdan || !dc.chanpin) return;
            
            if (dc.chanpin.chanpin_zujians) {
                dc.chanpin.chanpin_zujians.forEach(cz => {
                    if (!cz.zujian || !cz.bancai) return;
                    
                    const bancai = cz.bancai;
                    const materialInfo = getMaterialInfo(bancai);
                    
                    const stockQuantity = dataManager.data.kucuns?.find(ku => ku.bancai?.id==bancai.id)?.shuliang || 0;
                    
                    results.push({
                        orderNumber: dc.dingdan.number,
                        productInfo: dc.chanpin.bianhao,
                        productQuantity: dc.shuliang,
                        component: cz.zujian.name,
                        material: materialInfo,
                        materialPerComponent: cz.one_howmany,
                        materialOrderQuantity: dc.shuliang * cz.one_howmany,
                        stockQuantity: stockQuantity,
                        // 添加原始数据用于排序
                        raw: {
                            orderNumber: dc.dingdan.number,
                            productQuantity: dc.shuliang,
                            materialPerComponent: cz.one_howmany,
                            materialOrderQuantity: dc.shuliang * cz.one_howmany,
                            stockQuantity: stockQuantity,
                            thickness: bancai.houdu || 0
                        },
                        operation: `<button class="btn btn-sm btn-outline-primary" onclick="showMaterialDetail(${bancai.id})">详情</button>`
                    });
                    totalResults++;
                });
            }
        });
    }

    // 处理直接订单组件数据
    if (data.dingdan_chanpin_zujians) {
        data.dingdan_chanpin_zujians.forEach(dcz => {
            if (!dcz.dingdan || !dcz.chanpin_zujian || !dcz.chanpin_zujian.zujian || !dcz.bancai) return;
            
            const bancai = dcz.bancai;
            const materialInfo = getMaterialInfo(bancai);
            
            const stockQuantity = dataManager.data.kucuns?.find(ku => ku.bancai?.id==bancai.id)?.shuliang || 0;
            
            results.push({
                orderNumber: dcz.dingdan.number,
                productInfo: dcz.chanpin_zujian.chanpin?.bianhao || '独立组件',
                productQuantity: dcz.shuliang,
                component: dcz.chanpin_zujian.zujian.name,
                material: materialInfo,
                materialPerComponent: dcz.chanpin_zujian.one_howmany,
                materialOrderQuantity: dcz.shuliang * dcz.chanpin_zujian.one_howmany,
                stockQuantity: stockQuantity,
                // 添加原始数据用于排序
                raw: {
                    orderNumber: dcz.dingdan.number,
                    productQuantity: dcz.shuliang,
                    materialPerComponent: dcz.chanpin_zujian.one_howmany,
                    materialOrderQuantity: dcz.shuliang * dcz.chanpin_zujian.one_howmany,
                    stockQuantity: stockQuantity,
                    thickness: bancai.houdu || 0
                },
                operation: `<button class="btn btn-sm btn-outline-primary" onclick="showMaterialDetail(${bancai.id})">详情</button>`
            });
            totalResults++;
        });
    }

    // 应用排序
    if (currentSort.column !== null) {
        results = sortResults(results, currentSort.column, currentSort.direction);
    }

    // 存储完整结果用于分页和搜索
    filteredResults = [...results];
    
    // 应用分页
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalResults);
    const pagedResults = filteredResults.slice(startIndex, endIndex);
    
    // 更新分页控件
    renderPagination();

    // 填充表格
    if (pagedResults.length > 0) {
        document.getElementById('noResults').style.display = 'none';
        pagedResults.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.orderNumber}</td>
                <td>${row.productInfo}</td>
                <td>${row.productQuantity}</td>
                <td>${row.component}</td>
                <td>${row.material}</td>
                <td>${row.materialPerComponent}</td>
                <td>${row.materialOrderQuantity}</td>
                <td>${row.stockQuantity}</td>
                <td>${row.operation}</td>
            `;
            tableBody.appendChild(tr);
        });
    } else {
        document.getElementById('noResults').style.display = 'flex';
    }

    document.getElementById('resultCount').textContent = totalResults;
}

// 渲染分页控件
function renderPagination() {
    const paginationContainer = document.getElementById('paginationContainer');
    paginationContainer.innerHTML = '';
    
    const totalPages = Math.ceil(totalResults / pageSize);
    
    if (totalPages <= 1) return;
    
    const ul = document.createElement('ul');
    ul.className = 'pagination';
    
    // 上一页按钮
    const prevLi = document.createElement('li');
    prevLi.className = `page-item ${currentPage === 1 ? 'disabled' : ''}`;
    prevLi.innerHTML = `
        <a class="page-link" href="#" onclick="changePage(${currentPage - 1})">
            <span>&laquo;</span>
        </a>
    `;
    ul.appendChild(prevLi);
    
    // 页码按钮
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        const pageLi = document.createElement('li');
        pageLi.className = `page-item ${i === currentPage ? 'active' : ''}`;
        pageLi.innerHTML = `
            <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
        `;
        ul.appendChild(pageLi);
    }
    
    // 下一页按钮
    const nextLi = document.createElement('li');
    nextLi.className = `page-item ${currentPage === totalPages ? 'disabled' : ''}`;
    nextLi.innerHTML = `
        <a class="page-link" href="#" onclick="changePage(${currentPage + 1})">
            <span>&raquo;</span>
        </a>
    `;
    ul.appendChild(nextLi);
    
    paginationContainer.appendChild(ul);
    
    // 添加分页信息
    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `显示 ${Math.min((currentPage - 1) * pageSize + 1, totalResults)} - ${Math.min(currentPage * pageSize, totalResults)} 条，共 ${totalResults} 条`;
    paginationContainer.appendChild(pageInfo);
}

// 分页切换函数
function changePage(page) {
    if (page < 1 || page > Math.ceil(totalResults / pageSize)) return;
    currentPage = page;
    const dataManager = window.parent.dataManager;
    if (dataManager) {
        updateTable(dataManager);
    }
}

// 排序函数
function sortResults(results, columnIndex, direction) {
    return results.sort((a, b) => {
        // 根据列索引确定排序字段
        let field;
        switch(columnIndex) {
            case 0: // 订单号
                field = 'orderNumber';
                break;
            case 1: // 产品信息
                field = 'productInfo';
                break;
            case 2: // 产品数量
                field = 'productQuantity';
                break;
            case 3: // 组件
                field = 'component';
                break;
            case 4: // 板材
                // 特殊处理：按厚度排序
                return sortByThickness(a, b, direction);
            case 5: // 单件用量
                field = 'materialPerComponent';
                break;
            case 6: // 订单用量
                field = 'materialOrderQuantity';
                break;
            case 7: // 库存数量
                field = 'stockQuantity';
                break;
            default:
                return 0;
        }
        
        // 数值排序
        if (['productQuantity', 'materialPerComponent', 'materialOrderQuantity', 'stockQuantity'].includes(field)) {
            return sortNumeric(a.raw[field], b.raw[field], direction);
        }
        
        // 字符串排序
        return sortString(a[field], b[field], direction);
    });
}

// 按厚度排序
function sortByThickness(a, b, direction) {
    return sortNumeric(a.raw.thickness, b.raw.thickness, direction);
}

// 数值排序
function sortNumeric(aVal, bVal, direction) {
    const aNum = parseFloat(aVal) || 0;
    const bNum = parseFloat(bVal) || 0;
    
    if (direction === 'asc') {
        return aNum - bNum;
    } else {
        return bNum - aNum;
    }
}

// 字符串排序
function sortString(aVal, bVal, direction) {
    const aStr = String(aVal).toLowerCase();
    const bStr = String(bVal).toLowerCase();
    
    if (aStr < bStr) {
        return direction === 'asc' ? -1 : 1;
    } else if (aStr > bStr) {
        return direction === 'asc' ? 1 : -1;
    }
    return 0;
}

// 获取板材详细信息函数（添加油状态）
function getMaterialInfo(bancai) {
    if (!bancai) return '未知板材';
    
    // 获取材质名称
    const caizhiName = bancai.caizhi?.name || '未知材质';
    
    // 获取木皮信息（添加油状态）
    const formatMupi = (mupi) => {
        if (!mupi) return null;
        return `${mupi.name}${mupi.you ? '(油)' : ''}`;
    };

    const mupi1Str = formatMupi(bancai.mupi1) || '无';
    const mupi2Str = formatMupi(bancai.mupi2) || '无';
    const mupiInfo = mupi1Str + (mupi2Str !== '无' ? `/${mupi2Str}` : '');
    
    // 厚度转换为字符串
    const thickness = bancai.houdu ? `${bancai.houdu.toFixed(1)}mm` : '未知厚度';
    
    return `${caizhiName} - ${mupiInfo} (${thickness})`;
}

// 设置搜索功能（添加油状态搜索）
function setupSearch(dataManager) {
    // 所有搜索输入框添加分页重置
    $('.search-input').on('input', function() {
        currentPage = 1; // 重置到第一页
        filterTable(dataManager);
    });
    
    // 订单搜索
    $('#orderSearch').on('input', function() {
        filterTable(dataManager);
    });

    // 产品搜索
    $('#productSearch').on('input', function() {
        filterTable(dataManager);
    });

    // 板材材质搜索
    $('#materialSearch').on('input', function() {
        filterTable(dataManager);
    });

    // 木皮搜索（添加油状态搜索）
    $('#woodSearch').on('input', function() {
        filterTable(dataManager);
    });

    // 厚度搜索（修复正则表达式）
    $('#thicknessSearch').on('input', function() {
        filterTable(dataManager);
    });

    // 库存状态搜索
    $('#stockStatusBtn').click(function() {
        currentPage = 1; // 重置到第一页
        filterTable(dataManager);
    });
}

// 表格过滤函数（修复厚度搜索）
function filterTable(dataManager) {
    const orderTerm = $('#orderSearch').val().toLowerCase();
    const productTerm = $('#productSearch').val().toLowerCase();
    const materialTerm = $('#materialSearch').val().toLowerCase();
    const woodTerm = $('#woodSearch').val().toLowerCase();
    const thicknessTerm = $('#thicknessSearch').val().toLowerCase();
    const minStock = parseInt($('#minStock').val()) || 0;
    const maxStock = parseInt($('#maxStock').val()) || Number.MAX_SAFE_INTEGER;
    
    // 更新表格数据
    updateTable(dataManager);
    
    // 应用搜索高亮
    const rows = $('#resultBody tr');
    rows.removeClass('highlight');
    
    rows.each(function() {
        const orderCell = $(this).find('td:eq(0)').text().toLowerCase();
        const productCell = $(this).find('td:eq(1)').text().toLowerCase();
        const materialCell = $(this).find('td:eq(4)').text().toLowerCase();
        const stockCell = $(this).find('td:eq(7)').text();
        const stockValue = parseInt(stockCell) || 0;
        
        let isVisible = true;
        
        // 订单号搜索
        if (orderTerm && !orderCell.includes(orderTerm)) {
            isVisible = false;
        }
        
        // 产品搜索
        if (productTerm && !productCell.includes(productTerm)) {
            isVisible = false;
        }
        
        // 材质搜索
        if (materialTerm && !materialCell.includes(materialTerm)) {
            isVisible = false;
        }
        
        // 木皮状态搜索
        if (woodTerm) {
            const searchKeywords = {
                '有油': '有油',
                '无油': '无油',
                'you': '有油',
                'wu': '无油',
                '1': '有油',
                '0': '无油',
                '(油)': '(油)'
            };
            
            const actualTerm = searchKeywords[woodTerm] || woodTerm;
            if (!materialCell.includes(actualTerm)) {
                isVisible = false;
            }
        }
        
        // 厚度搜索
        if (thicknessTerm && !isNaN(parseFloat(thicknessTerm))) {
            const thicknessMatch = materialCell.match(/(\d+\.?\d*)/);
            if (thicknessMatch) {
                const thicknessValue = parseFloat(thicknessMatch[1]);
                const searchValue = parseFloat(thicknessTerm);
                // 允许0.5mm的误差
                if (Math.abs(thicknessValue - searchValue) >= 0.5) {
                    isVisible = false;
                }
            } else {
                isVisible = false;
            }
        }
        
        // 库存范围过滤
        if (stockValue < minStock || stockValue > maxStock) {
            isVisible = false;
        }
        
        $(this).toggle(isVisible);
        
        // 添加高亮效果
        if (isVisible && (orderTerm || productTerm || materialTerm || woodTerm || thicknessTerm)) {
            $(this).addClass('highlight');
        }
    });
    
    // 更新结果计数
    const visibleCount = rows.filter(':visible').length;
    document.getElementById('resultCount').textContent = visibleCount;
    document.getElementById('noResults').style.display = visibleCount > 0 ? 'none' : 'flex';
}

// 设置排序功能
function setupSorting() {
    // 获取所有表头
    const headers = document.querySelectorAll('#resultsTable th[data-sortable]');
    
    headers.forEach((header, index) => {
        header.addEventListener('click', () => {
            // 更新排序状态
            if (currentSort.column === index) {
                currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
            } else {
                currentSort.column = index;
                currentSort.direction = 'asc';
            }
            
            // 重置分页到第一页
            currentPage = 1;
            
            // 更新UI
            updateSortIndicators();
            
            // 重新渲染表格
            const dataManager = window.parent.dataManager;
            if (dataManager) {
                updateTable(dataManager);
            }
        });
    });
}

// 更新排序指示器
function updateSortIndicators() {
    // 清除所有指示器
    const headers = document.querySelectorAll('#resultsTable th[data-sortable]');
    headers.forEach(header => {
        header.querySelector('.sort-indicator').textContent = '';
    });
    
    // 为当前排序列添加指示器
    if (currentSort.column !== null) {
        const currentHeader = headers[currentSort.column];
        const indicator = currentHeader.querySelector('.sort-indicator');
        indicator.textContent = currentSort.direction === 'asc' ? '↑' : '↓';
    }
}

// 设置重置按钮
function setupResetButton(dataManager) {
    $('#resetBtn').click(function() {
        // 清空所有搜索框
        $('.search-input').val('');
        $('#minStock').val('');
        $('#maxStock').val('');
        
        // 重置排序状态
        currentSort = {
            column: null,
            direction: 'asc'
        };
        
        // 重置分页
        currentPage = 1;
        
        // 更新排序指示器
        updateSortIndicators();
        
        // 刷新表格
        updateTable(dataManager);
    });
}

// 显示板材详情（添加油状态显示）
function showMaterialDetail(bancaiId) {
    const dataManager = window.parent.dataManager;
    if (!dataManager) return;
    
    const bancais = dataManager.data.bancais || [];
    const bancai = bancais.find(b => b.id === bancaiId);
    
    const kucun = dataManager.data.kucuns?.find(ku => ku.bancai?.id == bancaiId) || {};
    
    if (!bancai) {
        alert('未找到板材信息');
        return;
    }
    
    // 格式化木皮信息（添加油状态）
    const formatMupiDetail = (mupi) => {
        if (!mupi) return '无';
        return `${mupi.name} ${mupi.you ? '(油)' : ''}`;
    };
    
    // 构建详情信息
    const detailHtml = `
        <div class="material-detail">
            <h4>板材详情 (ID: ${bancai.id})</h4>
            <p><strong>材质:</strong> ${bancai.caizhi?.name || '未知'}</p>
            <p><strong>厚度:</strong> ${bancai.houdu ? bancai.houdu.toFixed(1) + 'mm' : '未知'}</p>
            <p><strong>木皮1:</strong> ${formatMupiDetail(bancai.mupi1)}</p>
            <p><strong>木皮2:</strong> ${formatMupiDetail(bancai.mupi2)}</p>
            <p><strong>库存数量:</strong> ${kucun.shuliang || 0}</p>
            <div class="related-orders">
                <h5>相关订单:</h5>
                <ul>
                    ${getRelatedOrders(bancai).map(order => 
                        `<li>订单 ${order.number} (ID: ${order.id})</li>`
                    ).join('') || '<li>无相关订单</li>'}
                </ul>
            </div>
        </div>
    `;
    
    // 显示详情（实际项目中可用模态框）
    const detailWindow = window.open('', '_blank', 'width=600,height=400');
    detailWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>板材详情</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .material-detail { max-width: 500px; }
                h4 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
                p { margin: 10px 0; }
                .related-orders { margin-top: 20px; }
                ul { list-style-type: none; padding: 0; }
                li { padding: 5px 0; border-bottom: 1px solid #eee; }
            </style>
        </head>
        <body>
            ${detailHtml}
        </body>
        </html>
    `);
    detailWindow.document.close();
}

// 获取板材相关订单
function getRelatedOrders(bancai) {
    const dataManager = window.parent.dataManager;
    if (!dataManager) return [];
    
    const orders = [];
    const dingdan_chanpin_zujians = dataManager.data.dingdan_chanpin_zujians || [];
    
    // 查找直接订单组件关联
    dingdan_chanpin_zujians.forEach(dcz => {
        if (dcz.bancai?.id === bancai.id && dcz.dingdan && 
            !orders.some(o => o.id === dcz.dingdan.id)) {
            orders.push(dcz.dingdan);
        }
    });
    
    // 查找产品组件关联
    const chanpin_zujians = dataManager.data.chanpin_zujians || [];
    chanpin_zujians.forEach(cz => {
        if (cz.bancai?.id === bancai.id) {
            const dingdan_chanpins = dataManager.data.dingdan_chanpins || [];
            dingdan_chanpins.forEach(dc => {
                if (dc.chanpin?.id === cz.chanpin?.id && dc.dingdan &&
                    !orders.some(o => o.id === dc.dingdan.id)) {
                    orders.push(dc.dingdan);
                }
            });
        }
    });
    
    return orders;
}

// 页面加载时尝试初始化
if (window.parent) {
    window.parent.postMessage('RequestDataManager', '*');
}

// 添加全局函数供按钮调用
window.showMaterialDetail = showMaterialDetail;
window.changePage = changePage;
