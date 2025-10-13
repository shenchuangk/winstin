/**
 * 弹窗辅助函数
 * 提供统一的接口来使用主页的弹窗系统
 * 所有子页面通过此辅助函数调用主页的弹窗系统
 */

class ModalHelper {
  constructor() {
    this.modalReady = false;
    this.pendingRequests = [];
    this.requestCounter = 0;
    this.pendingConfirms = new Map();
    this.callbacks = new Map();
    
    // 初始化
    this.init();
  }
  
  /**
   * 初始化弹窗辅助系统
   */
  init() {
    // 请求主页的弹窗系统
    window.parent.postMessage('RequestModalSystem', '*');
    
    // 监听主页的消息
    window.addEventListener('message', (event) => {
      // 弹窗系统就绪
      if (event.data === 'ModalSystemReady') {
        console.log('主页弹窗系统已就绪');
        this.modalReady = true;
        
        // 处理待处理的请求
        this.processPendingRequests();
      }
      
      // 处理弹窗结果
      if (event.data && typeof event.data === 'object') {
        // 处理弹窗关闭结果
        if (event.data.type === 'modalResult') {
          // 触发自定义事件
          const resultEvent = new CustomEvent('modalResult', {
            detail: event.data.result
          });
          window.dispatchEvent(resultEvent);
        }
        
        // 处理确认框结果
        if (event.data.type === 'confirmResult' && event.data.requestId) {
          const resolver = this.pendingConfirms.get(event.data.requestId);
          if (resolver) {
            resolver(event.data.result);
            this.pendingConfirms.delete(event.data.requestId);
          }
        }
      }
    });
  }
  
  /**
   * 处理待处理的请求
   */
  processPendingRequests() {
    if (!this.modalReady) return;
    
    while (this.pendingRequests.length > 0) {
      const request = this.pendingRequests.shift();
      this.sendRequest(request.type, request.data, request.resolver);
    }
    
    console.log('所有待处理的弹窗请求已处理完成');
  }
  
  /**
   * 检查弹窗系统是否就绪
   * @returns {boolean} - 弹窗系统是否就绪
   */
  isReady() {
    return this.modalReady;
  }
  
  /**
   * 等待弹窗系统就绪
   * @returns {Promise} - 返回Promise，当弹窗系统就绪时解析
   */
  waitForReady() {
    if (this.modalReady) {
      return Promise.resolve();
    }
    
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (this.modalReady) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
      
      // 设置超时
      setTimeout(() => {
        clearInterval(checkInterval);
        console.warn('等待弹窗系统就绪超时');
        resolve();
      }, 5000);
    });
  }
  
  /**
   * 发送请求到主页
   * @param {string} type - 请求类型
   * @param {Object} data - 请求数据
   * @param {Function} resolver - 解析函数
   * @returns {Promise} - 返回Promise
   */
  sendRequest(type, data, resolver = null) {
    if (!this.modalReady) {
      console.log(`弹窗系统未就绪，将请求 ${type} 添加到待处理队列`);
      this.pendingRequests.push({ type, data, resolver });
      return Promise.resolve();
    }
    
    try {
      console.log(`发送弹窗请求: ${type}`, data);
      window.parent.postMessage({
        type,
        ...data
      }, '*');
      
      if (resolver) {
        resolver();
      }
      
      return Promise.resolve();
    } catch (error) {
      console.error(`发送弹窗请求失败: ${type}`, error);
      return Promise.reject(error);
    }
  }
  
  /**
   * 打开弹窗
   * @param {string} modalName - 弹窗名称
   * @param {any} initData - 初始数据
   * @param {Object} options - 选项
   * @param {Function} callback - 回调函数，当弹窗关闭时调用
   * @returns {Promise} - 返回Promise
   */
  openModal(modalName, initData = null, options = {}, callback = null) {
    // 如果提供了回调函数，注册它
    if (callback && typeof callback === 'function') {
      const callbackId = `modal_${this.requestCounter++}`;
      this.callbacks.set(callbackId, callback);
      
      // 监听一次性事件，当弹窗关闭时调用回调函数
      const handleResult = (event) => {
        if (this.callbacks.has(callbackId)) {
          this.callbacks.get(callbackId)(event.detail);
          this.callbacks.delete(callbackId);
          window.removeEventListener('modalResult', handleResult);
        }
      };
      
      window.addEventListener('modalResult', handleResult);
    }
    
    return this.sendRequest('openModal', {
      modalName,
      initData,
      options
    });
  }
  
  /**
   * 显示提示框
   * @param {string} title - 标题
   * @param {string} message - 消息
   * @returns {Promise} - 返回Promise
   */
  showAlert(title, message) {
    return this.sendRequest('showAlert', {
      title,
      message
    });
  }
  
  /**
   * 显示确认框
   * @param {string} title - 标题
   * @param {string} message - 消息
   * @returns {Promise<boolean>} - 返回Promise，解析为用户选择的结果
   */
  showConfirm(title, message) {
    return new Promise((resolve) => {
      const requestId = `confirm_${this.requestCounter++}`;
      this.pendingConfirms.set(requestId, resolve);
      
      this.sendRequest('showConfirm', {
        title,
        message,
        requestId
      });
    });
  }
}

// 创建全局实例
window.modalHelper = new ModalHelper();

// 导出
export default window.modalHelper;