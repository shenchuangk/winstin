// @ts-nocheck

// 导入依赖
import { LazyLoader } from './LazyLoader.js';
import { TransactionApi } from './TransactionApi.js';
import { WebSocketManager } from './WebSocketManager.js';

//这个函数不许改，也禁止废话,属性名和其他命名都哼规范不会出现意外，
function resolveDataReferences(data) {
    console.log(data)
    // 获取 data 对象的所有顶层键
    const keys = Object.keys(data);

    // 遍历每个顶层键（如 users, posts 等）
    for (const key of keys) {
        const entities = data[key];

        // 遍历该顶层键下的每个实体（如每个 user 或 post）
        for (const entity of entities) {
            // 遍历实体的每个属性
            for (const attribute in entity) {
                if (entity?.hasOwnProperty(attribute)) {
                    
                    var trpe=attribute?.replace(/\d/g, '');
                    // 确保属性属于当前实体
                    if (Array.isArray(entity[attribute])) {
                        
                        if(data[trpe]==null){
                            trpe+="s"
                        }
                        
                        // 如果属性是一个数组，则将数组中的每个 ID 替换为对应的实际对象
                        entity[attribute] = entity[attribute].map(item => {
                            // 只有当item是对象且有id属性时才尝试查找
                            if (typeof item === 'object' && item !== null && item.id !== undefined) {
                                const foundItem = data[trpe]?.find(updateItem => updateItem?.id === item.id);
                                // 确保找到项后才替换，否则保留原始item
                                return foundItem || item;
                            }
                            return item;
                        });
                    } else if (typeof entity[attribute] === "object" && entity[attribute] !== null && entity[attribute].id !== undefined) {
                        // 如果属性是一个对象且有id，则尝试替换为对应的实际对象
                        // 但只在找到匹配项时替换，否则保留原始对象
                        const foundItem = data[trpe + "s"]?.find(updateItem => updateItem?.id === entity[attribute].id);
                        if (foundItem) {
                            entity[attribute] = foundItem;
                        }
                        // 如果没找到，保留原始对象引用
                    }
                }
            }
        }
    }
 
    return data;
}

function resolveDataReference(entity,data) {
    console.log(entity)
    //
    // 遍历实体的每个属性
    for (const attribute in entity) {
        if (entity?.hasOwnProperty(attribute)) {
            
            var trpe=attribute?.replace(/\d/g, '');
            // 确保属性属于当前实体
            if (Array.isArray(entity[attribute])) {
                
                if(data[trpe]==null){
                    trpe+="s"
                }
                
                // 如果属性是一个数组，则将数组中的每个 ID 替换为对应的实际对象
                entity[attribute] = entity[attribute].map(item => {
                    // 只有当item是对象且有id属性时才尝试查找
                    if (typeof item === 'object' && item !== null && item.id !== undefined) {
                        const foundItem = data[trpe]?.find(updateItem => updateItem?.id === item.id);
                        // 确保找到项后才替换，否则保留原始item
                        return foundItem || item;
                    }
                    return item;
                });
            } else if (typeof entity[attribute] === "object" && entity[attribute] !== null && entity[attribute].id !== undefined) {
                // 如果属性是一个对象且有id，则尝试替换为对应的实际对象
                // 但只在找到匹配项时替换，否则保留原始对象
                const foundItem = data[trpe + "s"]?.find(updateItem => updateItem?.id === entity[attribute].id);
                if (foundItem) {
                    entity[attribute] = foundItem;
                }
                // 如果没找到，保留原始对象引用
            }
        }
    }
    return entity;
}

/**
 * 数据管理器类 - Web版
 * 基于小程序版MiniProgramDataManager重构
 */
