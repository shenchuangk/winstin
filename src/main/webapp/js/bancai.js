/* 文件路径: bancai.js */
// 根据小程序版改进的Web版板材页面
// 不再导入CustomFormModal，使用主页的单例

$(document).ready(function() {
    const dataManager = window.parent.dataManager;
    
    // 当前数据状态
    let bancais = [];
    let filteredBancais = [];
    let searchConditions = {
        caizhi: '',
        mupi1: '',
        mupi2: '',
        houdu: ''
    };
    let sortState = {
        column: null,
        direction: 'asc'
    };
    
    // 使用弹窗辅助系统
    let customFormModal;
    
    // 使用全局modalElement，不再需要等待弹窗系统就绪
    
    // 注册数据管理器回调
    dataManager.registerCallback('bancai', (operation, data) => {
        loadBancaiData();
    });
    
    dataManager.registerCallback('kucun', (operation, data) => {
        loadBancaiData();
    });

    // 监听父窗口的 DataManager 就绪与数据更新消息，触发刷新
    window.addEventListener('message', function(event) {
        if (event.source === window.parent && (event.data === 'DataManagerReady' || event.data === 'DataUpdated')) {
            loadBancaiData();
        }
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
        
        // 初始化搜索下拉框
        initSearchDropdowns();
        
        filterBancais();
    }
    
    /**
     * 初始化搜索下拉框选项
     */
    function initSearchDropdowns() {
        // 初始化材质下拉框
        const caizhiSelect = $('#caizhiSearch');
        caizhiSelect.empty();
        caizhiSelect.append('<option value="">全部材质</option>');
        if (dataManager.data.caizhis) {
            dataManager.data.caizhis.forEach(caizhi => {
                caizhiSelect.append(`<option value="${caizhi.id}">${caizhi.name}</option>`);
            });
        }
        
        // 初始化木皮1下拉框
        const mupi1Select = $('#mupi1Search');
        mupi1Select.empty();
        mupi1Select.append('<option value="">全部木皮1</option>');
        if (dataManager.data.mupis) {
            dataManager.data.mupis.forEach(mupi => {
                mupi1Select.append(`<option value="${mupi.id}">${mupi.name}${mupi.you ? ' (油)' : ''}</option>`);
            });
        }
        
        // 初始化木皮2下拉框
        const mupi2Select = $('#mupi2Search');
        mupi2Select.empty();
        mupi2Select.append('<option value="">全部木皮2</option>');
        if (dataManager.data.mupis) {
            dataManager.data.mupis.forEach(mupi => {
                mupi2Select.append(`<option value="${mupi.id}">${mupi.name}${mupi.you ? ' (油)' : ''}</option>`);
            });
        }
    }
    
    /**
     * 处理搜索事件
     */
    function onSearch() {
        searchConditions = {
            caizhi: $('#caizhiSearch').val(),
            mupi1: $('#mupi1Search').val(),
            mupi2: $('#mupi2Search').val(),
            houdu: $('#houduSearch').val()
        };
        filterBancais();
    }
    
    /**
     * 重置搜索条件
     */
    function resetSearch() {
        $('#caizhiSearch').val('');
        $('#mupi1Search').val('');
        $('#mupi2Search').val('');
        $('#houduSearch').val('');
        searchConditions = {
            caizhi: '',
            mupi1: '',
            mupi2: '',
            houdu: ''
        };
        filterBancais();
    }
    
    /**
     * 过滤并排序板材数据
     */
    function filterBancais() {
        filteredBancais = bancais.filter(bancai => {
            // 材质过滤
            if (searchConditions.caizhi && bancai.caizhi?.id !== parseInt(searchConditions.caizhi)) {
                return false;
            }
            
            // 木皮1过滤
            if (searchConditions.mupi1 && bancai.mupi1?.id !== parseInt(searchConditions.mupi1)) {
                return false;
            }
            
            // 木皮2过滤
            if (searchConditions.mupi2 && bancai.mupi2?.id !== parseInt(searchConditions.mupi2)) {
                return false;
            }
            
            // 厚度过滤
            if (searchConditions.houdu && parseFloat(bancai.houdu) !== parseFloat(searchConditions.houdu)) {
                return false;
            }
            
            return true;
        });
        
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
     * 绑定全局按钮事件
     */
    function bindGlobalEvents() {
        // 新建板材按钮点击事件addBancaiBtn
        $('#addBancaiBtn').off('click').on('click', function() {
            console.log('点击新建板材按钮');
            openBancaiModal();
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
     * 打开新建板材弹窗
     */
    function openBancaiModal() {
        // 使用全局modalElement
        const modal = window.parent?.modalElement;
        
        if (!modal) {
            console.error('未找到全局弹窗组件');
            alert('无法打开弹窗，请检查页面组件是否正确加载');
            return;
        }
        
        console.log('打开板材弹窗，使用全局modalElement');
        
        try {
            if (modal.setModalName) {
                modal.setModalName('bancai-modal', {})
                    .then((result) => {
                        if (result && result.success) {
                            console.log('板材创建成功');
                            // 刷新数据
                            loadBancaiData();
                        }
                    })
                    .catch((err) => {
                        if (err && err.action === 'close') return;
                        console.error('板材创建失败:', err);
                    });
            } else {
                console.error('全局弹窗不支持setModalName方法');
                alert('弹窗组件不支持所需功能，请检查组件实现');
            }
        } catch (error) {
            console.error('打开弹窗时发生错误:', error);
            alert('打开弹窗失败: ' + error.message);
        }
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
    $('#searchBtn').on('click', onSearch);
    $('#resetSearchBtn').on('click', resetSearch);
    
    // 为下拉框添加change事件，实时搜索
    $('#caizhiSearch, #mupi1Search, #mupi2Search').on('change', onSearch);
    
    // 为厚度输入框添加input事件，实时搜索
    $('#houduSearch').on('input', onSearch);
    $('#houduSearch').on('keypress', function(e) {
        if (e.which === 13) {
            onSearch();
        }
    });
    
    // 绑定表头排序事件
    $('.th[data-column]').on('click', function() {
        const column = $(this).data('column');
        onSortTap(column);
    });
    
    // 绑定全局按钮事件，确保页面加载后立即绑定，不依赖数据加载
    bindGlobalEvents();
    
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