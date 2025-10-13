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
                        entity[attribute] = entity[attribute].map(item => 
                            data[trpe ]?.find(updateItem => updateItem?.id === item?.id) || item
                        );
                    } else if (typeof entity[attribute] === "object" && entity[attribute] !== null) {
                        // 如果属性是一个对象，则将其替换为对应的实际对象
                        entity[attribute] = data[trpe + "s"]?.find(updateItem => updateItem?.id === entity[attribute]?.id);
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
                entity[attribute] = entity[attribute].map(item => 
                    data[trpe ]?.find(updateItem => updateItem?.id === item?.id) || item
                );
            } else if (typeof entity[attribute] === "object" && entity[attribute] !== null) {
                // 如果属性是一个对象，则将其替换为对应的实际对象
                entity[attribute] = data[trpe + "s"]?.find(updateItem => updateItem?.id === entity[attribute]?.id);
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
      await this.syncData();
      return true;
    } catch (error) {
      if (this._rawData._lastSync) return true;
      throw error;
    }
  }
  
  /**
   * 注册WebSocket相关的回调
   */
  registerWebSocketCallbacks() {
    // WebSocket连接成功回调
    this.webSocketManager.registerConnectedCallback(() => {
      console.log('WebSocket连接成功，停止轮询');
      this.usePolling = false;
      // 连接成功后，可以触发一次初始同步确保数据最新
      if (!this._rawData._lastSync) {
        this.syncData();
      }
      // 调整自动同步间隔为正常的5分钟
      if (this.autoSyncTimer) {
        clearInterval(this.autoSyncTimer);
        this.autoSyncTimer = setInterval(() => {
          if (!this.isSyncing && !this.webSocketManager.isConnected()) {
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
   */
  startAutoSync() {
    console.log('DataManager: 启动自动同步（5分钟间隔）');
    // 启动自动同步定时器
    if (this.autoSyncTimer) clearInterval(this.autoSyncTimer);
    
    this.autoSyncTimer = setInterval(() => {
      // 只有在WebSocket未连接时才进行轮询同步
      if (!this.isSyncing && !this.webSocketManager.isConnected() && this.networkAvailable) {
        console.log('DataManager: 执行定时轮询同步');
        this.syncData();
      } else {
        console.log('DataManager: WebSocket连接正常或网络不可用，跳过轮询');
      }
    }, this.syncInterval);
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
        if (!this.isSyncing && this.networkAvailable && !this.webSocketManager.isConnected()) {
          console.log('DataManager: 执行备用轮询同步');
          this.syncData();
        } else {
          console.log('DataManager: WebSocket连接恢复或网络不可用，跳过备用轮询');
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
      await this.fetchAll(since);
      this.lazyLoader.clearCache();
      this.saveDataToStorage();
      this._rawData._lastSync = new Date().toISOString();
      this.triggerCallbacks('refresh', 'all', this.data);
      console.log(`DataManager: 数据同步成功，最新同步时间: ${this._rawData._lastSync}`);
      return true;
    } catch (error) {
      console.error('DataManager: 同步失败:', error);
      this.triggerCallbacks('sync_error', 'all', { error });
      if (!this._rawData._lastSync) throw error;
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

      Object.keys(this._rawData).forEach(key => {
        if (key.startsWith('_') || !resolvedData[key]) return;
        
        if (since) {
          resolvedData[key].forEach(newItem => {
            const index = this._rawData[key].findIndex(item => item.id === newItem.id);
            index >= 0 
              ? this._rawData[key][index] = newItem 
              : this._rawData[key].push(newItem);
          });
        } else {
          this._rawData[key] = resolvedData[key];
        }
      });

      this._rawData._lastSync = new Date().toISOString();
      this.saveDataToStorage();
    
      return true;
    } catch (error) {
      console.error('Fetch error:', error);
      this.triggerCallbacks('fetch_error', 'all', { error });
      throw error;
    }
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
      this.updateLocalData(operation, entity, resultData);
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
    
    switch (operation) {
      case 'add':
        collection.push(resolveDataReference(data, this._rawData));
        break;
      case 'update':
        const index = collection.findIndex(item => item.id === data.id);
        index >= 0 
          ? Object.assign(collection[index], data)
          : collection.push(resolveDataReference(data, this._rawData));
        break;
      case 'delete':
        const deleteIndex = collection.findIndex(item => item.id === data.id);
        if (deleteIndex >= 0) collection.splice(deleteIndex, 1);
        break;
    }
    
    this._rawData._lastModified = new Date().toISOString();
    this.lazyLoader.clearCache();
    this.saveDataToStorage();
  }

  loadDataFromStorage() {
    try {
      const storedData = localStorage.getItem(this.storageKey);
      if (storedData) {
        this._rawData = JSON.parse(storedData);
      }
    } catch (error) {
      console.error('Storage load error:', error);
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
      return {}; // 返回空对象而不是循环引用
    }

    seen.add(obj);

    if (Array.isArray(obj)) {
      return obj.map(item => this.removeCircularReferences(item, seen));
    }

    const result = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        result[key] = this.removeCircularReferences(obj[key], seen);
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