class DataManager {
  constructor(baseUrl = "/app") {
    this.baseUrl = baseUrl;
    this.debug = true;
    this.networkAvailable = true;
    this.isSyncing = false;
    this.lastSync = null;
    this.syncInterval = 5 * 60 * 1000; // 5分钟
    this.fallbackSyncInterval = 30 * 1000; // 30秒（WebSocket连接失败时的轮询间隔）
    this.storageKey = 'webAppData';
    this.usePolling = false; // 是否使用轮询模式
    
    this._rawData = this.createEmptyData();
    this.lazyLoader = new LazyLoader(this);
    
    this.callbacks = {
      all: [],
      bancais: [], dingdans: [], mupis: [], chanpins: [], kucuns: [],
      chanpin_zujians: [], dingdan_bancais: [], zujians: [], caizhis: [],
      dingdan_chanpins: [], users: [], jinhuos: [], shengchan_xiaohao: []
    };
    
    // 创建事务API实例
    this.Transaction = new TransactionApi(this);
    
    this.entiyeText = {
      bancai: '板材已存在',
      dingdan: '订单已存在',
      mupi: '木皮已存在',
      chanpin: '产品已存在',
      kucun: '已有库存记录',
      chanpin_zujian: '产品已有该组件',
      dingdan_bancai: '',
      zujian: '组件已定义过了',
      caizhi: '材质已定义过了',
      dingdan_chanpin: '订单下已有该产品',
      user: ''
    };
    
    // 初始化网络状态
    this.initNetwork();
    // 加载本地存储的数据
    this.loadDataFromStorage();
    // 初始化WebSocket管理器
    this.webSocketManager = new WebSocketManager(this);
    // 注册WebSocket相关的回调
    this.registerWebSocketCallbacks();
    // 启动自动同步（初始状态下可能会使用轮询，直到WebSocket连接成功）
    this.startAutoSync();
  }

  createEmptyData() {
    return {
      bancais: [], dingdans: [], mupis: [], chanpins: [], kucuns: [],
      dingdan_bancais: [], chanpin_zujians: [], zujians: [], caizhis: [],
      dingdan_chanpins: [], users: [], jinhuos: [],
      _lastModified: null, _lastSync: null
    };
  }

  get data() {
    // 创建数据访问代理，保持懒加载功能
    const self = this;
    return new Proxy(this._rawData, {
      get: (target, prop) => {
        if (prop.startsWith('_')) {
          return target[prop];
        }
        
        if (Array.isArray(target[prop])) {
          // 为数组中的每个对象创建懒加载代理
          return target[prop].map(item => {
            if (typeof item === 'object' && item !== null) {
              return self.lazyLoader.createProxy(item, prop.replace(/s$/, ''));
            }
            return item;
          });
        }
        
        return target[prop];
      },
      
      set: (target, prop, value) => {
        // 允许内部修改，但给出警告
        console.warn(`直接修改 data.${prop} 可能会影响数据一致性，建议使用 DataManager 的方法`);
        target[prop] = value;
        return true;
      },
      
      deleteProperty: (target, prop) => {
        console.warn(`直接删除 data.${prop} 可能会影响数据一致性一致性，建议使用 DataManager 的方法`);
        delete target[prop];
        return true;
      }
    });
  }

  async initialize() {
    try {
      // 检查本地是否有数据
      const hasLocalData = this._rawData._lastSync !== null;
      console.log(`DataManager: 初始化 - ${hasLocalData ? '本地有数据，将进行增量更新' : '本地无数据，将进行全量同步'}`);
      
      await this.syncData();
      console.log('DataManager: 初始化完成');
      return true;
    } catch (error) {
      console.error('DataManager: 初始化失败:', error);
      // 如果有本地数据，即使同步失败也返回true
      if (this._rawData._lastSync) {
        console.warn('DataManager: 同步失败，但存在本地数据，将使用本地数据');
        return true;
      }
      // 如果没有本地数据且同步失败，则抛出错误
      throw error;
    }
  }
  
