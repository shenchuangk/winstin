/* 文件路径: bancai.js */
// 根据小程序版改进的Web版板材页面
// 不再导入CustomFormModal，使用主页的单例

$(document).ready(function() {
    const dataManager = window.parent.dataManager;
    
    // 当前数据状态
    let bancais = [];
    let filteredBancais = [];
    let searchText = '';
    let sortState = {
        column: null,
        direction: 'asc'
    };
    
    // 使用弹窗辅助系统
    let customFormModal;
    
    // 等待弹窗辅助系统准备就绪
    function waitForModalSystem() {
        // 导入弹窗辅助函数
        const script = document.createElement('script');
        script.src = '../js/modal-helper.js';
        script.type = 'module';
        document.head.appendChild(script);
        
        return new Promise((resolve) => {
            const checkModal = () => {
                if (window.modalHelper) {
                    customFormModal = window.modalHelper;
                    console.log('bancai.js已连接到弹窗辅助系统');
                    resolve();
                } else {
                    setTimeout(checkModal, 100);
                }
            };
            checkModal();
        });
    }
    
    // 等待主页弹窗系统准备就绪
    function waitForModalSystem() {
        return new Promise((resolve) => {
            const checkModal = () => {
                if (window.parent && window.parent.globalModalInstance) {
                    customFormModal = window.parent.globalModalInstance;
                    console.log('bancai.js已连接到主页弹窗系统单例');
                    resolve();
                } else {
                    setTimeout(checkModal, 100);
                }
            };
            checkModal();
        });
    }
    
    // 初始化弹窗系统
    waitForModalSystem();
    
    // 注册数据管理器回调
    dataManager.registerCallback('bancai', (operation, data) => {
        loadBancaiData();
    });
    
    dataManager.registerCallback('kucun', (operation, data) => {
        loadBancaiData();
    });
    
    /**
     * 加载板材数据并合并库存信息
     */
    function loadBancaiData() {
        if (!dataManager.data.bancais || !dataManager.data.kucuns) {
            console.error('数据源不存在');
            return;
        }
        
        bancais = dataManager.data.bancais.map(bancai => {
            const kucun = dataManager.data.kucuns.find(k => 
                k.bancai && k.bancai.id === bancai.id
            );
            
            return {
                ...bancai,
                id: bancai.id || Math.random().toString(36).substring(2, 9),
                caizhi: bancai.caizhi || { name: '' },
                mupi1: bancai.mupi1 || null,
                mupi2: bancai.mupi2 || null,
                stock: kucun ? kucun.shuliang : 0,
                kucunId: kucun ? kucun.id : null
            };
        });
        
        filterBancais();
    }
    
    /**
     * 处理搜索输入事件
     */
    function onSearch() {
        searchText = $('#searchInput').val().toLowerCase();
        filterBancais();
    }
    
    /**
     * 过滤并排序板材数据
     */
    function filterBancais() {
        filteredBancais = searchText ? bancais.filter(b => {
            const searchStr = `${b.caizhi?.name || ''} ${b.mupi1?.name || ''} ${b.mupi2?.name || ''} ${b.houdu} ${b.stock}`.toLowerCase();
            return searchStr.includes(searchText.toLowerCase());
        }) : bancais;
        
        const sortedBancais = sortBancais(filteredBancais, sortState.column, sortState.direction);
        filteredBancais = sortedBancais;
        
        renderBancaiTable();
    }
    
    /**
     * 对板材数组进行排序
     */
    function sortBancais(bancais, column, direction) {
        return [...bancais].sort((a, b) => {
            let valA, valB;
            
            switch(column) {
                case 'caizhi': 
                    valA = (a.caizhi?.name || '').toLowerCase(); 
                    valB = (b.caizhi?.name || '').toLowerCase(); 
                    break;
                case 'mupi1': 
                    valA = (a.mupi1?.name || '').toLowerCase(); 
                    valB = (b.mupi1?.name || '').toLowerCase(); 
                    break;
                case 'mupi2': 
                    valA = (a.mupi2?.name || '').toLowerCase(); 
                    valB = (b.mupi2?.name || '').toLowerCase(); 
                    break;
                case 'houdu': 
                    valA = parseFloat(a.houdu) || 0; 
                    valB = parseFloat(b.houdu) || 0; 
                    break;
                case 'stock': 
                    valA = a.stock || 0; 
                    valB = b.stock || 0; 
                    break;
                default: 
                    return 0;
            }
            
            let comparison = 0;
            if (typeof valA === 'string') {
                comparison = valA.localeCompare(valB);
            } else {
                comparison = valA - valB;
            }
            
            return direction === 'asc' ? comparison : -comparison;
        });
    }
    
    /**
     * 渲染板材表格
     */
    function renderBancaiTable() {
        const tableBody = $('#tableBody');
        tableBody.empty();
        
        if (filteredBancais.length === 0) {
            tableBody.append('<div class="empty-tip">暂无板材数据</div>');
            return;
        }
        
        filteredBancais.forEach(bancai => {
            const row = $(`
                <div class="tr" data-id="${bancai.id}">
                    <div class="td">${bancai.caizhi?.name || ''}</div>
                    <div class="td">${bancai.mupi1 ? (bancai.mupi1.name + (bancai.mupi1.you ? '(油)' : '')) : ''}</div>
                    <div class="td">${bancai.mupi2 ? (bancai.mupi2.name + (bancai.mupi2.you ? '(油)' : '')) : ''}</div>
                    <div class="td">${bancai.houdu}mm</div>
                    <div class="td">${bancai.stock}</div>
                    <div class="td actions">
                        <button class="btn btn-warning manage-btn" data-id="${bancai.id}">管理</button>
                    </div>
                </div>
            `);
            tableBody.append(row);
        });
        
        updateSortIndicator();
        bindEvents();
    }
    
    /**
     * 更新排序指示器
     */
    function updateSortIndicator() {
        $('.sort-indicator').text('');
        $('.th').removeClass('sorted-asc sorted-desc');
        
        if (sortState.column) {
            const indicator = $(`#sort-${sortState.column}`);
            indicator.text(sortState.direction === 'asc' ? '↑' : '↓');
            
            const header = $(`.th[data-column="${sortState.column}"]`);
            header.addClass(sortState.direction === 'asc' ? 'sorted-asc' : 'sorted-desc');
        }
    }
    
    /**
     * 绑定事件
     */
    function bindEvents() {
        // 管理按钮点击事件
        $('.manage-btn').off('click').on('click', function() {
            const bancaiId = $(this).data('id');
            onManageTap(bancaiId);
        });
    }
    
    /**
     * 处理板材管理点击事件
     */
    function onManageTap(bancaiId) {
        // 跳转到库存管理页面
        window.location.href = `kucunguanli.html?id=${bancaiId}`;
    }
    
    /**
     * 处理排序点击事件
     */
    function onSortTap(column) {
        if (sortState.column === column) {
            sortState.direction = sortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
            sortState.column = column;
            sortState.direction = 'asc';
        }
        filterBancais();
    }
    
    // 绑定搜索事件
    $('#searchInput').on('input', onSearch);
    $('#searchBtn').on('click', onSearch);
    $('#searchInput').on('keypress', function(e) {
        if (e.which === 13) {
            onSearch();
        }
    });
    
    // 绑定表头排序事件
    $('.th[data-column]').on('click', function() {
        const column = $(this).data('column');
        onSortTap(column);
    });
    
    // 初始化数据
    if (dataManager && dataManager.data) {
        loadBancaiData();
    } else {
        // 等待数据管理器初始化
        const checkDataManager = () => {
            if (dataManager && dataManager.data) {
                loadBancaiData();
            } else {
                setTimeout(checkDataManager, 100);
            }
        };
        checkDataManager();
    }
    
    // 添加样式
    $('<style>')
        .text(`
            .th.sorted-asc { 
                background-color: rgba(0, 123, 255, 0.1); 
            }
            .th.sorted-desc { 
                background-color: rgba(255, 193, 7, 0.1); 
            }
            .sort-indicator { 
                font-weight: bold;
                color: #007bff;
            }
            .manage-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
        `)
        .appendTo('head');
});