/* 文件路径: frontend/components/modal-registry/modal-registry.js */

// 弹窗配置存储中心
const modalRegistry = {};

/**
 * 注册弹窗配置
 * @param {string} modalName 弹窗唯一标识
 * @param {Object} config 弹窗配置
 */
function registerModal(modalName, config) {
  modalRegistry[modalName] = config;
}

/**
 * 获取弹窗配置
 * @param {string} modalName 弹窗标识
 * @returns {Promise<Object|null>} 弹窗配置
 */
async function getModalConfig(modalName) {
  // 如果配置已在内存中，直接返回
  if (modalRegistry[modalName]) {
    return modalRegistry[modalName];
  }
  
  // 如果配置不在内存中，动态加载
  try {
    console.log(`动态加载弹窗配置: ${modalName}`);
    
    // 拼接请求地址，根据 modalName 加载对应的配置文件
    const configUrl = `./modals/${modalName}.js`;
    
    // 动态导入配置模块
    const module = await import(configUrl);
    
    // 根据不同的 modalName 获取对应的配置对象
    let config = null;
    
    // 根据命名规则获取配置
    const configKey = 'ModalConfig';
    config = module[configKey];
    console.log(`配置文件 ${configUrl} 中找到配置对象: ${configKey}`);
    // 如果没找到，尝试其他可能的导出名称
    if (!config) {
      config = module.config || module.default;
    }
    
    if (config) {
      // 将配置缓存到内存中
      modalRegistry[modalName] = config;
      console.log(`成功加载并缓存弹窗配置: ${modalName}`);
      return config;
    } else {
      console.warn(`配置文件 ${configUrl} 中未找到有效的配置对象`);
      return null;
    }
    
  } catch (error) {
    console.error(`加载弹窗配置失败: ${modalName}`, error);
    return null;
  }
}

// 导出函数到全局
window.registerModal = registerModal;
window.getModalConfig = getModalConfig;

export { registerModal, getModalConfig };

// ================= 导入所有弹窗配置 =================
// 确保函数已经全局可用后再导入配置
setTimeout(() => {
  Promise.all([
    import('./modals/dingdan-modal.js').then(module => {
      registerModal('dingdan-modal', module.dingdanModalConfig);
    }),
    import('./modals/chanpin-modal.js').then(module => {
      registerModal('chanpin-modal', module.chanpinModalConfig);
    }),
    import('./modals/zujian-modal.js').then(module => {
      registerModal('zujian-modal', module.zujianModalConfig);
    }),
    import('./modals/bancai-modal.js').then(module => {
      registerModal('bancai-modal', module.bancaiModalConfig);
    }),
    import('./modals/caizhi-modal.js').then(module => {
      registerModal('caizhi-modal', module.caizhiModalConfig);
    }),
    import('./modals/mupi-modal.js').then(module => {
      registerModal('mupi-modal', module.mupiModalConfig);
    }),
    import('./modals/shengchan-xiaohao-modal.js').then(module => {
      registerModal('shengchan-xiaohao-modal', module.shengchanXiaohaoModalConfig);
    }),
    import('./modals/other-modals.js').then(module => {
      registerModal('dingdan-chanpin-modal', module.Dingdan_chanpinModalConfig);
      registerModal('chanpin-zujian-modal', module.Chanpin_zujianModalConfig);
      registerModal('kucun-modal', module.kucunModalConfig);
    }),
    import('./modals/purchase-confirm-modal.js').then(module => {
      registerModal('purchase-confirm-modal', module.default);
    }),
    import('./modals/wechat-review-modal.js').then(module => {
      registerModal('wechat-review-modal', module.wechatReviewModalConfig);
    }),
    import('./modals/user-modals.js').then(module => {
      registerModal('add_user', module.addUserModalConfig);
      registerModal('edit_user', module.editUserModalConfig);
    })
  ]).then(() => {
    console.log('所有弹窗配置已加载完成');
    
    // 检查已注册的弹窗配置
    const registeredModals = Object.keys(modalRegistry);
    console.log('当前已注册的弹窗:', registeredModals);
    
    // 标记配置加载完成
    window.modalConfigsLoaded = true;
  }).catch(error => {
    console.error('弹窗配置加载失败:', error);
  });
}, 100);