  /**
   * 注册WebSocket相关的回调
   */
  registerWebSocketCallbacks() {
    // WebSocket连接成功回调
    this.webSocketManager.registerConnectedCallback(() => {
      console.log(`WebSocket连接成功 (${this.webSocketManager.connectionType || 'unknown'}), 停止轮询`);
      this.usePolling = false;
      // 连接成功后，可以触发一次初始同步确保数据最新
      if (!this._rawData._lastSync) {
        this.syncData();
      }
      // 调整自动同步间隔为正常的5分钟，仅作为备用
      if (this.autoSyncTimer) {
        clearInterval(this.autoSyncTimer);
        this.autoSyncTimer = setInterval(() => {
          if (!this.isSyncing && !this.webSocketManager.isConnected()) {
            console.log('DataManager: WebSocket连接已断开，执行定时轮询同步');
            this.syncData();
          }
        }, this.syncInterval);
      }
    });
    
    // WebSocket错误回调
    this.webSocketManager.registerErrorCallback((error) => {
      console.error('WebSocket连接错误:', error);
      // WebSocket错误时，回退到轮询方式
      this.startFallbackSync();
    });
    
    // WebSocket断开连接回调
    this.webSocketManager.registerDisconnectedCallback(() => {
      console.log('WebSocket连接断开，启用备用轮询');
      this.startFallbackSync();
    });
  }
  
  /**
   * 启动自动同步
   * 定期检查网络状态并尝试同步数据
   * 按照SocketJS -> 原生WebSocket -> 轮询的优先顺序
   */
  startAutoSync() {
    console.log('DataManager: 启动自动同步机制');
    // 启动自动同步定时器
    if (this.autoSyncTimer) clearInterval(this.autoSyncTimer);
    
    // 初始状态下使用备用轮询间隔，直到WebSocket连接成功
    const initialInterval = this.usePolling ? this.fallbackSyncInterval : this.syncInterval;
    
    this.autoSyncTimer = setInterval(() => {
      // 只有在WebSocket未连接时才进行轮询同步
      if (!this.isSyncing && !this.webSocketManager.isConnected() && this.networkAvailable) {
        console.log('DataManager: WebSocket未连接，执行轮询同步');
        this.syncData();
      }
    }, initialInterval);
  }
  
  /**
   * 启动备用轮询同步（当WebSocket连接失败时）
   */
  startFallbackSync() {
    if (!this.usePolling) {
      console.log('DataManager: 启动备用轮询同步（30秒间隔）');
      this.usePolling = true;
      
      // 使用更短的间隔进行轮询
      if (this.autoSyncTimer) clearInterval(this.autoSyncTimer);
      
      this.autoSyncTimer = setInterval(() => {
        // 持续尝试轮询，直到WebSocket连接恢复
        if (!this.isSyncing && this.networkAvailable) {
          console.log('DataManager: 执行备用轮询同步');
          this.syncData();
        }
      }, this.fallbackSyncInterval);
    }
  }
  
  /**
   * 停止自动同步
   */
  stopAutoSync() {
    console.log('DataManager: 停止自动同步');
    clearInterval(this.autoSyncTimer);
  }

  async initNetwork() {
    // Web环境默认网络可用
    this.networkAvailable = navigator.onLine;
    
    // 初始化时，先设置为使用轮询，直到WebSocket连接成功
    this.usePolling = true;
    
    // 监听网络状态变化
    window.addEventListener('online', () => {
      this.networkAvailable = true;
      if (!this.webSocketManager.isConnected()) {
        this.syncData();
      }
    });
    
    window.addEventListener('offline', () => {
      this.networkAvailable = false;
    });
  }
  
  /**
   * 同步数据
   * 从服务器获取最新数据并更新本地存储
   */
  
