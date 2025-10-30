// @ts-nocheck

document.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault(); // 阻止默认行为
    event.stopPropagation(); // 阻止事件冒泡
  }
});


let dataManager=null;
  const $dingdanSelect = $('#dingdanSelect');
    const $chanpinSelect = $('#chanpinSelect');
    const $zujianSelect = $('#zujianSelect');
    const $bancaiInfo = $('#bancaiInfo');
    const $orderQuantityInput = $('#orderQuantityInput');
    const $submitOrderBtn = $('#submitOrderBtn');
    // 新增变量定义
    const $bancaiSelect = $('#bancaiSelect');
    const $addBancaiBtn = $('#addBancaiBtn');
    // 使用全局modalElement
    const $modal = window.parent?.modalElement ? $(window.parent.modalElement) : $('custom-form-modal');
  
    
    // 存储当前选中的实体ID（使用正确的层级关系）
    let currentDingdanId = null;          // 订单ID
    let currentChanpinId = null;   // 产品ID
    let currentZujianId = null;    // 组件ID

    let currentBancaiId = null;      // 板材ID



// 页面加载完成后也尝试初始化
$(document).ready(function() {
    // 如果父窗口已经有DataManager，直接初始化
    if (window.parent && window.parent.dataManager) {
        initPage();
           // 绑定事件
        bindEvents();
    } else {
        // 否则请求父窗口准备DataManager
        window.parent.postMessage('RequestDataManager', '*');
    }
});

