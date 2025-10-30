/* 文件路径: frontend/components/modal-registry/modal-registry.js */

// 弹窗配置存储中心
const modalRegistry = {};
// 可用的弹窗配置列表
let availableModalConfigs = [];
// 是否已加载配置列表
let configListLoaded = false;

/**
 * 注册弹窗配置
 * @param {string} modalName 弹窗唯一标识
 * @param {Object} config 弹窗配置
 */
function registerModal(modalName, config) {
  modalRegistry[modalName] = config;
}

/**
 * 从服务器获取可用的弹窗配置列表
 * @returns {Promise<string[]>} 弹窗配置文件列表
 */
async function fetchModalConfigList() {
  try {
    // 动态构建URL路径：当前域名+当前项目+文件相对地址
    const baseUrl = window.location.origin + window.location.pathname.split('/').slice(0, 2).join('/');
    const response = await fetch(`${baseUrl}/components/modal-registry/modals/list-modals.jsp`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const configList = await response.json();
    availableModalConfigs = configList || [];
    configListLoaded = true;
    console.log('成功获取弹窗配置列表:', availableModalConfigs);
    return availableModalConfigs;
  } catch (error) {
    console.error('获取弹窗配置列表失败:', error);
    configListLoaded = true; // 即使失败也标记为已加载，避免重复尝试
    return [];
  }
}

/**
 * 检查弹窗配置是否存在
 * @param {string} modalName 弹窗标识
 * @returns {Promise<boolean>} 是否存在
 */
async function isModalConfigAvailable(modalName) {
  // 如果配置列表未加载，先加载
  if (!configListLoaded) {
    await fetchModalConfigList();
  }
  
  // 检查文件是否在列表中
  const jsFileName = `${modalName}.js`;
  return availableModalConfigs.includes(jsFileName);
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
  
  // 检查配置是否可用，但即使不可用也尝试加载（开发环境兼容）
  const isAvailable = await isModalConfigAvailable(modalName);
  if (!isAvailable) {
    console.warn(`弹窗配置可能不存在: ${modalName}，但仍尝试加载`);
  }
  
 
    console.log(`动态加载弹窗配置: ${modalName}`);
    
    // 改进的路径构建，确保路径正确
    // 获取当前脚本的基础路径
    const scriptPath = document.currentScript?.src || '';
    const basePath = scriptPath.substring(0, scriptPath.lastIndexOf('/') + 1);
    const baseUrl = window.location.origin + window.location.pathname.split('/').slice(0, 2).join('/');
    const response = await import(`${baseUrl}/components/modal-registry/modals/${modalName}.js`);
    
    // 优先使用 ModalConfig，然后使用 default 导出
    const config = response.ModalConfig || response.default || response;
    
    // 将配置缓存到内存中
    registerModal(modalName, config);
    console.log(`成功加载并缓存弹窗配置: ${modalName}`);
    return config;
    
 
     
    
}

// 导出函数到全局
window.registerModal = registerModal;
window.getModalConfig = getModalConfig;
window.isModalConfigAvailable = isModalConfigAvailable;
window.fetchModalConfigList = fetchModalConfigList;

export { registerModal, getModalConfig, isModalConfigAvailable, fetchModalConfigList };

// 初始化：获取配置列表
setTimeout(async () => {
  try {
    await fetchModalConfigList();
    console.log('弹窗配置系统初始化完成');
    
    // 标记配置加载完成
    window.modalConfigsLoaded = true;
  } catch (error) {
    console.error('弹窗配置系统初始化失败:', error);
    window.modalConfigsLoaded = true; // 即使失败也标记为已初始化
  }
}, 100);