  async syncData() {
    console.log('DataManager: 开始同步数据');
    if (!this.networkAvailable) {
      console.warn('DataManager: 网络不可用，取消同步');
      return false;
    }
    
    if (this.isSyncing) {
      console.log('DataManager: 同步已在进行中，跳过本次请求');
      return;
    }
    
    this.isSyncing = true;
    const since = this._rawData._lastSync;
    console.log(`DataManager: 准备请求数据，上次同步时间: ${since || '从未'}`);
    
    try {
      // fetchAll方法内部已包含通知iframe的逻辑
      await this.fetchAll(since);
      this.lazyLoader.clearCache();
      this._rawData._lastSync = new Date().toISOString();
      this.triggerCallbacks('refresh', 'all', this.data);
      console.log(`DataManager: 数据同步成功，最新同步时间: ${this._rawData._lastSync}`);
      return true;
    } catch (error) {
      console.error('DataManager: 同步失败:', error);
      this.triggerCallbacks('sync_error', 'all', { error });
      // 如果没有本地数据且同步失败，则抛出错误
      if (!this._rawData._lastSync) {
        console.error('DataManager: 无本地数据且同步失败，初始化失败');
        throw error;
      }
      // 如果有本地数据，同步失败时不抛出错误，继续使用本地数据
    } finally {
      this.isSyncing = false;
      console.log('DataManager: 同步过程结束');
    }
  }

  async fetchAll(since) {
    try {
      const params = since ? { since } : {};
      const url = since ? 
        `${this.baseUrl}/app/all?since=${encodeURIComponent(since)}` : 
        `${this.baseUrl}/app/all`;
      
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      
      const result = await response.json();
      if (result.status !== 200) throw new Error(result.text || 'API error');
      
      const resolvedData = resolveDataReferences(result.data);
      
      // 检查是否有新数据或更新的数据
      let hasNewData = false;

      Object.keys(this._rawData).forEach(key => {
        if (key.startsWith('_') || !resolvedData[key]) return;
        
        if (since) {
          resolvedData[key].forEach(newItem => {
            const index = this._rawData[key].findIndex(item => item.id === newItem.id);
            if (index >= 0) {
              // 检查是否有变化 - 使用安全的比较方法
              const oldItem = this._rawData[key][index];
              if (!this.isDeepEqual(oldItem, newItem)) {
                this._rawData[key][index] = newItem;
                hasNewData = true;
              }
            } else {
              // 新增项目
              this._rawData[key].push(newItem);
              hasNewData = true;
            }
          });
        } else {
          // 全量更新时直接赋值，不进行JSON.stringify比较
          this._rawData[key] = resolvedData[key];
          hasNewData = true;
        }
      });

      this._rawData._lastSync = new Date().toISOString();
      this.saveDataToStorage();
      
      // 如果有新数据，通知所有iframe
      if (hasNewData) {
        this.notifyAllIframes();
      }
    
      return true;
    } catch (error) {
      console.error('Fetch error:', error);
      this.triggerCallbacks('fetch_error', 'all', { error });
      throw error;
    }
  }
  