// 监听父窗口消息，DataManager 就绪或数据更新时刷新页面数据
window.addEventListener('message', function(event) {
    if (event.source === window.parent && (event.data === 'DataManagerReady' || event.data === 'DataUpdated')) {
        if (window.parent && window.parent.dataManager) {
            try {
                if (typeof refreshDingdanList === 'function') refreshDingdanList();
                if (typeof refreshBancaiList === 'function') refreshBancaiList();
            } catch (e) {
                console.warn('刷新数据时发生异常:', e);
            }
        }
    }
});


   function 权限(){ 
    // 检查权限
    const role = parseInt(localStorage.getItem('role') || '0');

    if (role <= 1) {
        // 非管理员用户显示权限警告
        const contentContainer = document.querySelector('.container') || document.body;
        contentContainer.innerHTML = `
            <div class="permission-warning">
                <i class="fas fa-exclamation-triangle"></i>
                <h2>权限不足</h2>
                <p>抱歉，您没有访问此页面的权限。只有管理员可以管理用户。</p>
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
       dataManager= window.parent.dataManager
        // 注册数据更新回调
        dataManager.registerCallback('all', (operation, entity, data) => {
            if (operation === 'refresh' || operation === 'add' || operation === 'update' || operation === 'delete') {
                // 只刷新需要更新的部分
                
                if (entity === "dingdan") {
                    refreshDingdanList(data.id);
                } else if (entity === 'dingdan_chanpin') {
            
                        refreshChanpinList(data.dingdan?.id,data.chanpin?.id);
                
                } else if (entity === 'chanpin_zujian') {
                    
                        refreshZujianList(data.chanpin.id,data.id);
                 
                }else if (entity === 'bancai') {
                        refreshBancaiList(null,data.id);
                   
                }
            }
        });
        
        // 填充订单下拉框
        await refreshDingdanList();
       
     // 填充订单下拉框
        await refreshBancaiList();
        // 初始化Select2下拉框
        initSelect2Dropdowns();
        
     
    }
    
    // 初始化Select2下拉框
    function initSelect2Dropdowns() {
        // 主页面下拉框
        $('#dingdanSelect').select2({
            theme: 'bootstrap',
            placeholder: '请选择订单',
            allowClear: true
        });
        
        $('#chanpinSelect').select2({
            theme: 'bootstrap',
            placeholder: '请选择产品',
            allowClear: true,
            disabled: true
        });
        
        $('#zujianSelect').select2({
            theme: 'bootstrap',
            placeholder: '请选择组件',
            allowClear: true,
            disabled: true
        });
        // 初始化板材下拉框
        $bancaiSelect.select2({
            theme: 'bootstrap',
            placeholder: '请选择板材',
            allowClear: true,
          
        });
    }
    
    // 绑定事件处理函数
    function bindEvents() {
        // 订单选择变化
        $dingdanSelect.on('change', async function() {
            currentDingdanId = $(this).val();
            if (currentDingdanId) {
                await refreshChanpinList(currentDingdanId);
                $('#chanpinSelect').prop('disabled', false);
                $('#addChanpinBtn').prop('disabled', false);
                $('#chanpinSelect').select2('enable');
                
                // 重置下级选择
                $zujianSelect.prop('disabled', true).empty();
                $zujianSelect.select2('destroy'); // 销毁旧的Select2实例
                $zujianSelect.select2({
                    theme: 'bootstrap',
                    placeholder: '请选择组件',
                    allowClear: true,
                    disabled: true
                });
                $bancaiInfo.text('');
                $orderQuantityInput.val('').prop('disabled', true);
                $submitOrderBtn.prop('disabled', true);
                $('#addZujianBtn').prop('disabled', true);
                currentChanpinId = null;
                currentZujianId = null;
            } else {
                $chanpinSelect.prop('disabled', true).empty();
                $chanpinSelect.select2('enable', false);
                $zujianSelect.prop('disabled', true).empty();
                $zujianSelect.select2('enable', false);
                $bancaiInfo.text('');
                        // 重置板材为全部可选
        		await refreshBancaiList();
                $orderQuantityInput.val('').prop('disabled', true);
                $submitOrderBtn.prop('disabled', true);
                $('#addChanpinBtn').prop('disabled', true);
                $('#addZujianBtn').prop('disabled', true);
                currentChanpinId = null;
                currentZujianId = null;
                checkSubmitCondition()
            }
        });
        
        // 产品选择变化（现在选择的是chanpin的ID）
        $chanpinSelect.on('change', async function() {
            currentChanpinId = $(this).val();
            if (currentChanpinId) {
                await refreshZujianList(currentChanpinId);
                $zujianSelect.prop('disabled', false);
                $('#addZujianBtn').prop('disabled', false);
                $zujianSelect.select2('enable');
                
                // 重置下级选择
                $bancaiInfo.text('');
                $orderQuantityInput.val('').prop('disabled', true);
                $submitOrderBtn.prop('disabled', true);
                currentZujianId = null;
            } else {
				        // 重置板材为全部可选
        		await refreshBancaiList();
                $zujianSelect.prop('disabled', true).empty();
                $zujianSelect.select2('enable', false);
                $bancaiInfo.text('');
                $orderQuantityInput.val('').prop('disabled', true);
                $submitOrderBtn.prop('disabled', true);
                $('#addZujianBtn').prop('disabled', true);
                currentZujianId = null;
                checkSubmitCondition()
            }
        });
        
      
     // 组件选择事件
        $zujianSelect.on('change', function() {
            currentZujianId = $(this).val();
            // 填充板材下拉框
            refreshBancaiList(currentZujianId);
          checkSubmitCondition()
     
        });

        
        // 新增订单按钮
        $('#addDingdanBtn').on('click', function() {
           // 使用原生DOM方法设置属性，组件会自动打开弹窗
           $modal[0].setModalName('dingdan-modal').then((data)=>{
                console.log(data);

           });
           
        });
         
        // 添加产品按钮
        $('#addChanpinBtn').on('click', async function() {
            if (!currentDingdanId) {
                alert('请先选择订单');
                return;
            }
        // 使用原生DOM方法设置属性，组件会自动打开弹窗
               $modal[0].setModalName('dingdanchanpin-modal', currentDingdanId).then((data)=>{
                    console.log(data);
               })
        });
        
        // 添加组件按钮
        $('#addZujianBtn').on('click', async function() {
            if (!currentChanpinId) {
                console.log('请先选择产品');
                return;
            }
             $modal[0].setModalName('chanpin-zujian-modal',currentChanpinId);
           // console.log('添加组件功能已禁用');
        });
       
        // 新增板材按钮事件
        $addBancaiBtn.on('click', function() {
              $modal[0].setModalName('bancai-modal').then((data)=>{
                console.log(data);
              })
        });
        
        // 提交订单按钮 - 修改为显示确认弹窗
        $submitOrderBtn.on('click', async function() {
            // 获取输入值
            const quantity = parseInt($orderQuantityInput.val());
            if (!quantity || quantity <= 0) {
                alert('请输入有效的订购数量');
                return;
            }
            
            // 获取选中的板材ID和文本
            const selectedBancaiId = $bancaiSelect.val();
            if (!selectedBancaiId) {
                alert('请选择板材');
                return;
            }
            
            // 获取板材详细信息
            const bancai = dataManager.data.bancais.find(b => b.id == selectedBancaiId);
            if (!bancai) {
                alert('未找到选中的板材信息');
                return;
            }
            
            try {
                // 准备订单数据
                let dingdanInfo = null;
                let chanpinInfo = null;
                let zujianInfo = null;
                
                // 添加订单信息（如果存在）
                if (currentDingdanId) {
                    const dingdan = dataManager.data.dingdans.find(d => d.id == currentDingdanId);
                    if (dingdan) {
                        dingdanInfo = { 
                            id: parseInt(currentDingdanId), 
                            display: dingdan.number,
                            number: dingdan.number,
                            xiadan: dingdan.xiadan
                        };
                    }
                }
                
                // 添加产品信息（如果存在）
                if (currentChanpinId) {
                    const Dingdan_chanpin = dataManager.data.chanpins.find(
                        dc => dc&& dc.id == currentChanpinId
                    );
                    if (Dingdan_chanpin ) {
                        chanpinInfo = { 
                            id: parseInt(Dingdan_chanpin.id), 
                            display: Dingdan_chanpin.bianhao,
                            bianhao: Dingdan_chanpin.bianhao
                        };
                    }
                }
                
                // 添加组件信息（如果存在）
                if (currentZujianId) {
                    const Chanpin_zujian = dataManager.data.zujians.find(
                        cz => cz && cz.id == currentZujianId
                    );
                    if (Chanpin_zujian ) {
                        zujianInfo = { 
                            id: parseInt(Chanpin_zujian.id), 
                            display: Chanpin_zujian.name,
                            name: Chanpin_zujian.name
                        };
                    }
                }
                
                // 准备完整的订单数据用于确认弹窗
                const orderData = {
                    dingdanId: currentDingdanId,
                    chanpinId: currentChanpinId,
                    zujianId: currentZujianId,
                    bancaiId: selectedBancaiId,
                    shuliang: quantity,
                    date: new Date().toISOString(),
                    user: { id: localStorage.getItem("userId") }
                };
                
                // 显示确认弹窗而不是直接提交
                console.log('显示采购确认弹窗，订单数据:', orderData);
                $modal[0].setModalName('purchase-confirm-modal', orderData).then((result) => {
                    console.log('确认弹窗结果:', result);
                    // 弹窗关闭后的处理已在弹窗配置中完成
                }).catch((error) => {
                    console.error('确认弹窗出错:', error);
                });
                
            } catch (error) {
                console.error('准备订单数据失败:', error);
                alert('准备订单数据失败: ' + error.message);
            }
        });
        
        // 绑定板材选择和数量输入事件
        $bancaiSelect.on('change', checkSubmitCondition);
        $orderQuantityInput.on('input', checkSubmitCondition);
        
        // 刷新按钮事件
        $('#refreshBtn').on('click', async function() {
            console.log('刷新数据...');
            await refreshDingdanList();
            await refreshBancaiList();
            console.log('数据刷新完成');
        });
    }
 // 新增函数：检查提交条件
    function checkSubmitCondition() {
        const selectedBancaiId = $bancaiSelect.val();
        const quantity = parseInt($orderQuantityInput.val());
        if(selectedBancaiId) $orderQuantityInput.prop('disabled', false);
       
        // 只需板材选择和数量有效即可提交
        if (selectedBancaiId && quantity > 0) {
            $submitOrderBtn.prop('disabled', false);
        } else {
            $submitOrderBtn.prop('disabled', true);
        }
    }



   
    // 创建进货记录函数（使用正确的ID）问：如何放到      //记录创建订购 回调里    
    async function createJinhuo(chanpinId, zujianId, bancaiId, quantity) {
        const jinhuoData = {
            dingdan: { id: parseInt(currentDingdanId) },
            chanpin: { id: parseInt(chanpinId) },
            zujian: { id: parseInt(zujianId) },
            bancai: { id: parseInt(bancaiId) },
            shuliang: quantity,
            date: new Date().toISOString(),
            user: { id: localStorage.getItem("userId") }
        };

        await dataManager.addEntity('dingdan_bancai', jinhuoData);
    }
    
    // 修改重置表单函数
    function resetForm() {
        $orderQuantityInput.val('');
        $bancaiSelect.val('').trigger('change');
        $submitOrderBtn.prop('disabled', true);
        
        // 重置所有选择框到初始状态
        $dingdanSelect.val('').trigger('change');
        $chanpinSelect.val('').trigger('change');
        $zujianSelect.val('').trigger('change');
        
        // 重置当前选中的ID
        currentDingdanId = null;
        currentChanpinId = null;
        currentZujianId = null;
        currentBancaiId = null;
        
        // 清空板材信息显示
        $bancaiInfo.text('');
        
        console.log('表单已重置');
    }
    
    // 将resetForm函数暴露到全局，供确认弹窗调用
    window.resetForm = resetForm;
    
    // 刷新订单列表
    async function refreshDingdanList(dingdanId) {
        console.log('开始刷新订单列表...');
        const currentValue = $dingdanSelect.val();
        $dingdanSelect.empty().append('<option value="">请选择订单</option>');
        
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
        if (currentValue) {
            $dingdanSelect.val(currentValue);
        }
        // 恢复之前的选择
        if (dingdanId) {
            $dingdanSelect.val(dingdanId);
        }
        
        // 刷新后重新初始化Select2
        $dingdanSelect.select2({
            theme: 'bootstrap',
            placeholder: '请选择订单',
            allowClear: true
        });
        $dingdanSelect.trigger('change');
    }
    
    // 刷新产品列表（基于订单）
    async function refreshChanpinList(dingdanId,chanpinId) {
        const currentValue = $chanpinSelect.val();
        $chanpinSelect.empty().append('<option value="">请选择产品</option>');
        
        // 获取订单对应的产品（dingdan_chanpin）
        const Dingdan_chanpins = dataManager.data.dingdan_chanpins || [];
        const relatedChanpins = Dingdan_chanpins.filter(dc => 
            dc.dingdan && dc.dingdan.id == dingdanId
        );
       
        // 填充下拉框
        relatedChanpins.forEach(dc => {
            if (dc.chanpin) {
                const option = $('<option>')
                    .val(dc.chanpin.id) // 使用chanpin的ID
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
            placeholder: '请选择产品',
            allowClear: true
        }).prop('disabled', false);
        $chanpinSelect.trigger('change');
    }
    
    // 刷新组件列表（基于产品）- 修复后的逻辑
    async function refreshZujianList(chanpinId,zujianId) {
        const currentValue = $zujianSelect.val();
        $zujianSelect.empty().append('<option value="">请选择组件</option>');
        
     
        
        // 获取该产品的所有组件关联
        const Chanpin_zujians = dataManager.data.chanpin_zujians.filter(
            cz => cz.chanpin && cz.chanpin.id == chanpinId
        );
        console.log('组件数据:', Chanpin_zujians.length, '条记录');
        // 填充下拉框
        Chanpin_zujians.forEach(cz => {
            if (cz.zujian) {
                const option = $('<option>')
                    .val(cz.zujian.id) // 使用zujian的ID
                    .text(`${cz.zujian.name} (产量: ${cz.one_howmany})`);
                $zujianSelect.append(option);
            }
        });
        
        // 恢复之前的选择
        if (currentValue) {
            $zujianSelect.val(currentValue);
        }
        if(zujianId){
       	 $zujianSelect.val(zujianId);
       }
        // 刷新后重新初始化Select2
        $zujianSelect.select2({
            theme: 'bootstrap',
            placeholder: '请选择组件',
            allowClear: true
        }).prop('disabled', false);
        $zujianSelect.trigger('change');
    }
    
    async function refreshBancaiList(Chanpin_zujianId,bancaiId) {
        console.log('开始刷新板材列表...');
        const currentValue = $bancaiSelect.val();
        $bancaiSelect.empty().append('<option value="">请选择板材</option>');

        if (Chanpin_zujianId) {
            // 根据组件ID加载关联板材
            const Chanpin_zujian = dataManager.data.chanpin_zujians.find(
                cz => cz.id == Chanpin_zujianId
            );

            if (!Chanpin_zujian || !Chanpin_zujian.bancai) {
                return;
            }

            const bancai = Chanpin_zujian.bancai;

            const option = $('<option>')
                .val(bancai.id)
                .text(formatBancaiInfo(bancai));
            $bancaiSelect.append(option);

			        $bancaiSelect.val(bancai.id).trigger('change');
			  
            $bancaiSelect.select2({
                theme: 'bootstrap',
                placeholder: '请选择板材',
                allowClear: true
            }).prop('disabled', true);
            $bancaiSelect.prop('disabled', true);
            $addBancaiBtn.prop('disabled', true);
            $orderQuantityInput.prop('disabled', false);
            // 检查提交条件
            checkSubmitCondition();
        } else {
            // 加载所有板材
            const bancais = dataManager.data.bancais || [];
            console.log('板材数据:', bancais.length, '条记录');
            console.log('板材详细数据:', bancais);

            bancais.forEach(bancai => {
                const option = $('<option>')
                    .val(bancai.id)
                    .text(formatBancaiInfo(bancai));
                $bancaiSelect.append(option);
            });

            $addBancaiBtn.prop('disabled', false); 
            if (bancaiId) {
       				 $bancaiSelect.val(bancaiId).trigger('change');
   				 }
            $bancaiSelect.select2({
                theme: 'bootstrap',
                placeholder: '请选择板材',
                allowClear: true
            }).prop('disabled', false);
        }
    }
    
    
    // 新增函数：格式化板材信息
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