  /**
   * 安全的深度比较方法，避免循环引用问题
   */
  isDeepEqual(obj1, obj2) {
    // 基本类型比较
    if (obj1 === obj2) return true;
    
    // 处理null
    if (obj1 === null || obj2 === null || typeof obj1 !== 'object' || typeof obj2 !== 'object') {
      return false;
    }
    
    // 比较keys数量
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    
    if (keys1.length !== keys2.length) return false;
    
    // 只比较顶层的id和简单属性，避免循环引用
    for (const key of keys1) {
      // 跳过复杂对象引用，只比较基本类型和id
      if (typeof obj1[key] === 'object' && obj1[key] !== null && !obj1[key].hasOwnProperty('id')) {
        continue;
      }
      
      // 对于有id的引用对象，只比较id
      if (typeof obj1[key] === 'object' && obj1[key] !== null && obj1[key].id !== undefined) {
        if (obj2[key]?.id !== obj1[key].id) {
          return false;
        }
      } else if (obj1[key] !== obj2[key]) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * 通知所有iframe子页面数据已更新
   */
  notifyAllIframes() {
    console.log('DataManager: 通知所有iframe数据已更新');
    
    // 通知主iframe
    const mainIframe = document.getElementById('iframeid');
    if (mainIframe && mainIframe.contentWindow) {
      try {
        mainIframe.contentWindow.postMessage('DataUpdated', '*');
      } catch (error) {
        console.warn('Failed to notify main iframe:', error);
      }
    }
    
    // 通知所有可能的嵌套iframe
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(iframe => {
      if (iframe !== mainIframe && iframe.contentWindow) {
        try {
          iframe.contentWindow.postMessage('DataUpdated', '*');
        } catch (error) {
          console.warn('Failed to notify iframe:', error);
        }
      }
    });
  }

  registerCallback(entity, callback) {
    if (!this.callbacks[entity]) {
      this.callbacks[entity] = [];
    }
    this.callbacks[entity].push(callback);
  }

  unregisterCallback(entity, callback) {
    const arr = this.callbacks[entity] || this.callbacks.all;
    const index = arr.indexOf(callback);
    if (index !== -1) arr.splice(index, 1);
  }

  triggerCallbacks(operation, entity, data) {
    this.callbacks.all.forEach(cb => cb(operation, entity, data));
    this.callbacks[entity]?.forEach(cb => cb(operation, data));
  }

  async crudOperation(operation, entity, data) {
    try {
      const response = await fetch(`${this.baseUrl}/app/${operation}/${entity}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data)
      });
      
      if (!response.ok) throw new Error('Network response was not ok');
      
      const result = await response.json();
      if (result.status !== 200) throw new Error(result.text || 'API error');
      
      const resultData = result.data || data;
      
      // 对于add操作，根据WebSocket连接状态决定是否立即更新本地数据
      if (operation === 'add') {
        // 如果WebSocket已连接，则不立即更新本地数据，由WebSocket推送更新
        if (!this.webSocketManager.isConnected()) {
          // WebSocket未连接时，从返回数据更新本地
          this.updateLocalData(operation, entity, resultData);
        }
      } else {
        // 对于update和delete操作，始终更新本地数据
        this.updateLocalData(operation, entity, resultData);
      }
      
      this.triggerCallbacks(operation, entity, resultData);
      
      return resultData;
    } catch (error) {
      this.triggerCallbacks(`${operation}_error`, entity, { data, error });
      throw error;
    }
  }

  updateLocalData(operation, entity, data) {
    const key = `${entity}s`;
    const collection = this._rawData[key] || [];
    let dataChanged = false;
    
    switch (operation) {
      case 'add':
        collection.push(resolveDataReference(data, this._rawData));
        dataChanged = true;
        break;
      case 'update':
        const index = collection.findIndex(item => item.id === data.id);
        if (index >= 0) {
          // 检查是否有变化 - 使用安全的比较方法
          const oldData = {...collection[index]};
          Object.assign(collection[index], data);
          dataChanged = !this.isDeepEqual(oldData, collection[index]);
        } else {
          collection.push(resolveDataReference(data, this._rawData));
          dataChanged = true;
        }
        break;
      case 'delete':
        const deleteIndex = collection.findIndex(item => item.id === data.id);
        if (deleteIndex >= 0) {
          collection.splice(deleteIndex, 1);
          dataChanged = true;
        }
        break;
    }
    
    if (dataChanged) {
      this._rawData._lastModified = new Date().toISOString();
      this.lazyLoader.clearCache();
      this.saveDataToStorage();
      // 本地数据发生变化时也通知iframe
      this.notifyAllIframes();
    }
  }

  loadDataFromStorage() {
    try {
      const storedData = localStorage.getItem(this.storageKey);
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        this._rawData = parsedData;
        
        // 检查并记录最后更新时间
        if (this._rawData._lastSync) {
          console.log(`DataManager: 从本地存储加载数据成功，最后更新时间: ${this._rawData._lastSync}`);
        } else {
          console.log('DataManager: 从本地存储加载数据成功，但未找到最后更新时间');
        }
      } else {
        console.log('DataManager: 本地存储中没有找到数据');
      }
    } catch (error) {
      console.error('Storage load error:', error);
      // 发生错误时，保持空数据状态
      this._rawData = this.createEmptyData();
    }
  }

  saveDataToStorage() {
    try {
      // 创建一个深拷贝，移除循环引用
      const dataToSave = this.removeCircularReferences(this._rawData);
      localStorage.setItem(this.storageKey, JSON.stringify(dataToSave));
    } catch (error) {
      console.error('Storage save error:', error);
      alert('数据保存失败');
    }
  }

  // 移除循环引用的辅助方法
  removeCircularReferences(obj, seen = new WeakSet()) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (seen.has(obj)) {
      // 对于已见过的对象，如果有id则返回只包含id的对象，保持引用关系
      return obj.id !== undefined ? { id: obj.id } : {};
    }

    seen.add(obj);

    if (Array.isArray(obj)) {
      return obj.map(item => this.removeCircularReferences(item, seen));
    }

    const result = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        // 对于对象类型的属性，只保留id（如果有），避免循环引用
        if (typeof obj[key] === 'object' && obj[key] !== null && obj[key].id !== undefined) {
          result[key] = { id: obj[key].id };
        } else {
          result[key] = this.removeCircularReferences(obj[key], seen);
        }
      }
    }

    return result;
  }

  checkDuplicate(entity, data) {
    switch (entity) {
      case 'bancai':
        return this._rawData.bancais.some(b => 
          b.houdu === data.houdu &&
          b.caizhi?.id === data.caizhi?.id &&
          b.mupi1?.id === data.mupi1?.id &&
          b.mupi2?.id === data.mupi2?.id
        );
      case 'caizhi':
        return this._rawData.caizhis.some(c => c.name === data.name);
      case 'mupi':
        return this._rawData.mupis.some(m => m.name === data.name && m.you === data.you);
      case 'chanpin':
        return this._rawData.chanpins.some(c => c.bianhao === data.bianhao);
      case 'zujian':
        return this._rawData.zujians.some(z => z.name === data.name);
      case 'dingdan':
        return this._rawData.dingdans.some(d => d.number === data.number);
      case 'chanpin_zujian':
        return this._rawData.chanpin_zujians.some(cz => 
          cz.chanpin?.id === data.chanpin?.id &&
          cz.zujian?.id === data.zujian?.id
        );
      case 'dingdan_chanpin':
        return this._rawData.dingdan_chanpins.some(dc => 
          dc.dingdan?.id === data.dingdan?.id &&
          dc.chanpin?.id === data.chanpin?.id
        );
      case 'dingdan_bancai':
        return this._rawData.dingdan_bancais.some(db => 
          db.dingdan?.id === data.dingdan?.id &&
          db.chanpin?.id === data.chanpin?.id &&
          db.zujian?.id === data.zujian?.id &&
          db.bancai?.id === data.bancai?.id
        );
      case 'user':
        return this._rawData.users.some(u => u.name === data.name);
      default:
        return false;
    }
  }

  async addEntity(entity, data) {
    // 检查重复数据
    if (this.checkDuplicate(entity, data)) {
      const errorMsg = `${this.entiyeText[entity]}`;
      this.triggerCallbacks('duplicate_error', entity, { data, error: errorMsg });
      throw new Error(errorMsg);
    }
    return this.crudOperation('add', entity, data);
  }

  async updateEntity(entity, data) {
    return this.crudOperation('update', entity, data);
  }

  async deleteEntity(entity, id) {
    return this.crudOperation('delete', entity, { id });
  }
/**
 *  
 * @param {*} endpoint 
 * @param {*} data 
 * @returns 
 */
  async transactionalOperation(endpoint, data) {
    return this.Transaction.execute(endpoint, data);
  }

  /**
   * 修改用户密码
   * @param {Object} passwordData - 密码数据对象
   * @param {string} passwordData.oldPassword - 旧密码
   * @param {string} passwordData.newPassword - 新密码
   */
  async changePassword(passwordData) {
    try {
      // 验证参数
      if (!passwordData || !passwordData.oldPassword || !passwordData.newPassword) {
        throw new Error('密码参数不完整');
      }
      
      // 获取当前用户信息
      const username = localStorage.getItem("name");
      if (!username) {
        throw new Error('用户未登录');
      }
      
      // 构建请求数据
      const requestData = {
        username: username,
        oldPassword: passwordData.oldPassword,
        newPassword: passwordData.newPassword
      };
      
      // 发送请求到后端修改密码接口
      const response = await fetch(`${this.baseUrl}/user/changePassword`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      });
      
      // 处理响应
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `修改密码失败: ${response.status}`);
      }
      
      // 获取响应数据
      const result = await response.json();
      
      // 检查后端返回的结果
      if (!result.success) {
        throw new Error(result.message || '修改密码失败');
      }
      
      console.log('密码修改成功');
      return result;
    } catch (error) {
      console.error('修改密码失败:', error);
      throw error;
    }
  }

  // 数据获取方法
  getDingdans() { return this.data.dingdans || []; }
  getBancais() { return this.data.bancais || []; }
  getChanpins() { return this.data.chanpins || []; }
  getZujians() { return this.data.zujians || []; }
  getKucuns() { return this.data.kucuns || []; }
  getUsers() { return this.data.users || []; }
  getCaizhis() { return this.data.caizhis || []; }
  getMupis() { return this.data.mupis || []; }
  getDingdanBancais() { return this.data.dingdan_bancais || []; }
  getJinhuos() { return this.data.jinhuos || []; }
  getChanpinZujians() { return this.data.chanpin_zujians || []; }
  getDingdanChanpins() { return this.data.dingdan_chanpins || []; }

  // 业务方法
  getChanpinsForDingdan(dingdanId) {
    const dingdan = this._rawData.dingdans.find(d => d?.id == dingdanId);
    if (!dingdan) return [];
    
    return (dingdan.dingdan_chanpin_list || [])
      .map(dc => dc.chanpin)
      .filter(c => c);
  }

  getZujiansForChanpin(chanpinId) {
    const chanpin = this._rawData.chanpins.find(c => c?.id == chanpinId);
    if (!chanpin) return [];
    
    return (chanpin.chanpin_zujian_list || [])
      .map(cz => cz.zujian)
      .filter(z => z);
  }

  getShengchanXiaohaoRecords() {
    return this._rawData.jinhuos.filter(jinhuo => 
      jinhuo.the_type_of_operation === 2 && jinhuo.shuliang < 0
    );
  }

  
  getShengchanStatistics() {
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().substring(0, 7);
    
    const consumptionRecords = this.getShengchanXiaohaoRecords();
    
    const todayConsumption = consumptionRecords
      .filter(record => record.date && record.date.startsWith(today))
      .reduce((sum, record) => sum + Math.abs(record.shuliang), 0);
    
    const monthConsumption = consumptionRecords
      .filter(record => record.date && record.date.startsWith(thisMonth))
      .reduce((sum, record) => sum + Math.abs(record.shuliang), 0);
    
    const pendingOrders = this._rawData.dingdans.filter(dingdan => 
      !dingdan.deleted && dingdan.zhuangtai !== '已完成'
    ).length;
    
    const lowStockCount = this._rawData.kucuns.filter(kucun => 
      !kucun.deleted && kucun.shuliang < 10
    ).length;
    
    return {
      today_consumption: todayConsumption,
      month_consumption: monthConsumption,
      pending_orders: pendingOrders,
      low_stock_count: lowStockCount,
      total_records: consumptionRecords.length
    };
  }
}

export { DataManager };